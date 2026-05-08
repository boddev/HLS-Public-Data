# Hosting platform, deployment, and evaluation plan

This plan adapts the `NGO_Connectors` hosting approach for HLS public data
connectors. The goal is to make each dataset connector independently deployable
while giving operators one shared control plane for monitoring, provisioning,
schema governance, uploads, and support.

## Connector runtime standard

Each `hls-{dataset}` connector should use:

- Node.js 20 and TypeScript.
- Azure Functions v4 as the runtime.
- Azure Functions or Azure Container Apps as deployment targets.
- `@azure/identity` for application authentication.
- `@microsoft/microsoft-graph-client` for Graph external connection calls.
- A Dockerfile for containerized deployment.
- `host.json` configured for long-running crawl workers.
- `deploy.ps1` as the connector-level deployment wrapper.

Each connector should expose the same operational contract:

| Route or trigger | Purpose |
|---|---|
| `POST /api/provision` | Create or reuse the external connection, register schema, and poll until schema registration completes. |
| `POST /api/onDemandCrawl` | Queue a full crawl and return `202 Accepted`. |
| Timer `fullCrawl` | Scheduled full re-ingestion based on source cadence. |
| Timer or HTTP `incrementalCrawl` | Changed-record ingestion using source update dates, release versions, checksums, or cursors. |
| `GET /api/health` | Runtime, configuration, Graph reachability, and crawl-state health. |
| `GET /api/dashboard` | Per-connector dashboard for source counts, schedules, crawl actions, and source enablement. |
| Timer or HTTP `heartbeat` | Self-register with the platform registry. |

Long-running crawls should be queue-backed. HTTP-triggered crawl requests should
mark crawl state, enqueue a crawl ID, and return immediately. Queue workers
should ignore stale messages when their crawl ID no longer matches current state.

## Shared platform

The `platform/` project should be an Express + TypeScript API similar to the
reference implementation. It should provide:

- Tenant lifecycle: create, update, deactivate, offboard, and plan/quota
  metadata.
- Connector registry: heartbeat-based self-registration plus local filesystem
  discovery for development.
- Connector operations: list connectors, trigger crawls, run health checks, and
  validate ACL configuration.
- Schema workflow: draft, validate, promote, and list schema versions.
- Upload pipeline: accept CSV, JSON, and JSONL; stage files; validate rows; and
  trigger ingestion for sources that require manual exports.
- Observatory: cross-connector dashboard, health summaries, alert escalation,
  and audit log.
- Storage abstraction: Cosmos DB in production and local JSON fallback for
  development.
- Secret abstraction: Azure Key Vault in production and local development
  fallback.

Platform APIs should be protected by Entra ID in production, with role-based
access for platform administrators, partner administrators, tenant
administrators, operators, and viewers. Local auth bypass is acceptable only for
development.

## Deployment automation

Use a root `setup/` directory with PowerShell scripts that mirror the reference
repo:

| Script | Purpose |
|---|---|
| `deploy-platform.ps1` | Build and deploy the platform container/API. |
| `deploy-connector.ps1` | Deploy one connector package to Azure Functions or Container Apps. |
| `deploy-connectors.ps1` | Deploy all HLS connectors, optionally provision Graph connections and trigger initial crawls. |
| `build-agent-packages.ps1` | Build Teams/M365 app packages from connector `declarativeAgent.json` files. |
| `deploy-agent-packages.ps1` | Upload built agent packages to the tenant app catalog. |

Deployment should support a plan-only mode, an `.env` file, existing-resource
reuse, and separate values for the Azure deployment tenant/subscription and the
Microsoft 365 tenant used by the Graph connector runtime.

## Data mirroring and evaluation

Before production ingestion, keep an offline validation workflow:

1. Mirror source API responses or bulk files to `data/{connector}/{source}/`.
2. Flatten API envelopes into row-oriented JSON or CSV for review.
3. Generate connector-specific evaluation sets from the mirrored data.
4. Review generated questions, expected answers, citations, and assertions with
   HLS subject matter experts.
5. Use the same eval sets as regression checks after schema, prompt, content, or
   source-adapter changes.

Sources that require API keys or manual exports should leave clear `NOTE.txt`
instructions in the local mirror rather than failing the entire download run.

## Declarative agents

Each connector should ship with a `declarativeAgent.json` that:

- Names the dataset-specific analyst experience.
- Describes source coverage, caveats, and expected user scenarios.
- Points to the connector as a knowledge source.
- Instructs Copilot to cite `itemUrl` and respect dataset disclaimers.
- Tells Copilot to prefer pre-computed summary items for aggregate questions.

Agent package IDs should be deterministic from connector identity so repeated
deployments update existing apps instead of creating duplicates.
