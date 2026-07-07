// lib/dndc/download.ts
// Bundles a sweep result into a zip (all .dnd files + the batch-list file) and
// triggers a browser download. Client-only: uses jszip + file-saver.

import JSZip from "jszip";
import { saveAs } from "file-saver";
import type { SweepResult } from "./sweep";

export const BATCH_LIST_FILENAME = "dndc_batch_list.txt";

// Extra files (beyond the .dnd files and batch-list) to include in the zip,
// e.g. fertigation schedule files referenced by a fertigation year. Their paths
// must match where the user places them on their Windows machine.
export interface ExtraBundleFile {
  filename: string;
  content: string;
}

export async function downloadSweepZip(
  result: SweepResult,
  zipName = "dndc_sweep.zip",
  extraFiles: ExtraBundleFile[] = [],
): Promise<void> {
  const zip = new JSZip();
  for (const file of result.files) {
    zip.file(file.filename, file.content);
  }
  zip.file(BATCH_LIST_FILENAME, result.batchList);
  for (const extra of extraFiles) {
    zip.file(extra.filename, extra.content);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  saveAs(blob, zipName);
}
