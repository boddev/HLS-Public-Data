# Prioritized implementation roadmap

## Implementation strategy

Build the shared connector/platform skeleton first, then build one reference
connector and reuse its source adapter, schema, content builder, ACL, telemetry,
dashboard, deployment, and validation patterns for the remaining datasets.
PubMed is the recommended reference connector because it has stable identifiers,
strong metadata, well-known APIs, and clear biomedical search scenarios.

The implementation should mirror the proven `NGO_Connectors` approach:

- One independently deployable directory per dataset.
- Node.js 20 + TypeScript Azure Functions connector runtime.
- Azure Functions or Azure Container Apps deployment target.
- One Microsoft Graph external connection per dataset.
- Queue-backed long-running full crawl, incremental crawl, health, dashboard,
  and heartbeat functions.
- Declarative agent package per connector.
- Express-based hosting platform for registry, observability, uploads, schema
  governance, tenant lifecycle, alerts, audit, and secrets.
- PowerShell deployment automation for platform, connectors, and agent packages.
- Offline source-data mirroring and eval-set generation.

## Phase 0: Shared platform and connector skeleton

Deliver:

- Root `setup/` deployment scripts for platform, one connector, all connectors,
  and agent packages.
- `platform/` Express API with tenant lifecycle, connector registry, schema
  workflow, upload pipeline, observatory, alerts, audit, and secrets.
- Reusable connector template with `src/config`, `src/dataSources`,
  `src/functions`, `src/services`, `src/state`, `src/summaries`, and
  `src/transform`.
- Shared Graph service for connection creation, schema registration polling,
  item upsert/delete, retry, and concurrency control.
- Shared platform heartbeat client and dashboard status shape.
- Root data tooling for source mirroring, flattening, and evaluation set
  generation.

Exit criteria:

- A generated connector package can build locally with `npm run build`.
- The platform runs locally with local JSON fallbacks for storage and secrets.
- A connector can self-register with the platform by heartbeat.
- The deployment scripts can run in plan mode without making Azure changes.

## Phase 1: Reference connector

### PubMed

Deliver:

- `hls-pubmed/` package using the shared connector template.
- Connection description and schema.
- E-utilities adapter for PMID discovery and metadata hydration.
- PubMed item builder with title, abstract, authors, journal, MeSH terms, DOI,
  and publication dates.
- Queue-backed full crawl and incremental date-window crawl.
- Health, dashboard, and platform heartbeat functions.
- Declarative agent definition and package.
- Validation query set.
- Offline data download and eval-set generation path.
- Operational runbook.

Exit criteria:

- Users can find articles by PMID, DOI, topic, MeSH term, author, journal, and
  publication year.
- Results cite PubMed URLs.
- Incremental crawl is checkpointed and repeatable.
- The connector appears in the platform observatory with current source counts,
  health status, and crawl status.

## Phase 2: Simple high-value public data connectors

### ClinicalTrials.gov

Reuse the PubMed reference pattern with ClinicalTrials.gov API v2.

Deliver:

- `hls-clinicaltrials/` package using the same runtime and endpoint contract.
- Study schema and content builder.
- NCT ID lookup and study search ingestion.
- Status/phase/location/condition filters.
- Trial registry disclaimer.

### NPI / NPPES

Use bulk files for corpus loading and API calls for validation.

Deliver:

- `hls-npi/` package using the same runtime and endpoint contract.
- Provider schema and address/taxonomy normalization.
- Bulk file downloader/parser.
- Weekly/monthly update process.
- Provider lookup validation queries.

### ICD-10

Use annual release files.

Deliver:

- `hls-icd10/` package using the same runtime and endpoint contract.
- Code schema with release year/version fields.
- Hierarchy and parent/child enrichment.
- Current and historical code lookup.
- Annual release update runbook.

## Phase 3: Additional metadata connector

### bioRxiv

Deliver:

- `hls-biorxiv/` package using the same runtime and endpoint contract.
- Preprint schema with version-aware item IDs.
- Daily date-window metadata crawl.
- Preprint disclaimer in content and result metadata.
- Latest-version summary behavior.

## Phase 4: Broad and heterogeneous source

### CMS public datasets

Start narrow and expand iteratively.

Deliver:

- `hls-cms/` package using the same runtime and endpoint contract.
- CMS catalog connector.
- One focused vertical, such as provider quality or cost transparency.
- Dataset-specific adapters for selected tables.
- Methodology links and reporting-period handling.
- Summary items for common aggregate questions.

Expansion approach:

1. Add a dataset only after source terms, update frequency, and data dictionary
   are documented.
2. Add table-specific normalizers rather than one generic row dump.
3. Use summary items for measures users commonly aggregate.

## Phase 5: Complex relational scientific source

### ChEMBL

Deliver:

- `hls-chembl/` package using the same runtime and endpoint contract.
- ChEMBL release download pipeline.
- Denormalized molecule, target, assay, and activity-summary item types.
- Entity-specific schemas and source links.
- Release-version-aware refresh strategy.

Key design decision:

- Avoid indexing every low-level relational row as a standalone result unless
  there is a clear search scenario. Prefer denormalized research objects and
  summary items that Copilot can explain.

## Reusable work products

Each completed connector should produce:

- Source profile and terms note.
- Connection description.
- Schema JSON/design document.
- Item content template.
- Source adapter.
- Full crawl and incremental crawl logic.
- Checkpoint and reconciliation strategy.
- Health, dashboard, and heartbeat endpoints.
- Declarative agent definition and package.
- Platform registration and operational metadata.
- Offline source mirror and eval artifacts.
- Validation query set.
- Known limitations and dataset disclaimer.
- Monitoring and support runbook.

## Cross-dataset milestones

1. Establish shared schema conventions and base properties.
2. Implement platform and deployment skeleton.
3. Implement reusable ingestion framework.
4. Implement PubMed reference connector.
5. Generalize framework after PubMed validation.
6. Add ClinicalTrials.gov, NPI, and ICD-10.
7. Add bioRxiv.
8. Add CMS catalog and first CMS vertical.
9. Add ChEMBL denormalized entities.
10. Generate eval sets and review with HLS subject matter experts.
11. Prepare production consent and rollout packages.

## Prototype connector template

For each dataset, create a connector package with this structure:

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
  tests/
    fixtures/
    validation/
```

## Definition of done

A connector is ready for pilot when:

- Source terms and update cadence are documented.
- Schema is reviewed before registration.
- Full and incremental crawls are implemented.
- Source citations are present on every item.
- ACL strategy is approved.
- The connector can provision its Graph connection and poll schema completion.
- Dashboard, health, and heartbeat endpoints work.
- The connector registers with the hosting platform.
- Validation queries pass.
- Generated eval set has been reviewed.
- Monitoring and runbooks are available.
- Dataset-specific caveats are visible to users.
