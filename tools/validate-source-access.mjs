import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const outputRoot = path.join(process.cwd(), "data", "source-validation");

const sources = [
  {
    key: "pubmed",
    name: "PubMed",
    url: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=healthcare&retmode=json&retmax=3",
    output: "pubmed/esearch.json",
    type: "json",
    validate: (data) => data?.esearchresult?.idlist?.length > 0,
    summarize: (data) => `${data.esearchresult.idlist.length} PMIDs`,
  },
  {
    key: "clinicaltrials",
    name: "ClinicalTrials.gov",
    url: "https://clinicaltrials.gov/api/v2/studies?query.term=cancer&pageSize=3",
    output: "clinicaltrials/studies.json",
    type: "json",
    validate: (data) => data?.studies?.length > 0,
    summarize: (data) => `${data.studies.length} studies`,
  },
  {
    key: "npi",
    name: "NPI / NPPES",
    url: "https://npiregistry.cms.hhs.gov/api/?version=2.1&city=Seattle&state=WA&limit=3",
    output: "npi/results.json",
    type: "json",
    validate: (data) => data?.results?.length > 0,
    summarize: (data) => `${data.results.length} providers`,
  },
  {
    key: "icd10",
    name: "ICD-10",
    url: "https://www.cms.gov/files/zip/2025-code-descriptions-tabular-order.zip",
    output: "icd10/2025-code-descriptions-tabular-order.zip",
    type: "binary",
    validate: (_data, bytes) => bytes > 1_000_000,
    summarize: (_data, bytes) => `${formatBytes(bytes)} ZIP`,
  },
  {
    key: "biorxiv",
    name: "bioRxiv",
    url: "https://api.biorxiv.org/details/biorxiv/2024-01-01/2024-01-02/0",
    output: "biorxiv/details.json",
    type: "json",
    validate: (data) => data?.collection?.length > 0,
    summarize: (data) => `${data.collection.length} preprints`,
  },
  {
    key: "cms",
    name: "CMS public datasets",
    url: "https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items?limit=3",
    output: "cms/dataset-items.json",
    type: "json",
    validate: (data) => Array.isArray(data) ? data.length > 0 : Object.keys(data ?? {}).length > 0,
    summarize: (data) => Array.isArray(data) ? `${data.length} dataset metadata items` : "dataset metadata response",
  },
  {
    key: "chembl",
    name: "ChEMBL",
    url: "https://www.ebi.ac.uk/chembl/api/data/molecule.json?limit=3",
    output: "chembl/molecules.json",
    type: "json",
    validate: (data) => data?.molecules?.length > 0,
    summarize: (data) => `${data.molecules.length} molecules`,
  },
];

const results = [];

for (const source of sources) {
  const started = Date.now();
  try {
    const { body, bytes, contentType, status } = await download(source.url);
    const outputPath = path.join(outputRoot, source.output);
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, body);

    const parsed = source.type === "json" ? JSON.parse(body.toString("utf8")) : undefined;
    const valid = source.validate(parsed, bytes);
    if (!valid) {
      throw new Error("Response downloaded but did not match the expected shape.");
    }

    results.push({
      key: source.key,
      name: source.name,
      status: "ok",
      httpStatus: status,
      bytes,
      contentType,
      elapsedMs: Date.now() - started,
      savedTo: path.relative(process.cwd(), outputPath),
      summary: source.summarize(parsed, bytes),
    });
  } catch (error) {
    results.push({
      key: source.key,
      name: source.name,
      status: "failed",
      elapsedMs: Date.now() - started,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

await mkdir(outputRoot, { recursive: true });
await writeFile(
  path.join(outputRoot, "validation-summary.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      results,
    },
    null,
    2
  )
);

printResults(results);

const failed = results.filter((result) => result.status !== "ok");
if (failed.length > 0) {
  process.exitCode = 1;
}

async function download(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "HLS-Public-Data-Connector-Validation/0.1",
        Accept: "*/*",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const body = Buffer.from(arrayBuffer);
    return {
      body,
      bytes: body.byteLength,
      contentType: response.headers.get("content-type") ?? "",
      status: response.status,
    };
  } finally {
    clearTimeout(timeout);
  }
}

function printResults(items) {
  console.log("| Source | Status | Download | Saved to | Summary |");
  console.log("|---|---:|---:|---|---|");
  for (const item of items) {
    if (item.status === "ok") {
      console.log(
        `| ${item.name} | OK ${item.httpStatus} | ${formatBytes(item.bytes)} | ${item.savedTo} | ${item.summary} |`
      );
    } else {
      console.log(`| ${item.name} | FAILED | - | - | ${item.error} |`);
    }
  }
}

function formatBytes(bytes) {
  if (bytes > 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  if (bytes > 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}
