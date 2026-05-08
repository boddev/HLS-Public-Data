import { getDataset, registerConnectorFunctions } from "@hls-connectors/common";

registerConnectorFunctions(getDataset("clinicaltrials"));
