// scripts/check-arrou.ts
// Dev-only correctness check. Serializes the reference Arrou scenario and
// asserts the section order, labels, and derived count blocks match the
// structure of the DNDC v9.5 User's Guide example.
//
// Run with:  npm run check:dnd
//
// This is intentionally structural, not byte-exact: DNDC's parser is
// whitespace-delimited and does not care about exact decimal counts, so we
// assert on ordering and counts rather than an exact golden string.

import { arrouConfig } from "../lib/dndc/reference-arrou";
import { serialize } from "../lib/dndc/serialize";

let failures = 0;
function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`  ok  ${name}`);
  } else {
    failures++;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const out = serialize(arrouConfig);
const lines = out.split("\r\n");

// Every line must be CRLF-terminated: splitting on \r\n must not leave stray \r.
check(
  "uses CRLF line endings",
  out.includes("\r\n") && !lines.some((l) => l.includes("\r")),
);

// --- Section order ------------------------------------------------------
const idx = (needle: string) => lines.findIndex((l) => l.startsWith(needle));
const iInput = idx("Input_Parameters:");
const iClimate = idx("Climate_data:");
const iSoil = idx("Soil_data:");
const iCrop = idx("Crop_data:");
const iApproach = idx("Crop_model_approach");

check("Input_Parameters present first", iInput === 0);
check(
  "sections in order Input < Climate < Soil < Crop < approach",
  iInput < iClimate &&
    iClimate < iSoil &&
    iSoil < iCrop &&
    iCrop < iApproach,
  `got ${iInput}, ${iClimate}, ${iSoil}, ${iCrop}, ${iApproach}`,
);

// --- Derived counts -----------------------------------------------------
function valueOf(label: string): string | undefined {
  const line = lines.find((l) => l.startsWith(label));
  if (!line) return undefined;
  // Support "Label= value" and "Label value" forms.
  const eq = line.indexOf("=");
  const raw = eq >= 0 ? line.slice(eq + 1) : line.slice(label.length);
  return raw.trim();
}

check("Climate_file_count= 2", valueOf("Climate_file_count=") === "2");
check("Rotation_Number= 1", valueOf("Rotation_Number=") === "1");
check("Years_Of_A_Cycle= 2", valueOf("Years_Of_A_Cycle=") === "2");

// Year 1: two crops, one tillage, one fertilization.
// Year 2: zero crops, one tillage, three fertilizations.
const cropCounts = lines
  .filter((l) => l.startsWith("Crop_total_Number="))
  .map((l) => l.split("=")[1].trim());
check("two years each declare Crop_total_Number", cropCounts.length === 2, `saw ${cropCounts.length}`);
check("year 1 Crop_total_Number= 2", cropCounts[0] === "2");
check("year 2 Crop_total_Number= 0 (zero-crop year)", cropCounts[1] === "0");

const fertilCounts = lines
  .filter((l) => l.startsWith("Fertil_number="))
  .map((l) => l.split("=")[1].trim());
check("year 1 Fertil_number= 1", fertilCounts[0] === "1");
check("year 2 Fertil_number= 3 (three-event block)", fertilCounts[1] === "3");

const tillageCounts = lines
  .filter((l) => l.startsWith("Tillage_number="))
  .map((l) => l.split("=")[1].trim());
check("both years Tillage_number= 1", tillageCounts.join(",") === "1,1");

// Zero-crop year still carries a full management block: assert year 2's
// management labels all appear after the second YearID marker.
const yearMarkers = lines
  .map((l, i) => (l.startsWith("YearID_of_a_cycle=") ? i : -1))
  .filter((i) => i >= 0);
check("two YearID markers", yearMarkers.length === 2);
const year2Slice = lines.slice(yearMarkers[1]);
for (const label of [
  "Tillage_number=",
  "Fertil_number=",
  "Manure_number=",
  "Flood_number=",
  "Irrigation_number=",
  "Cut_number=",
]) {
  check(
    `zero-crop year 2 still has ${label}`,
    year2Slice.some((l) => l.startsWith(label)),
  );
}

// --- Crop count-block consistency --------------------------------------
// Number of Crop_ID blocks must equal sum of declared Crop_total_Number.
const cropIdCount = lines.filter((l) => l.startsWith("Crop_ID=")).length;
const declaredCrops = cropCounts.reduce((a, b) => a + Number(b), 0);
check(
  "actual Crop_ID blocks match declared totals",
  cropIdCount === declaredCrops,
  `blocks=${cropIdCount} declared=${declaredCrops}`,
);

const fertilIdCount = lines.filter((l) => l.startsWith("fertilization_ID=")).length;
const declaredFertil = fertilCounts.reduce((a, b) => a + Number(b), 0);
check(
  "actual fertilization blocks match declared totals",
  fertilIdCount === declaredFertil,
  `blocks=${fertilIdCount} declared=${declaredFertil}`,
);

// --- Report -------------------------------------------------------------
console.log("");
if (failures === 0) {
  console.log("All Arrou structural checks passed.");
  process.exit(0);
} else {
  console.error(`${failures} check(s) failed.`);
  process.exit(1);
}
