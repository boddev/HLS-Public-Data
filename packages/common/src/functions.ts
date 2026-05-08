import { app, HttpRequest, HttpResponseInit, InvocationContext, Timer, output } from "@azure/functions";
import { getConnectionPayload } from "./connection.js";
import { fetchRecords, generateSummaryRecords } from "./dataSource.js";
import { provisionConnection } from "./graphService.js";
import { runCrawl } from "./ingestion.js";
import { trySendHeartbeat } from "./platformClient.js";
import { createSchema } from "./schema.js";
import { loadCrawlState, saveCrawlState } from "./state.js";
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
      const state = loadCrawlState(dataset);
      const force = request.query.get("force") === "true";
      if (state.crawlStatus === "running" && !force) {
        return { status: 202, jsonBody: { message: "Full crawl is already running." } };
      }

      const crawlId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      state.crawlStatus = "running";
      state.activeFullCrawlId = crawlId;
      saveCrawlState(dataset, state);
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
      const state = loadCrawlState(dataset);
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
        saveCrawlState(dataset, state);
        throw error;
      }
    },
  });

  app.timer("fullCrawl", {
    schedule: process.env.FULL_CRAWL_CRON || "0 0 2 * * 0",
    handler: async (_timer: Timer, _context: InvocationContext) => {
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
      const state = loadCrawlState(dataset);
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
      body: dashboardHtml(dataset),
    }),
  });

  app.http("dashboardStatus", {
    route: "dashboard/status",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => ({
      status: 200,
      jsonBody: {
        connectorId: dataset.connectionId,
        connectorName: dataset.connectionName,
        state: loadCrawlState(dataset),
      },
    }),
  });

  app.http("sampleItems", {
    route: "sample-items",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => {
      const records = await fetchRecords(dataset);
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

function dashboardHtml(dataset: DatasetDefinition): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${dataset.connectionName}</title></head>
<body>
  <h1>${dataset.connectionName}</h1>
  <p>${dataset.description}</p>
  <ul>
    <li>Connection ID: <code>${dataset.connectionId}</code></li>
    <li>Source: ${dataset.sourceOrganization}</li>
    <li><a href="/api/dashboard/status">Status JSON</a></li>
    <li><a href="/api/sample-items">Sample external items</a></li>
  </ul>
</body>
</html>`;
}
