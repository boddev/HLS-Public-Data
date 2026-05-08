import type { DatasetDefinition, DatasetKey, SchemaProperty } from "./types.js";

export const BASE_SCHEMA_PROPERTIES = [
  {
    "name": "datasetName",
    "type": "String",
    "isQueryable": true,
    "isRetrievable": true,
    "isRefinable": true
  },
  {
    "name": "sourceOrganization",
    "type": "String",
    "isQueryable": true,
    "isRetrievable": true,
    "isRefinable": true
  },
  {
    "name": "recordId",
    "type": "String",
    "isQueryable": true,
    "isRetrievable": true,
    "isExactMatchRequired": true
  },
  {
    "name": "recordType",
    "type": "String",
    "isQueryable": true,
    "isRetrievable": true,
    "isRefinable": true
  },
  {
    "name": "title",
    "type": "String",
    "isSearchable": true,
    "isQueryable": true,
    "isRetrievable": true,
    "labels": [
      "title"
    ]
  },
  {
    "name": "summary",
    "type": "String",
    "isSearchable": true,
    "isRetrievable": true
  },
  {
    "name": "itemUrl",
    "type": "String",
    "isRetrievable": true,
    "labels": [
      "url"
    ]
  },
  {
    "name": "dataSourceUrl",
    "type": "String",
    "isRetrievable": true
  },
  {
    "name": "iconUrl",
    "type": "String",
    "isRetrievable": true,
    "labels": [
      "iconUrl"
    ]
  },
  {
    "name": "lastModified",
    "type": "DateTime",
    "isQueryable": true,
    "isRetrievable": true,
    "isRefinable": true,
    "labels": [
      "lastModifiedDateTime"
    ]
  },
  {
    "name": "tags",
    "type": "StringCollection",
    "isQueryable": true,
    "isRetrievable": true,
    "isRefinable": true,
    "isExactMatchRequired": true,
    "aliases": [
      "labels",
      "categories"
    ]
  },
  {
    "name": "sourceTaxonomy",
    "type": "StringCollection",
    "isQueryable": true,
    "isRetrievable": true
  },
  {
    "name": "externalReferences",
    "type": "StringCollection",
    "isRetrievable": true
  },
  {
    "name": "disclaimer",
    "type": "String",
    "isRetrievable": true
  }
] satisfies SchemaProperty[];

export const datasets = {
  "pubmed": {
    "key": "pubmed",
    "packageName": "hls-pubmed",
    "connectionId": "hlspubmed",
    "connectionName": "HLS PubMed Literature",
    "displayName": "PubMed",
    "agentName": "HLS PubMed Analyst",
    "description": "Biomedical literature metadata and abstracts from PubMed, including PMIDs, titles, abstracts, authors, journals, MeSH terms, publication types, DOIs, and publication dates. Use this connector for biomedical literature discovery and citation-grounded article lookup.",
    "sourceOrganization": "U.S. National Library of Medicine / NIH",
    "dataSourceUrl": "https://pubmed.ncbi.nlm.nih.gov/",
    "itemUrlPattern": "https://pubmed.ncbi.nlm.nih.gov/{recordId}/",
    "disclaimer": "PubMed metadata and abstracts do not necessarily include full text and are not clinical recommendations.",
    "tags": [
      "pubmed",
      "biomedical literature",
      "nih",
      "nlm"
    ],
    "sourceTaxonomy": [
      "article",
      "abstract",
      "mesh",
      "journal"
    ],
    "starters": [
      "Recent PubMed articles about GLP-1 and cardiovascular outcomes.",
      "Find randomized controlled trials on melanoma immunotherapy.",
      "Abstract for PMID 12345678."
    ],
    "schemaProperties": [
      {
        "name": "pmid",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "articleTitle",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "abstractText",
        "type": "String",
        "isSearchable": true,
        "isRetrievable": true
      },
      {
        "name": "authors",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "journalTitle",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "publicationDate",
        "type": "DateTime",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "meshTerms",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "doi",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "articleTypes",
        "type": "StringCollection",
        "isQueryable": true,
        "isRetrievable": true
      }
    ],
    "sampleRecords": [
      {
        "recordId": "39609762",
        "title": "Sample PubMed article about cardiovascular outcomes",
        "summary": "Demonstration PubMed article metadata for validating schema, citation, and content behavior.",
        "recordType": "article",
        "lastModified": "2026-01-01T00:00:00Z",
        "customProperties": {
          "pmid": "39609762",
          "articleTitle": "Sample PubMed article about cardiovascular outcomes",
          "abstractText": "This sample abstract demonstrates how PubMed article metadata is transformed for Copilot Connector ingestion.",
          "authors": [
            "Example A",
            "Researcher B"
          ],
          "journalTitle": "Journal of HLS Connector Samples",
          "publicationDate": "2026-01-01T00:00:00Z",
          "meshTerms": [
            "Cardiovascular Diseases",
            "Treatment Outcome"
          ],
          "doi": "10.0000/hls.pubmed.sample",
          "articleTypes": [
            "Journal Article"
          ]
        }
      }
    ]
  },
  "clinicaltrials": {
    "key": "clinicaltrials",
    "packageName": "hls-clinicaltrials",
    "connectionId": "hlsclinicaltrials",
    "connectionName": "HLS ClinicalTrials.gov Studies",
    "displayName": "ClinicalTrials.gov",
    "agentName": "HLS Clinical Trials Analyst",
    "description": "ClinicalTrials.gov public study registrations, including NCT IDs, trial titles, conditions, interventions, phase, recruitment status, sponsors, locations, eligibility, and dates. Use this connector to find and compare registered clinical studies with source citations.",
    "sourceOrganization": "U.S. National Library of Medicine / NIH",
    "dataSourceUrl": "https://clinicaltrials.gov/",
    "itemUrlPattern": "https://clinicaltrials.gov/study/{recordId}",
    "disclaimer": "Trial records are registry information and may be incomplete or changed by sponsors or investigators; not medical advice.",
    "tags": [
      "clinical trials",
      "clinicaltrials.gov",
      "nih",
      "nct"
    ],
    "sourceTaxonomy": [
      "study",
      "trial",
      "condition",
      "intervention"
    ],
    "starters": [
      "Recruiting phase 3 breast cancer trials in California.",
      "Trials sponsored by NIH for Alzheimer's disease.",
      "Eligibility criteria for NCT01234567."
    ],
    "schemaProperties": [
      {
        "name": "nctId",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "briefTitle",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "conditions",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "interventions",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "studyPhase",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "overallStatus",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "sponsorName",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "locations",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "eligibilitySummary",
        "type": "String",
        "isSearchable": true,
        "isRetrievable": true
      },
      {
        "name": "startDate",
        "type": "DateTime",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "completionDate",
        "type": "DateTime",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      }
    ],
    "sampleRecords": [
      {
        "recordId": "NCT00000000",
        "title": "Sample recruiting phase 3 oncology study",
        "summary": "Demonstration ClinicalTrials.gov study record for validating trial search scenarios.",
        "recordType": "study",
        "lastModified": "2026-01-01T00:00:00Z",
        "customProperties": {
          "nctId": "NCT00000000",
          "briefTitle": "Sample recruiting phase 3 oncology study",
          "conditions": [
            "Breast Cancer"
          ],
          "interventions": [
            "Example Drug"
          ],
          "studyPhase": "Phase 3",
          "overallStatus": "Recruiting",
          "sponsorName": "National Institutes of Health",
          "locations": [
            "California, United States"
          ],
          "eligibilitySummary": "Adults meeting study-specific inclusion criteria.",
          "startDate": "2026-01-01T00:00:00Z",
          "completionDate": "2028-01-01T00:00:00Z"
        }
      }
    ]
  },
  "npi": {
    "key": "npi",
    "packageName": "hls-npi",
    "connectionId": "hlsnpi",
    "connectionName": "HLS NPI NPPES Provider Registry",
    "displayName": "NPI / NPPES",
    "agentName": "HLS Provider Registry Analyst",
    "description": "NPI and NPPES public provider registry records, including NPIs, provider and organization names, taxonomy codes, specialties, practice locations, mailing addresses, enumeration dates, and update dates.",
    "sourceOrganization": "Centers for Medicare & Medicaid Services",
    "dataSourceUrl": "https://npiregistry.cms.hhs.gov/",
    "itemUrlPattern": "https://npiregistry.cms.hhs.gov/provider-view/{recordId}",
    "disclaimer": "NPI records are provider registry data and may not represent current credentialing, network participation, or quality.",
    "tags": [
      "npi",
      "nppes",
      "provider registry",
      "cms"
    ],
    "sourceTaxonomy": [
      "provider",
      "organization",
      "taxonomy"
    ],
    "starters": [
      "Find cardiologists in Seattle with their NPI.",
      "What is the taxonomy for NPI 1234567890?",
      "Organizations named example health in Ohio."
    ],
    "schemaProperties": [
      {
        "name": "npi",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "providerType",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "providerName",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "organizationName",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "taxonomyCodes",
        "type": "StringCollection",
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "taxonomyDescriptions",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "practiceAddress",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "mailingAddress",
        "type": "String",
        "isRetrievable": true
      },
      {
        "name": "phoneNumber",
        "type": "String",
        "isRetrievable": true
      },
      {
        "name": "enumerationDate",
        "type": "DateTime",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "nppesLastUpdatedDate",
        "type": "DateTime",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      }
    ],
    "sampleRecords": [
      {
        "recordId": "1234567890",
        "title": "Example Health Organization - NPI 1234567890",
        "summary": "Demonstration NPI organization record for provider lookup validation.",
        "recordType": "provider",
        "lastModified": "2026-01-01T00:00:00Z",
        "customProperties": {
          "npi": "1234567890",
          "providerType": "Organization",
          "providerName": "Example Health Organization",
          "organizationName": "Example Health Organization",
          "taxonomyCodes": [
            "207R00000X"
          ],
          "taxonomyDescriptions": [
            "Internal Medicine"
          ],
          "practiceAddress": "Seattle, WA",
          "mailingAddress": "Seattle, WA",
          "phoneNumber": "555-0100",
          "enumerationDate": "2020-01-01T00:00:00Z",
          "nppesLastUpdatedDate": "2026-01-01T00:00:00Z"
        }
      }
    ]
  },
  "icd10": {
    "key": "icd10",
    "packageName": "hls-icd10",
    "connectionId": "hlsicd10",
    "connectionName": "HLS ICD-10 Code Reference",
    "displayName": "ICD-10",
    "agentName": "HLS ICD-10 Analyst",
    "description": "ICD-10 diagnosis and procedure code reference data, including code descriptions, hierarchy, chapters, categories, parent codes, release years, and effective dates. Use this connector for official code lookup and release-aware reference workflows.",
    "sourceOrganization": "CDC/NCHS and CMS",
    "dataSourceUrl": "https://www.cms.gov/medicare/coding-billing/icd-10-codes",
    "itemUrlPattern": "https://www.cms.gov/medicare/coding-billing/icd-10-codes/{recordId}",
    "disclaimer": "Codes are reference classifications; coding decisions require current official guidelines and qualified review.",
    "tags": [
      "icd-10",
      "diagnosis codes",
      "procedure codes",
      "cms",
      "cdc"
    ],
    "sourceTaxonomy": [
      "code",
      "chapter",
      "category",
      "release"
    ],
    "starters": [
      "ICD-10 code for Type 2 diabetes with kidney complications.",
      "Show children of ICD-10 category I50.",
      "What changed in the 2026 ICD-10 release?"
    ],
    "schemaProperties": [
      {
        "name": "code",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "codeSystem",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "shortDescription",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "longDescription",
        "type": "String",
        "isSearchable": true,
        "isRetrievable": true
      },
      {
        "name": "chapter",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "category",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "parentCode",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "releaseYear",
        "type": "Int64",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "effectiveDate",
        "type": "DateTime",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      }
    ],
    "sampleRecords": [
      {
        "recordId": "2026-E11",
        "title": "E11 - Type 2 diabetes mellitus",
        "summary": "Demonstration ICD-10-CM code family record.",
        "recordType": "code",
        "lastModified": "2025-10-01T00:00:00Z",
        "customProperties": {
          "code": "E11",
          "codeSystem": "ICD-10-CM",
          "shortDescription": "Type 2 diabetes mellitus",
          "longDescription": "Type 2 diabetes mellitus code family for sample connector validation.",
          "chapter": "Endocrine, nutritional and metabolic diseases",
          "category": "E11",
          "parentCode": "E00-E89",
          "releaseYear": 2026,
          "effectiveDate": "2025-10-01T00:00:00Z"
        }
      }
    ]
  },
  "biorxiv": {
    "key": "biorxiv",
    "packageName": "hls-biorxiv",
    "connectionId": "hlsbiorxiv",
    "connectionName": "HLS bioRxiv Preprints",
    "displayName": "bioRxiv",
    "agentName": "HLS bioRxiv Analyst",
    "description": "bioRxiv and medRxiv public preprint metadata, including titles, abstracts, authors, categories, posted dates, versions, licenses, DOIs, and publication links when available.",
    "sourceOrganization": "Cold Spring Harbor Laboratory",
    "dataSourceUrl": "https://www.biorxiv.org/",
    "itemUrlPattern": "https://www.biorxiv.org/content/{recordId}",
    "disclaimer": "Preprints are preliminary reports that have not necessarily been peer reviewed.",
    "tags": [
      "biorxiv",
      "medrxiv",
      "preprint",
      "biomedical research"
    ],
    "sourceTaxonomy": [
      "preprint",
      "version",
      "category"
    ],
    "starters": [
      "Recent bioRxiv preprints about CRISPR delivery.",
      "Preprint versions for DOI 10.1101/example.",
      "Neuroscience preprints posted last month."
    ],
    "schemaProperties": [
      {
        "name": "doi",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "preprintTitle",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "abstractText",
        "type": "String",
        "isSearchable": true,
        "isRetrievable": true
      },
      {
        "name": "authors",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "category",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "postedDate",
        "type": "DateTime",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "version",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "license",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "publishedArticleLink",
        "type": "String",
        "isRetrievable": true
      }
    ],
    "sampleRecords": [
      {
        "recordId": "10.1101/example-v1",
        "title": "Sample bioRxiv preprint on CRISPR delivery",
        "summary": "Demonstration preprint metadata with peer-review caveat.",
        "recordType": "preprint",
        "lastModified": "2026-01-01T00:00:00Z",
        "customProperties": {
          "doi": "10.1101/example",
          "preprintTitle": "Sample bioRxiv preprint on CRISPR delivery",
          "abstractText": "This sample preprint abstract is used to validate HLS bioRxiv connector behavior.",
          "authors": [
            "Example A",
            "Researcher B"
          ],
          "category": "Bioengineering",
          "postedDate": "2026-01-01T00:00:00Z",
          "version": "1",
          "license": "CC-BY",
          "publishedArticleLink": ""
        }
      }
    ]
  },
  "cms": {
    "key": "cms",
    "packageName": "hls-cms",
    "connectionId": "hlscms",
    "connectionName": "HLS CMS Public Datasets",
    "displayName": "CMS public datasets",
    "agentName": "HLS CMS Data Analyst",
    "description": "CMS public dataset catalog and selected healthcare quality, cost, provider, and facility records from data.cms.gov. Use this connector for dataset discovery and source-grounded CMS public data lookup.",
    "sourceOrganization": "Centers for Medicare & Medicaid Services",
    "dataSourceUrl": "https://data.cms.gov/",
    "itemUrlPattern": "https://data.cms.gov/provider-data/dataset/{recordId}",
    "disclaimer": "Public CMS data may be aggregated, lagged, methodology-dependent, and dataset-specific; users must consult methodology files.",
    "tags": [
      "cms",
      "medicare",
      "medicaid",
      "public datasets"
    ],
    "sourceTaxonomy": [
      "catalog",
      "quality",
      "cost",
      "provider"
    ],
    "starters": [
      "Hospital quality measures for sepsis in Texas.",
      "CMS datasets about Medicare spending by provider.",
      "Latest reporting period for nursing home staffing measures."
    ],
    "schemaProperties": [
      {
        "name": "cmsDatasetId",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "cmsDatasetTitle",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "measureName",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "providerId",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "providerName",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "facilityType",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "reportingPeriod",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "geography",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "metricValue",
        "type": "Double",
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "methodologyUrl",
        "type": "String",
        "isRetrievable": true
      }
    ],
    "sampleRecords": [
      {
        "recordId": "sample-provider-quality",
        "title": "Sample CMS provider quality measure",
        "summary": "Demonstration CMS public quality row for validating catalog and measure lookup.",
        "recordType": "measure",
        "lastModified": "2026-01-01T00:00:00Z",
        "customProperties": {
          "cmsDatasetId": "sample-provider-quality",
          "cmsDatasetTitle": "Sample Provider Quality Dataset",
          "measureName": "Sepsis care sample measure",
          "providerId": "000000",
          "providerName": "Example Hospital",
          "facilityType": "Hospital",
          "reportingPeriod": "2026",
          "geography": "Texas",
          "metricValue": 95.5,
          "methodologyUrl": "https://data.cms.gov/"
        }
      }
    ]
  },
  "chembl": {
    "key": "chembl",
    "packageName": "hls-chembl",
    "connectionId": "hlschembl",
    "connectionName": "HLS ChEMBL Bioactivity",
    "displayName": "ChEMBL",
    "agentName": "HLS ChEMBL Analyst",
    "description": "ChEMBL bioactivity and chemical biology reference data, including molecules, targets, assays, activities, mechanisms, indications, chemical identifiers, and denormalized activity summary items.",
    "sourceOrganization": "EMBL-EBI",
    "dataSourceUrl": "https://www.ebi.ac.uk/chembl/",
    "itemUrlPattern": "https://www.ebi.ac.uk/chembl/compound_report_card/{recordId}/",
    "disclaimer": "Bioactivity and chemical data are research data; interpretation requires scientific validation.",
    "tags": [
      "chembl",
      "bioactivity",
      "drug discovery",
      "embl-ebi"
    ],
    "sourceTaxonomy": [
      "molecule",
      "target",
      "assay",
      "activity"
    ],
    "starters": [
      "Compounds active against EGFR in ChEMBL.",
      "Mechanism of action for imatinib.",
      "Assays measuring IC50 for target CHEMBL203."
    ],
    "schemaProperties": [
      {
        "name": "chemblId",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      },
      {
        "name": "entityType",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "moleculeName",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "synonyms",
        "type": "StringCollection",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "targetName",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "assayDescription",
        "type": "String",
        "isSearchable": true,
        "isRetrievable": true
      },
      {
        "name": "activityType",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "activityValue",
        "type": "Double",
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "activityUnits",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isRefinable": true
      },
      {
        "name": "mechanismOfAction",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "indication",
        "type": "String",
        "isSearchable": true,
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "smiles",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true
      },
      {
        "name": "inchiKey",
        "type": "String",
        "isQueryable": true,
        "isRetrievable": true,
        "isExactMatchRequired": true
      }
    ],
    "sampleRecords": [
      {
        "recordId": "CHEMBL25",
        "title": "CHEMBL25 - sample molecule",
        "summary": "Demonstration ChEMBL molecule item for chemical biology search validation.",
        "recordType": "molecule",
        "lastModified": "2026-01-01T00:00:00Z",
        "customProperties": {
          "chemblId": "CHEMBL25",
          "entityType": "molecule",
          "moleculeName": "Aspirin",
          "synonyms": [
            "acetylsalicylic acid"
          ],
          "targetName": "Cyclooxygenase",
          "assayDescription": "Sample assay description for validation.",
          "activityType": "IC50",
          "activityValue": 1.2,
          "activityUnits": "uM",
          "mechanismOfAction": "Cyclooxygenase inhibitor",
          "indication": "Pain, inflammation",
          "smiles": "CC(=O)OC1=CC=CC=C1C(=O)O",
          "inchiKey": "BSYNRYMUTXBXSQ-UHFFFAOYSA-N"
        }
      }
    ]
  }
} satisfies Record<DatasetKey, DatasetDefinition>;

export const datasetKeys = Object.keys(datasets) as DatasetKey[];

export function getDataset(key: DatasetKey): DatasetDefinition {
  return datasets[key];
}
