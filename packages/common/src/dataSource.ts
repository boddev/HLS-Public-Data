import type { DatasetDefinition, NormalizedRecord } from "./types.js";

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
      title: `${dataset.displayName} connector summary`,
      summary: `Summary item for ${dataset.displayName}. Indexed sample records: ${records.length}. This item exists so Copilot can answer aggregate-style questions without counting search results.`,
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
    throw new Error(`PubMed ESearch failed: ${searchResponse.status} ${searchResponse.statusText}`);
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
    throw new Error(`PubMed ESummary failed: ${summaryResponse.status} ${summaryResponse.statusText}`);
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
    const title = item?.title || `PubMed article ${pmid}`;
    const doi =
      item?.articleids?.find((articleId) => articleId.idtype === "doi")?.value ?? "";
    const publicationDate = parsePubMedDate(item?.pubdate);
    return {
      recordId: pmid,
      title,
      summary: `PubMed article metadata for PMID ${pmid}.`,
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
  const year = value.match(/\d{4}/)?.[0] ?? String(new Date().getUTCFullYear());
  return `${year}-01-01T00:00:00Z`;
}
