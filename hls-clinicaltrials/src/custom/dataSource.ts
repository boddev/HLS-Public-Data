import {
  fetchRecords,
  generateSummaryRecords,
  getDataset,
  transformToExternalItem,
} from "@hls-connectors/common";

const dataset = getDataset("clinicaltrials");

export async function fetchSourceItems() {
  return fetchRecords(dataset);
}

export async function getExternalItems() {
  const records = await fetchSourceItems();
  return [...records, ...generateSummaryRecords(dataset, records)].map((record) =>
    transformToExternalItem(dataset, record)
  );
}
