# Common connector architecture

All dataset connectors should share the same foundation so ingestion,
observability, security, and schema design are consistent across the portfolio.

## Logical architecture

```text
Public source
  -> source adapter
  -> raw landing/checkpoint store
  -> normalization and enrichment
  -> schema-specific item builder
  -> Microsoft Graph external connection
  -> Microsoft 365 semantic index
  -> Copilot, Microsoft Search, and Context IQ
```

## Shared connector components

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

Use a shared base schema plus dataset-specific fields.

| Field | Purpose | Suggested Graph attributes |
|---|---|---|
| `datasetName` | Dataset/source name | queryable, retrievable, refinable |
| `sourceSystem` | Owning source system | queryable, retrievable, refinable |
| `sourceUrl` | Canonical source URL | retrievable; semantic label `url` |
| `recordId` | Source record identifier | queryable, retrievable, exact match |
| `title` | Display title | searchable, queryable, retrievable; semantic label `title` |
| `summary` | Short description or abstract | searchable, retrievable |
| `lastUpdatedDateTime` | Source update timestamp | queryable, retrievable, refinable; semantic label `lastModifiedDateTime` |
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

### 6. Security and permissions

- Use application permissions for unattended ingestion.
- Use `ExternalConnection.ReadWrite.OwnedBy` and
  `ExternalItem.ReadWrite.OwnedBy` where possible.
- Store secrets in managed secret storage such as Azure Key Vault.
- Public datasets can use broad tenant ACLs only after tenant approval.
- If tenant policy requires restricted access, map connectors to Entra groups
  by dataset or audience.
- Never index credentials, private notes, or unsupported restricted fields.

### 7. Citation and source-link handling

Every item must include:

- Canonical source URL.
- Source name and owner.
- Source record ID.
- Last updated or release/version date.
- Disclaimer where needed.

When records are chunked, each chunk should deep-link to the same canonical
source and include parent record metadata.

### 8. Monitoring and failure recovery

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
7. ACL strategy.
8. Full crawl.
9. Incremental crawl.
10. Delete/reconciliation logic.
11. Telemetry and health dashboard.
12. Validation query set.
13. Release checklist.

