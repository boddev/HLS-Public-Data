import { createSchema, getDataset } from "@hls-connectors/common";

export const schema = createSchema(getDataset("clinicaltrials"));
