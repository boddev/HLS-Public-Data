# Security, compliance, governance, and validation

These datasets are publicly available, but connector implementation still needs
security and governance controls because indexed data becomes available inside a
tenant-wide Microsoft 365 experience.

## Governance principles

- Validate each source's current terms of use before ingestion.
- Preserve attribution and canonical source links.
- Do not represent connector answers as medical advice, diagnosis, treatment
  recommendations, reimbursement advice, or regulatory determinations.
- Add dataset-specific caveats to item content and connector documentation.
- Keep tenant administrators in control of which users can access each
  connector.
- Use summary items for aggregate questions and clearly label their scope.

## Dataset disclaimers

| Dataset | Required caveat |
|---|---|
| ClinicalTrials.gov | Trial records are registry information and may be incomplete or changed by sponsors/investigators; not medical advice. |
| CMS | Public CMS data may be aggregated, lagged, methodology-dependent, and dataset-specific; users must consult methodology files. |
| PubMed | PubMed metadata/abstracts do not necessarily include full text and are not clinical recommendations. |
| NPI / NPPES | NPI records are provider registry data and may not represent current credentialing, network participation, or quality. |
| ICD-10 | Codes are reference classifications; coding decisions require current official guidelines and qualified review. |
| bioRxiv | Preprints are preliminary reports that have not necessarily been peer reviewed. |
| ChEMBL | Bioactivity and chemical data are research data; interpretation requires scientific validation. |

## Access control model

Default recommended model:

- Use broad read ACLs only after tenant approval because the source datasets are
  public.
- If the tenant wants staged rollout, assign connector items to an Entra group
  such as `HLS Public Data Connector Users`.
- Use separate connections per dataset when administrators need independent
  enablement, monitoring, or ACL policy.
- Avoid per-user ACL expansion; use groups or everyone-style ACLs.

## App and infrastructure security

- Use daemon application permissions, not delegated user permissions.
- Request only connector-owned Graph scopes:
  - `ExternalConnection.ReadWrite.OwnedBy`
  - `ExternalItem.ReadWrite.OwnedBy`
- Store application secrets in managed secret storage, preferably Azure Key
  Vault for production.
- Prefer Managed Identity for Azure-hosted platform services and crawlers where
  supported.
- Keep Azure deployment tenant/subscription settings separate from the Microsoft
  365 tenant used by Graph connector runtime authentication.
- Use read-only source access and separate integration identities where source
  authentication is ever required.
- Log source and Graph errors without logging secrets, tokens, or sensitive
  headers.
- Protect production platform APIs with Entra ID, role-based access control,
  tenant scoping, and audit logging. Auth bypass is acceptable only for local
  development.
- Protect platform registry heartbeats with a shared secret or stronger
  service-to-service authentication so arbitrary callers cannot register fake
  connectors.
- Do not expose admin crawl/provision endpoints anonymously in production; use
  function keys, platform-mediated calls, private networking, or Entra
  authorization according to the deployment target.

## Platform governance model

The hosting platform should centralize privileged operations so each connector
does not need its own custom operator workflow:

- Tenant lifecycle and offboarding decisions are recorded in the platform.
- Schema drafts are validated and promoted before registration or reingestion.
- Uploads are staged, validated, audited, and explicitly ingested.
- Connector health, source counts, crawl status, and alerts are visible in the
  observatory.
- All mutating platform actions are written to an audit log with actor, tenant,
  resource, action, and timestamp.

## Validation checklist

### Schema validation

- `title`, `url`, and `iconUrl` semantic labels are set.
- Label properties are retrievable.
- No property in these planned schemas is assigned both searchable and
  refinable; document and test any future dataset-specific exception before use.
- Exact-match properties are not searchable.
- Collection properties use correct Graph collection metadata at ingestion.
- Required base properties exist for every item.

### Ingestion validation

- Initial full crawl completes.
- Incremental crawl updates changed records only.
- Deleted or out-of-scope records are removed or tombstoned.
- Retry/backoff handles source and Graph throttling.
- Checkpoint restart resumes without duplicating items.
- Payloads remain below size limits.
- Malformed records are quarantined with diagnostics.

### Result quality validation

For each connector, test:

- Identifier lookup.
- Keyword search.
- Category/taxonomy search.
- Date or release-year filtering.
- Source URL resolution.
- Dataset disclaimer visibility.
- Representative domain questions.
- Summary item behavior for aggregate questions.

### Source-link validation

- Every result opens the authoritative source page.
- Links are stable across releases where possible.
- Chunked items preserve the parent `itemUrl`.
- Broken links are detected during crawl and flagged.

## Dataset-specific validation queries

| Dataset | Validation examples |
|---|---|
| ClinicalTrials.gov | Search by NCT ID; recruiting status; phase; condition; location; sponsor. |
| CMS | Search by dataset title; measure name; provider/facility identifier; reporting period; geography. |
| PubMed | Search by PMID; DOI; MeSH term; author; journal; publication year. |
| NPI / NPPES | Search by NPI; provider name; organization name; taxonomy; city/state. |
| ICD-10 | Search by code; long description; chapter; parent category; release year. |
| bioRxiv | Search by DOI; author; category; posted date; version; title keyword. |
| ChEMBL | Search by ChEMBL ID; molecule synonym; target; assay; activity type; InChIKey. |

## Production readiness checklist

- Connection descriptions explain what data is included and when Copilot should
  use the connector.
- Admin consent package is prepared with permissions, architecture, and support
  contacts.
- Inline search result behavior is configured in Microsoft 365 Admin Center.
- Monitoring is wired to operational alerts.
- Connector heartbeat is registered in the hosting platform.
- Platform dashboard and per-connector dashboard show consistent item counts,
  source enablement, crawl status, and last sync timestamps.
- Crawl frequency matches source update cadence and usage limits.
- Runbooks exist for failed crawls, throttling, schema changes, and source
  format changes.
- Dataset owners and subject matter experts have reviewed result quality.
