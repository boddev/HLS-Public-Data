# Dataset inventory and source analysis

This inventory summarizes what each source contains and what is needed before
building a Microsoft 365 Copilot Connector. Each connector should preserve
source attribution, canonical URLs, source record identifiers, source update
timestamps, and dataset-specific disclaimers.

## Common discovery checklist

For every dataset:

- Confirm the authoritative source owner and public-use terms.
- Validate API or bulk-download endpoints before implementation.
- Identify update cadence and incremental sync fields.
- Record rate limits, pagination behavior, and bulk-download recommendations.
- Decide whether indexed data is public to all tenant users or restricted by
  tenant/group policy.
- Validate that content can be indexed without creating PHI, medical advice, or
  unsupported clinical decision-making scenarios.
- Create representative user stories and query examples before schema design.

## Reference alignment

The connector plans follow these practices from the referenced guidance:

- Use application permissions and `.OwnedBy` Graph scopes for daemon ingestion.
- Register a flat schema before ingesting items.
- Apply semantic labels for `title`, `url`, and `iconUrl` at minimum.
- Put narrative text in `content`; keep identifiers, dates, categories, and
  filters as structured properties.
- Keep item payloads below the 4 MB limit and chunk only when necessary.
- Use deterministic item IDs and source links for traceability.
- Add ACLs to every item, using public/everyone-style ACLs only when tenant
  policy permits broad access.
- Use retry, backoff, checkpointing, and incremental crawl patterns.
- Ingest pre-computed summary items for aggregate questions rather than relying
  on Copilot to count or sum search results.

The implementation should also follow the `NGO_Connectors` repository pattern:

- One connector package and one Graph external connection per dataset.
- Shared Node.js 20 + TypeScript Azure Functions runtime.
- Shared `provision`, full crawl, incremental crawl, health, dashboard, and
  heartbeat functions.
- Shared hosting platform for connector registry, schema governance, uploads,
  observability, alerts, audit, and secrets.
- Declarative agent package per dataset.
- Offline source mirroring and eval-set generation before production rollout.

## Dataset summary

| Dataset | Source owner | Primary access | Auth | Typical formats | Update cadence | Rate-limit considerations | Connector priority |
|---|---|---|---|---|---|---|---|
| ClinicalTrials.gov | U.S. National Library of Medicine / NIH | ClinicalTrials.gov API v2 | None for public API | JSON; tabular exports | Daily on weekdays | No prominent public hard limit; use pagination and avoid excessive concurrency | 2 |
| CMS public datasets | Centers for Medicare & Medicaid Services | data.cms.gov APIs and downloads | Usually none for public datasets | JSON, CSV, dataset-specific files | Dataset-specific: weekly, monthly, quarterly, or annual | Paginated APIs; check dataset-specific limits and avoid bulk API abuse | 6 |
| PubMed | NCBI / NLM / NIH | Entrez E-utilities | None; optional API key | XML, JSON | Continuously updated API; bulk baselines/updates available separately | 3 req/sec without key; 10 req/sec with key | 1 |
| NPI / NPPES | CMS | NPI Registry API and downloadable files | None for public access | JSON/XML API; ZIP CSV bulk files | API near current; downloadable files weekly/monthly depending file type | Prefer bulk files for full corpus; respect API usage limits | 3 |
| ICD-10 | CDC/NCHS and CMS | Annual release files and supporting tables | None for public files | TXT, XML, XLSX, PDF/RTF depending release | Annual fiscal-year releases, generally effective October 1 | Bulk file download; no high-frequency API dependency | 4 |
| bioRxiv | Cold Spring Harbor Laboratory | bioRxiv/medRxiv API | None for public metadata | JSON | Frequent/daily metadata availability | No formal public hard limit; use polite request pacing | 5 |
| ChEMBL | EMBL-EBI | ChEMBL REST API and FTP downloads | None for public data | JSON/XML API; SQL dumps, SDF, TSV/CSV downloads | Periodic ChEMBL releases | API has practical service limits; use bulk downloads for large indexing | 7 |

## Dataset details

### ClinicalTrials.gov

- **Contains:** trial registrations, protocols, sponsor/collaborator data,
  conditions, interventions, eligibility criteria, locations, study phase,
  status, dates, outcomes, and submitted results.
- **Primary connector scenarios:**
  - Find trials by condition, intervention, sponsor, phase, status, location,
    age/sex eligibility, and recruiting status.
  - Answer "what trials exist for..." questions with direct record citations.
  - Compare trial metadata without presenting clinical advice.
- **Source links:** `https://clinicaltrials.gov/study/{NCT_ID}` and API v2.
- **Implementation notes:** use `NCT ID` as the deterministic item key; use
  source update dates for incremental sync; render eligibility and outcome
  sections in labeled content.

### CMS public datasets

- **Contains:** broad Medicare/Medicaid public datasets including provider,
  facility, cost, quality, claims-derived summary, pricing, enrollment, and
  program data.
- **Primary connector scenarios:**
  - Search the CMS data catalog and selected high-value tables.
  - Find provider/facility quality measures, reporting periods, geographies,
    cost transparency records, or enrollment-related datasets.
  - Ground policy, operations, and research questions in source records.
- **Source links:** dataset-specific pages on `https://data.cms.gov/`.
- **Implementation notes:** CMS is not one homogeneous dataset. Start with a
  catalog connector plus one focused vertical, such as provider quality or
  cost transparency, then add more tables through repeatable adapters.

### PubMed

- **Contains:** biomedical article metadata, abstracts, authors, journals,
  publication dates, MeSH terms, publication types, DOI, PMID, and links to
  related NCBI resources.
- **Primary connector scenarios:**
  - Search biomedical literature by topic, MeSH term, author, journal, PMID,
    publication date, DOI, and article type.
  - Summarize abstracts with PMID citations.
  - Identify literature sets for downstream review without claiming full-text
    availability unless linked through PMC or publishers.
- **Source links:** `https://pubmed.ncbi.nlm.nih.gov/{PMID}/`.
- **Implementation notes:** use PubMed as the reference connector because the
  records are metadata-oriented, stable, well-identified, and API-accessible.

### NPI / NPPES

- **Contains:** U.S. healthcare provider registry records, NPIs, provider and
  organization names, taxonomy codes, practice locations, mailing addresses,
  enumeration dates, and update dates.
- **Primary connector scenarios:**
  - Find providers by NPI, name, organization, taxonomy/specialty, geography,
    and practice location.
  - Resolve organization/provider identity for other HLS connectors.
  - Support provider lookup with official source citations.
- **Source links:** NPI Registry result pages and CMS downloadable files.
- **Implementation notes:** use weekly or monthly bulk files for full indexing;
  use the API for targeted lookups or validation; normalize taxonomy
  descriptions and addresses.

### ICD-10

- **Contains:** diagnosis and procedure code sets, code descriptions,
  hierarchy, chapters/categories, release-year documentation, and addenda.
- **Primary connector scenarios:**
  - Search codes by code, description, hierarchy, chapter, and related terms.
  - Explain code families and point users to official release files.
  - Support autocomplete-like lookup and mapping workflows.
- **Source links:** CDC/NCHS ICD-10-CM files and CMS ICD-10 pages.
- **Implementation notes:** preserve release year/version in every item ID and
  property set so users can distinguish current and historical codes.

### bioRxiv

- **Contains:** preprint metadata, abstracts, authors, subject categories,
  posted dates, versions, DOI, links, and publication links when available.
- **Primary connector scenarios:**
  - Search preprints by topic, author, DOI, date, category, version, and posted
    date.
  - Discover early-stage biomedical research with a clear preprint disclaimer.
  - Track preprint versions and publication status.
- **Source links:** DOI and `https://www.biorxiv.org/content/{doi}` style pages.
- **Implementation notes:** label all records as preprints and not peer
  reviewed; make version metadata prominent.

### ChEMBL

- **Contains:** bioactive molecules, chemical structures, targets, assays,
  activities, mechanisms, indications, documents, and drug-like properties.
- **Primary connector scenarios:**
  - Search compounds by ChEMBL ID, name, synonym, structure identifier, target,
    assay, activity type/value, mechanism, and indication.
  - Retrieve target and assay context for compounds.
  - Support drug discovery research navigation with authoritative ChEMBL links.
- **Source links:** ChEMBL entity pages and EMBL-EBI API/FTP resources.
- **Implementation notes:** use bulk release downloads for large indexing;
  model the relational source as denormalized, connector-friendly item types.
