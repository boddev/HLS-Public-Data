import { fetchRecords, generateSummaryRecords } from "./dataSource.js";
import { putItem } from "./graphService.js";
import { loadCrawlStateWithFallback, saveCrawlStateAsync } from "./state.js";
import { transformToExternalItem } from "./transform.js";
import type { DatasetDefinition } from "./types.js";

export interface CrawlResult {
  total: number;
  succeeded: number;
  failed: number;
  errors: string[];
  dryRun: boolean;
}

export async function runCrawl(
  dataset: DatasetDefinition,
  mode: "full" | "incremental"
): Promise<CrawlResult> {
  const state = await loadCrawlStateWithFallback(dataset);
  const sourceState = state.sources[dataset.key];
  if (sourceState && !sourceState.enabled) {
    state.crawlStatus = "idle";
    state.activeFullCrawlId = null;
    await saveCrawlStateAsync(dataset, state);
    return {
      total: 0,
      succeeded: 0,
      failed: 0,
      errors: [`${dataset.key} is disabled.`],
      dryRun: process.env.INGEST_TO_GRAPH !== "true",
    };
  }

  const since =
    mode === "incremental" && state.lastIncrementalCrawl
      ? new Date(state.lastIncrementalCrawl)
      : undefined;
  const records = await fetchRecords(dataset, { since });
  const items = [...records, ...generateSummaryRecords(dataset, records)].map((record) =>
    transformToExternalItem(dataset, record)
  );
  const dryRun = process.env.INGEST_TO_GRAPH !== "true";
  const errors: string[] = [];
  let succeeded = 0;
  let failed = 0;

  if (dryRun) {
    succeeded = items.length;
  } else {
    for (const item of items) {
      try {
        await putItem(dataset, item);
        succeeded++;
      } catch (error: unknown) {
        failed++;
        errors.push(`${item.id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  const timestamp = new Date().toISOString();
  const nextState = await loadCrawlStateWithFallback(dataset);
  nextState.crawlStatus = failed > 0 ? "error" : "idle";
  nextState.activeFullCrawlId = null;
  nextState.knownItemIds = items.map((item) => item.id);
  nextState.sources[dataset.key] = {
    enabled: nextState.sources[dataset.key]?.enabled ?? true,
    itemCount: items.length,
    lastSync: timestamp,
  };
  if (mode === "full") nextState.lastFullCrawl = timestamp;
  if (mode === "incremental") {
    nextState.lastIncrementalCrawl = timestamp;
    nextState.lastIncrementalReindexed = succeeded;
  }
  if (errors.length > 0) nextState.lastError = errors[0];
  await saveCrawlStateAsync(dataset, nextState);

  return {
    total: items.length,
    succeeded,
    failed,
    errors,
    dryRun,
  };
}
