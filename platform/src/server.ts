import cors from "cors";
import express from "express";
import helmet from "helmet";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { datasetKeys, datasets } from "@hls-connectors/common";

interface RegistryEntry {
  id: string;
  connectorId: string;
  tenantId: string;
  status: string;
  hostingType?: string;
  endpoints?: Record<string, string>;
  version?: string;
  dataSources?: Array<{ name: string; enabled: boolean; itemCount: number }>;
  lastHeartbeat: string;
}

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const registryFile = path.join(process.cwd(), "data", "registry.json");

app.get("/health", (_req, res) => {
  res.json({ status: "healthy", uptime: process.uptime(), timestamp: new Date().toISOString() });
});

app.post("/api/registry/heartbeat", (req, res) => {
  const configuredSecret = process.env.REGISTRY_SHARED_SECRET;
  if (configuredSecret && req.header("X-Registry-Secret") !== configuredSecret) {
    res.status(401).json({ error: "Invalid registry secret." });
    return;
  }

  const body = req.body as Partial<RegistryEntry>;
  if (!body.connectorId || !body.tenantId) {
    res.status(400).json({ error: "connectorId and tenantId are required." });
    return;
  }

  const entries = readRegistry();
  const existingIndex = entries.findIndex(
    (entry) => entry.connectorId === body.connectorId && entry.tenantId === body.tenantId
  );
  const entry: RegistryEntry = {
    id: existingIndex >= 0 ? entries[existingIndex].id : randomUUID(),
    connectorId: body.connectorId,
    tenantId: body.tenantId,
    status: body.status ?? "online",
    hostingType: body.hostingType,
    endpoints: body.endpoints ?? {},
    version: body.version,
    dataSources: body.dataSources ?? [],
    lastHeartbeat: new Date().toISOString(),
  };
  if (existingIndex >= 0) entries[existingIndex] = entry;
  else entries.push(entry);
  writeRegistry(entries);
  res.status(202).json(entry);
});

app.get("/api/observatory/connectors", (_req, res) => {
  res.json({
    registered: readRegistry(),
    discovered: datasetKeys.map((key) => {
      const dataset = datasets[key];
      return {
        connectorId: dataset.connectionId,
        packageName: dataset.packageName,
        displayName: dataset.displayName,
        sourceOrganization: dataset.sourceOrganization,
      };
    }),
  });
});

app.get("/api/observatory/health", (_req, res) => {
  const entries = readRegistry();
  res.json({
    totalRegistered: entries.length,
    online: entries.filter((entry) => entry.status === "online").length,
    degraded: entries.filter((entry) => entry.status !== "online").length,
  });
});

app.get("/api/internal/connectors", (_req, res) => {
  res.json(Object.values(datasets));
});

app.get("/api/internal/connectors/:id/schema", (req, res) => {
  const dataset = Object.values(datasets).find(
    (candidate) => candidate.connectionId === req.params.id || candidate.key === req.params.id
  );
  if (!dataset) {
    res.status(404).json({ error: "Connector not found." });
    return;
  }
  res.json({ baseType: "microsoft.graph.externalItem", properties: dataset.schemaProperties });
});

app.get("/api/tenants", (_req, res) => {
  res.json([{ id: "internal", name: "Internal", status: "active", plan: "development" }]);
});

app.post("/api/tenants", (req, res) => {
  res.status(201).json({
    id: req.body?.id ?? randomUUID(),
    name: req.body?.name ?? "New tenant",
    status: "active",
    plan: req.body?.plan ?? "development",
  });
});

app.get("/", (_req, res) => {
  res.type("html").send(`<!doctype html><html><body><h1>HLS Connector Platform</h1><p><a href="/api/observatory/connectors">Observatory connectors</a></p></body></html>`);
});

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(`HLS connector platform listening on http://localhost:${port}`);
});

function readRegistry(): RegistryEntry[] {
  try {
    return JSON.parse(readFileSync(registryFile, "utf8")) as RegistryEntry[];
  } catch {
    return [];
  }
}

function writeRegistry(entries: RegistryEntry[]): void {
  mkdirSync(path.dirname(registryFile), { recursive: true });
  writeFileSync(registryFile, JSON.stringify(entries, null, 2), "utf8");
}
