// scripts/check-sweep.ts
// Tests for the sweep engine, and specifically for COUPLED axes.
//
// The bug this suite exists to prevent: soil texture controls five hydraulic
// fields. Swept as five independent scalar axes with three values each, that is
// 3^5 = 243 files, of which only 3 are real soils. The other 240 pair sand's
// clay fraction with clay's field capacity and so on. As one coupled axis with
// three levels it must produce exactly 3 files, each an internally consistent
// soil.
//
// Run with:  npm run check:sweep   (or npm run check for all suites)

import {
  generateSweep,
  cartesian,
  paired,
  countCombinations,
  buildFilename,
  buildManifest,
  sanitizeFragment,
  type SweepAxis,
} from "../lib/dndc/sweep";
import {
  SWEEP_AXIS_DEFS,
  getAxisDef,
  axisPaths,
  toSweepAxis,
  type CoupledAxisDef,
  type ScalarAxisDef,
} from "../lib/dndc/sweepAxes";
import { SOIL_TEXTURE_PRESETS, getSoilPreset } from "../lib/dndc/soilPresets";
import { defaultScenario } from "../lib/dndc/defaultScenario";
import { serialize } from "../lib/dndc/serialize";
import { getPath } from "../lib/dndc/path";

let failures = 0;
function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    console.log(`  ok  ${name}`);
  } else {
    failures++;
    console.error(`FAIL  ${name}${detail ? `: ${detail}` : ""}`);
  }
}

// Returns the thrown message, or null if fn did not throw.
function throws(fn: () => unknown): string | null {
  try {
    fn();
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

const OPTS = { baseName: "s" };

function coupled(key: string): CoupledAxisDef {
  const def = getAxisDef(key);
  if (!def || def.kind !== "coupled") throw new Error(`no coupled axis ${key}`);
  return def;
}
function scalar(key: string): ScalarAxisDef {
  const def = getAxisDef(key);
  if (!def || def.kind !== "scalar") throw new Error(`no scalar axis ${key}`);
  return def;
}
function axisOf(key: string, sel: Parameters<typeof toSweepAxis>[1]): SweepAxis {
  const a = toSweepAxis(getAxisDef(key)!, sel);
  if (!a) throw new Error(`axis ${key} produced no values`);
  return a;
}

// Read a "Label value" line out of serialized .dnd text.
function fieldOf(content: string, label: string): string | undefined {
  const line = content
    .split("\r\n")
    .find((l) => l.startsWith(label + " ") || l.startsWith(label + "="));
  if (!line) return undefined;
  const eq = line.indexOf("=");
  return (eq >= 0 ? line.slice(eq + 1) : line.slice(label.length)).trim();
}

const TEX3 = ["Sand", "Loam", "Clay"];
// Read from the catalog rather than recomputing the key derivation, so these
// tests exercise the real keys instead of a copy of the naming rule.
const TEX_ALL = coupled("tex").levels.map((l) => l.key);

// --------------------------------------------------------------------------
// A. The headline: 3 texture levels, not 3^5
// --------------------------------------------------------------------------
console.log("Coupled axis does not explode combinatorially:");
{
  const tex = axisOf("tex", { levelKeys: TEX3 });
  const n = axisOf("N", { values: [80, 120, 160] });

  check("3 texture levels count as 3", countCombinations([tex]) === 3);
  check(
    "3 texture levels generate 3 files, NOT 3^5 = 243",
    generateSweep(defaultScenario, [tex], OPTS).files.length === 3,
  );
  check(
    "the texture axis writes 6 paths per level (texture code + 5 hydraulics)",
    axisPaths(coupled("tex")).length === 6,
    axisPaths(coupled("tex")).join(", "),
  );
  check(
    "Cartesian product still applies BETWEEN axes: tex 3 x N 3 = 9",
    generateSweep(defaultScenario, [tex, n], OPTS).files.length === 9,
  );
  check(
    "all 12 textures generate 12 files",
    generateSweep(defaultScenario, [axisOf("tex", { levelKeys: TEX_ALL })], OPTS)
      .files.length === 12,
  );
}

// --------------------------------------------------------------------------
// B. Every generated soil is internally consistent (no chimeras)
// --------------------------------------------------------------------------
console.log("\nEvery generated soil is a real soil:");
{
  const { files } = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX_ALL })],
    OPTS,
  );

  let consistent = 0;
  for (const f of files) {
    const code = Number(fieldOf(f.content, "Soil_Texture"));
    const preset = getSoilPreset(code);
    if (!preset) continue;
    // Precisions come from serialize.ts: clay at f5, the rest at f6.
    const ok =
      fieldOf(f.content, "Clay_fraction") === preset.clayFraction.toFixed(5) &&
      fieldOf(f.content, "Field_capacity") ===
        preset.fieldCapacity.toFixed(6) &&
      fieldOf(f.content, "Wilting_point") === preset.wiltingPoint.toFixed(6) &&
      fieldOf(f.content, "Soil_porosity") === preset.porosity.toFixed(6) &&
      fieldOf(f.content, "Hydro_conductivity") ===
        preset.hydroConductivity.toFixed(6);
    if (ok) consistent++;
  }
  check(
    "all 12 files have hydraulics matching their own texture code",
    consistent === 12,
    `${consistent}/12 consistent`,
  );

  // Stronger: the bundle applied and NOTHING else moved.
  const expected = structuredClone(defaultScenario);
  const loam = getSoilPreset(4)!;
  expected.soil.texture = loam.code;
  expected.soil.clayFraction = loam.clayFraction;
  expected.soil.fieldCapacity = loam.fieldCapacity;
  expected.soil.wiltingPoint = loam.wiltingPoint;
  expected.soil.porosity = loam.porosity;
  expected.soil.hydroConductivity = loam.hydroConductivity;
  const loamFile = files.find((f) => f.filename === "s_texLoam.dnd");
  check(
    "the Loam file is byte-identical to the base with only the bundle applied",
    loamFile?.content === serialize(expected),
  );
}

// --------------------------------------------------------------------------
// C. Density is deliberately outside the texture bundle
// --------------------------------------------------------------------------
console.log("\nDensity stays independent:");
{
  check(
    "the texture axis does not write soil.density",
    !axisPaths(coupled("tex")).includes("soil.density"),
  );

  const { files } = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX3 })],
    OPTS,
  );
  const baseDensity = defaultScenario.soil.density.toFixed(5);
  check(
    "every texture file keeps the base bulk density",
    files.every((f) => fieldOf(f.content, "Density") === baseDensity),
    `expected ${baseDensity}`,
  );

  // Which is what makes texture x density a legal 9-file sweep.
  check(
    "texture and density can be swept together: 3 x 3 = 9",
    generateSweep(
      defaultScenario,
      [
        axisOf("tex", { levelKeys: TEX3 }),
        axisOf("dens", { values: [1.3, 1.4, 1.5] }),
      ],
      OPTS,
    ).files.length === 9,
  );
}

// --------------------------------------------------------------------------
// D. Filenames stay readable
// --------------------------------------------------------------------------
console.log("\nFilenames:");
{
  const { files } = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX3 })],
    OPTS,
  );
  const names = files.map((f) => f.filename);
  check(
    "a texture level contributes ONE readable fragment, not five values",
    JSON.stringify(names) ===
      JSON.stringify(["s_texSand.dnd", "s_texLoam.dnd", "s_texClay.dnd"]),
    names.join(" "),
  );
  check(
    "no filename leaks a bundled hydraulic value",
    names.every((n) => !/0\.\d{3}/.test(n)),
  );

  const combined = generateSweep(
    defaultScenario,
    [
      axisOf("tex", { levelKeys: ["Loam"] }),
      axisOf("N", { values: [120] }),
    ],
    OPTS,
  );
  check(
    "coupled and scalar fragments combine: s_texLoam_N120.dnd",
    combined.files[0].filename === "s_texLoam_N120.dnd",
    combined.files[0].filename,
  );
  check(
    "even the longest texture name stays short",
    generateSweep(
      defaultScenario,
      [axisOf("tex", { levelKeys: ["SiltyClayLoam"] })],
      OPTS,
    ).files[0].filename.length < 40,
  );
}

// --------------------------------------------------------------------------
// E. Scalar axes are unchanged (regression guard)
// --------------------------------------------------------------------------
console.log("\nExisting scalar axes behave exactly as before:");
{
  const { files } = generateSweep(
    defaultScenario,
    [
      axisOf("dens", { values: [1.3, 1.4, 1.5] }),
      axisOf("N", { values: [80, 120, 160] }),
    ],
    { baseName: "strawberry" },
  );
  check(
    "scalar filenames keep the old key+value shape and ordering",
    files[0].filename === "strawberry_dens1.3_N80.dnd" &&
      files[1].filename === "strawberry_dens1.3_N120.dnd" &&
      files[3].filename === "strawberry_dens1.4_N80.dnd" &&
      files.length === 9,
    files.map((f) => f.filename).join(" "),
  );

  // A scalar axis still moves exactly one field.
  const expected = structuredClone(defaultScenario);
  expected.soil.density = 1.5;
  const one = generateSweep(
    defaultScenario,
    [axisOf("dens", { values: [1.5] })],
    OPTS,
  );
  check(
    "a scalar axis changes only its own field",
    one.files[0].content === serialize(expected),
  );

  check(
    "no axes yields exactly one base file",
    generateSweep(defaultScenario, [], OPTS).files.length === 1 &&
      generateSweep(defaultScenario, [], OPTS).files[0].filename === "s.dnd",
  );
  check(
    "buildFilename with no selections is just the base name",
    buildFilename("strawberry", []) === "strawberry.dnd",
  );
}

// --------------------------------------------------------------------------
// F. cartesian
// --------------------------------------------------------------------------
console.log("\ncartesian:");
{
  const a = axisOf("dens", { values: [1.3, 1.4] });
  const b = axisOf("pH", { values: [5.5, 6.5, 7.5] });
  check("zero axes yields one empty combo (the base file)", cartesian([]).length === 1);
  check("2 x 3 = 6 combos", cartesian([a, b]).length === 6);
  check(
    "every combo has one selection per axis",
    cartesian([a, b]).every((c) => c.length === 2),
  );
  check(
    "the last axis varies fastest",
    cartesian([a, b])[0][1].fragment !== cartesian([a, b])[1][1].fragment,
  );
  check(
    "a coupled selection carries all its paths",
    cartesian([axisOf("tex", { levelKeys: ["Loam"] })])[0][0].sets.length === 6,
  );
}

// --------------------------------------------------------------------------
// G. Validation and conflicts
// --------------------------------------------------------------------------
console.log("\nValidation:");
{
  const fake: SweepAxis = {
    key: "fake",
    values: [
      { fragment: "x", sets: [{ path: "soil.density", value: 1.1 }] },
    ],
  };
  const msg = throws(() =>
    generateSweep(
      defaultScenario,
      [fake, axisOf("dens", { values: [1.3] })],
      OPTS,
    ),
  );
  check(
    "two axes writing the same path throws, naming the path",
    msg !== null && msg.includes("soil.density"),
    msg ?? "did not throw",
  );

  const bad: SweepAxis = {
    key: "bad",
    values: [{ fragment: "x", sets: [{ path: "soil.nope", value: 1 }] }],
  };
  check(
    "a nonexistent path throws",
    (throws(() => generateSweep(defaultScenario, [bad], OPTS)) ?? "").includes(
      "soil.nope",
    ),
  );

  check(
    "an axis with no values throws",
    throws(() =>
      generateSweep(defaultScenario, [{ key: "e", values: [] }], OPTS),
    ) !== null,
  );
  check(
    "toSweepAxis returns null when nothing is selected",
    toSweepAxis(coupled("tex"), { levelKeys: [] }) === null &&
      toSweepAxis(scalar("dens"), { values: [] }) === null,
  );
}

// --------------------------------------------------------------------------
// H. Catalog invariants: catches a mistyped preset field name
// --------------------------------------------------------------------------
console.log("\nCatalog invariants:");
{
  check(
    "axis keys are unique",
    new Set(SWEEP_AXIS_DEFS.map((d) => d.key)).size === SWEEP_AXIS_DEFS.length,
  );

  for (const def of SWEEP_AXIS_DEFS) {
    const unresolved = axisPaths(def).filter(
      (p) => getPath(defaultScenario, p) === undefined,
    );
    check(
      `${def.key}: every path resolves on the default scenario`,
      unresolved.length === 0,
      unresolved.join(", "),
    );

    if (def.kind !== "coupled") continue;

    const signature = (keys: string[]) => [...keys].sort().join("|");
    check(
      `${def.key}: every level writes the same set of paths`,
      new Set(def.levels.map((l) => signature(Object.keys(l.sets)))).size === 1,
    );
    check(
      `${def.key}: level keys are unique and filename-safe`,
      new Set(def.levels.map((l) => l.key)).size === def.levels.length &&
        def.levels.every((l) => sanitizeFragment(l.key) === l.key),
    );
    check(
      `${def.key}: every default level key exists`,
      def.defaultLevelKeys.every((k) => def.levels.some((l) => l.key === k)),
    );
  }

  // The whole catalog must be sweepable together, i.e. no two axes overlap.
  const everyAxis = SWEEP_AXIS_DEFS.map((d) =>
    toSweepAxis(d, {
      values: d.kind === "scalar" ? d.defaultValues.slice(0, 1) : [],
      levelKeys: d.kind === "coupled" ? d.defaultLevelKeys.slice(0, 1) : [],
    }),
  ).filter((a): a is SweepAxis => a !== null);
  check(
    "no two catalog axes write the same path",
    throws(() => generateSweep(defaultScenario, everyAxis, OPTS)) === null,
    throws(() => generateSweep(defaultScenario, everyAxis, OPTS)) ?? "",
  );
}

// --------------------------------------------------------------------------
// I. Output guards
// --------------------------------------------------------------------------
console.log("\nOutput guards:");
{
  const { files, batchList } = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX3 })],
    { baseName: "s", batchBasePath: "C:\\Database" },
  );
  check(
    "no empty or NaN tokens in any generated file",
    files.every((f) => !/(NaN|undefined)/.test(f.content)),
  );
  const lines = batchList.split("\r\n");
  check("batch list line 1 is the file count", lines[0] === "3");
  check(
    "batch list rows are basePath + filename, with a normalized separator",
    lines[1] === "C:\\Database\\s_texSand.dnd",
    lines[1],
  );
}

// --------------------------------------------------------------------------
// J. serializeLimit (preview path)
// --------------------------------------------------------------------------
console.log("\nserializeLimit:");
{
  const opts = { baseName: "s", serializeLimit: 1 };
  const limited = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX3 })],
    opts,
  );
  check("limited run still lists every file", limited.files.length === 3);
  check("limited run serializes the first file", limited.files[0].content.length > 0);
  check(
    "limited run leaves later files empty",
    limited.files[1].content === "" && limited.files[2].content === "",
  );
  check(
    "limited run still builds a complete batch list",
    limited.batchList.split("\r\n")[0] === "3",
  );
  const full = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX3 })],
    { baseName: "s" },
  );
  check(
    "an unlimited run serializes everything",
    full.files.every((f) => f.content.length > 0),
  );
  check(
    "limiting does not change the first file's content",
    full.files[0].content === limited.files[0].content,
  );
}

// --------------------------------------------------------------------------
// K. Paired mode: the multiplication does not happen
// --------------------------------------------------------------------------
console.log("\nPaired mode (Monte Carlo / joint-sample shape):");
{
  const FIVE: Record<string, number[]> = {
    dens: [1.2, 1.3, 1.4, 1.5, 1.6],
    pH: [5.0, 5.5, 6.0, 6.5, 7.0],
    SOC: [0.01, 0.012, 0.014, 0.016, 0.018],
    N: [40, 80, 120, 160, 200],
    irr: [0.1, 0.3, 0.5, 0.7, 0.9],
  };
  const paired5 = Object.entries(FIVE).map(([k, values]) =>
    axisOf(k, { values }),
  );
  const P = { baseName: "s", mode: "paired" as const };

  check(
    "5 axes with 5 values each give 5 runs, not 5^5 = 3125",
    countCombinations(paired5, "paired") === 5 &&
      generateSweep(defaultScenario, paired5, P).files.length === 5,
    `${generateSweep(defaultScenario, paired5, P).files.length}`,
  );
  check(
    "the same axes crossed would give 3125",
    countCombinations(paired5, "crossed") === 3125,
  );
  check(
    "adding a 6th axis does not change the paired run count",
    countCombinations(
      [...paired5, axisOf("till", { values: [1, 1, 3, 3, 5] })],
      "paired",
    ) === 5,
  );

  // Row i must take value i of EVERY axis.
  const a = axisOf("dens", { values: [1.3, 1.4, 1.5] });
  const b = axisOf("pH", { values: [5.5, 6.5, 7.5] });
  const rows = paired([a, b]);
  check(
    "row i takes the i-th value of every axis",
    rows.length === 3 &&
      rows.every(
        (r, i) =>
          r[0].fragment === a.values[i].fragment &&
          r[1].fragment === b.values[i].fragment,
      ),
  );
  const { files } = generateSweep(defaultScenario, [a, b], P);
  check(
    "paired filenames pair the values, with no cross terms",
    JSON.stringify(files.map((f) => f.filename)) ===
      JSON.stringify([
        "s_dens1.3_pH5.5.dnd",
        "s_dens1.4_pH6.5.dnd",
        "s_dens1.5_pH7.5.dnd",
      ]),
    files.map((f) => f.filename).join(" "),
  );

  // Coupling composes with pairing: a texture level still carries its bundle.
  const mixed = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX3 }), axisOf("N", { values: [80, 120, 160] })],
    P,
  );
  check(
    "a coupled axis pairs as one value and keeps its bundle",
    mixed.files.length === 3 &&
      mixed.files[0].filename === "s_texSand_N80.dnd" &&
      fieldOf(mixed.files[0].content, "Clay_fraction") === (0.03).toFixed(5),
  );

  check(
    "ragged axes are rejected, naming the counts",
    (
      throws(() =>
        generateSweep(
          defaultScenario,
          [a, axisOf("pH", { values: [5.5, 6.5] })],
          P,
        ),
      ) ?? ""
    ).includes("same number of values"),
  );
  check(
    "crossed is still the default when no mode is given",
    generateSweep(defaultScenario, [a, b], { baseName: "s" }).files.length === 9,
  );
  check("paired with no axes still yields the base file", paired([]).length === 1);
}

// --------------------------------------------------------------------------
// L. Run manifest
// --------------------------------------------------------------------------
console.log("\nRun manifest:");
{
  const { files } = generateSweep(
    defaultScenario,
    [axisOf("tex", { levelKeys: TEX3 }), axisOf("N", { values: [80, 120, 160] })],
    { baseName: "s", mode: "paired" },
  );
  const csv = buildManifest(files);
  const rows = csv.trim().split("\r\n");
  const header = rows[0].split(",");

  check("manifest has a header plus one row per run", rows.length === 4);
  check(
    "manifest starts with run and filename",
    header[0] === "run" && header[1] === "filename",
  );
  check(
    "manifest has a column per axis and per written path",
    header.includes("tex") &&
      header.includes("N") &&
      header.includes("soil.clayFraction") &&
      header.includes("rotations[0].years[0].fertilizations[0].nh4no3"),
    header.join("|"),
  );
  check(
    "a manifest row carries the readable level and the raw values",
    rows[1].startsWith("1,s_texSand_N80.dnd,Sand,80,") &&
      rows[1].includes("0.03"),
    rows[1],
  );
  check(
    "every row's filename matches its generated file",
    files.every((f, i) => rows[i + 1].split(",")[1] === f.filename),
  );
  check(
    "path columns with commas would be quoted",
    !/,,/.test(rows[1]),
  );
}

console.log();
if (failures > 0) {
  console.error(`${failures} check(s) failed.`);
  process.exit(1);
}
console.log("All sweep checks passed.");
