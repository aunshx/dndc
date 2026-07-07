// lib/dndc/download.ts
// Bundles a sweep result into a zip (all .dnd files + the batch-list file) and
// triggers a browser download. Client-only: uses jszip + file-saver.

import JSZip from "jszip";
import { saveAs } from "file-saver";
import type { SweepResult } from "./sweep";

export const BATCH_LIST_FILENAME = "dndc_batch_list.txt";

export async function downloadSweepZip(
  result: SweepResult,
  zipName = "dndc_sweep.zip",
): Promise<void> {
  const zip = new JSZip();
  for (const file of result.files) {
    zip.file(file.filename, file.content);
  }
  zip.file(BATCH_LIST_FILENAME, result.batchList);
  const blob = await zip.generateAsync({ type: "blob" });
  saveAs(blob, zipName);
}
