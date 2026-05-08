import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();

const iconUrl =
  "https://res.cdn.office.net/assets/mail/file-icon/png/database_16x16.png";

const baseSchema = [
  { name: "datasetName", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
  { name: "sourceOrganization", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
  { name: "recordId", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
  { name: "recordType", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
  { name: "title", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true, labels: ["title"] },
  { name: "summary", type: "String", isSearchable: true, isRetrievable: true },
  { name: "itemUrl", type: "String", isRetrievable: true, labels: ["url"] },
  { name: "dataSourceUrl", type: "String", isRetrievable: true },
  { name: "iconUrl", type: "String", isRetrievable: true, labels: ["iconUrl"] },
  { name: "lastModified", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true, labels: ["lastModifiedDateTime"] },
  { name: "tags", type: "StringCollection", isQueryable: true, isRetrievable: true, isRefinable: true, isExactMatchRequired: true, aliases: ["labels", "categories"] },
  { name: "sourceTaxonomy", type: "StringCollection", isQueryable: true, isRetrievable: true },
  { name: "externalReferences", type: "StringCollection", isRetrievable: true },
  { name: "disclaimer", type: "String", isRetrievable: true },
];

const datasets = {
  pubmed: {
    key: "pubmed",
    packageName: "hls-pubmed",
    connectionId: "hlspubmed",
    connectionName: "HLS PubMed Literature",
    displayName: "PubMed",
    agentName: "HLS PubMed Analyst",
    description:
      "Biomedical literature metadata and abstracts from PubMed, including PMIDs, titles, abstracts, authors, journals, MeSH terms, publication types, DOIs, and publication dates. Use this connector for biomedical literature discovery and citation-grounded article lookup.",
    sourceOrganization: "U.S. National Library of Medicine / NIH",
    dataSourceUrl: "https://pubmed.ncbi.nlm.nih.gov/",
    itemUrlPattern: "https://pubmed.ncbi.nlm.nih.gov/{recordId}/",
    disclaimer:
      "PubMed metadata and abstracts do not necessarily include full text and are not clinical recommendations.",
    tags: ["pubmed", "biomedical literature", "nih", "nlm"],
    sourceTaxonomy: ["article", "abstract", "mesh", "journal"],
    starters: [
      "Recent PubMed articles about GLP-1 and cardiovascular outcomes.",
      "Find randomized controlled trials on melanoma immunotherapy.",
      "Abstract for PMID 12345678.",
    ],
    schemaProperties: [
      { name: "pmid", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "articleTitle", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "abstractText", type: "String", isSearchable: true, isRetrievable: true },
      { name: "authors", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "journalTitle", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "publicationDate", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "meshTerms", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "doi", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "articleTypes", type: "StringCollection", isQueryable: true, isRetrievable: true },
    ],
    sampleRecords: [
      {
        recordId: "39609762",
        title: "Sample PubMed article about cardiovascular outcomes",
        summary: "Demonstration PubMed article metadata for validating schema, citation, and content behavior.",
        recordType: "article",
        lastModified: "2026-01-01T00:00:00Z",
        customProperties: {
          pmid: "39609762",
          articleTitle: "Sample PubMed article about cardiovascular outcomes",
          abstractText: "This sample abstract demonstrates how PubMed article metadata is transformed for Copilot Connector ingestion.",
          authors: ["Example A", "Researcher B"],
          journalTitle: "Journal of HLS Connector Samples",
          publicationDate: "2026-01-01T00:00:00Z",
          meshTerms: ["Cardiovascular Diseases", "Treatment Outcome"],
          doi: "10.0000/hls.pubmed.sample",
          articleTypes: ["Journal Article"],
        },
      },
    ],
  },
  clinicaltrials: {
    key: "clinicaltrials",
    packageName: "hls-clinicaltrials",
    connectionId: "hlsclinicaltrials",
    connectionName: "HLS ClinicalTrials.gov Studies",
    displayName: "ClinicalTrials.gov",
    agentName: "HLS Clinical Trials Analyst",
    description:
      "ClinicalTrials.gov public study registrations, including NCT IDs, trial titles, conditions, interventions, phase, recruitment status, sponsors, locations, eligibility, and dates. Use this connector to find and compare registered clinical studies with source citations.",
    sourceOrganization: "U.S. National Library of Medicine / NIH",
    dataSourceUrl: "https://clinicaltrials.gov/",
    itemUrlPattern: "https://clinicaltrials.gov/study/{recordId}",
    disclaimer:
      "Trial records are registry information and may be incomplete or changed by sponsors or investigators; not medical advice.",
    tags: ["clinical trials", "clinicaltrials.gov", "nih", "nct"],
    sourceTaxonomy: ["study", "trial", "condition", "intervention"],
    starters: [
      "Recruiting phase 3 breast cancer trials in California.",
      "Trials sponsored by NIH for Alzheimer's disease.",
      "Eligibility criteria for NCT01234567.",
    ],
    schemaProperties: [
      { name: "nctId", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "briefTitle", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "conditions", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "interventions", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "studyPhase", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "overallStatus", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "sponsorName", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "locations", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "eligibilitySummary", type: "String", isSearchable: true, isRetrievable: true },
      { name: "startDate", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "completionDate", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true },
    ],
    sampleRecords: [
      {
        recordId: "NCT00000000",
        title: "Sample recruiting phase 3 oncology study",
        summary: "Demonstration ClinicalTrials.gov study record for validating trial search scenarios.",
        recordType: "study",
        lastModified: "2026-01-01T00:00:00Z",
        customProperties: {
          nctId: "NCT00000000",
          briefTitle: "Sample recruiting phase 3 oncology study",
          conditions: ["Breast Cancer"],
          interventions: ["Example Drug"],
          studyPhase: "Phase 3",
          overallStatus: "Recruiting",
          sponsorName: "National Institutes of Health",
          locations: ["California, United States"],
          eligibilitySummary: "Adults meeting study-specific inclusion criteria.",
          startDate: "2026-01-01T00:00:00Z",
          completionDate: "2028-01-01T00:00:00Z",
        },
      },
    ],
  },
  npi: {
    key: "npi",
    packageName: "hls-npi",
    connectionId: "hlsnpi",
    connectionName: "HLS NPI NPPES Provider Registry",
    displayName: "NPI / NPPES",
    agentName: "HLS Provider Registry Analyst",
    description:
      "NPI and NPPES public provider registry records, including NPIs, provider and organization names, taxonomy codes, specialties, practice locations, mailing addresses, enumeration dates, and update dates.",
    sourceOrganization: "Centers for Medicare & Medicaid Services",
    dataSourceUrl: "https://npiregistry.cms.hhs.gov/",
    itemUrlPattern: "https://npiregistry.cms.hhs.gov/provider-view/{recordId}",
    disclaimer:
      "NPI records are provider registry data and may not represent current credentialing, network participation, or quality.",
    tags: ["npi", "nppes", "provider registry", "cms"],
    sourceTaxonomy: ["provider", "organization", "taxonomy"],
    starters: [
      "Find cardiologists in Seattle with their NPI.",
      "What is the taxonomy for NPI 1234567890?",
      "Organizations named example health in Ohio.",
    ],
    schemaProperties: [
      { name: "npi", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "providerType", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "providerName", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "organizationName", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "taxonomyCodes", type: "StringCollection", isQueryable: true, isRetrievable: true },
      { name: "taxonomyDescriptions", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "practiceAddress", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "mailingAddress", type: "String", isRetrievable: true },
      { name: "phoneNumber", type: "String", isRetrievable: true },
      { name: "enumerationDate", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "nppesLastUpdatedDate", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true },
    ],
    sampleRecords: [
      {
        recordId: "1234567890",
        title: "Example Health Organization - NPI 1234567890",
        summary: "Demonstration NPI organization record for provider lookup validation.",
        recordType: "provider",
        lastModified: "2026-01-01T00:00:00Z",
        customProperties: {
          npi: "1234567890",
          providerType: "Organization",
          providerName: "Example Health Organization",
          organizationName: "Example Health Organization",
          taxonomyCodes: ["207R00000X"],
          taxonomyDescriptions: ["Internal Medicine"],
          practiceAddress: "Seattle, WA",
          mailingAddress: "Seattle, WA",
          phoneNumber: "555-0100",
          enumerationDate: "2020-01-01T00:00:00Z",
          nppesLastUpdatedDate: "2026-01-01T00:00:00Z",
        },
      },
    ],
  },
  icd10: {
    key: "icd10",
    packageName: "hls-icd10",
    connectionId: "hlsicd10",
    connectionName: "HLS ICD-10 Code Reference",
    displayName: "ICD-10",
    agentName: "HLS ICD-10 Analyst",
    description:
      "ICD-10 diagnosis and procedure code reference data, including code descriptions, hierarchy, chapters, categories, parent codes, release years, and effective dates. Use this connector for official code lookup and release-aware reference workflows.",
    sourceOrganization: "CDC/NCHS and CMS",
    dataSourceUrl: "https://www.cms.gov/medicare/coding-billing/icd-10-codes",
    itemUrlPattern: "https://www.cms.gov/medicare/coding-billing/icd-10-codes/{recordId}",
    disclaimer:
      "Codes are reference classifications; coding decisions require current official guidelines and qualified review.",
    tags: ["icd-10", "diagnosis codes", "procedure codes", "cms", "cdc"],
    sourceTaxonomy: ["code", "chapter", "category", "release"],
    starters: [
      "ICD-10 code for Type 2 diabetes with kidney complications.",
      "Show children of ICD-10 category I50.",
      "What changed in the 2026 ICD-10 release?",
    ],
    schemaProperties: [
      { name: "code", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "codeSystem", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "shortDescription", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "longDescription", type: "String", isSearchable: true, isRetrievable: true },
      { name: "chapter", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "category", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "parentCode", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "releaseYear", type: "Int64", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "effectiveDate", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true },
    ],
    sampleRecords: [
      {
        recordId: "2026-E11",
        title: "E11 - Type 2 diabetes mellitus",
        summary: "Demonstration ICD-10-CM code family record.",
        recordType: "code",
        lastModified: "2025-10-01T00:00:00Z",
        customProperties: {
          code: "E11",
          codeSystem: "ICD-10-CM",
          shortDescription: "Type 2 diabetes mellitus",
          longDescription: "Type 2 diabetes mellitus code family for sample connector validation.",
          chapter: "Endocrine, nutritional and metabolic diseases",
          category: "E11",
          parentCode: "E00-E89",
          releaseYear: 2026,
          effectiveDate: "2025-10-01T00:00:00Z",
        },
      },
    ],
  },
  biorxiv: {
    key: "biorxiv",
    packageName: "hls-biorxiv",
    connectionId: "hlsbiorxiv",
    connectionName: "HLS bioRxiv Preprints",
    displayName: "bioRxiv",
    agentName: "HLS bioRxiv Analyst",
    description:
      "bioRxiv and medRxiv public preprint metadata, including titles, abstracts, authors, categories, posted dates, versions, licenses, DOIs, and publication links when available.",
    sourceOrganization: "Cold Spring Harbor Laboratory",
    dataSourceUrl: "https://www.biorxiv.org/",
    itemUrlPattern: "https://www.biorxiv.org/content/{recordId}",
    disclaimer:
      "Preprints are preliminary reports that have not necessarily been peer reviewed.",
    tags: ["biorxiv", "medrxiv", "preprint", "biomedical research"],
    sourceTaxonomy: ["preprint", "version", "category"],
    starters: [
      "Recent bioRxiv preprints about CRISPR delivery.",
      "Preprint versions for DOI 10.1101/example.",
      "Neuroscience preprints posted last month.",
    ],
    schemaProperties: [
      { name: "doi", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "preprintTitle", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "abstractText", type: "String", isSearchable: true, isRetrievable: true },
      { name: "authors", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "category", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "postedDate", type: "DateTime", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "version", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "license", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "publishedArticleLink", type: "String", isRetrievable: true },
    ],
    sampleRecords: [
      {
        recordId: "10.1101/example-v1",
        title: "Sample bioRxiv preprint on CRISPR delivery",
        summary: "Demonstration preprint metadata with peer-review caveat.",
        recordType: "preprint",
        lastModified: "2026-01-01T00:00:00Z",
        customProperties: {
          doi: "10.1101/example",
          preprintTitle: "Sample bioRxiv preprint on CRISPR delivery",
          abstractText: "This sample preprint abstract is used to validate HLS bioRxiv connector behavior.",
          authors: ["Example A", "Researcher B"],
          category: "Bioengineering",
          postedDate: "2026-01-01T00:00:00Z",
          version: "1",
          license: "CC-BY",
          publishedArticleLink: "",
        },
      },
    ],
  },
  cms: {
    key: "cms",
    packageName: "hls-cms",
    connectionId: "hlscms",
    connectionName: "HLS CMS Public Datasets",
    displayName: "CMS public datasets",
    agentName: "HLS CMS Data Analyst",
    description:
      "CMS public dataset catalog and selected healthcare quality, cost, provider, and facility records from data.cms.gov. Use this connector for dataset discovery and source-grounded CMS public data lookup.",
    sourceOrganization: "Centers for Medicare & Medicaid Services",
    dataSourceUrl: "https://data.cms.gov/",
    itemUrlPattern: "https://data.cms.gov/provider-data/dataset/{recordId}",
    disclaimer:
      "Public CMS data may be aggregated, lagged, methodology-dependent, and dataset-specific; users must consult methodology files.",
    tags: ["cms", "medicare", "medicaid", "public datasets"],
    sourceTaxonomy: ["catalog", "quality", "cost", "provider"],
    starters: [
      "Hospital quality measures for sepsis in Texas.",
      "CMS datasets about Medicare spending by provider.",
      "Latest reporting period for nursing home staffing measures.",
    ],
    schemaProperties: [
      { name: "cmsDatasetId", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "cmsDatasetTitle", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "measureName", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "providerId", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "providerName", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "facilityType", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "reportingPeriod", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "geography", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "metricValue", type: "Double", isQueryable: true, isRetrievable: true },
      { name: "methodologyUrl", type: "String", isRetrievable: true },
    ],
    sampleRecords: [
      {
        recordId: "sample-provider-quality",
        title: "Sample CMS provider quality measure",
        summary: "Demonstration CMS public quality row for validating catalog and measure lookup.",
        recordType: "measure",
        lastModified: "2026-01-01T00:00:00Z",
        customProperties: {
          cmsDatasetId: "sample-provider-quality",
          cmsDatasetTitle: "Sample Provider Quality Dataset",
          measureName: "Sepsis care sample measure",
          providerId: "000000",
          providerName: "Example Hospital",
          facilityType: "Hospital",
          reportingPeriod: "2026",
          geography: "Texas",
          metricValue: 95.5,
          methodologyUrl: "https://data.cms.gov/",
        },
      },
    ],
  },
  chembl: {
    key: "chembl",
    packageName: "hls-chembl",
    connectionId: "hlschembl",
    connectionName: "HLS ChEMBL Bioactivity",
    displayName: "ChEMBL",
    agentName: "HLS ChEMBL Analyst",
    description:
      "ChEMBL bioactivity and chemical biology reference data, including molecules, targets, assays, activities, mechanisms, indications, chemical identifiers, and denormalized activity summary items.",
    sourceOrganization: "EMBL-EBI",
    dataSourceUrl: "https://www.ebi.ac.uk/chembl/",
    itemUrlPattern: "https://www.ebi.ac.uk/chembl/compound_report_card/{recordId}/",
    disclaimer:
      "Bioactivity and chemical data are research data; interpretation requires scientific validation.",
    tags: ["chembl", "bioactivity", "drug discovery", "embl-ebi"],
    sourceTaxonomy: ["molecule", "target", "assay", "activity"],
    starters: [
      "Compounds active against EGFR in ChEMBL.",
      "Mechanism of action for imatinib.",
      "Assays measuring IC50 for target CHEMBL203.",
    ],
    schemaProperties: [
      { name: "chemblId", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
      { name: "entityType", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "moleculeName", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "synonyms", type: "StringCollection", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "targetName", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "assayDescription", type: "String", isSearchable: true, isRetrievable: true },
      { name: "activityType", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "activityValue", type: "Double", isQueryable: true, isRetrievable: true },
      { name: "activityUnits", type: "String", isQueryable: true, isRetrievable: true, isRefinable: true },
      { name: "mechanismOfAction", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "indication", type: "String", isSearchable: true, isQueryable: true, isRetrievable: true },
      { name: "smiles", type: "String", isQueryable: true, isRetrievable: true },
      { name: "inchiKey", type: "String", isQueryable: true, isRetrievable: true, isExactMatchRequired: true },
    ],
    sampleRecords: [
      {
        recordId: "CHEMBL25",
        title: "CHEMBL25 - sample molecule",
        summary: "Demonstration ChEMBL molecule item for chemical biology search validation.",
        recordType: "molecule",
        lastModified: "2026-01-01T00:00:00Z",
        customProperties: {
          chemblId: "CHEMBL25",
          entityType: "molecule",
          moleculeName: "Aspirin",
          synonyms: ["acetylsalicylic acid"],
          targetName: "Cyclooxygenase",
          assayDescription: "Sample assay description for validation.",
          activityType: "IC50",
          activityValue: 1.2,
          activityUnits: "uM",
          mechanismOfAction: "Cyclooxygenase inhibitor",
          indication: "Pain, inflammation",
          smiles: "CC(=O)OC1=CC=CC=C1C(=O)O",
          inchiKey: "BSYNRYMUTXBXSQ-UHFFFAOYSA-N",
        },
      },
    ],
  },
};

const datasetKeys = Object.keys(datasets);

async function write(relativePath, content) {
  const fullPath = path.join(root, relativePath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, `${content.replace(/\s+$/u, "")}\n`, "utf8");
}

function json(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function connectorPackageJson(dataset) {
  return json({
    name: dataset.packageName,
    version: "0.1.0",
    private: true,
    type: "module",
    description: `Microsoft 365 Copilot Connector for ${dataset.displayName}`,
    main: "dist/index.js",
    scripts: {
      build: "tsc -p tsconfig.json",
      start: "func start",
      prestart: "npm run build",
    },
    dependencies: {
      "@azure/functions": "^4.5.0",
      "@hls-connectors/common": "file:../packages/common",
    },
    devDependencies: {
      "@types/node": "^20.14.0",
      typescript: "^5.5.0",
    },
    engines: {
      node: ">=20.0.0",
    },
  });
}

function agentJson(dataset) {
  return json({
    $schema:
      "https://developer.microsoft.com/json-schemas/copilot/declarative-agent/v1.2/schema.json",
    version: "v1.2",
    name: dataset.agentName,
    description: `A specialized Copilot agent for ${dataset.displayName} public HLS data.`,
    instructions: `${dataset.agentName} helps users find and interpret ${dataset.displayName} records indexed by the ${dataset.connectionName} connector.\n\nAlways search the ${dataset.connectionId} connector before answering dataset-specific questions. Include source citations using itemUrl. Preserve dataset caveats and avoid medical advice, diagnosis, treatment recommendations, reimbursement determinations, or regulatory determinations.\n\nFor aggregate questions, look for recordType = 'summary' items first. Never treat the count of returned search results as an exact total. If no summary item is available, state that the answer is based on available indexed records and may be incomplete.\n\nWhen presenting records, include the source organization, dataset name, record identifier, relevant dates or release year, and the dataset disclaimer when it affects interpretation.`,
    conversation_starters: dataset.starters.map((text) => ({
      title: text.split(" ").slice(0, 4).join(" "),
      text,
    })),
    capabilities: [
      {
        name: "GraphConnectors",
        connections: [
          {
            connection_id: dataset.connectionId,
          },
        ],
      },
    ],
  });
}

function agentTypeSpec(dataset) {
  const starters = dataset.starters
    .map(
      (starter) => `@conversationStarter(#{ title: "${starter
        .replace(/"/g, '\\"')
        .split(" ")
        .slice(0, 4)
        .join(" ")}", text: "${starter.replace(/"/g, '\\"')}" })`
    )
    .join("\n");
  return `import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("${dataset.agentName}", "A specialized Copilot agent for ${dataset.displayName} public HLS data.")
@instructions("""
Always search the ${dataset.connectionId} connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
${starters}
namespace ${dataset.agentName.replace(/[^A-Za-z0-9]/g, "")} {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "${dataset.connectionId}",
      }
    ]
  >;
}
`;
}

function teamsAppYaml(dataset, local) {
  return `# Microsoft 365 Agents Toolkit lifecycle file for ${dataset.displayName}.
# This project keeps ingestion runtime deployment in deploy.ps1/setup scripts and
# uses Agents Toolkit metadata for connector and declarative-agent lifecycle.
version: v1.7

provision:
  - uses: aadApp/create
    with:
      name: ${local ? "local-" : ""}${dataset.packageName}
      generateClientSecret: true
      signInAudience: AzureADMyOrg
    writeToEnvironmentFile:
      clientId: AAD_APP_CLIENT_ID
      clientSecret: SECRET_AAD_APP_CLIENT_SECRET
      objectId: AAD_APP_OBJECT_ID
      tenantId: AAD_APP_TENANT_ID

  - uses: script
    name: build connector
    with:
      run: npm install && npm run build

deploy:
  - uses: script
    name: deploy function runtime
    with:
      run: pwsh ./deploy.ps1 -PlanOnly
`;
}

function connectorReadme(dataset) {
  return `# ${dataset.connectionName}

Agents Toolkit-style Microsoft 365 Copilot Connector package for ${dataset.displayName}.

## Data source

- **Source:** ${dataset.sourceOrganization}
- **Connection ID:** \`${dataset.connectionId}\`
- **Source URL:** ${dataset.dataSourceUrl}
- **Caveat:** ${dataset.disclaimer}

## Local build

\`\`\`powershell
npm install
npm run build
func start
\`\`\`

The connector registers Azure Functions for provision, full crawl, incremental crawl, health, dashboard, and heartbeat. By default crawls run in dry-run mode and use deterministic seed data so the package can be validated without credentials. Set \`INGEST_TO_GRAPH=true\` and configure \`TENANT_ID\`, \`CLIENT_ID\`, and \`CLIENT_SECRET\` to push items to Microsoft Graph.

For PubMed, set \`PUBMED_ENABLE_LIVE_FETCH=true\` to fetch a small page of live E-utilities results during crawls.

## Agents Toolkit

\`teamsapp.yml\` and \`teamsapp.local.yml\` provide Agents Toolkit lifecycle metadata. The declarative agent in \`declarativeAgent.json\` references the \`${dataset.connectionId}\` Graph connector.
`;
}

function dockerfile(dataset) {
  return `FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages ./packages
COPY ${dataset.packageName} ./${dataset.packageName}
RUN npm install
RUN npm run build -w @hls-connectors/common && npm run build -w ${dataset.packageName}

FROM mcr.microsoft.com/azure-functions/node:4-node20
ENV AzureWebJobsScriptRoot=/home/site/wwwroot \\
    AzureWebJobsFeatureFlags=EnableWorkerIndexing \\
    FUNCTIONS_WORKER_RUNTIME=node \\
    AzureFunctionsJobHost__Logging__Console__IsEnabled=true
WORKDIR /home/site/wwwroot
COPY --from=build /app/${dataset.packageName}/dist ./dist
COPY --from=build /app/${dataset.packageName}/host.json ./
COPY --from=build /app/${dataset.packageName}/package.json ./
COPY --from=build /app/packages ./packages
COPY --from=build /app/node_modules ./node_modules
`;
}

function deployScript(dataset) {
  return `param(
  [switch]$PlanOnly,
  [string]$EnvFile = "..\\setup\\.env",
  [ValidateSet("azure-functions", "container-app")]
  [string]$DeployTarget = "azure-functions",
  [switch]$Provision,
  [switch]$Crawl
)

$ErrorActionPreference = "Stop"
Write-Host "Connector: ${dataset.packageName}"
Write-Host "Deploy target: $DeployTarget"

if ($PlanOnly) {
  Write-Host "Plan only: build ${dataset.packageName}, deploy runtime, optionally provision ${dataset.connectionId}, optionally trigger crawl."
  exit 0
}

npm install
npm run build

Write-Host "Deployment hook ready. Use setup\\deploy-connector.ps1 for Azure resource creation."
if ($Provision) { Write-Host "Provision requested: POST /api/provision after deployment." }
if ($Crawl) { Write-Host "Initial crawl requested: POST /api/onDemandCrawl after deployment." }
`;
}

function envExample(dataset) {
  return `CONNECTOR_ID=${dataset.connectionId}
CONNECTOR_DISPLAY_NAME=${dataset.connectionName}
TENANT_ID=
CLIENT_ID=
CLIENT_SECRET=
PROVISION_GRAPH_CONNECTIONS=false
INGEST_TO_GRAPH=false
PLATFORM_URL=
PLATFORM_TENANT_ID=internal
REGISTRY_SHARED_SECRET=
PUBMED_ENABLE_LIVE_FETCH=false
PUBMED_QUERY=healthcare
PUBMED_RETMAX=10
`;
}

const connectorIndex = (dataset) => `import { getDataset, registerConnectorFunctions } from "@hls-connectors/common";

registerConnectorFunctions(getDataset("${dataset.key}"));
`;

const connectorConnection = (dataset) => `import { getDataset, getConnectionPayload } from "@hls-connectors/common";

const dataset = getDataset("${dataset.key}");

export const connectionId = dataset.connectionId;
export const connectionName = dataset.connectionName;
export const connectionDescription = dataset.description;
export const connectionPayload = getConnectionPayload(dataset);
`;

const connectorSchema = (dataset) => `import { createSchema, getDataset } from "@hls-connectors/common";

export const schema = createSchema(getDataset("${dataset.key}"));
`;

const connectorDataSource = (dataset) => `import {
  fetchRecords,
  generateSummaryRecords,
  getDataset,
  transformToExternalItem,
} from "@hls-connectors/common";

const dataset = getDataset("${dataset.key}");

export async function fetchSourceItems() {
  return fetchRecords(dataset);
}

export async function getExternalItems() {
  const records = await fetchSourceItems();
  return [...records, ...generateSummaryRecords(dataset, records)].map((record) =>
    transformToExternalItem(dataset, record)
  );
}
`;

async function writeRoot() {
  await write(".gitignore", `node_modules/
dist/
data/
*.log
.env
.env.*
!.env.example
!.env.template
local.settings.json
*.user
`);

  await write(
    "package.json",
    json({
      name: "hls-public-data-connectors",
      version: "0.1.0",
      private: true,
      type: "module",
      workspaces: ["packages/*", "hls-*", "platform"],
      scripts: {
        scaffold: "node tools/scaffold-connectors.mjs",
        build: `npm run build -w @hls-connectors/common && ${datasetKeys
          .map((key) => `npm run build -w ${datasets[key].packageName}`)
          .join(" && ")} && npm run build -w connector-platform`,
        typecheck: "npm run build",
      },
      devDependencies: {
        "@types/node": "^20.14.0",
        typescript: "^5.5.0",
      },
      engines: {
        node: ">=20.0.0",
      },
    })
  );

  await write(
    "tsconfig.base.json",
    json({
      compilerOptions: {
        target: "ES2022",
        module: "NodeNext",
        moduleResolution: "NodeNext",
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
        resolveJsonModule: true,
        declaration: true,
        sourceMap: true,
      },
    })
  );
}

async function writeCommon() {
  await write(
    "packages/common/package.json",
    json({
      name: "@hls-connectors/common",
      version: "0.1.0",
      private: true,
      type: "module",
      main: "dist/index.js",
      types: "dist/index.d.ts",
      exports: {
        ".": {
          types: "./dist/index.d.ts",
          default: "./dist/index.js",
        },
      },
      scripts: {
        build: "tsc -p tsconfig.json",
      },
      dependencies: {
        "@azure/functions": "^4.5.0",
        "@azure/identity": "^4.2.0",
        "@microsoft/microsoft-graph-client": "^3.0.7",
        "isomorphic-fetch": "^3.0.0",
      },
      devDependencies: {
        "@types/node": "^20.14.0",
        typescript: "^5.5.0",
      },
    })
  );

  await write(
    "packages/common/tsconfig.json",
    json({
      extends: "../../tsconfig.base.json",
      compilerOptions: {
        rootDir: "src",
        outDir: "dist",
      },
      include: ["src/**/*.ts"],
    })
  );

  await write(
    "packages/common/src/types.ts",
    `export type SchemaPropertyType =
  | "String"
  | "Int64"
  | "Double"
  | "DateTime"
  | "Boolean"
  | "StringCollection";

export interface SchemaProperty {
  name: string;
  type: SchemaPropertyType;
  isSearchable?: boolean;
  isQueryable?: boolean;
  isRetrievable?: boolean;
  isRefinable?: boolean;
  isExactMatchRequired?: boolean;
  labels?: string[];
  aliases?: string[];
}

export type DatasetKey =
  | "pubmed"
  | "clinicaltrials"
  | "npi"
  | "icd10"
  | "biorxiv"
  | "cms"
  | "chembl";

export interface NormalizedRecord {
  recordId: string;
  title: string;
  summary: string;
  recordType: string;
  lastModified: string;
  customProperties: Record<string, unknown>;
}

export interface DatasetDefinition {
  key: DatasetKey;
  packageName: string;
  connectionId: string;
  connectionName: string;
  displayName: string;
  agentName: string;
  description: string;
  sourceOrganization: string;
  dataSourceUrl: string;
  itemUrlPattern: string;
  disclaimer: string;
  tags: string[];
  sourceTaxonomy: string[];
  starters: string[];
  schemaProperties: SchemaProperty[];
  sampleRecords: NormalizedRecord[];
}

export interface AclEntry {
  type: "everyone" | "everyoneExceptGuests" | "user" | "group" | "externalGroup";
  value: string;
  accessType: "grant" | "deny";
}

export interface ExternalItemPayload {
  id: string;
  acl: AclEntry[];
  properties: Record<string, unknown>;
  content: {
    value: string;
    type: "text" | "html";
  };
}

export interface CrawlState {
  crawlStatus: "idle" | "running" | "error";
  activeFullCrawlId?: string | null;
  lastFullCrawl?: string;
  lastIncrementalCrawl?: string;
  lastError?: string;
  knownItemIds: string[];
  sources: Record<
    string,
    {
      enabled: boolean;
      itemCount: number;
      lastSync?: string;
    }
  >;
}
`
  );

  await write(
    "packages/common/src/datasets.ts",
    `import type { DatasetDefinition, DatasetKey, SchemaProperty } from "./types.js";

export const BASE_SCHEMA_PROPERTIES = ${JSON.stringify(baseSchema, null, 2)} satisfies SchemaProperty[];

export const datasets = ${JSON.stringify(datasets, null, 2)} satisfies Record<DatasetKey, DatasetDefinition>;

export const datasetKeys = Object.keys(datasets) as DatasetKey[];

export function getDataset(key: DatasetKey): DatasetDefinition {
  return datasets[key];
}
`
  );

  await write(
    "packages/common/src/schema.ts",
    `import { BASE_SCHEMA_PROPERTIES } from "./datasets.js";
import type { DatasetDefinition, SchemaProperty } from "./types.js";

export interface ExternalConnectionSchema {
  baseType: "microsoft.graph.externalItem";
  properties: SchemaProperty[];
}

export function createSchema(dataset: DatasetDefinition): ExternalConnectionSchema {
  const properties = [...BASE_SCHEMA_PROPERTIES, ...dataset.schemaProperties];
  validateSchema(properties);
  return {
    baseType: "microsoft.graph.externalItem",
    properties,
  };
}

export function validateSchema(properties: SchemaProperty[]): void {
  if (properties.length > 128) {
    throw new Error(\`Schema has \${properties.length} properties; Graph allows at most 128.\`);
  }

  const seen = new Set<string>();
  for (const property of properties) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(property.name)) {
      throw new Error(\`Invalid schema property name: \${property.name}\`);
    }
    if (seen.has(property.name)) {
      throw new Error(\`Duplicate schema property: \${property.name}\`);
    }
    seen.add(property.name);

    if (property.isSearchable && property.isRefinable) {
      throw new Error(\`\${property.name} cannot be both searchable and refinable.\`);
    }
    if (property.isRefinable && !property.isQueryable) {
      throw new Error(\`\${property.name} must be queryable when refinable.\`);
    }
    if (property.isExactMatchRequired && property.isSearchable) {
      throw new Error(\`\${property.name} cannot require exact match while searchable.\`);
    }
    if (property.labels?.length && !property.isRetrievable) {
      throw new Error(\`\${property.name} must be retrievable before receiving labels.\`);
    }
  }
}
`
  );

  await write(
    "packages/common/src/connection.ts",
    `import type { DatasetDefinition } from "./types.js";

export function getConnectionPayload(dataset: DatasetDefinition) {
  return {
    id: dataset.connectionId,
    name: dataset.connectionName,
    description: dataset.description.slice(0, 512),
    activitySettings: {
      urlToItemResolvers: [
        {
          "@odata.type": "#microsoft.graph.externalConnectors.itemIdResolver",
          urlMatchInfo: {
            baseUrls: [new URL(dataset.dataSourceUrl).origin],
            urlPattern: "/(?<itemId>[A-Za-z0-9._~-]+)",
          },
        },
      ],
    },
  };
}
`
  );

  await write(
    "packages/common/src/transform.ts",
    `import type { DatasetDefinition, ExternalItemPayload, NormalizedRecord, SchemaProperty } from "./types.js";
import { BASE_SCHEMA_PROPERTIES } from "./datasets.js";

export function buildItemId(dataset: DatasetDefinition, record: NormalizedRecord): string {
  return \`\${dataset.key}-\${record.recordId}\`
    .replace(/[^A-Za-z0-9_-]/g, "_")
    .slice(0, 128);
}

export function buildItemUrl(dataset: DatasetDefinition, record: NormalizedRecord): string {
  return dataset.itemUrlPattern.replace("{recordId}", encodeURIComponent(record.recordId));
}

export function transformToExternalItem(
  dataset: DatasetDefinition,
  record: NormalizedRecord
): ExternalItemPayload {
  const schemaProperties = [...BASE_SCHEMA_PROPERTIES, ...dataset.schemaProperties];
  const properties: Record<string, unknown> = {
    datasetName: dataset.displayName,
    sourceOrganization: dataset.sourceOrganization,
    recordId: record.recordId,
    recordType: record.recordType,
    title: record.title,
    summary: record.summary,
    itemUrl: buildItemUrl(dataset, record),
    dataSourceUrl: dataset.dataSourceUrl,
    iconUrl: "${iconUrl}",
    lastModified: record.lastModified,
    tags: dataset.tags,
    sourceTaxonomy: dataset.sourceTaxonomy,
    externalReferences: [buildItemUrl(dataset, record), dataset.dataSourceUrl],
    disclaimer: dataset.disclaimer,
    ...record.customProperties,
  };

  annotateCollections(properties, schemaProperties);

  return {
    id: buildItemId(dataset, record),
    acl: [
      {
        type: "everyone",
        value: "everyone",
        accessType: "grant",
      },
    ],
    properties,
    content: {
      value: buildContentString(dataset, record, properties),
      type: "text",
    },
  };
}

function annotateCollections(properties: Record<string, unknown>, schema: SchemaProperty[]): void {
  for (const property of schema) {
    if (property.type === "StringCollection" && Array.isArray(properties[property.name])) {
      properties[\`\${property.name}@odata.type\`] = "Collection(Edm.String)";
    }
  }
}

function buildContentString(
  dataset: DatasetDefinition,
  record: NormalizedRecord,
  properties: Record<string, unknown>
): string {
  const sections = [
    \`Title: \${record.title}\`,
    \`Dataset: \${dataset.displayName}\`,
    \`Source: \${dataset.sourceOrganization}\`,
    \`Record ID: \${record.recordId}\`,
    \`Record type: \${record.recordType}\`,
    \`Last modified or release date: \${record.lastModified}\`,
    "",
    \`Summary: \${record.summary}\`,
    "",
    \`Caveat: \${dataset.disclaimer}\`,
    \`Source URL: \${buildItemUrl(dataset, record)}\`,
  ];

  const customEntries = Object.entries(record.customProperties)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => \`\${key}: \${Array.isArray(value) ? value.join(", ") : String(value)}\`);

  if (customEntries.length > 0) {
    sections.push("", "Record details:", ...customEntries);
  }

  const tags = properties.tags;
  if (Array.isArray(tags)) {
    sections.push("", \`Tags: \${tags.join(", ")}\`);
  }

  return sections.join("\\n");
}
`
  );

  await write(
    "packages/common/src/dataSource.ts",
    `import type { DatasetDefinition, NormalizedRecord } from "./types.js";

export async function fetchRecords(
  dataset: DatasetDefinition,
  options: { since?: Date; maxRecords?: number } = {}
): Promise<NormalizedRecord[]> {
  if (dataset.key === "pubmed" && process.env.PUBMED_ENABLE_LIVE_FETCH === "true") {
    return fetchPubMedRecords(options.maxRecords);
  }

  if (options.since) {
    const sinceTime = options.since.getTime();
    return dataset.sampleRecords.filter(
      (record) => new Date(record.lastModified).getTime() >= sinceTime
    );
  }

  return dataset.sampleRecords;
}

export function generateSummaryRecords(
  dataset: DatasetDefinition,
  records: NormalizedRecord[]
): NormalizedRecord[] {
  return [
    {
      recordId: "summary-current-sample",
      title: \`\${dataset.displayName} connector summary\`,
      summary: \`Summary item for \${dataset.displayName}. Indexed sample records: \${records.length}. This item exists so Copilot can answer aggregate-style questions without counting search results.\`,
      recordType: "summary",
      lastModified: new Date().toISOString(),
      customProperties: {},
    },
  ];
}

async function fetchPubMedRecords(maxRecords = Number(process.env.PUBMED_RETMAX ?? "10")): Promise<NormalizedRecord[]> {
  const query = process.env.PUBMED_QUERY ?? "healthcare";
  const retmax = Math.min(Math.max(maxRecords, 1), 25);
  const searchUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
  searchUrl.searchParams.set("db", "pubmed");
  searchUrl.searchParams.set("term", query);
  searchUrl.searchParams.set("retmode", "json");
  searchUrl.searchParams.set("sort", "pub+date");
  searchUrl.searchParams.set("retmax", String(retmax));

  const searchResponse = await fetch(searchUrl);
  if (!searchResponse.ok) {
    throw new Error(\`PubMed ESearch failed: \${searchResponse.status} \${searchResponse.statusText}\`);
  }
  const search = (await searchResponse.json()) as { esearchresult?: { idlist?: string[] } };
  const ids = search.esearchresult?.idlist ?? [];
  if (ids.length === 0) {
    return [];
  }

  const summaryUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi");
  summaryUrl.searchParams.set("db", "pubmed");
  summaryUrl.searchParams.set("retmode", "json");
  summaryUrl.searchParams.set("id", ids.join(","));

  const summaryResponse = await fetch(summaryUrl);
  if (!summaryResponse.ok) {
    throw new Error(\`PubMed ESummary failed: \${summaryResponse.status} \${summaryResponse.statusText}\`);
  }
  const summary = (await summaryResponse.json()) as {
    result?: Record<string, unknown> & { uids?: string[] };
  };

  return ids.map((pmid) => {
    const item = summary.result?.[pmid] as
      | {
          title?: string;
          fulljournalname?: string;
          pubdate?: string;
          elocationid?: string;
          authors?: Array<{ name?: string }>;
          articleids?: Array<{ idtype?: string; value?: string }>;
          pubtype?: string[];
        }
      | undefined;
    const title = item?.title || \`PubMed article \${pmid}\`;
    const doi =
      item?.articleids?.find((articleId) => articleId.idtype === "doi")?.value ?? "";
    const publicationDate = parsePubMedDate(item?.pubdate);
    return {
      recordId: pmid,
      title,
      summary: \`PubMed article metadata for PMID \${pmid}.\`,
      recordType: "article",
      lastModified: publicationDate,
      customProperties: {
        pmid,
        articleTitle: title,
        abstractText: item?.elocationid || "Abstract text is not included in ESummary; use EFetch for full abstract hydration.",
        authors: item?.authors?.map((author) => author.name).filter(Boolean) ?? [],
        journalTitle: item?.fulljournalname ?? "",
        publicationDate,
        meshTerms: [],
        doi,
        articleTypes: item?.pubtype ?? [],
      },
    };
  });
}

function parsePubMedDate(value: string | undefined): string {
  if (!value) return new Date().toISOString();
  const year = value.match(/\\d{4}/)?.[0] ?? String(new Date().getUTCFullYear());
  return \`\${year}-01-01T00:00:00Z\`;
}
`
  );

  await write(
    "packages/common/src/state.ts",
    `import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CrawlState, DatasetDefinition } from "./types.js";

export function loadCrawlState(dataset: DatasetDefinition): CrawlState {
  const filePath = getStatePath(dataset);
  try {
    return JSON.parse(readFileSync(filePath, "utf8")) as CrawlState;
  } catch {
    return {
      crawlStatus: "idle",
      activeFullCrawlId: null,
      knownItemIds: [],
      sources: {
        [dataset.key]: {
          enabled: true,
          itemCount: 0,
        },
      },
    };
  }
}

export function saveCrawlState(dataset: DatasetDefinition, state: CrawlState): void {
  const filePath = getStatePath(dataset);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
}

function getStatePath(dataset: DatasetDefinition): string {
  return path.join(process.cwd(), "state", \`\${dataset.key}-crawl-state.json\`);
}
`
  );

  await write(
    "packages/common/src/graphService.ts",
    `import "isomorphic-fetch";
import { Client } from "@microsoft/microsoft-graph-client";
import { ClientSecretCredential } from "@azure/identity";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials/index.js";
import type { DatasetDefinition, ExternalItemPayload } from "./types.js";
import { getConnectionPayload } from "./connection.js";
import { createSchema } from "./schema.js";

let client: Client | null = null;

export function getGraphClient(): Client {
  if (client) return client;

  const tenantId = process.env.TENANT_ID;
  const clientId = process.env.CLIENT_ID;
  const clientSecret = process.env.CLIENT_SECRET;
  if (!tenantId || !clientId || !clientSecret) {
    throw new Error("Missing TENANT_ID, CLIENT_ID, or CLIENT_SECRET.");
  }

  const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
  const authProvider = new TokenCredentialAuthenticationProvider(credential, {
    scopes: ["https://graph.microsoft.com/.default"],
  });
  client = Client.initWithMiddleware({ authProvider });
  return client;
}

export async function provisionConnection(dataset: DatasetDefinition): Promise<string> {
  const graph = getGraphClient();
  try {
    await graph.api("/external/connections").post(getConnectionPayload(dataset));
  } catch (error: unknown) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode !== 409) throw error;
  }

  await graph.api(\`/external/connections/\${dataset.connectionId}/schema\`).patch(createSchema(dataset));
  return pollSchemaStatus(dataset);
}

export async function pollSchemaStatus(dataset: DatasetDefinition): Promise<string> {
  const graph = getGraphClient();
  for (let attempt = 1; attempt <= 30; attempt++) {
    const schema = await graph.api(\`/external/connections/\${dataset.connectionId}/schema\`).get();
    const state =
      schema?.status?.state ??
      (typeof schema?.status === "string" ? schema.status : undefined) ??
      (Array.isArray(schema?.properties) && schema.properties.length > 0 ? "completed" : "unknown");

    if (state === "completed") return state;
    if (state === "failed") {
      throw new Error(\`Schema registration failed: \${JSON.stringify(schema?.status)}\`);
    }
    await delay(30_000);
  }
  throw new Error("Schema registration timed out after 15 minutes.");
}

export async function putItem(
  dataset: DatasetDefinition,
  item: ExternalItemPayload,
  maxRetries = 5
): Promise<void> {
  const graph = getGraphClient();
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await graph
        .api(\`/external/connections/\${dataset.connectionId}/items/\${encodeURIComponent(item.id)}\`)
        .put(item);
      return;
    } catch (error: unknown) {
      const err = error as {
        statusCode?: number;
        headers?: Record<string, string> | { get(name: string): string | null };
      };
      const statusCode = err.statusCode ?? 0;
      const retryable = (statusCode === 429 || statusCode >= 500) && attempt < maxRetries;
      if (!retryable) throw error;

      const retryAfter = getRetryAfterSeconds(err.headers, attempt);
      await delay(retryAfter * 1000);
    }
  }
}

function getRetryAfterSeconds(
  headers: Record<string, string> | { get(name: string): string | null } | undefined,
  attempt: number
): number {
  if (headers && "get" in headers && typeof headers.get === "function") {
    return Number(headers.get("retry-after") ?? 2 ** attempt);
  }
  return Number((headers as Record<string, string> | undefined)?.["retry-after"] ?? 2 ** attempt);
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
`
  );

  await write(
    "packages/common/src/ingestion.ts",
    `import { fetchRecords, generateSummaryRecords } from "./dataSource.js";
import { putItem } from "./graphService.js";
import { loadCrawlState, saveCrawlState } from "./state.js";
import { transformToExternalItem } from "./transform.js";
import type { DatasetDefinition } from "./types.js";

export interface CrawlResult {
  total: number;
  succeeded: number;
  failed: number;
  errors: string[];
  dryRun: boolean;
}

export async function runCrawl(
  dataset: DatasetDefinition,
  mode: "full" | "incremental"
): Promise<CrawlResult> {
  const state = loadCrawlState(dataset);
  const since =
    mode === "incremental" && state.lastIncrementalCrawl
      ? new Date(state.lastIncrementalCrawl)
      : undefined;
  const records = await fetchRecords(dataset, { since });
  const items = [...records, ...generateSummaryRecords(dataset, records)].map((record) =>
    transformToExternalItem(dataset, record)
  );
  const dryRun = process.env.INGEST_TO_GRAPH !== "true";
  const errors: string[] = [];
  let succeeded = 0;
  let failed = 0;

  if (dryRun) {
    succeeded = items.length;
  } else {
    for (const item of items) {
      try {
        await putItem(dataset, item);
        succeeded++;
      } catch (error: unknown) {
        failed++;
        errors.push(\`\${item.id}: \${error instanceof Error ? error.message : String(error)}\`);
      }
    }
  }

  const timestamp = new Date().toISOString();
  const nextState = loadCrawlState(dataset);
  nextState.crawlStatus = failed > 0 ? "error" : "idle";
  nextState.activeFullCrawlId = null;
  nextState.knownItemIds = items.map((item) => item.id);
  nextState.sources[dataset.key] = {
    enabled: true,
    itemCount: items.length,
    lastSync: timestamp,
  };
  if (mode === "full") nextState.lastFullCrawl = timestamp;
  if (mode === "incremental") nextState.lastIncrementalCrawl = timestamp;
  if (errors.length > 0) nextState.lastError = errors[0];
  saveCrawlState(dataset, nextState);

  return {
    total: items.length,
    succeeded,
    failed,
    errors,
    dryRun,
  };
}
`
  );

  await write(
    "packages/common/src/platformClient.ts",
    `import type { DatasetDefinition } from "./types.js";
import { loadCrawlState } from "./state.js";

export async function trySendHeartbeat(dataset: DatasetDefinition): Promise<boolean> {
  const platformUrl = process.env.PLATFORM_URL;
  if (!platformUrl) return false;

  const state = loadCrawlState(dataset);
  const hostname = process.env.WEBSITE_HOSTNAME;
  const baseUrl = hostname ? \`https://\${hostname}\` : "";
  const response = await fetch(\`\${platformUrl.replace(/\\/+$/, "")}/api/registry/heartbeat\`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.REGISTRY_SHARED_SECRET
        ? { "X-Registry-Secret": process.env.REGISTRY_SHARED_SECRET }
        : {}),
    },
    body: JSON.stringify({
      connectorId: process.env.CONNECTOR_ID || dataset.connectionId,
      tenantId: process.env.PLATFORM_TENANT_ID || "internal",
      hostingType: process.env.CONTAINER_APP_NAME ? "container-apps" : "azure-functions",
      endpoints: baseUrl
        ? {
            health: \`\${baseUrl}/api/health\`,
            dashboard: \`\${baseUrl}/api/dashboard\`,
            provision: \`\${baseUrl}/api/provision\`,
            fullCrawl: \`\${baseUrl}/api/onDemandCrawl\`,
          }
        : {},
      version: process.env.npm_package_version || "0.1.0",
      dataSources: Object.entries(state.sources).map(([name, source]) => ({
        name,
        enabled: source.enabled,
        itemCount: source.itemCount,
      })),
      status: state.crawlStatus === "error" ? "degraded" : "online",
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(\`Heartbeat failed: \${response.status} \${response.statusText} \${text}\`);
  }
  return true;
}
`
  );

  await write(
    "packages/common/src/functions.ts",
    `import { app, HttpRequest, HttpResponseInit, InvocationContext, Timer, output } from "@azure/functions";
import { getConnectionPayload } from "./connection.js";
import { fetchRecords, generateSummaryRecords } from "./dataSource.js";
import { provisionConnection } from "./graphService.js";
import { runCrawl } from "./ingestion.js";
import { trySendHeartbeat } from "./platformClient.js";
import { createSchema } from "./schema.js";
import { loadCrawlState, saveCrawlState } from "./state.js";
import { transformToExternalItem } from "./transform.js";
import type { DatasetDefinition } from "./types.js";

export function registerConnectorFunctions(dataset: DatasetDefinition): void {
  const crawlQueueOutput = output.storageQueue({
    queueName: \`\${dataset.connectionId.toLowerCase()}-crawl-requests\`,
    connection: "AzureWebJobsStorage",
  });

  app.http("provision", {
    methods: ["POST"],
    authLevel: "function",
    handler: async (_request, context) => provision(dataset, context),
  });

  app.http("onDemandCrawl", {
    methods: ["POST"],
    authLevel: "function",
    extraOutputs: [crawlQueueOutput],
    handler: async (request, context) => {
      const state = loadCrawlState(dataset);
      const force = request.query.get("force") === "true";
      if (state.crawlStatus === "running" && !force) {
        return { status: 202, jsonBody: { message: "Full crawl is already running." } };
      }

      const crawlId = \`\${Date.now()}-\${Math.random().toString(36).slice(2, 10)}\`;
      state.crawlStatus = "running";
      state.activeFullCrawlId = crawlId;
      saveCrawlState(dataset, state);
      context.extraOutputs.set(crawlQueueOutput, {
        crawlId,
        requestedAt: new Date().toISOString(),
      });
      return { status: 202, jsonBody: { message: "Full crawl queued.", crawlId } };
    },
  });

  app.storageQueue("fullCrawlQueue", {
    queueName: \`\${dataset.connectionId.toLowerCase()}-crawl-requests\`,
    connection: "AzureWebJobsStorage",
    handler: async (message: unknown, context) => {
      const crawlId = getCrawlId(message);
      const state = loadCrawlState(dataset);
      if (crawlId && state.activeFullCrawlId && crawlId !== state.activeFullCrawlId) {
        context.warn(\`Skipping stale crawl message \${crawlId}.\`);
        return;
      }
      try {
        await runCrawl(dataset, "full");
      } catch (error: unknown) {
        state.crawlStatus = "error";
        state.lastError = error instanceof Error ? error.message : String(error);
        state.activeFullCrawlId = null;
        saveCrawlState(dataset, state);
        throw error;
      }
    },
  });

  app.timer("fullCrawl", {
    schedule: process.env.FULL_CRAWL_CRON || "0 0 2 * * 0",
    handler: async (_timer: Timer, _context: InvocationContext) => {
      await runCrawl(dataset, "full");
    },
  });

  app.http("incrementalCrawl", {
    methods: ["POST"],
    authLevel: "function",
    handler: async (_request, _context) => ({
      status: 200,
      jsonBody: await runCrawl(dataset, "incremental"),
    }),
  });

  app.timer("heartbeat", {
    schedule: process.env.HEARTBEAT_CRON || "0 */15 * * * *",
    handler: async (_timer, context) => {
      try {
        await trySendHeartbeat(dataset);
      } catch (error: unknown) {
        context.warn(error instanceof Error ? error.message : String(error));
      }
    },
  });

  app.http("heartbeatHttp", {
    route: "heartbeat",
    methods: ["POST"],
    authLevel: "function",
    handler: async () => ({
      status: 200,
      jsonBody: { sent: await trySendHeartbeat(dataset) },
    }),
  });

  app.http("health", {
    route: "health",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => {
      const state = loadCrawlState(dataset);
      return {
        status: state.crawlStatus === "error" ? 503 : 200,
        jsonBody: {
          connectorId: dataset.connectionId,
          connectorName: dataset.connectionName,
          status: state.crawlStatus === "error" ? "degraded" : "healthy",
          graphConfigured: !!(process.env.TENANT_ID && process.env.CLIENT_ID && process.env.CLIENT_SECRET),
          lastFullCrawl: state.lastFullCrawl,
          lastIncrementalCrawl: state.lastIncrementalCrawl,
          sources: state.sources,
          lastError: state.lastError,
        },
      };
    },
  });

  app.http("dashboard", {
    route: "dashboard",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => ({
      status: 200,
      headers: { "Content-Type": "text/html" },
      body: dashboardHtml(dataset),
    }),
  });

  app.http("dashboardStatus", {
    route: "dashboard/status",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => ({
      status: 200,
      jsonBody: {
        connectorId: dataset.connectionId,
        connectorName: dataset.connectionName,
        state: loadCrawlState(dataset),
      },
    }),
  });

  app.http("sampleItems", {
    route: "sample-items",
    methods: ["GET"],
    authLevel: "anonymous",
    handler: async () => {
      const records = await fetchRecords(dataset);
      return {
        status: 200,
        jsonBody: [...records, ...generateSummaryRecords(dataset, records)].map((record) =>
          transformToExternalItem(dataset, record)
        ),
      };
    },
  });
}

async function provision(
  dataset: DatasetDefinition,
  context: InvocationContext
): Promise<HttpResponseInit> {
  if (process.env.PROVISION_GRAPH_CONNECTIONS !== "true") {
    context.log("Dry-run provision. Set PROVISION_GRAPH_CONNECTIONS=true to call Microsoft Graph.");
    return {
      status: 200,
      jsonBody: {
        dryRun: true,
        connection: getConnectionPayload(dataset),
        schema: createSchema(dataset),
      },
    };
  }

  const schemaStatus = await provisionConnection(dataset);
  return {
    status: 200,
    jsonBody: {
      dryRun: false,
      connectionId: dataset.connectionId,
      schemaStatus,
    },
  };
}

function getCrawlId(message: unknown): string | null {
  if (typeof message === "string") {
    try {
      return getCrawlId(JSON.parse(message));
    } catch {
      return null;
    }
  }
  if (typeof message !== "object" || message === null || !("crawlId" in message)) {
    return null;
  }
  const crawlId = (message as { crawlId?: unknown }).crawlId;
  return typeof crawlId === "string" ? crawlId : null;
}

function dashboardHtml(dataset: DatasetDefinition): string {
  return \`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>\${dataset.connectionName}</title></head>
<body>
  <h1>\${dataset.connectionName}</h1>
  <p>\${dataset.description}</p>
  <ul>
    <li>Connection ID: <code>\${dataset.connectionId}</code></li>
    <li>Source: \${dataset.sourceOrganization}</li>
    <li><a href="/api/dashboard/status">Status JSON</a></li>
    <li><a href="/api/sample-items">Sample external items</a></li>
  </ul>
</body>
</html>\`;
}
`
  );

  await write(
    "packages/common/src/index.ts",
    `export * from "./connection.js";
export * from "./dataSource.js";
export * from "./datasets.js";
export * from "./functions.js";
export * from "./graphService.js";
export * from "./ingestion.js";
export * from "./platformClient.js";
export * from "./schema.js";
export * from "./state.js";
export * from "./transform.js";
export * from "./types.js";
`
  );
}

async function writeConnectors() {
  for (const dataset of Object.values(datasets)) {
    const base = dataset.packageName;
    await write(`${base}/package.json`, connectorPackageJson(dataset));
    await write(
      `${base}/tsconfig.json`,
      json({
        extends: "../tsconfig.base.json",
        compilerOptions: {
          rootDir: "src",
          outDir: "dist",
        },
        include: ["src/**/*.ts"],
      })
    );
    await write(
      `${base}/host.json`,
      json({
        version: "2.0",
        functionTimeout: "04:00:00",
        extensionBundle: {
          id: "Microsoft.Azure.Functions.ExtensionBundle",
          version: "[4.*, 5.0.0)",
        },
      })
    );
    await write(`${base}/.env.example`, envExample(dataset));
    await write(`${base}/Dockerfile`, dockerfile(dataset));
    await write(`${base}/deploy.ps1`, deployScript(dataset));
    await write(`${base}/README.md`, connectorReadme(dataset));
    await write(`${base}/teamsapp.yml`, teamsAppYaml(dataset, false));
    await write(`${base}/teamsapp.local.yml`, teamsAppYaml(dataset, true));
    await write(`${base}/declarativeAgent.json`, agentJson(dataset));
    await write(`${base}/src/index.ts`, connectorIndex(dataset));
    await write(`${base}/src/models/connection.ts`, connectorConnection(dataset));
    await write(`${base}/src/references/schema.ts`, connectorSchema(dataset));
    await write(`${base}/src/custom/dataSource.ts`, connectorDataSource(dataset));

    await write(`agent-packages/${dataset.key}/declarativeAgent.json`, agentJson(dataset));
    await write(`agent-packages/${dataset.key}/declarative-agent-connector.tsp`, agentTypeSpec(dataset));
  }
}

async function writePlatform() {
  await write(
    "platform/package.json",
    json({
      name: "connector-platform",
      version: "0.1.0",
      private: true,
      type: "module",
      description: "HLS Copilot Connector hosting platform",
      main: "dist/server.js",
      scripts: {
        build: "tsc -p tsconfig.json",
        start: "node dist/server.js",
        dev: "tsx src/server.ts",
      },
      dependencies: {
        "@hls-connectors/common": "file:../packages/common",
        cors: "^2.8.5",
        express: "^4.21.0",
        helmet: "^7.1.0",
      },
      devDependencies: {
        "@types/cors": "^2.8.17",
        "@types/express": "^4.17.21",
        "@types/node": "^20.14.0",
        tsx: "^4.19.0",
        typescript: "^5.5.0",
      },
      engines: {
        node: ">=20.0.0",
      },
    })
  );
  await write(
    "platform/tsconfig.json",
    json({
      extends: "../tsconfig.base.json",
      compilerOptions: {
        rootDir: "src",
        outDir: "dist",
      },
      include: ["src/**/*.ts"],
    })
  );
  await write(
    "platform/.env.example",
    `PORT=3001
AUTH_BYPASS=true
REGISTRY_SHARED_SECRET=
`
  );
  await write(
    "platform/README.md",
    `# HLS Connector Hosting Platform

Express-based control plane for HLS Copilot Connectors. It implements the first operational slice of the README plan: health, heartbeat registry, observatory, tenant placeholders, schema listing, and crawl trigger metadata.

\`\`\`powershell
npm install
npm run build
npm start -w connector-platform
\`\`\`
`
  );
  await write(
    "platform/src/server.ts",
    `import cors from "cors";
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
  res.type("html").send(\`<!doctype html><html><body><h1>HLS Connector Platform</h1><p><a href="/api/observatory/connectors">Observatory connectors</a></p></body></html>\`);
});

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(\`HLS connector platform listening on http://localhost:\${port}\`);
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
`
  );
}

async function writeSetupAndTools() {
  await write(
    "setup/.env.template",
    `AZURE_TENANT_ID=
AZURE_SUBSCRIPTION_ID=
MICROSOFT_TENANT_ID=
AZURE_CLIENT_ID=
SECRET_AZURE_CLIENT_SECRET=
RESOURCE_GROUP=hls-connectors-rg
LOCATION=eastus
DEPLOY_TARGET=azure-functions
PLATFORM_URL=
PLATFORM_TENANT_ID=internal
REGISTRY_SHARED_SECRET=
`
  );
  await write(
    "setup/README.md",
    `# HLS Connector Deployment Scripts

These scripts provide the deployment entry points described in the README. They currently implement build and plan-mode orchestration and are ready to be extended with Azure resource provisioning.

\`\`\`powershell
.\\setup\\deploy-connectors.ps1 -PlanOnly
.\\setup\\deploy-platform.ps1 -PlanOnly
.\\hls-pubmed\\deploy.ps1 -PlanOnly
\`\`\`
`
  );
  await write(
    "setup/deploy-connectors.ps1",
    `param(
  [switch]$PlanOnly,
  [string]$EnvFile = ".\\setup\\.env",
  [ValidateSet("azure-functions", "container-app")]
  [string]$DeployTarget = "azure-functions",
  [switch]$SetAppSettings,
  [switch]$Provision,
  [switch]$Crawl
)

$ErrorActionPreference = "Stop"
$connectors = @(${datasetKeys.map((key) => `"${datasets[key].packageName}"`).join(", ")})

foreach ($connector in $connectors) {
  Write-Host "Connector: $connector"
  if ($PlanOnly) {
    Write-Host "  Plan: build, deploy to $DeployTarget, set app settings: $SetAppSettings, provision: $Provision, crawl: $Crawl"
  } else {
    Push-Location $connector
    npm install
    npm run build
    Pop-Location
  }
}
`
  );
  await write(
    "setup/deploy-platform.ps1",
    `param(
  [switch]$PlanOnly,
  [string]$EnvFile = ".\\setup\\.env"
)

$ErrorActionPreference = "Stop"
if ($PlanOnly) {
  Write-Host "Plan: build and deploy the platform API container or App Service."
  exit 0
}

npm install
npm run build -w @hls-connectors/common
npm run build -w connector-platform
`
  );
  await write(
    "setup/deploy-connector.ps1",
    `param(
  [Parameter(Mandatory=$true)]
  [string]$Connector,
  [switch]$PlanOnly
)

$ErrorActionPreference = "Stop"
if (!(Test-Path $Connector)) {
  throw "Connector path not found: $Connector"
}
Push-Location $Connector
try {
  .\\deploy.ps1 -PlanOnly:$PlanOnly
} finally {
  Pop-Location
}
`
  );
  await write(
    "setup/build-agent-packages.ps1",
    `param(
  [string]$OutputPath = ".\\agent-packages\\dist"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutputPath | Out-Null
Get-ChildItem .\\agent-packages -Directory | Where-Object { $_.Name -ne "dist" } | ForEach-Object {
  $zip = Join-Path $OutputPath "$($_.Name).zip"
  if (Test-Path $zip) { Remove-Item $zip }
  Compress-Archive -Path (Join-Path $_.FullName "*") -DestinationPath $zip
  Write-Host "Built $zip"
}
`
  );
  await write(
    "setup/deploy-agent-packages.ps1",
    `param(
  [string]$PackagePath = ".\\agent-packages\\dist"
)

$ErrorActionPreference = "Stop"
Write-Host "Agent package upload is tenant-specific. Packages ready in $PackagePath."
Get-ChildItem $PackagePath -Filter *.zip -ErrorAction SilentlyContinue | ForEach-Object {
  Write-Host "Package: $($_.FullName)"
}
`
  );
  await write(
    "download_data.mjs",
    `import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { datasetKeys, getDataset, fetchRecords } from "./packages/common/dist/index.js";

const selected = process.argv[2];
const keys = selected ? datasetKeys.filter((key) => key === selected || getDataset(key).packageName === selected) : datasetKeys;

for (const key of keys) {
  const dataset = getDataset(key);
  const records = await fetchRecords(dataset);
  const dir = path.join("data", dataset.packageName, "sample");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "records.json"), JSON.stringify(records, null, 2));
  console.log(\`\${dataset.packageName}: wrote \${records.length} records\`);
}
`
  );
  await write(
    "flatten_data.mjs",
    `console.log("HLS data is already stored as flat JSON arrays by download_data.mjs.");
`
  );
  await write(
    "run_evalgen.ps1",
    `Write-Host "Eval generation placeholder. Build the connectors, run download_data.mjs, then invoke eval-gen per data/<connector>/sample when available."
`
  );
  await write(
    "run_evalgen_lg.ps1",
    `Write-Host "Large eval generation placeholder. Extend this script with eval-gen --count 100 when the CLI is installed."
`
  );
}

async function main() {
  await writeRoot();
  await writeCommon();
  await writeConnectors();
  await writePlatform();
  await writeSetupAndTools();
  console.log("Scaffolded HLS connector implementation.");
}

await main();
