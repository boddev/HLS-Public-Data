import type { DatasetDefinition, ExternalItemPayload, NormalizedRecord, SchemaProperty } from "./types.js";
import { BASE_SCHEMA_PROPERTIES } from "./datasets.js";

export function buildItemId(dataset: DatasetDefinition, record: NormalizedRecord): string {
  return `${dataset.key}-${record.recordId}`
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
    iconUrl: "https://res.cdn.office.net/assets/mail/file-icon/png/database_16x16.png",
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
      properties[`${property.name}@odata.type`] = "Collection(Edm.String)";
    }
  }
}

function buildContentString(
  dataset: DatasetDefinition,
  record: NormalizedRecord,
  properties: Record<string, unknown>
): string {
  const sections = [
    `Title: ${record.title}`,
    `Dataset: ${dataset.displayName}`,
    `Source: ${dataset.sourceOrganization}`,
    `Record ID: ${record.recordId}`,
    `Record type: ${record.recordType}`,
    `Last modified or release date: ${record.lastModified}`,
    "",
    `Summary: ${record.summary}`,
    "",
    `Caveat: ${dataset.disclaimer}`,
    `Source URL: ${buildItemUrl(dataset, record)}`,
  ];

  const customEntries = Object.entries(record.customProperties)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`);

  if (customEntries.length > 0) {
    sections.push("", "Record details:", ...customEntries);
  }

  const tags = properties.tags;
  if (Array.isArray(tags)) {
    sections.push("", `Tags: ${tags.join(", ")}`);
  }

  return sections.join("\n");
}
