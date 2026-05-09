import { app, HttpRequest, HttpResponseInit, InvocationContext, Timer, output } from "@azure/functions";
import { getConnectionPayload } from "./connection.js";
import { fetchRecords, generateSummaryRecords } from "./dataSource.js";
import { buildDashboardHtml } from "./dashboard.js";
import { provisionConnection } from "./graphService.js";
import { runCrawl } from "./ingestion.js";
import { trySendHeartbeat } from "./platformClient.js";
import { createSchema } from "./schema.js";
import { loadCrawlStateWithFallback, saveCrawlStateAsync } from "./state.js";
import { transformToExternalItem } from "./transform.js";
import type { DatasetDefinition } from "./types.js";

export function registerConnectorFunctions(dataset: DatasetDefinition): void {
  const crawlQueueOutput = output.storageQueue({
    queueName: `${dataset.connectionId.toLowerCase()}-crawl-requests`,
    connection: "AzureWebJobsStorage",
  });

  app.http("provision", {
    methods: ["POST"],
    authLevel: "function",
    handler: async (_request, context) => provision(dataset, context),
  });

  app.http("onDemandCrawl", {
    methods: ["POST"],
    authLevel: "function",
    extraOutputs: [crawlQueueOutput],
    handler: async (request, context) => {
      const state = await loadCrawlStateWithFallback(dataset);
      const force = request.query.get("force") === "true";
      if (state.crawlStatus === "running" && !force) {
        return { status: 202, jsonBody: { message: "Full crawl is already running." } };
      }

      const crawlId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      state.crawlStatus = "running";
      state.activeFullCrawlId = crawlId;
      await saveCrawlStateAsync(dataset, state);
      context.extraOutputs.set(crawlQueueOutput, {
        crawlId,
        requestedAt: new Date().toISOString(),
      });
      return { status: 202, jsonBody: { message: "Full crawl queued.", crawlId } };
    },
  });

  app.storageQueue("fullCrawlQueue", {
    queueName: `${dataset.connectionId.toLowerCase()}-crawl-requests`,
    connection: "AzureWebJobsStorage",
    handler: async (message: unknown, context) => {
      const crawlId = getCrawlId(message);
      const state = await loadCrawlStateWithFallback(dataset);
      if (crawlId && state.activeFullCrawlId && crawlId !== state.activeFullCrawlId) {
        context.warn(`Skipping stale crawl message ${crawlId}.`);
        return;
      }
      try {
        await runCrawl(dataset, "full");
      } catch (error: unknown) {
        state.crawlStatus = "error";
        state.lastError = error instanceof Error ? error.message : String(error);
        state.activeFullCrawlId = null;
        await saveCrawlStateAsync(dataset, state);
        throw error;
      }
    },
  });

  app.timer("fullCrawl", {
    schedule: process.env.FULL_CRAWL_CRON || "0 0 2 * * *",
    handler: async (_timer: Timer, context: InvocationContext) => {
      const state = await loadCrawlStateWithFallback(dataset);
      const dayIndex = new Date().getUTCDay();
      if (!state.fullCrawlSchedule.days[dayIndex]) {
        context.log(`Skipping full crawl for ${dataset.connectionId}; schedule disabled for day ${dayIndex}.`);
        return;
      }
      await runCrawl(dataset, "full");
    },
  });

  app.http("incrementalCrawl", {
    methods: ["POST"],
    authLevel: "function",
    handler: async (_request, _context) => ({
      status: 200,
      jsonBody: await runCrawl(dataset, "incremental"),
    }),
  });

  app.timer("scheduledIncrementalCrawl", {
    schedule: process.env.INCREMENTAL_CRAWL_CRON || "0 0 6 * * *",
    handler: async (_timer: Timer, _context: InvocationContext) => {
      await runCrawl(dataset, "incremental");
    },
  });

  app.timer("heartbeat", {
    schedule: process.env.HEARTBEAT_CRON || "0 */15 * * * *",
    handler: async (_timer, context) => {
      try {
        await trySendHeartbeat(dataset);
      } catch (error: unknown) {
        context.warn(error instanceof Error ? error.message : String(error));
      }
    },
  });

  app.http("heartbeatHttp", {
    route: "heartbeat",
    methods: ["POST"],
    authLevel: "function",
    handler: async () => ({
      status: 200,
      jsonBody: { sent: await trySendHeartbeat(dataset) },
    }),
  });

  app.http("health", {
    route: "health",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => {
      const state = await loadCrawlStateWithFallback(dataset);
      return {
        status: state.crawlStatus === "error" ? 503 : 200,
        jsonBody: {
          connectorId: dataset.connectionId,
          connectorName: dataset.connectionName,
          status: state.crawlStatus === "error" ? "degraded" : "healthy",
          graphConfigured: !!(process.env.TENANT_ID && process.env.CLIENT_ID && process.env.CLIENT_SECRET),
          lastFullCrawl: state.lastFullCrawl,
          lastIncrementalCrawl: state.lastIncrementalCrawl,
          sources: state.sources,
          lastError: state.lastError,
        },
      };
    },
  });

  app.http("dashboard", {
    route: "dashboard",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => ({
      status: 200,
      headers: { "Content-Type": "text/html" },
      body: buildDashboardHtml(dataset),
    }),
  });

  app.http("dashboardStatus", {
    route: "dashboard/status",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => {
      const state = await loadCrawlStateWithFallback(dataset);
      const itemsIndexed = state.sources[dataset.key]?.itemCount ?? state.knownItemIds.length;
      return {
        status: 200,
        headers: jsonCorsHeaders(),
        jsonBody: {
          connectorId: dataset.connectionId,
          connectorName: dataset.connectionName,
          crawlStatus: state.crawlStatus,
          lastFullCrawl: state.lastFullCrawl,
          lastIncrementalCrawl: state.lastIncrementalCrawl,
          lastIncrementalReindexed: state.lastIncrementalReindexed,
          itemsIndexed,
          fullCrawlSchedule: state.fullCrawlSchedule,
          incrementalCron: state.incrementalCron,
          graphConfigured: !!(process.env.TENANT_ID && process.env.CLIENT_ID && process.env.CLIENT_SECRET),
          ingestToGraph: process.env.INGEST_TO_GRAPH === "true",
          graphConnection: getGraphConnectionStatus(itemsIndexed),
          lastError: state.lastError,
          sources: Object.entries(state.sources).map(([name, source]) => ({
            name,
            enabled: source.enabled,
            lastSync: source.lastSync,
            itemCount: source.itemCount,
            dataSourceUrl: dataset.dataSourceUrl,
          })),
          state,
        },
      };
    },
  });

  app.http("dashboardSchedule", {
    route: "dashboard/schedule",
    methods: ["PATCH", "OPTIONS"],
    authLevel: "anonymous",
    handler: async (request) =>
      request.method === "OPTIONS" ? corsResponse() : updateDashboardSchedule(dataset, request),
  });

  app.http("dashboardSources", {
    route: "dashboard/sources",
    methods: ["PATCH", "OPTIONS"],
    authLevel: "anonymous",
    handler: async (request) =>
      request.method === "OPTIONS" ? corsResponse() : updateDashboardSources(dataset, request),
  });

  app.http("sampleItems", {
    route: "sample-items",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => {
      const state = await loadCrawlStateWithFallback(dataset);
      if (!state.sources[dataset.key]?.enabled) {
        return {
          status: 200,
          jsonBody: [],
        };
      }
      const records = await fetchRecords(dataset, { maxRecords: 100 });
      return {
        status: 200,
        jsonBody: [...records, ...generateSummaryRecords(dataset, records)].map((record) =>
          transformToExternalItem(dataset, record)
        ),
      };
    },
  });
}

async function provision(
  dataset: DatasetDefinition,
  context: InvocationContext
): Promise<HttpResponseInit> {
  if (process.env.PROVISION_GRAPH_CONNECTIONS !== "true") {
    context.log("Dry-run provision. Set PROVISION_GRAPH_CONNECTIONS=true to call Microsoft Graph.");
    return {
      status: 200,
      jsonBody: {
        dryRun: true,
        connection: getConnectionPayload(dataset),
        schema: createSchema(dataset),
      },
    };
  }

  const schemaStatus = await provisionConnection(dataset);
  return {
    status: 200,
    jsonBody: {
      dryRun: false,
      connectionId: dataset.connectionId,
      schemaStatus,
    },
  };
}

function getCrawlId(message: unknown): string | null {
  if (typeof message === "string") {
    try {
      return getCrawlId(JSON.parse(message));
    } catch {
      return null;
    }
  }
  if (typeof message !== "object" || message === null || !("crawlId" in message)) {
    return null;
  }
  const crawlId = (message as { crawlId?: unknown }).crawlId;
  return typeof crawlId === "string" ? crawlId : null;
}

async function updateDashboardSchedule(
  dataset: DatasetDefinition,
  request: HttpRequest
): Promise<HttpResponseInit> {
  const body = await request.json();
  if (!isRecord(body)) {
    return { status: 400, headers: jsonCorsHeaders(), jsonBody: { error: "Expected a JSON object." } };
  }

  const state = await loadCrawlStateWithFallback(dataset);
  if ("fullCrawlDays" in body) {
    if (!Array.isArray(body.fullCrawlDays) || body.fullCrawlDays.length !== 7) {
      return {
        status: 400,
        headers: jsonCorsHeaders(),
        jsonBody: { error: "fullCrawlDays must be an array of seven booleans." },
      };
    }
    state.fullCrawlSchedule.days = body.fullCrawlDays.map(Boolean);
  }
  if (typeof body.fullCrawlCron === "string" && body.fullCrawlCron.trim()) {
    state.fullCrawlSchedule.cron = body.fullCrawlCron.trim();
  }
  if (typeof body.incrementalCron === "string" && body.incrementalCron.trim()) {
    state.incrementalCron = body.incrementalCron.trim();
  }

  await saveCrawlStateAsync(dataset, state);
  return {
    status: 200,
    headers: jsonCorsHeaders(),
    jsonBody: { message: "Schedule updated", fullCrawlSchedule: state.fullCrawlSchedule },
  };
}

async function updateDashboardSources(
  dataset: DatasetDefinition,
  request: HttpRequest
): Promise<HttpResponseInit> {
  const body = await request.json();
  if (!isRecord(body)) {
    return { status: 400, headers: jsonCorsHeaders(), jsonBody: { error: "Expected a JSON object." } };
  }

  const state = await loadCrawlStateWithFallback(dataset);
  for (const [sourceName, enabled] of Object.entries(body)) {
    if (sourceName === dataset.key && typeof enabled === "boolean") {
      state.sources[sourceName] = {
        ...state.sources[sourceName],
        enabled,
      };
    }
  }

  await saveCrawlStateAsync(dataset, state);
  return {
    status: 200,
    headers: jsonCorsHeaders(),
    jsonBody: { message: "Sources updated", sources: state.sources },
  };
}

function getGraphConnectionStatus(itemsIndexed: number): string {
  const graphConfigured = !!(process.env.TENANT_ID && process.env.CLIENT_ID && process.env.CLIENT_SECRET);
  if (!graphConfigured) return "not configured";
  return itemsIndexed > 0 ? "ready" : "configured";
}

function corsResponse(): HttpResponseInit {
  return {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  };
}

function jsonCorsHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
