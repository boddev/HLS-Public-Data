import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BlobServiceClient } from "@azure/storage-blob";
import type { CrawlState, DatasetDefinition } from "./types.js";

const BLOB_CONTAINER = "connector-state";
const CACHE_TTL_MS = 5_000;
const stateCache = new Map<string, { state: CrawlState; loadedAt: number }>();

export function loadCrawlState(dataset: DatasetDefinition): CrawlState {
  const cached = stateCache.get(dataset.connectionId);
  if (cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) {
    return cached.state;
  }

  const filePath = getStatePath(dataset);
  try {
    const state = normalizeCrawlState(dataset, JSON.parse(readFileSync(filePath, "utf8")));
    stateCache.set(dataset.connectionId, { state, loadedAt: Date.now() });
    return state;
  } catch {
    const state = getDefaultCrawlState(dataset);
    stateCache.set(dataset.connectionId, { state, loadedAt: Date.now() });
    return state;
  }
}

export function saveCrawlState(dataset: DatasetDefinition, state: CrawlState): void {
  const normalized = normalizeCrawlState(dataset, state);
  saveFileState(dataset, normalized);
  stateCache.set(dataset.connectionId, { state: normalized, loadedAt: Date.now() });
  saveBlobState(dataset, normalized).catch((error: unknown) => {
    console.warn(`Failed to persist ${dataset.connectionId} crawl state to blob storage: ${formatError(error)}`);
  });
}

export async function loadCrawlStateWithFallback(dataset: DatasetDefinition): Promise<CrawlState> {
  const cached = stateCache.get(dataset.connectionId);
  if (cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) {
    return cached.state;
  }

  const blobState = await loadBlobState(dataset);
  if (blobState) {
    saveFileState(dataset, blobState);
    stateCache.set(dataset.connectionId, { state: blobState, loadedAt: Date.now() });
    return blobState;
  }

  return loadCrawlState(dataset);
}

export async function saveCrawlStateAsync(dataset: DatasetDefinition, state: CrawlState): Promise<void> {
  const normalized = normalizeCrawlState(dataset, state);
  saveFileState(dataset, normalized);
  stateCache.set(dataset.connectionId, { state: normalized, loadedAt: Date.now() });
  await saveBlobState(dataset, normalized);
}

function getStatePath(dataset: DatasetDefinition): string {
  const stateDir = process.env.CONNECTOR_STATE_PATH ?? path.join(process.cwd(), "state");
  return path.join(stateDir, `${dataset.key}-crawl-state.json`);
}

function getDefaultCrawlState(dataset: DatasetDefinition): CrawlState {
  return {
    crawlStatus: "idle",
    activeFullCrawlId: null,
    lastFullCrawl: null,
    lastIncrementalCrawl: null,
    lastIncrementalReindexed: 0,
    fullCrawlSchedule: {
      days: [true, false, false, false, false, false, true],
      cron: "0 0 2 * * *",
    },
    incrementalCron: "0 0 6 * * *",
    knownItemIds: [],
    sources: {
      [dataset.key]: {
        enabled: true,
        itemCount: 0,
        lastSync: null,
      },
    },
  };
}

function normalizeCrawlState(dataset: DatasetDefinition, value: unknown): CrawlState {
  const fallback = getDefaultCrawlState(dataset);
  if (!isRecord(value)) {
    return fallback;
  }

  const sourceValue = isRecord(value.sources) && isRecord(value.sources[dataset.key])
    ? value.sources[dataset.key]
    : {};
  const source = isRecord(sourceValue) ? sourceValue : {};
  const schedule = isRecord(value.fullCrawlSchedule) ? value.fullCrawlSchedule : {};
  const days = Array.isArray(schedule.days) && schedule.days.length === 7
    ? schedule.days.map(Boolean)
    : fallback.fullCrawlSchedule.days;

  return {
    crawlStatus: value.crawlStatus === "running" || value.crawlStatus === "error" ? value.crawlStatus : "idle",
    activeFullCrawlId: typeof value.activeFullCrawlId === "string" ? value.activeFullCrawlId : null,
    lastFullCrawl: typeof value.lastFullCrawl === "string" ? value.lastFullCrawl : null,
    lastIncrementalCrawl:
      typeof value.lastIncrementalCrawl === "string" ? value.lastIncrementalCrawl : null,
    lastIncrementalReindexed:
      typeof value.lastIncrementalReindexed === "number" ? value.lastIncrementalReindexed : 0,
    lastError: typeof value.lastError === "string" ? value.lastError : undefined,
    fullCrawlSchedule: {
      days,
      cron: typeof schedule.cron === "string" ? schedule.cron : fallback.fullCrawlSchedule.cron,
    },
    incrementalCron: typeof value.incrementalCron === "string" ? value.incrementalCron : fallback.incrementalCron,
    knownItemIds: Array.isArray(value.knownItemIds)
      ? value.knownItemIds.filter((id): id is string => typeof id === "string")
      : [],
    sources: {
      [dataset.key]: {
        enabled: typeof source.enabled === "boolean" ? source.enabled : true,
        itemCount: typeof source.itemCount === "number" ? source.itemCount : 0,
        lastSync: typeof source.lastSync === "string" ? source.lastSync : null,
        lastChecksum: typeof source.lastChecksum === "string" ? source.lastChecksum : undefined,
      },
    },
  };
}

function saveFileState(dataset: DatasetDefinition, state: CrawlState): void {
  const filePath = getStatePath(dataset);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
}

async function loadBlobState(dataset: DatasetDefinition): Promise<CrawlState | null> {
  const blobLocation = getBlobLocation(dataset);
  if (!blobLocation) return null;

  try {
    const blobClient = blobLocation.blobClient;
    if (!(await blobClient.exists())) return null;
    const response = await blobClient.download(0);
    const text = await streamToString(response.readableStreamBody);
    return normalizeCrawlState(dataset, JSON.parse(text));
  } catch (error: unknown) {
    console.warn(`Failed to load ${dataset.connectionId} crawl state from blob storage: ${formatError(error)}`);
    return null;
  }
}

async function saveBlobState(dataset: DatasetDefinition, state: CrawlState): Promise<void> {
  const blobLocation = getBlobLocation(dataset);
  if (!blobLocation) return;

  const body = JSON.stringify(state, null, 2);
  await blobLocation.containerClient.createIfNotExists();
  await blobLocation.blobClient.upload(body, Buffer.byteLength(body), {
    blobHTTPHeaders: { blobContentType: "application/json" },
  });
}

function getBlobLocation(dataset: DatasetDefinition) {
  const connectionString = process.env.AzureWebJobsStorage;
  if (!connectionString || connectionString === "UseDevelopmentStorage=true") return null;

  try {
    const serviceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerClient = serviceClient.getContainerClient(BLOB_CONTAINER);
    return {
      containerClient,
      blobClient: containerClient.getBlockBlobClient(`crawl-state-${dataset.connectionId}.json`),
    };
  } catch (error: unknown) {
    console.warn(`Failed to create blob client for ${dataset.connectionId}: ${formatError(error)}`);
    return null;
  }
}

async function streamToString(stream: NodeJS.ReadableStream | undefined): Promise<string> {
  if (!stream) return "";
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
