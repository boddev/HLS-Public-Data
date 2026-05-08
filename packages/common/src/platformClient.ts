import type { DatasetDefinition } from "./types.js";
import { loadCrawlStateWithFallback } from "./state.js";

export async function trySendHeartbeat(dataset: DatasetDefinition): Promise<boolean> {
  const platformUrl = process.env.PLATFORM_URL;
  if (!platformUrl) return false;

  const state = await loadCrawlStateWithFallback(dataset);
  const configuredBaseUrl = process.env.CONNECTOR_BASE_URL;
  const hostname = process.env.WEBSITE_HOSTNAME;
  const baseUrl = configuredBaseUrl
    ? configuredBaseUrl.replace(/\/+$/, "")
    : hostname
      ? `https://${hostname}`
      : "";
  const response = await fetch(`${platformUrl.replace(/\/+$/, "")}/api/registry/heartbeat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.REGISTRY_SHARED_SECRET
        ? { "X-Registry-Secret": process.env.REGISTRY_SHARED_SECRET }
        : {}),
    },
    body: JSON.stringify({
      connectorId: process.env.CONNECTOR_ID || dataset.connectionId,
      tenantId: process.env.PLATFORM_TENANT_ID || "internal",
      hostingType: process.env.CONTAINER_APP_NAME ? "container-apps" : "azure-functions",
      endpoints: baseUrl
        ? {
            health: `${baseUrl}/api/health`,
            dashboard: `${baseUrl}/api/dashboard`,
            provision: `${baseUrl}/api/provision`,
            fullCrawl: `${baseUrl}/api/onDemandCrawl`,
          }
        : {},
      version: process.env.npm_package_version || "0.1.0",
      dataSources: Object.entries(state.sources).map(([name, source]) => ({
        name,
        enabled: source.enabled,
        itemCount: source.itemCount,
      })),
      status: state.crawlStatus === "error" ? "degraded" : "online",
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Heartbeat failed: ${response.status} ${response.statusText} ${text}`);
  }
  return true;
}
