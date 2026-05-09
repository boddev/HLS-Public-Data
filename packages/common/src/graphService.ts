import "isomorphic-fetch";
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

  await graph.api(`/external/connections/${dataset.connectionId}/schema`).patch(createSchema(dataset));
  return pollSchemaStatus(dataset);
}

export async function pollSchemaStatus(dataset: DatasetDefinition): Promise<string> {
  const graph = getGraphClient();
  for (let attempt = 1; attempt <= 30; attempt++) {
    const schema = await graph.api(`/external/connections/${dataset.connectionId}/schema`).get();
    const state =
      schema?.status?.state ??
      (typeof schema?.status === "string" ? schema.status : undefined) ??
      (Array.isArray(schema?.properties) && schema.properties.length > 0 ? "completed" : "unknown");

    if (state === "completed") return state;
    if (state === "failed") {
      throw new Error(`Schema registration failed: ${JSON.stringify(schema?.status)}`);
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
        .api(`/external/connections/${dataset.connectionId}/items/${encodeURIComponent(item.id)}`)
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

export async function deleteItem(
  dataset: DatasetDefinition,
  itemId: string,
  maxRetries = 5
): Promise<void> {
  const graph = getGraphClient();
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await graph
        .api(`/external/connections/${dataset.connectionId}/items/${encodeURIComponent(itemId)}`)
        .delete();
      return;
    } catch (error: unknown) {
      const err = error as {
        statusCode?: number;
        headers?: Record<string, string> | { get(name: string): string | null };
      };
      const statusCode = err.statusCode ?? 0;
      if (statusCode === 404) return;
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
