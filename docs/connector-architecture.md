# Common connector architecture

All dataset connectors should share the same foundation so ingestion,
observability, security, and schema design are consistent across the portfolio.

## Logical architecture

```text
Public source
  -> dataset connector package (Node 20 + TypeScript Azure Functions)
     -> source adapter
     -> raw landing/checkpoint store
     -> normalization and enrichment
     -> schema-specific item builder
     -> summary item builder
     -> Graph ingestion service
  -> Microsoft Graph external connection
  -> Microsoft 365 semantic index
  -> Copilot, Microsoft Search, and Context IQ

Dataset connector package
  -> health/dashboard/heartbeat endpoints
  -> hosting platform registry and observability
  -> declarative agent package
```

Each dataset should have its own connector directory and its own Graph external
connection. The connector packages should be independently deployable but use the
same runtime, endpoint contract, deployment scripts, telemetry shape, and
platform heartbeat behavior.

## Shared connector components

### 0. Package and runtime shape

Follow the implementation shape used by `NGO_Connectors`:

```text
hls-{dataset}/
  declarativeAgent.json
  deploy.ps1
  Dockerfile
  host.json
  package.json
  README.md
  tsconfig.json
  public/
    dashboard.html
  src/
    config/
      connection.ts
      schema.ts
    dataSources/
    functions/
      provision.ts
      fullCrawl.ts
      incrementalCrawl.ts
      health.ts
      dashboard.ts
      heartbeat.ts
    services/
      graphService.ts
      ingestion.ts
      platformClient.ts
    state/
    summaries/
    transform/
```

Use Node.js 20, TypeScript, `@azure/functions`, `@azure/identity`, and
`@microsoft/microsoft-graph-client`. Keep source-specific logic isolated in
`dataSources/` and `transform/`; keep Graph, batching, retry, and platform
reporting reusable across connectors.

### 1. Data acquisition layer

- Encapsulate source-specific APIs, bulk downloads, pagination, retry, and
  throttling.
- Prefer bulk files for initial loads when available.
- Use APIs for deltas, targeted lookups, and freshness checks.
- Store source response metadata needed for replay and diagnostics.

### 2. Normalization and enrichment pipeline

- Convert source records into a consistent connector document model.
- Normalize identifiers, dates, URLs, category names, and multi-value fields.
- Add source attribution and dataset disclaimers.
- Resolve related labels, such as NPI taxonomy descriptions or ICD hierarchy.
- Preserve source-specific IDs so users can verify results externally.

### 3. Search and index schema

Use a shared base schema plus dataset-specific fields. Align property names with
the reference implementation so dashboards, declarative agents, evaluation, and
cross-connector tooling can reason over every dataset consistently.

| Field | Purpose | Suggested Graph attributes |
|---|---|---|
| `datasetName` | Dataset/source name | queryable, retrievable, refinable |
| `sourceOrganization` | Owning source organization or agency | queryable, retrievable, refinable |
| `itemUrl` | Canonical item URL opened by users | retrievable; semantic label `url` |
| `dataSourceUrl` | Dataset landing page, methodology, or API URL | retrievable |
| `recordId` | Source record identifier | queryable, retrievable, exact match |
| `title` | Display title | searchable, queryable, retrievable; semantic label `title` |
| `summary` | Short description or abstract | searchable, retrievable |
| `lastModified` | Source update timestamp or release date | queryable, retrievable, refinable; semantic label `lastModifiedDateTime` |
| `recordType` | Detail, summary, chunk, catalog, or dataset-specific type | queryable, retrievable, refinable |
| `tags` | Shared categories and aliases | queryable, retrievable, refinable |
| `sourceTaxonomy` | Dataset-specific categories | queryable, retrievable, refinable |
| `externalReferences` | Related IDs/links | retrievable |
| `disclaimer` | Dataset-specific caveat | retrievable |
| `iconUrl` | Dataset icon | retrievable; semantic label `iconUrl` |

### 4. Content construction

- Put concise, information-dense text in the external item `content` property.
- Lead with the title, source, record ID, last updated date, and disclaimer.
- Use labeled sections for fields that users naturally search for.
- Repeat key context in content when it helps Copilot reason over the item.
- Use plain text for short factual rows and HTML only when structured content
  benefits from headings, lists, or tables.

### 5. Incremental refresh

Each connector should support:

- Initial full crawl.
- Incremental crawl using source update timestamps, release versions, page
  tokens, or file checksums.
- Periodic reconciliation crawl to detect deletes or source corrections.
- Checkpointing by dataset, source partition, and crawl run.
- Deterministic deletes for records removed from the source or no longer in
  the selected scope.
- Queue-backed full crawl execution when a crawl may exceed HTTP trigger
  duration. HTTP-triggered crawl requests should return `202 Accepted` and let
  the queue worker perform ingestion.

### 6. Security and permissions

- Use application permissions for unattended ingestion.
- Use `ExternalConnection.ReadWrite.OwnedBy` and
  `ExternalItem.ReadWrite.OwnedBy` where possible.
- Store secrets in managed secret storage such as Azure Key Vault.
- Public datasets can use broad tenant ACLs only after tenant approval.
- If tenant policy requires restricted access, map connectors to Entra groups
  by dataset or audience.
- Never index credentials, private notes, or unsupported restricted fields.

### 7. Connector HTTP/function contract

Every connector should expose the same operational surface:

| Endpoint | Purpose |
|---|---|
| `POST /api/provision` | Create or reuse the Graph connection, register schema, and poll schema completion. |
| `POST /api/onDemandCrawl` | Queue a full crawl and return immediately with `202 Accepted`. |
| Timer `fullCrawl` | Scheduled full re-ingestion using source-specific cadence. |
| Timer or HTTP `incrementalCrawl` | Detect and ingest changed records only. |
| `GET /api/health` | Return runtime, configuration, Graph reachability, and last-crawl status. |
| `GET /api/dashboard` and `/api/dashboard/status` | Serve per-connector operational dashboard and JSON status. |
| Timer or HTTP `heartbeat` | Self-register with the hosting platform registry. |

The platform-facing heartbeat should include connector ID, tenant ID, hosting
type, endpoint URLs, version, source enablement, and source item counts.

### 8. Hosting platform integration

The shared platform should provide the control plane rather than duplicating
operator workflows in every connector:

- Tenant lifecycle, plan/quota metadata, and offboarding.
- Connector registry populated by heartbeat plus filesystem discovery for local
  development.
- Schema draft, validation, versioning, and promotion workflow.
- Upload/stage/validate/ingest pipeline for CSV, JSON, and JSONL data when a
  source requires manual files.
- Observatory dashboards, three-layer health checks, alert escalation, and audit
  log.
- Secrets through Azure Key Vault in production with local JSON fallback for
  development.

### 9. Citation and source-link handling

Every item must include:

- Canonical source URL.
- Source name and owner.
- Source record ID.
- Last updated or release/version date.
- Disclaimer where needed.

When records are chunked, each chunk should deep-link to the same canonical
source and include parent record metadata.

### 10. Monitoring and failure recovery

Track at least:

- Crawl start/end time, source partition, and checkpoint.
- Records discovered, created, updated, skipped, deleted, and failed.
- Source API/download errors and Graph ingestion errors.
- Retry counts, throttle responses, and backoff behavior.
- Payload-size violations and malformed source records.
- Broken canonical URLs.

## Common quality checks

| Check | Purpose |
|---|---|
| Freshness | Detect stale source data, missed deltas, and old checkpoints |
| Duplicate record IDs | Prevent item overwrite or duplicate result clusters |
| Malformed records | Quarantine bad rows instead of failing the full crawl |
| Broken source links | Preserve trustworthy citations |
| Payload size | Keep each external item below Graph item limits |
| Required fields | Ensure title, source URL, record ID, content, ACL, and semantic labels exist |
| Schema drift | Detect new/removed source fields before they break ingestion |
| Sample query relevance | Verify that representative user questions return expected items |

## Reusable connector template

Each new connector should be implemented from the same template:

1. Source profile and terms review.
2. Connection description and admin consent notes.
3. Schema definition.
4. Source adapter.
5. Normalizer.
6. Item/content builder.
7. Summary item builder for aggregate questions.
8. ACL strategy.
9. Provision function.
10. Queue-backed full crawl.
11. Incremental crawl.
12. Delete/reconciliation logic.
13. Health, dashboard, and heartbeat functions.
14. Declarative agent definition.
15. Deployment wrapper and platform registration settings.
16. Validation query set and generated eval set.
17. Monitoring runbook and release checklist.
