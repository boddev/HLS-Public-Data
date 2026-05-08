import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CrawlState, DatasetDefinition } from "./types.js";

export function loadCrawlState(dataset: DatasetDefinition): CrawlState {
  const filePath = getStatePath(dataset);
  try {
    return JSON.parse(readFileSync(filePath, "utf8")) as CrawlState;
  } catch {
    return {
      crawlStatus: "idle",
      activeFullCrawlId: null,
      knownItemIds: [],
      sources: {
        [dataset.key]: {
          enabled: true,
          itemCount: 0,
        },
      },
    };
  }
}

export function saveCrawlState(dataset: DatasetDefinition, state: CrawlState): void {
  const filePath = getStatePath(dataset);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
}

function getStatePath(dataset: DatasetDefinition): string {
  return path.join(process.cwd(), "state", `${dataset.key}-crawl-state.json`);
}
