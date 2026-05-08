import type { DatasetDefinition } from "./types.js";

export function getConnectionPayload(dataset: DatasetDefinition) {
  return {
    id: dataset.connectionId,
    name: dataset.connectionName,
    description: dataset.description.slice(0, 512),
    activitySettings: {
      urlToItemResolvers: [
        {
          "@odata.type": "#microsoft.graph.externalConnectors.itemIdResolver",
          urlMatchInfo: {
            baseUrls: [new URL(dataset.dataSourceUrl).origin],
            urlPattern: "/(?<itemId>[A-Za-z0-9._~-]+)",
          },
        },
      ],
    },
  };
}
