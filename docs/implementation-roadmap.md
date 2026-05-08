# Prioritized implementation roadmap

## Implementation strategy

Build one reference connector first, then reuse its source adapter, schema,
content builder, ACL, telemetry, and validation patterns for the remaining
datasets. PubMed is the recommended reference connector because it has stable
identifiers, strong metadata, well-known APIs, and clear biomedical search
scenarios.

## Phase 1: Reference connector

### PubMed

Deliver:

- Connection description and schema.
- E-utilities adapter for PMID discovery and metadata hydration.
- PubMed item builder with title, abstract, authors, journal, MeSH terms, DOI,
  and publication dates.
- Incremental date-window crawl.
- Validation query set.
- Operational runbook.

Exit criteria:

- Users can find articles by PMID, DOI, topic, MeSH term, author, journal, and
  publication year.
- Results cite PubMed URLs.
- Incremental crawl is checkpointed and repeatable.

## Phase 2: Simple high-value public data connectors

### ClinicalTrials.gov

Reuse the PubMed reference pattern with ClinicalTrials.gov API v2.

Deliver:

- Study schema and content builder.
- NCT ID lookup and study search ingestion.
- Status/phase/location/condition filters.
- Trial registry disclaimer.

### NPI / NPPES

Use bulk files for corpus loading and API calls for validation.

Deliver:

- Provider schema and address/taxonomy normalization.
- Bulk file downloader/parser.
- Weekly/monthly update process.
- Provider lookup validation queries.

### ICD-10

Use annual release files.

Deliver:

- Code schema with release year/version fields.
- Hierarchy and parent/child enrichment.
- Current and historical code lookup.
- Annual release update runbook.

## Phase 3: Additional metadata connector

### bioRxiv

Deliver:

- Preprint schema with version-aware item IDs.
- Daily date-window metadata crawl.
- Preprint disclaimer in content and result metadata.
- Latest-version summary behavior.

## Phase 4: Broad and heterogeneous source

### CMS public datasets

Start narrow and expand iteratively.

Deliver:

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
- Validation query set.
- Known limitations and dataset disclaimer.
- Monitoring and support runbook.

## Cross-dataset milestones

1. Establish shared schema conventions and base properties.
2. Implement reusable ingestion framework.
3. Implement PubMed reference connector.
4. Generalize framework after PubMed validation.
5. Add ClinicalTrials.gov, NPI, and ICD-10.
6. Add bioRxiv.
7. Add CMS catalog and first CMS vertical.
8. Add ChEMBL denormalized entities.
9. Review all connectors with HLS subject matter experts.
10. Prepare production consent and rollout packages.

## Prototype connector template

For each dataset, create a connector package with this structure:

```text
connector-{dataset}/
  source-profile.md
  schema.md
  connection-description.md
  ingestion-plan.md
  validation-queries.md
  runbook.md
```

If code is added later, mirror the same conceptual layout:

```text
src/
  adapters/
  normalizers/
  item-builders/
  crawlers/
  graph/
  telemetry/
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
- Validation queries pass.
- Monitoring and runbooks are available.
- Dataset-specific caveats are visible to users.
