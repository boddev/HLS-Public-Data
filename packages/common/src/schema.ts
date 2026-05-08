import { BASE_SCHEMA_PROPERTIES } from "./datasets.js";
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
    throw new Error(`Schema has ${properties.length} properties; Graph allows at most 128.`);
  }

  const seen = new Set<string>();
  for (const property of properties) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(property.name)) {
      throw new Error(`Invalid schema property name: ${property.name}`);
    }
    if (seen.has(property.name)) {
      throw new Error(`Duplicate schema property: ${property.name}`);
    }
    seen.add(property.name);

    if (property.isSearchable && property.isRefinable) {
      throw new Error(`${property.name} cannot be both searchable and refinable.`);
    }
    if (property.isRefinable && !property.isQueryable) {
      throw new Error(`${property.name} must be queryable when refinable.`);
    }
    if (property.isExactMatchRequired && property.isSearchable) {
      throw new Error(`${property.name} cannot require exact match while searchable.`);
    }
    if (property.labels?.length && !property.isRetrievable) {
      throw new Error(`${property.name} must be retrievable before receiving labels.`);
    }
  }
}
