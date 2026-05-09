import JSZip from "jszip";
import type { DatasetDefinition, NormalizedRecord } from "./types.js";

const ICD10_ZIP_URL = "https://www.cms.gov/files/zip/2025-code-descriptions-tabular-order.zip";
const PUBMED_SUMMARY_PAGE_SIZE = 500;
const CLINICAL_TRIALS_PAGE_SIZE = 1000;
const NPI_PAGE_SIZE = 200;
const CMS_PAGE_SIZE = 500;
const CHEMBL_PAGE_SIZE = 1000;
const SOURCE_FETCH_RETRIES = 5;

interface FetchOptions {
  since?: Date;
  maxRecords?: number;
}

interface ChemblResponse {
  molecules?: unknown[];
  page_meta?: {
    next?: string | null;
  };
}

export async function fetchRecords(
  dataset: DatasetDefinition,
  options: FetchOptions = {}
): Promise<NormalizedRecord[]> {
  const records: NormalizedRecord[] = [];
  for await (const batch of fetchRecordBatches(dataset, options)) {
    records.push(...batch);
  }
  return records;
}

export async function* fetchRecordBatches(
  dataset: DatasetDefinition,
  options: FetchOptions = {}
): AsyncGenerator<NormalizedRecord[]> {
  const liveFetchEnabled = process.env.HLS_ENABLE_LIVE_FETCH === "true" || process.env.INGEST_TO_GRAPH === "true";
  if (!liveFetchEnabled) {
    const records = filterSince(dataset.sampleRecords, options.since);
    if (records.length > 0) yield limitBatch(records, 0, options.maxRecords);
    return;
  }

  let emitted = 0;
  for await (const batch of fetchLiveRecordBatches(dataset, options.maxRecords)) {
    const filtered = filterSince(batch, options.since);
    const limited = limitBatch(filtered, emitted, options.maxRecords);
    if (limited.length > 0) {
      emitted += limited.length;
      yield limited;
    }
    if (hasReachedLimit(emitted, options.maxRecords)) return;
  }
}

export function generateSummaryRecords(
  dataset: DatasetDefinition,
  records: NormalizedRecord[]
): NormalizedRecord[] {
  return [
    {
      recordId: "summary-current",
      title: `${dataset.displayName} connector summary`,
      summary: `Summary item for ${dataset.displayName}. Indexed live records in this crawl: ${records.length}. This item exists so Copilot can answer aggregate-style questions without counting search results.`,
      recordType: "summary",
      lastModified: new Date().toISOString(),
      customProperties: {},
    },
  ];
}

export function generateSummaryRecordForCount(
  dataset: DatasetDefinition,
  recordCount: number
): NormalizedRecord {
  return {
    recordId: "summary-current",
    title: `${dataset.displayName} connector summary`,
    summary: `Summary item for ${dataset.displayName}. Indexed live records in this crawl: ${recordCount}. This item exists so Copilot can answer aggregate-style questions without counting search results.`,
    recordType: "summary",
    lastModified: new Date().toISOString(),
    customProperties: {},
  };
}

async function* fetchLiveRecordBatches(
  dataset: DatasetDefinition,
  maxRecords: number | undefined
): AsyncGenerator<NormalizedRecord[]> {
  switch (dataset.key) {
    case "pubmed":
      yield* fetchPubMedRecordBatches(maxRecords);
      return;
    case "clinicaltrials":
      yield* fetchClinicalTrialsRecordBatches(maxRecords);
      return;
    case "npi":
      yield* fetchNpiRecordBatches(maxRecords);
      return;
    case "icd10":
      yield* fetchIcd10RecordBatches(maxRecords);
      return;
    case "biorxiv":
      yield* fetchBiorxivRecordBatches(maxRecords);
      return;
    case "cms":
      yield* fetchCmsRecordBatches(maxRecords);
      return;
    case "chembl":
      yield* fetchChemblRecordBatches(maxRecords);
      return;
  }
}

async function* fetchPubMedRecordBatches(maxRecords?: number): AsyncGenerator<NormalizedRecord[]> {
  const query = process.env.PUBMED_QUERY ?? "healthcare";
  const searchUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
  searchUrl.searchParams.set("db", "pubmed");
  searchUrl.searchParams.set("term", query);
  searchUrl.searchParams.set("retmode", "json");
  searchUrl.searchParams.set("sort", "pub+date");
  searchUrl.searchParams.set("retmax", "0");
  searchUrl.searchParams.set("usehistory", "y");
  if (process.env.PUBMED_API_KEY) {
    searchUrl.searchParams.set("api_key", process.env.PUBMED_API_KEY);
  }

  const search = await fetchJson<{
    esearchresult?: { count?: string; querykey?: string; webenv?: string };
  }>(searchUrl);
  const history = search.esearchresult;
  const totalAvailable = Number(history?.count ?? 0);
  const queryKey = history?.querykey;
  const webEnv = history?.webenv;
  if (!totalAvailable || !queryKey || !webEnv) return;

  const totalToFetch = maxRecords === undefined ? totalAvailable : Math.min(totalAvailable, maxRecords);
  for (let retstart = 0; retstart < totalToFetch; retstart += PUBMED_SUMMARY_PAGE_SIZE) {
    const retmax = Math.min(PUBMED_SUMMARY_PAGE_SIZE, totalToFetch - retstart);
    const summaryUrl = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi");
    summaryUrl.searchParams.set("db", "pubmed");
    summaryUrl.searchParams.set("retmode", "json");
    summaryUrl.searchParams.set("query_key", queryKey);
    summaryUrl.searchParams.set("WebEnv", webEnv);
    summaryUrl.searchParams.set("retstart", String(retstart));
    summaryUrl.searchParams.set("retmax", String(retmax));
    if (process.env.PUBMED_API_KEY) {
      summaryUrl.searchParams.set("api_key", process.env.PUBMED_API_KEY);
    }

    const summary = await fetchJson<{ result?: Record<string, unknown> & { uids?: string[] } }>(summaryUrl);
    const ids = summary.result?.uids ?? [];
    const records = ids.map((pmid) => mapPubMedRecord(pmid, asRecord(summary.result?.[pmid])));
    if (records.length > 0) yield records;
  }
}

function mapPubMedRecord(pmid: string, item: Record<string, unknown>): NormalizedRecord {
  const title = asString(item.title) || `PubMed article ${pmid}`;
  const articleIds = asArray(item.articleids).map(asRecord);
  const doi = asString(articleIds.find((articleId) => articleId.idtype === "doi")?.value);
  const publicationDate = normalizeDate(asString(item.pubdate), "2026-01-01T00:00:00Z");
  const authors = asArray(item.authors)
    .map((author) => asString(asRecord(author).name))
    .filter(Boolean);
  const articleTypes = asStringArray(item.pubtype);

  return {
    recordId: pmid,
    title,
    summary: `PubMed article metadata for PMID ${pmid}. Journal: ${asString(item.fulljournalname) || "unknown"}.`,
    recordType: "article",
    lastModified: publicationDate,
    customProperties: {
      pmid,
      articleTitle: title,
      abstractText:
        asString(item.elocationid) ||
        "Abstract text is not included in PubMed ESummary; use the PubMed source link for full abstract details.",
      authors,
      journalTitle: asString(item.fulljournalname),
      publicationDate,
      meshTerms: [],
      doi,
      articleTypes,
    },
  };
}

async function* fetchClinicalTrialsRecordBatches(maxRecords?: number): AsyncGenerator<NormalizedRecord[]> {
  let emitted = 0;
  let pageToken = "";
  do {
    const url = new URL("https://clinicaltrials.gov/api/v2/studies");
    url.searchParams.set("query.term", process.env.CLINICALTRIALS_QUERY ?? "cancer");
    url.searchParams.set("pageSize", String(CLINICAL_TRIALS_PAGE_SIZE));
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const data = await fetchJson<{ studies?: unknown[]; nextPageToken?: string }>(url);
    const records = limitBatch((data.studies ?? []).map(mapClinicalTrialRecord), emitted, maxRecords);
    if (records.length > 0) {
      emitted += records.length;
      yield records;
    }
    pageToken = hasReachedLimit(emitted, maxRecords) ? "" : data.nextPageToken ?? "";
  } while (pageToken);
}

function mapClinicalTrialRecord(study: unknown): NormalizedRecord {
  const protocol = asRecord(asRecord(study).protocolSection);
  const identification = asRecord(protocol.identificationModule);
  const status = asRecord(protocol.statusModule);
  const sponsor = asRecord(protocol.sponsorCollaboratorsModule);
  const description = asRecord(protocol.descriptionModule);
  const conditions = asRecord(protocol.conditionsModule);
  const design = asRecord(protocol.designModule);
  const arms = asRecord(protocol.armsInterventionsModule);
  const eligibility = asRecord(protocol.eligibilityModule);
  const contacts = asRecord(protocol.contactsLocationsModule);

  const nctId = asString(identification.nctId);
  const title = asString(identification.briefTitle) || asString(identification.officialTitle) || nctId;
  const startDate = normalizeDate(asString(asRecord(status.startDateStruct).date), "1900-01-01T00:00:00Z");
  const completionDate = normalizeDate(
    asString(asRecord(status.completionDateStruct).date),
    startDate
  );
  const locations = asArray(contacts.locations)
    .map(asRecord)
    .map((location) =>
      [location.facility, location.city, location.state, location.country].map(asString).filter(Boolean).join(", ")
    )
    .filter(Boolean);

  return {
    recordId: nctId,
    title,
    summary: asString(description.briefSummary) || asString(description.detailedDescription) || title,
    recordType: "study",
    lastModified: normalizeDate(asString(status.lastUpdateSubmitDate), startDate),
    customProperties: {
      nctId,
      briefTitle: title,
      conditions: asStringArray(conditions.conditions),
      interventions: asArray(arms.interventions)
        .map((intervention) => asString(asRecord(intervention).name))
        .filter(Boolean),
      studyPhase: asStringArray(design.phases).join(", ") || "Not applicable",
      overallStatus: asString(status.overallStatus),
      sponsorName: asString(asRecord(sponsor.leadSponsor).name),
      locations,
      eligibilitySummary: asString(eligibility.eligibilityCriteria).slice(0, 4000),
      startDate,
      completionDate,
    },
  };
}

async function* fetchNpiRecordBatches(maxRecords?: number): AsyncGenerator<NormalizedRecord[]> {
  const seenNpis = new Set<string>();
  let emitted = 0;
  for (let skip = 0; !hasReachedLimit(emitted, maxRecords); skip += NPI_PAGE_SIZE) {
    const url = new URL("https://npiregistry.cms.hhs.gov/api/");
    url.searchParams.set("version", "2.1");
    url.searchParams.set("city", process.env.NPI_CITY ?? "Seattle");
    url.searchParams.set("state", process.env.NPI_STATE ?? "WA");
    url.searchParams.set("limit", String(NPI_PAGE_SIZE));
    url.searchParams.set("skip", String(skip));

    const data = await fetchJson<{ results?: unknown[] }>(url);
    const results = data.results ?? [];
    if (results.length === 0) break;

    const records: NormalizedRecord[] = [];
    for (const provider of results) {
      if (hasReachedLimit(emitted + records.length, maxRecords)) break;
      const record = mapNpiRecord(provider);
      if (seenNpis.has(record.recordId)) continue;
      seenNpis.add(record.recordId);
      records.push(record);
    }

    if (records.length > 0) {
      emitted += records.length;
      yield records;
    }
    if (results.length < NPI_PAGE_SIZE || records.length === 0) break;
  }
}

function mapNpiRecord(provider: unknown): NormalizedRecord {
  const item = asRecord(provider);
  const basic = asRecord(item.basic);
  const addresses = asArray(item.addresses).map(asRecord);
  const location = addresses.find((address) => address.address_purpose === "LOCATION") ?? addresses[0] ?? {};
  const mailing = addresses.find((address) => address.address_purpose === "MAILING") ?? {};
  const taxonomies = asArray(item.taxonomies).map(asRecord);
  const npi = asString(item.number);
  const organizationName = asString(basic.organization_name);
  const personName = [basic.first_name, basic.middle_name, basic.last_name].map(asString).filter(Boolean).join(" ");
  const providerName = organizationName || personName || `NPI ${npi}`;
  const lastUpdated = normalizeDate(asString(basic.last_updated), "1900-01-01T00:00:00Z");

  return {
    recordId: npi,
    title: `${providerName} - NPI ${npi}`,
    summary: `NPPES registry record for ${providerName}. Primary taxonomy: ${asString(taxonomies[0]?.desc) || "unknown"}.`,
    recordType: "provider",
    lastModified: lastUpdated,
    customProperties: {
      npi,
      providerType: asString(item.enumeration_type) === "NPI-2" ? "Organization" : "Individual",
      providerName,
      organizationName,
      taxonomyCodes: taxonomies.map((taxonomy) => asString(taxonomy.code)).filter(Boolean),
      taxonomyDescriptions: taxonomies.map((taxonomy) => asString(taxonomy.desc)).filter(Boolean),
      practiceAddress: formatAddress(location),
      mailingAddress: formatAddress(mailing),
      phoneNumber: asString(location.telephone_number) || asString(mailing.telephone_number),
      enumerationDate: normalizeDate(asString(basic.enumeration_date), lastUpdated),
      nppesLastUpdatedDate: lastUpdated,
    },
  };
}

async function* fetchIcd10RecordBatches(maxRecords?: number): AsyncGenerator<NormalizedRecord[]> {
  const response = await fetchWithTimeout(ICD10_ZIP_URL);
  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  const codesFile = zip.file("icd10cm_codes_2025.txt");
  if (!codesFile) {
    throw new Error("ICD-10 ZIP did not contain icd10cm_codes_2025.txt.");
  }

  let emitted = 0;
  let batch: NormalizedRecord[] = [];
  const text = await codesFile.async("string");
  for (const line of text.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)) {
    if (hasReachedLimit(emitted, maxRecords)) break;
    batch.push(mapIcd10Record(line));
    emitted++;
    if (batch.length >= CMS_PAGE_SIZE) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) yield batch;
}

function mapIcd10Record(line: string): NormalizedRecord {
  const [code = "", ...descriptionParts] = line.split(/\s+/);
  const description = descriptionParts.join(" ");
  const category = code.slice(0, 3);
  return {
    recordId: `2025-${code}`,
    title: `${code} - ${description}`,
    summary: `ICD-10-CM 2025 code ${code}: ${description}.`,
    recordType: "code",
    lastModified: "2024-10-01T00:00:00Z",
    customProperties: {
      code,
      codeSystem: "ICD-10-CM",
      shortDescription: description,
      longDescription: description,
      chapter: inferIcd10Chapter(code),
      category,
      parentCode: category,
      releaseYear: 2025,
      effectiveDate: "2024-10-01T00:00:00Z",
    },
  };
}

async function* fetchBiorxivRecordBatches(maxRecords?: number): AsyncGenerator<NormalizedRecord[]> {
  const fromDate = process.env.BIORXIV_FROM_DATE ?? "2013-11-01";
  const toDate = process.env.BIORXIV_TO_DATE ?? new Date().toISOString().slice(0, 10);
  let emitted = 0;
  let cursor = 0;
  while (!hasReachedLimit(emitted, maxRecords)) {
    const url = new URL(`https://api.biorxiv.org/details/biorxiv/${fromDate}/${toDate}/${cursor}`);
    const data = await fetchJson<{ collection?: unknown[] }>(url);
    const collection = data.collection ?? [];
    if (collection.length === 0) break;

    const records = limitBatch(collection.map(mapBiorxivRecord), emitted, maxRecords);
    if (records.length > 0) {
      emitted += records.length;
      yield records;
    }
    cursor += collection.length;
  }
}

function mapBiorxivRecord(raw: unknown): NormalizedRecord {
  const item = asRecord(raw);
  const doi = asString(item.doi);
  const version = asString(item.version) || "1";
  const date = normalizeDate(asString(item.date), "2024-01-01T00:00:00Z");
  return {
    recordId: `${doi}-v${version}`,
    title: asString(item.title) || doi,
    summary: asString(item.abstract) || `bioRxiv preprint metadata for DOI ${doi}.`,
    recordType: "preprint",
    lastModified: date,
    customProperties: {
      doi,
      preprintTitle: asString(item.title),
      abstractText: asString(item.abstract),
      authors: asString(item.authors)
        .split(";")
        .map((author) => author.trim())
        .filter(Boolean),
      category: asString(item.category),
      postedDate: date,
      version,
      license: asString(item.license),
      publishedArticleLink: asString(item.published),
    },
  };
}

async function* fetchCmsRecordBatches(maxRecords?: number): AsyncGenerator<NormalizedRecord[]> {
  let emitted = 0;
  for (let offset = 0; !hasReachedLimit(emitted, maxRecords); offset += CMS_PAGE_SIZE) {
    const url = new URL("https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items");
    url.searchParams.set("limit", String(CMS_PAGE_SIZE));
    url.searchParams.set("offset", String(offset));

    const data = await fetchJson<unknown>(url);
    const items = Array.isArray(data) ? data : [];
    if (items.length === 0) break;

    const records = limitBatch(items.map(mapCmsRecord), emitted, maxRecords);
    if (records.length > 0) {
      emitted += records.length;
      yield records;
    }
    if (items.length < CMS_PAGE_SIZE) break;
  }
}

function mapCmsRecord(raw: unknown): NormalizedRecord {
  const item = asRecord(raw);
  const distribution = asRecord(asArray(item.distribution)[0]);
  const id = asString(item.identifier);
  const title = asString(item.title) || `CMS dataset ${id}`;
  const keywords = asStringArray(item.keyword);
  const theme = asStringArray(item.theme);
  const modified = normalizeDate(asString(item.modified), "2026-01-01T00:00:00Z");

  return {
    recordId: id,
    title,
    summary: asString(item.description) || title,
    recordType: "dataset",
    lastModified: modified,
    customProperties: {
      cmsDatasetId: id,
      cmsDatasetTitle: title,
      measureName: keywords[0] ?? "",
      providerId: "",
      providerName: asString(asRecord(item.publisher).name),
      facilityType: theme[0] ?? "",
      reportingPeriod: asString(item.released).slice(0, 4) || asString(item.issued).slice(0, 4),
      geography: "United States",
      metricValue: 0,
      methodologyUrl: asString(distribution.describedBy) || asString(item.landingPage),
    },
  };
}

async function* fetchChemblRecordBatches(maxRecords?: number): AsyncGenerator<NormalizedRecord[]> {
  let emitted = 0;
  let nextUrl: URL | null = new URL("https://www.ebi.ac.uk/chembl/api/data/molecule.json");
  nextUrl.searchParams.set("limit", String(CHEMBL_PAGE_SIZE));

  while (nextUrl && !hasReachedLimit(emitted, maxRecords)) {
    const data: ChemblResponse = await fetchJson<ChemblResponse>(nextUrl);
    const records = limitBatch((data.molecules ?? []).map(mapChemblRecord), emitted, maxRecords);
    if (records.length > 0) {
      emitted += records.length;
      yield records;
    }
    nextUrl = hasReachedLimit(emitted, maxRecords) ? null : toUrl(data.page_meta?.next, "https://www.ebi.ac.uk");
  }
}

function mapChemblRecord(raw: unknown): NormalizedRecord {
  const item = asRecord(raw);
  const id = asString(item.molecule_chembl_id);
  const structures = asRecord(item.molecule_structures);
  const synonyms = asArray(item.molecule_synonyms)
    .map((synonym) => asString(asRecord(synonym).molecule_synonym))
    .filter(Boolean);
  const moleculeName = asString(item.pref_name) || synonyms[0] || id;
  const firstApproval = typeof item.first_approval === "number"
    ? `${item.first_approval}-01-01T00:00:00Z`
    : "2026-01-01T00:00:00Z";

  return {
    recordId: id,
    title: `${id} - ${moleculeName}`,
    summary: `ChEMBL molecule ${id}. Type: ${asString(item.molecule_type) || "unknown"}.`,
    recordType: "molecule",
    lastModified: firstApproval,
    customProperties: {
      chemblId: id,
      entityType: "molecule",
      moleculeName,
      synonyms,
      targetName: "",
      assayDescription: "",
      activityType: "",
      activityValue: Number(asRecord(item.molecule_properties).full_mwt) || 0,
      activityUnits: "molecular weight",
      mechanismOfAction: "",
      indication: "",
      smiles: asString(structures.canonical_smiles),
      inchiKey: asString(structures.standard_inchi_key),
    },
  };
}

function hasReachedLimit(count: number, maxRecords: number | undefined): boolean {
  return maxRecords !== undefined && count >= maxRecords;
}

function limitBatch<T>(batch: T[], emitted: number, maxRecords: number | undefined): T[] {
  if (maxRecords === undefined) return batch;
  return batch.slice(0, Math.max(maxRecords - emitted, 0));
}

function filterSince(records: NormalizedRecord[], since: Date | undefined): NormalizedRecord[] {
  if (!since) return records;
  const sinceTime = since.getTime();
  return records.filter((record) => new Date(record.lastModified).getTime() >= sinceTime);
}

async function fetchJson<T>(url: URL): Promise<T> {
  const response = await fetchWithRetries(url);
  return (await response.json()) as T;
}

async function fetchWithRetries(url: URL | string): Promise<Response> {
  for (let attempt = 0; attempt <= SOURCE_FETCH_RETRIES; attempt++) {
    try {
      const response = await fetchWithTimeout(url);
      const retryable = (response.status === 429 || response.status >= 500) && attempt < SOURCE_FETCH_RETRIES;
      if (!retryable) return response;

      await delay(getRetryAfterMilliseconds(response.headers, attempt));
    } catch (error: unknown) {
      if (attempt >= SOURCE_FETCH_RETRIES) throw error;
      await delay(2 ** attempt * 1000);
    }
  }
  throw new Error(`Failed to fetch ${String(url)}.`);
}

async function fetchWithTimeout(url: URL | string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "HLS-Public-Data-Connector/0.1",
        Accept: "*/*",
      },
      signal: controller.signal,
    });
    if (!response.ok && response.status !== 429 && response.status < 500) {
      throw new Error(`${String(url)} failed: ${response.status} ${response.statusText}`);
    }
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

function getRetryAfterMilliseconds(headers: Headers, attempt: number): number {
  return Number(headers.get("retry-after") ?? 2 ** attempt) * 1000;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function toUrl(value: string | null | undefined, base: string): URL | null {
  if (!value) return null;
  return new URL(value, base);
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function asStringArray(value: unknown): string[] {
  return asArray(value).map(asString).filter(Boolean);
}

function normalizeDate(value: string, fallback: string): string {
  if (!value) return fallback;
  if (/^\d{4}$/.test(value)) return `${value}-01-01T00:00:00Z`;
  if (/^\d{4}-\d{2}$/.test(value)) return `${value}-01T00:00:00Z`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T00:00:00Z`;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
}

function formatAddress(address: Record<string, unknown>): string {
  return [
    address.address_1,
    address.address_2,
    address.city,
    address.state,
    address.postal_code,
    address.country_name,
  ]
    .map(asString)
    .filter(Boolean)
    .join(", ");
}

function inferIcd10Chapter(code: string): string {
  const first = code[0]?.toUpperCase() ?? "";
  if ("AB".includes(first)) return "Certain infectious and parasitic diseases";
  if (first === "C" || first === "D") return "Neoplasms and blood diseases";
  if (first === "E") return "Endocrine, nutritional and metabolic diseases";
  if (first === "F") return "Mental, behavioral and neurodevelopmental disorders";
  if (first === "G") return "Diseases of the nervous system";
  if (first === "I") return "Diseases of the circulatory system";
  if (first === "J") return "Diseases of the respiratory system";
  if (first === "K") return "Diseases of the digestive system";
  if (first === "M") return "Diseases of the musculoskeletal system and connective tissue";
  if (first === "O") return "Pregnancy, childbirth and the puerperium";
  if ("ST".includes(first)) return "Injury, poisoning and certain other consequences of external causes";
  if ("VWXY".includes(first)) return "External causes of morbidity";
  if (first === "Z") return "Factors influencing health status and contact with services";
  return "ICD-10-CM";
}
