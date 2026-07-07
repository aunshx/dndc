// scripts/check-sections.ts
// Worked-example tests for every management section, plus the critical
// byte-identity guard: serializing the reference Arrou scenario must produce
// output IDENTICAL to the golden snapshot captured before the section work
// (scripts/__golden__/arrou.dnd). Arrou exercises only tillage and
// fertilization, so no new section may perturb its output.
//
// Each populated section below has one small builder + an assertion on the
// serialized lines it produces, so every inferred format has at least one
// concrete example. Sections whose exact .dnd labels are INFERRED (not
// confirmed against a real sample file) are marked in serialize.ts with TODOs.
//
// Run with:  npm run check:sections   (or npm run check for both suites)

import { readFileSync } from "fs";
import {
  serialize,
  serializeFertigationFile,
  collectFertigationFiles,
} from "../lib/dndc/serialize";
import { arrouConfig } from "../lib/dndc/reference-arrou";
import { defaultScenario } from "../lib/dndc/defaultScenario";
import type { CycleYear, ScenarioConfig } from "../lib/dndc/types";

let failures = 0;
function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`  ok  ${name}`);
  } else {
    failures++;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

// Build a fresh single-year scenario and let a callback mutate its only year.
// Used by each section test to isolate the lines that section emits.
function scenarioWithYear(mutate: (yr: CycleYear) => void): ScenarioConfig {
  const cfg = structuredClone(defaultScenario);
  mutate(cfg.rotations[0].years[0]);
  return cfg;
}

// Return the management lines for the first year of a serialized scenario.
function lines(cfg: ScenarioConfig): string[] {
  return serialize(cfg).split("\r\n");
}
function has(cfg: ScenarioConfig, needle: string): boolean {
  return lines(cfg).some((l) => l === needle || l.startsWith(needle));
}
function valueOf(cfg: ScenarioConfig, label: string): string | undefined {
  const line = lines(cfg).find((l) => l.startsWith(label));
  if (!line) return undefined;
  const eq = line.indexOf("=");
  return (eq >= 0 ? line.slice(eq + 1) : line.slice(label.length)).trim();
}

// --------------------------------------------------------------------------
// Byte-identity guard: Arrou must round-trip to the exact golden bytes.
// --------------------------------------------------------------------------
console.log("Byte-identity guard (Arrou):");
{
  const golden = readFileSync("scripts/__golden__/arrou.dnd", "latin1");
  const current = serialize(arrouConfig);
  check(
    "serialize(arrouConfig) is byte-identical to the golden snapshot",
    current === golden,
    `lengths golden=${golden.length} current=${current.length}`,
  );
}

// --------------------------------------------------------------------------
// Per-section worked examples are appended here as each section is built.
// --------------------------------------------------------------------------
export const sectionTests: (() => void)[] = [];

// --- Section 2: Fertilization extensions -----------------------------------
sectionTests.push(() => {
  console.log("Section 2 (fertilization extensions):");
  const cfg = scenarioWithYear((yr) => {
    const f = yr.fertilizations[0];
    f.controlledRelease = true;
    f.releaseDuration = 30;
    f.ureaseInhibitorEfficiency = 0.6;
    f.ureaseInhibitorDuration = 14;
  });
  check("emits Release_duration when controlled release on", has(cfg, "Release_duration= 30.000000"));
  check("emits Urease_inhibitor_efficiency", has(cfg, "Urease_inhibitor_efficiency= 0.600000"));
  check("emits Urease_inhibitor_duration", has(cfg, "Urease_inhibitor_duration= 14.000000"));
  // A plain fertilization event must NOT emit the extension lines.
  const plain = scenarioWithYear(() => {});
  check("plain fertilization omits Release_duration", !has(plain, "Release_duration="));
  check("plain fertilization omits Urease_inhibitor lines", !has(plain, "Urease_inhibitor_efficiency="));
});

// --- Section 3: Manure -----------------------------------------------------
sectionTests.push(() => {
  console.log("Section 3 (manure):");
  const cfg = scenarioWithYear((yr) => {
    yr.manures = [
      { applicationId: 1, month: 4, day: 10, manureType: 1, amount: 2000, cn: 20, method: 1 },
      { applicationId: 2, month: 9, day: 5, manureType: 8, amount: 500, cn: 8, method: 0 },
    ];
  });
  check("Manure_number derived from array length (2)", valueOf(cfg, "Manure_number=") === "2");
  check("emits Manure_type for event", has(cfg, "Manure_type= 1"));
  check("emits Manure_amount", has(cfg, "Manure_amount= 2000.000000"));
  check("emits Manure_CN", has(cfg, "Manure_CN= 20.000000"));
  check("second event method column present", has(cfg, "Month/Day/method= 9 5 0"));
});

// --- Section 4: Irrigation two-mode ----------------------------------------
sectionTests.push(() => {
  console.log("Section 4 (irrigation):");
  // Mode B: events drive the count.
  const evts = scenarioWithYear((yr) => {
    yr.irrigationMode = "events";
    yr.irrigations = [
      { irrigationId: 1, month: 5, day: 1, amount: 25, method: 3 },
      { irrigationId: 2, month: 6, day: 1, amount: 30, method: 3 },
      { irrigationId: 3, month: 7, day: 1, amount: 30, method: 3 },
    ];
  });
  check("Mode B: Irrigation_number derived from events (3)", valueOf(evts, "Irrigation_number=") === "3");
  check("Mode B: emits Irrigation_water", has(evts, "Irrigation_water= 25.000000"));
  // Mode A (default): index only, count from irrigationNumber.
  const idx = scenarioWithYear((yr) => {
    yr.irrigationMode = "index";
    yr.irrigationNumber = 0;
    yr.irrigationIndex = 0.5;
  });
  check("Mode A: no Irrigation_water lines", !has(idx, "Irrigation_water="));
  check("Mode A: Irrigation_Index emitted", has(idx, "Irrigation_Index= 0.500000"));
});

// --- Section 5: Plastic film ------------------------------------------------
sectionTests.push(() => {
  console.log("Section 5 (plastic film):");
  const cfg = scenarioWithYear((yr) => {
    yr.plasticFilm = 1;
    yr.plasticFilmMethod = 2;
    yr.coveredFraction = 0.85;
    yr.plasticApplications = [
      { applicationId: 1, startMonth: 3, startDay: 1, endMonth: 6, endDay: 30 },
    ];
  });
  check("Plastic_number derived from applications (1)", valueOf(cfg, "Plastic_number=") === "1");
  check("emits Plastic_film_method", has(cfg, "Plastic_film_method= 2"));
  check("emits Plastic_start / Plastic_end", has(cfg, "Plastic_start= 3 1") && has(cfg, "Plastic_end= 6 30"));
  check("emits Covered_fraction", has(cfg, "Covered_fraction= 0.850000"));
  const plain = scenarioWithYear(() => {});
  check("no applications omits Plastic detail lines", !has(plain, "Plastic_number="));
});

// --- Section 6: Flooding ----------------------------------------------------
sectionTests.push(() => {
  console.log("Section 6 (flooding):");
  // Control 1: scheduled events.
  const sched = scenarioWithYear((yr) => {
    yr.floodControl = 1;
    yr.floodEvents = [
      { floodId: 1, startMonth: 5, startDay: 1, endMonth: 8, endDay: 31, floodingType: 1, nReceived: 5, leakRate: 3 },
    ];
  });
  check("Control 1: Flood_number derived from events (1)", valueOf(sched, "Flood_number=") === "1");
  check("Control 1: emits Flood_type / Flood_N / Flood_leak_rate",
    has(sched, "Flood_type= 1") && has(sched, "Flood_N= 5.000000") && has(sched, "Flood_leak_rate= 3.000000"));
  // Control 2: watershed index.
  const rain = scenarioWithYear((yr) => {
    yr.floodControl = 2;
    yr.watershedIndex = 3;
  });
  check("Control 2: emits Watershed_index", has(rain, "Watershed_index= 3.000000"));
  // No flooding => base lines only.
  const plain = scenarioWithYear(() => {});
  check("no flooding omits Flood_ID / Watershed_index", !has(plain, "Flood_ID=") && !has(plain, "Watershed_index="));
  check("base Flood_number still 0 for plain", valueOf(plain, "Flood_number=") === "0");
});

// --- Section 7: Grazing and cutting ----------------------------------------
sectionTests.push(() => {
  console.log("Section 7 (grazing & cutting):");
  const cfg = scenarioWithYear((yr) => {
    yr.grazings = [
      { grazingId: 1, startMonth: 5, startDay: 1, endMonth: 9, endDay: 30, hoursPerDay: 8, intensity: 2, livestockType: 1 },
    ];
    yr.cuts = [
      { cutId: 1, month: 6, day: 15, cutPart: 2, cutFraction: 0.8 },
      { cutId: 2, month: 8, day: 20, cutPart: 2, cutFraction: 0.8 },
    ];
  });
  check("Grazing_number derived (1)", valueOf(cfg, "Grazing_number=") === "1");
  check("emits Grazing_intensity / Livestock_type", has(cfg, "Grazing_intensity= 2.000000") && has(cfg, "Livestock_type= 1"));
  check("Cut_number derived (2)", valueOf(cfg, "Cut_number=") === "2");
  check("emits Cut_part / Cut_fraction", has(cfg, "Cut_part= 2") && has(cfg, "Cut_fraction= 0.800000"));
  const plain = scenarioWithYear(() => {});
  check("plain year omits Grazing_ID / Cut_ID", !has(plain, "Grazing_ID=") && !has(plain, "Cut_ID="));
});

// --- Section 8: Fertigation file -------------------------------------------
sectionTests.push(() => {
  console.log("Section 8 (fertigation):");
  const cfg = scenarioWithYear((yr) => {
    yr.fertilizationOption = 2;
    yr.fertilizations = [];
    yr.fertigation = {
      name: "strawberry_fertigation.txt",
      rows: [
        { julianDay: 100, water: 2, nitrate: 0, ammBic: 0, urea: 10, anh: 0, nh4no3: 5, nh42so4: 0, nh4hpo4: 0 },
        { julianDay: 130, water: 2.5, nitrate: 0, ammBic: 0, urea: 8, anh: 0, nh4no3: 4, nh42so4: 0, nh4hpo4: 0 },
      ],
    };
  });
  check("emits FertilizationOption= 2", has(cfg, "FertilizationOption= 2"));
  check("emits Fertigation_file reference", has(cfg, "Fertigation_file= strawberry_fertigation.txt"));
  check("Fertil_number is 0 under fertigation", valueOf(cfg, "Fertil_number=") === "0");

  const files = collectFertigationFiles(cfg);
  check("collectFertigationFiles returns one file", files.length === 1 && files[0].filename === "strawberry_fertigation.txt");

  const content = serializeFertigationFile(cfg.rotations[0].years[0].fertigation!);
  const flines = content.split("\r\n");
  check("fertigation line 1 is the file name", flines[0] === "strawberry_fertigation.txt");
  check("fertigation row: day, water, then 7 fertilizer columns (9 tokens)",
    flines[1].split(" ").length === 9);
  check("fertigation row starts with Julian day 100", flines[1].startsWith("100 "));

  // Arrou (option 0) references no fertigation file.
  check("Arrou has no Fertigation_file line", !serialize(arrouConfig).includes("Fertigation_file="));
});

// --- Section 9: Crop maxLAI / maxHeight -------------------------------------
sectionTests.push(() => {
  console.log("Section 9 (crop maxLAI/maxHeight):");
  const base = scenarioWithYear(() => {});
  const withLimits = scenarioWithYear((yr) => {
    yr.crops[0].maxLAI = 4.2;
    yr.crops[0].maxHeight = 0.35;
  });
  // Deliberately NOT serialized yet (placement unconfirmed): setting them must
  // not change the .dnd output, and no max-LAI/height line should appear.
  check("setting maxLAI/maxHeight does not change output", serialize(base) === serialize(withLimits));
  check("no maxLAI line emitted (pending verification)", !has(withLimits, "maxLAI") && !/max.?lai/i.test(serialize(withLimits)));
});

// --- Section 10: Weeds ------------------------------------------------------
sectionTests.push(() => {
  console.log("Section 10 (weeds):");
  const cfg = scenarioWithYear((yr) => {
    yr.weedSeverity = 2;
    yr.weedingDates = [
      { month: 4, day: 20 },
      { month: 5, day: 25 },
    ];
  });
  check("emits Weed_severity", has(cfg, "Weed_severity= 2"));
  check("Weeding_number derived from dates (2)", valueOf(cfg, "Weeding_number=") === "2");
  check("emits Weeding_date rows", has(cfg, "Weeding_date= 4 20") && has(cfg, "Weeding_date= 5 25"));
  const plain = scenarioWithYear(() => {});
  check("no weeds omits Weed_severity line", !has(plain, "Weed_severity="));
});

// --- Combined: a fully-loaded year (all sections at once) ------------------
sectionTests.push(() => {
  console.log("Combined (all sections in one year):");
  const full = structuredClone(defaultScenario);
  const yr = full.rotations[0].years[0];
  yr.tillages = [
    { tillageId: 1, month: 3, day: 1, method: 3 },
    { tillageId: 2, month: 10, day: 1, method: 5 },
  ];
  yr.fertilizations = [
    { fertilizationId: 1, month: 3, day: 5, method: 0, depth: 0.2, nitrate: 0, ammBic: 0, urea: 40, anh: 0, nh4no3: 30, nh42so4: 0, nh4hpo4: 0, releaseRate: 1, inhibitorEfficiency: 0, inhibitorDuration: 0 },
    { fertilizationId: 2, month: 5, day: 5, method: 0, depth: 0.2, nitrate: 0, ammBic: 0, urea: 20, anh: 0, nh4no3: 20, nh42so4: 0, nh4hpo4: 0, releaseRate: 1, inhibitorEfficiency: 0, inhibitorDuration: 0 },
  ];
  yr.manures = [{ applicationId: 1, month: 4, day: 1, manureType: 1, amount: 1000, cn: 20, method: 1 }];
  yr.irrigationMode = "events";
  yr.irrigations = [
    { irrigationId: 1, month: 6, day: 1, amount: 20, method: 3 },
    { irrigationId: 2, month: 7, day: 1, amount: 25, method: 3 },
  ];
  yr.plasticFilm = 1;
  yr.plasticFilmMethod = 2;
  yr.coveredFraction = 0.8;
  yr.plasticApplications = [{ applicationId: 1, startMonth: 3, startDay: 1, endMonth: 6, endDay: 30 }];
  yr.waterControl = 1;
  yr.floodControl = 1;
  yr.floodEvents = [{ floodId: 1, startMonth: 6, startDay: 1, endMonth: 9, endDay: 1, floodingType: 1, nReceived: 5, leakRate: 3 }];
  yr.grazings = [{ grazingId: 1, startMonth: 5, startDay: 1, endMonth: 9, endDay: 30, hoursPerDay: 8, intensity: 2, livestockType: 1 }];
  yr.cuts = [{ cutId: 1, month: 6, day: 15, cutPart: 2, cutFraction: 0.8 }];
  yr.weedSeverity = 2;
  yr.weedingDates = [{ month: 4, day: 20 }, { month: 5, day: 25 }];

  const out = serialize(full).split("\r\n");
  const v = (label: string) => {
    const line = out.find((l) => l.startsWith(label));
    return line ? line.split("=")[1].trim() : undefined;
  };
  check("Tillage_number = 2", v("Tillage_number=") === "2");
  check("Fertil_number = 2", v("Fertil_number=") === "2");
  check("Manure_number = 1", v("Manure_number=") === "1");
  check("Irrigation_number = 2 (events)", v("Irrigation_number=") === "2");
  check("Plastic_number = 1", v("Plastic_number=") === "1");
  check("Flood_number = 1", v("Flood_number=") === "1");
  check("Grazing_number = 1", v("Grazing_number=") === "1");
  check("Cut_number = 1", v("Cut_number=") === "1");
  check("Weeding_number = 2", v("Weeding_number=") === "2");
  // Every declared block count equals the number of actual sub-blocks.
  check("2 fertilization blocks present", out.filter((l) => l.startsWith("fertilization_ID=")).length === 2);
  check("no empty/NaN tokens in output", !/=\s*NaN|=\s*undefined/.test(serialize(full)));
});

for (const t of sectionTests) t();

console.log("");
if (failures === 0) {
  console.log("All section checks passed.");
  process.exit(0);
} else {
  console.error(`${failures} check(s) failed.`);
  process.exit(1);
}

void valueOf;
