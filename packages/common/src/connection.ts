import type { DatasetDefinition } from "./types.js";

export function getConnectionPayload(dataset: DatasetDefinition) {
  return {
    id: dataset.connectionId,
    name: dataset.connectionName,
    description: dataset.description.slice(0, 512),
  };
}
