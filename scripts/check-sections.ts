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
import { serialize } from "../lib/dndc/serialize";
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

for (const t of sectionTests) t();

console.log("");
if (failures === 0) {
  console.log("All section checks passed.");
  process.exit(0);
} else {
  console.error(`${failures} check(s) failed.`);
  process.exit(1);
}

// Silence "unused" until the first section test references these helpers.
void scenarioWithYear;
void has;
void valueOf;
