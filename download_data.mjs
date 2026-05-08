import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { datasetKeys, getDataset, fetchRecords } from "./packages/common/dist/index.js";

const selected = process.argv[2];
const keys = selected ? datasetKeys.filter((key) => key === selected || getDataset(key).packageName === selected) : datasetKeys;

for (const key of keys) {
  const dataset = getDataset(key);
  const records = await fetchRecords(dataset);
  const dir = path.join("data", dataset.packageName, "sample");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "records.json"), JSON.stringify(records, null, 2));
  console.log(`${dataset.packageName}: wrote ${records.length} records`);
}
