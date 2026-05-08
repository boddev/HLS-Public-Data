import { getDataset, getConnectionPayload } from "@hls-connectors/common";

const dataset = getDataset("npi");

export const connectionId = dataset.connectionId;
export const connectionName = dataset.connectionName;
export const connectionDescription = dataset.description;
export const connectionPayload = getConnectionPayload(dataset);
