import { fetchRecordBatches, generateSummaryRecordForCount } from "./dataSource.js";
import { deleteItem, putItem } from "./graphService.js";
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
  const dryRun = process.env.INGEST_TO_GRAPH !== "true";
  const trackKnownItemIds = process.env.TRACK_KNOWN_ITEM_IDS === "true";
  const errors: string[] = [];
  const succeededItemIds: string[] = [];
  const startedAt = new Date().toISOString();
  let total = 0;
  let detailRecords = 0;
  let succeeded = 0;
  let failed = 0;
  let lastProgressTotal = state.sources[dataset.key]?.itemCount ?? 0;

  state.crawlStatus = "running";
  state.sources[dataset.key] = {
    enabled: state.sources[dataset.key]?.enabled ?? true,
    itemCount: lastProgressTotal,
    lastSync: startedAt,
  };
  await saveCrawlStateAsync(dataset, state);

  for await (const batch of fetchRecordBatches(dataset, { since })) {
    detailRecords += batch.length;
    for (const record of batch) {
      const item = transformToExternalItem(dataset, record);
      total++;
      if (dryRun) {
        succeeded++;
        if (trackKnownItemIds) succeededItemIds.push(item.id);
        continue;
      }

      try {
        await putItem(dataset, item);
        succeeded++;
        if (trackKnownItemIds) succeededItemIds.push(item.id);
      } catch (error: unknown) {
        failed++;
        errors.push(`${item.id}: ${error instanceof Error ? error.message : String(error)}`);
      }

      if (total - lastProgressTotal >= 25) {
        await saveProgress(dataset, {
          total,
          succeeded,
          failed,
          timestamp: new Date().toISOString(),
          error: errors[0],
        });
        lastProgressTotal = total;
      }
    }

    await saveProgress(dataset, {
      total,
      succeeded,
      failed,
      timestamp: new Date().toISOString(),
      error: errors[0],
    });
    lastProgressTotal = total;
  }

  const summaryItem = transformToExternalItem(dataset, generateSummaryRecordForCount(dataset, detailRecords));
  total++;
  if (dryRun) {
    succeeded++;
    if (trackKnownItemIds) succeededItemIds.push(summaryItem.id);
  } else {
    try {
      await putItem(dataset, summaryItem);
      succeeded++;
      if (trackKnownItemIds) succeededItemIds.push(summaryItem.id);
    } catch (error: unknown) {
      failed++;
      errors.push(`${summaryItem.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const timestamp = new Date().toISOString();
  const nextState = await loadCrawlStateWithFallback(dataset);
  const previousItemIds = nextState.knownItemIds;
  const staleItemIds = previousItemIds.filter((itemId) => !succeededItemIds.includes(itemId));
  const canPruneStaleItems = trackKnownItemIds && mode === "full" && failed === 0;
  if (!dryRun && canPruneStaleItems) {
    for (const itemId of staleItemIds) {
      try {
        await deleteItem(dataset, itemId);
      } catch (error: unknown) {
        failed++;
        errors.push(`${itemId}: delete failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  const shouldPruneKnownItems = canPruneStaleItems && failed === 0;

  nextState.crawlStatus = failed > 0 ? "error" : "idle";
  nextState.activeFullCrawlId = null;
  nextState.knownItemIds = trackKnownItemIds
    ? shouldPruneKnownItems
      ? succeededItemIds
      : mergeItemIds(previousItemIds, succeededItemIds)
    : previousItemIds;
  nextState.sources[dataset.key] = {
    enabled: nextState.sources[dataset.key]?.enabled ?? true,
    itemCount: total,
    lastSync: timestamp,
  };
  if (mode === "full") nextState.lastFullCrawl = timestamp;
  if (mode === "incremental") {
    nextState.lastIncrementalCrawl = timestamp;
    nextState.lastIncrementalReindexed = succeeded;
  }
  if (errors.length > 0) {
    nextState.lastError = errors[0];
  } else {
    delete nextState.lastError;
  }
  await saveCrawlStateAsync(dataset, nextState);

  return {
    total,
    succeeded,
    failed,
    errors,
    dryRun,
  };
}

async function saveProgress(
  dataset: DatasetDefinition,
  progress: {
    total: number;
    succeeded: number;
    failed: number;
    timestamp: string;
    error?: string;
  }
): Promise<void> {
  const state = await loadCrawlStateWithFallback(dataset);
  state.crawlStatus = progress.failed > 0 ? "error" : "running";
  state.sources[dataset.key] = {
    enabled: state.sources[dataset.key]?.enabled ?? true,
    itemCount: Math.max(progress.total, state.sources[dataset.key]?.itemCount ?? 0),
    lastSync: progress.timestamp,
  };
  state.lastIncrementalReindexed = progress.succeeded;
  if (progress.error) {
    state.lastError = progress.error;
  }
  await saveCrawlStateAsync(dataset, state);
}

function mergeItemIds(previousItemIds: string[], succeededItemIds: string[]): string[] {
  return [...new Set([...previousItemIds, ...succeededItemIds])];
}
