export type SchemaPropertyType =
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
  lastFullCrawl?: string | null;
  lastIncrementalCrawl?: string | null;
  lastIncrementalReindexed: number;
  lastError?: string;
  fullCrawlSchedule: {
    days: boolean[];
    cron: string;
  };
  incrementalCron: string;
  knownItemIds: string[];
  sources: Record<
    string,
    {
      enabled: boolean;
      itemCount: number;
      lastSync?: string | null;
      lastChecksum?: string;
    }
  >;
}
