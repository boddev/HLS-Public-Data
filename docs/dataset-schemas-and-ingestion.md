# Dataset schemas and ingestion plans

This document defines initial connector schemas and ingestion plans. The schemas
are intentionally flat because Microsoft Graph external connection schemas do
not model nested source structures directly.

## Base schema

All connectors should include these common properties.

| Property | Type | Attributes | Notes |
|---|---|---|---|
| `datasetName` | String | queryable, retrievable, refinable | Dataset display name |
| `sourceSystem` | String | queryable, retrievable, refinable | Source platform or agency |
| `recordId` | String | queryable, retrievable, exact match | Source record ID |
| `title` | String | searchable, queryable, retrievable | Semantic label: `title` |
| `summary` | String | searchable, retrievable | Short human-readable summary |
| `sourceUrl` | String | retrievable | Semantic label: `url` |
| `iconUrl` | String | retrievable | Semantic label: `iconUrl` |
| `lastUpdatedDateTime` | DateTime | queryable, retrievable, refinable | Semantic label: `lastModifiedDateTime` |
| `sourceTaxonomy` | StringCollection | queryable, retrievable, refinable | Categories, MeSH, taxonomy, chapters, etc. |
| `externalReferences` | StringCollection | retrievable | Related source IDs and URLs |
| `disclaimer` | String | retrievable | Dataset caveat |

## ClinicalTrials.gov

### Initial item type

One item per clinical study.

### Dataset-specific properties

| Property | Type | Attributes |
|---|---|---|
| `nctId` | String | queryable, retrievable, exact match |
| `briefTitle` | String | searchable, queryable, retrievable |
| `conditions` | StringCollection | searchable, queryable, retrievable |
| `interventions` | StringCollection | searchable, queryable, retrievable |
| `studyPhase` | String | queryable, retrievable, refinable |
| `overallStatus` | String | queryable, retrievable, refinable |
| `sponsorName` | String | searchable, queryable, retrievable, refinable |
| `locations` | StringCollection | searchable, queryable, retrievable |
| `eligibilitySummary` | String | searchable, retrievable |
| `startDate` | DateTime | queryable, retrievable, refinable |
| `completionDate` | DateTime | queryable, retrievable, refinable |

### Content pattern

Include NCT ID, title, status, phase, sponsor, conditions, interventions,
eligibility, locations, outcomes, dates, and source disclaimer.

### Ingestion and refresh

- Initial load through API v2 paginated study search.
- Incremental updates using source update timestamps or API-supported date
  filters.
- Reconciliation crawl weekly to detect status changes and removed records.
- Deterministic item ID: `clinicaltrials-{nctId}`.

### Example queries

- "Recruiting phase 3 breast cancer trials in California."
- "Trials sponsored by NIH for Alzheimer's disease."
- "Eligibility criteria for NCT01234567."

## CMS public datasets

### Initial item types

Start with:

1. CMS dataset catalog item.
2. Provider/facility quality or cost transparency row for one selected vertical.
3. Optional pre-computed summary item by geography, measure, and reporting
   period.

### Dataset-specific properties

| Property | Type | Attributes |
|---|---|---|
| `cmsDatasetId` | String | queryable, retrievable, exact match |
| `cmsDatasetTitle` | String | searchable, queryable, retrievable |
| `measureName` | String | searchable, queryable, retrievable, refinable |
| `providerId` | String | queryable, retrievable, exact match |
| `providerName` | String | searchable, queryable, retrievable |
| `facilityType` | String | queryable, retrievable, refinable |
| `reportingPeriod` | String | queryable, retrievable, refinable |
| `geography` | String | searchable, queryable, retrievable, refinable |
| `metricValue` | Double | queryable, retrievable |
| `methodologyUrl` | String | retrievable |

### Content pattern

Include dataset title, measure definition, provider/facility context, reporting
period, geography, value, methodology link, and public-use caveats.

### Ingestion and refresh

- Start with catalog metadata from data.cms.gov.
- Add one high-value table adapter at a time.
- Use dataset-specific update frequency metadata to schedule crawls.
- Use row hash/checksum comparison for change detection when no update field is
  available.
- Deterministic item ID: `cms-{datasetId}-{sourceRowKey}`.

### Example queries

- "Hospital quality measures for sepsis in Texas."
- "CMS datasets about Medicare spending by provider."
- "Latest reporting period for nursing home staffing measures."

## PubMed

### Initial item type

One item per PubMed article record.

### Dataset-specific properties

| Property | Type | Attributes |
|---|---|---|
| `pmid` | String | queryable, retrievable, exact match |
| `articleTitle` | String | searchable, queryable, retrievable |
| `abstractText` | String | searchable, retrievable |
| `authors` | StringCollection | searchable, queryable, retrievable |
| `journalTitle` | String | searchable, queryable, retrievable, refinable |
| `publicationDate` | DateTime | queryable, retrievable, refinable |
| `meshTerms` | StringCollection | searchable, queryable, retrievable, refinable |
| `doi` | String | queryable, retrievable, exact match |
| `articleTypes` | StringCollection | queryable, retrievable, refinable |

### Content pattern

Include PMID, title, journal, publication date, authors, abstract, MeSH terms,
article types, DOI, and source link.

### Ingestion and refresh

- Use ESearch to discover PMIDs and EFetch/ESummary to hydrate metadata.
- Respect NCBI request limits and include a tool/email identifier in production.
- Use date windows for incremental discovery.
- Deterministic item ID: `pubmed-{pmid}`.

### Example queries

- "Recent PubMed articles about GLP-1 and cardiovascular outcomes."
- "Find randomized controlled trials on melanoma immunotherapy."
- "Abstract for PMID 12345678."

## NPI / NPPES

### Initial item type

One item per NPI record.

### Dataset-specific properties

| Property | Type | Attributes |
|---|---|---|
| `npi` | String | queryable, retrievable, exact match |
| `providerType` | String | queryable, retrievable, refinable |
| `providerName` | String | searchable, queryable, retrievable |
| `organizationName` | String | searchable, queryable, retrievable |
| `taxonomyCodes` | StringCollection | queryable, retrievable, refinable |
| `taxonomyDescriptions` | StringCollection | searchable, queryable, retrievable, refinable |
| `practiceAddress` | String | searchable, queryable, retrievable |
| `mailingAddress` | String | retrievable |
| `phoneNumber` | String | retrievable |
| `enumerationDate` | DateTime | queryable, retrievable, refinable |
| `nppesLastUpdatedDate` | DateTime | queryable, retrievable, refinable |

### Content pattern

Include NPI, provider/organization name, provider type, specialties, practice
location, enumeration date, and last update date.

### Ingestion and refresh

- Use downloadable files for initial and recurring bulk ingestion.
- Use the registry API for single-record validation and targeted updates.
- Normalize addresses and taxonomy descriptions before indexing.
- Deterministic item ID: `npi-{npi}`.

### Example queries

- "Find cardiologists in Seattle with their NPI."
- "What is the taxonomy for NPI 1234567890?"
- "Organizations named example health in Ohio."

## ICD-10

### Initial item type

One item per code per release year.

### Dataset-specific properties

| Property | Type | Attributes |
|---|---|---|
| `code` | String | queryable, retrievable, exact match |
| `codeSystem` | String | queryable, retrievable, refinable |
| `shortDescription` | String | searchable, queryable, retrievable |
| `longDescription` | String | searchable, retrievable |
| `chapter` | String | searchable, queryable, retrievable, refinable |
| `category` | String | searchable, queryable, retrievable, refinable |
| `parentCode` | String | queryable, retrievable, exact match |
| `releaseYear` | Int64 | queryable, retrievable, refinable |
| `effectiveDate` | DateTime | queryable, retrievable, refinable |

### Content pattern

Include code, descriptions, code system, hierarchy, release year, effective
date, and official source reference.

### Ingestion and refresh

- Load annual release files and addenda.
- Preserve historical release years rather than overwriting prior versions.
- Deterministic item ID: `icd10-{releaseYear}-{code}`.

### Example queries

- "ICD-10 code for Type 2 diabetes with kidney complications."
- "Show children of ICD-10 category I50."
- "What changed in the 2026 ICD-10 release?"

## bioRxiv

### Initial item type

One item per preprint version, with optional latest-version summary item.

### Dataset-specific properties

| Property | Type | Attributes |
|---|---|---|
| `doi` | String | queryable, retrievable, exact match |
| `preprintTitle` | String | searchable, queryable, retrievable |
| `abstractText` | String | searchable, retrievable |
| `authors` | StringCollection | searchable, queryable, retrievable |
| `category` | String | searchable, queryable, retrievable, refinable |
| `postedDate` | DateTime | queryable, retrievable, refinable |
| `version` | String | queryable, retrievable, refinable |
| `license` | String | queryable, retrievable, refinable |
| `publishedArticleLink` | String | retrievable |

### Content pattern

Include clear "preprint/not peer reviewed" language, title, DOI, authors,
category, posted date, version, abstract, license, and publication link.

### Ingestion and refresh

- Use date-window API harvests for daily updates.
- Treat version changes as distinct items or maintain a latest pointer.
- Deterministic item ID: `biorxiv-{safeDoi}-v{version}`.

### Example queries

- "Recent bioRxiv preprints about CRISPR delivery."
- "Preprint versions for DOI 10.1101/example."
- "Neuroscience preprints posted last month."

## ChEMBL

### Initial item types

Start with denormalized connector items:

1. Molecule item.
2. Target item.
3. Assay item.
4. Optional activity summary item for molecule-target pairs.

### Dataset-specific properties

| Property | Type | Attributes |
|---|---|---|
| `chemblId` | String | queryable, retrievable, exact match |
| `entityType` | String | queryable, retrievable, refinable |
| `moleculeName` | String | searchable, queryable, retrievable |
| `synonyms` | StringCollection | searchable, queryable, retrievable |
| `targetName` | String | searchable, queryable, retrievable, refinable |
| `assayDescription` | String | searchable, retrievable |
| `activityType` | String | queryable, retrievable, refinable |
| `activityValue` | Double | queryable, retrievable |
| `activityUnits` | String | queryable, retrievable, refinable |
| `mechanismOfAction` | String | searchable, queryable, retrievable |
| `indication` | String | searchable, queryable, retrievable, refinable |
| `smiles` | String | queryable, retrievable |
| `inchiKey` | String | queryable, retrievable, exact match |

### Content pattern

Include ChEMBL ID, entity type, names/synonyms, target, assay description,
activity summary, mechanism, indication, chemical identifiers, and source link.

### Ingestion and refresh

- Use release downloads for initial load and large refreshes.
- Use the API for entity validation and focused updates.
- Build denormalized activity summary items to avoid forcing Copilot to
  aggregate across raw assay rows.
- Deterministic item IDs:
  - `chembl-molecule-{chemblId}`
  - `chembl-target-{chemblId}`
  - `chembl-assay-{chemblId}`
  - `chembl-activity-summary-{moleculeId}-{targetId}`

### Example queries

- "Compounds active against EGFR in ChEMBL."
- "Mechanism of action for imatinib."
- "Assays measuring IC50 for target CHEMBL203."

