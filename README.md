# DNDC `.dnd` Generator & Sweep Builder

A client-side Next.js 14 (App Router) + TypeScript + Tailwind app that generates
**DNDC v9.5 `.dnd`** input files and parameter **sweeps** (batch generation with
slight parameter variations). No backend, no database — everything runs in the
browser and the output is downloaded as a zip. Deployable to Vercel as a static
export.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export to ./out  (npm run build is clean)
npm run check:dnd  # dev-only structural correctness check (Arrou reference)
```

## What it does

1. You configure **one** base agricultural scenario (Site & Climate, Soil, Crop,
   Management).
2. You choose one or more **sweep axes** and give each a list of values.
3. You download a zip containing:
   - one valid `.dnd` file per parameter combination (the Cartesian product of
     all axes), and
   - a DNDC **batch-list** file (`dndc_batch_list.txt`): first line is the file
     count, then one absolute path per line.

## Architecture: config → serialize (not template substitution)

The single most important design rule: **`.dnd` files are never produced by
string-substituting a template.** Instead:

- A scenario is a fully-typed object, [`ScenarioConfig`](lib/dndc/types.ts).
- [`serialize(config)`](lib/dndc/serialize.ts) regenerates the **entire** `.dnd`
  file from that object on every call.
- For a sweep, [`sweep.ts`](lib/dndc/sweep.ts) `structuredClone`s the base,
  applies the override(s) for a combination by path, then calls `serialize()`.

Why this matters: **count blocks are derived from array lengths at serialization
time, never stored or hardcoded.** These are:

`Fertil_number`, `Tillage_number`, `Manure_number`, `Flood_number`,
`Irrigation_number`, `Crop_total_Number`, `Rotation_Number`,
`Years_Of_A_Cycle`, `Climate_file_count`.

Because the count is always `array.length` at write time, a swept config can
never drift out of sync with its own counts, no matter how an axis rearranges a
nested array.

### Management lives at the YEAR level

Management (tillage, fertilization, manure, flood, irrigation, grazing, cut) is
modeled on the **year** of a rotation cycle ([`CycleYear`](lib/dndc/types.ts)),
**not** inside a crop. A year can carry a full management block with **zero
crops** — the reference two-year rotation below has exactly such a year, and the
serializer round-trips it.

### Reference correctness target

[`lib/dndc/reference-arrou.ts`](lib/dndc/reference-arrou.ts) holds the **Arrou**
example from the DNDC v9.5 User's Guide. It deliberately exercises the hard
parts: a multi-crop year, a two-year rotation, a year with zero crops, and a
three-event fertilization count block.

[`scripts/check-arrou.ts`](scripts/check-arrou.ts) (run via `npm run check:dnd`)
serializes `arrouConfig` and asserts the section order, labels, and derived
counts. It is intentionally **structural**, not byte-exact — DNDC's parser reads
whitespace-delimited tokens and does not care about exact decimal counts, so the
check asserts ordering and counts rather than an exact golden string.

## Module map

| Module | Responsibility |
| --- | --- |
| [`lib/dndc/types.ts`](lib/dndc/types.ts) | Typed `ScenarioConfig` and its parts. No count fields — counts are derived. |
| [`lib/dndc/serialize.ts`](lib/dndc/serialize.ts) | From-scratch `.dnd` serializer. Single source of truth for file structure. |
| [`lib/dndc/reference-arrou.ts`](lib/dndc/reference-arrou.ts) | Reference Arrou scenario + correctness target. |
| [`lib/dndc/path.ts`](lib/dndc/path.ts) | `get`/`set` a nested config field by string path (supports array indices). |
| [`lib/dndc/sweep.ts`](lib/dndc/sweep.ts) | Cartesian-product sweep engine, filename encoding, batch-list builder. |
| [`lib/dndc/sweepAxes.ts`](lib/dndc/sweepAxes.ts) | Catalog of **sweep-eligible** parameters (independent scalars). |
| [`lib/dndc/soilPresets.ts`](lib/dndc/soilPresets.ts) | 12 DNDC soil textures; texture selection auto-fills coupled hydraulic fields. |
| [`lib/dndc/cropPresets.ts`](lib/dndc/cropPresets.ts) | Crop type → default physiology block. |
| [`lib/dndc/defaultScenario.ts`](lib/dndc/defaultScenario.ts) | The demo strawberry base scenario (valid out of the box). |
| [`lib/dndc/download.ts`](lib/dndc/download.ts) | Bundle files + batch-list into a zip via jszip + file-saver. |
| `components/`, `app/` | React UI (all state in React — no localStorage/sessionStorage). |

## Couplings (enforced — the user cannot break them)

- **Soil texture** is a preset, *not* a sweep axis. Selecting a texture
  auto-populates clay fraction, field capacity, wilting point, porosity, and
  hydraulic conductivity from [`soilPresets.ts`](lib/dndc/soilPresets.ts). Those
  fields are shown read-only in the form.
- **Crop type** similarly loads a default physiology block from
  [`cropPresets.ts`](lib/dndc/cropPresets.ts).

> ⚠️ **Placeholder data — verify before production.** The loam row (texture 4)
> uses the guide's values, but the other 11 soil textures and all crop
> physiology (especially strawberry, code 33) are reasonable
> placeholders. Each is marked with a `TODO(lab)` comment and must be verified
> against the DNDC `Lib_soil` / `Lib_crop` files and the lab's measured
> strawberry parameters.

## Sweep-eligible parameters

Only independent scalars with no downstream coupling are sweepable
([`sweepAxes.ts`](lib/dndc/sweepAxes.ts)): fertilizer N rate (NH4NO3 or Urea on
event 1), soil bulk density, soil pH, surface SOC, residue fraction, tillage
method/depth, and irrigation index.

### How to add a new sweep-eligible parameter

1. Confirm the field is an **independent scalar** — changing it must not require
   recomputing any other field. If it's coupled (like texture), add a preset
   instead of a sweep axis.
2. Add an entry to `SWEEP_AXIS_DEFS` in
   [`lib/dndc/sweepAxes.ts`](lib/dndc/sweepAxes.ts):
   ```ts
   {
     key: "myKey",                  // short, filesystem-safe; used in filenames
     label: "Human label",
     path: "soil.myField",          // dotted + [index] path into ScenarioConfig
     unit: "units",
     help: "One-line description.",
     defaultValues: [1, 2, 3],
   }
   ```
3. Done. The UI reads the catalog to populate the axis picker, and `sweep.ts`
   validates the `path` against the base config at generation time (a bad path
   fails loudly rather than producing silently-wrong files).

The `path` grammar is dotted with bracketed array indices, e.g.
`rotations[0].years[0].fertilizations[0].nh4no3` — see
[`lib/dndc/path.ts`](lib/dndc/path.ts).

## File naming & the batch-list unzip caveat

Generated filenames encode the varied values, e.g.
`strawberry_dens1.3_N120.dnd`. Values are sanitized for filesystem safety and
collisions are de-duplicated.

The **batch-list** file prefixes each filename with a configurable **base path**
(default `C:\Database\`). ⚠️ **This base path must match the folder where you
unzip the files on your Windows DNDC machine.** If you unzip somewhere else,
edit the "Batch-list base path" field in the app before downloading (or fix the
paths in `dndc_batch_list.txt` afterward), or DNDC will not find the files.

## Deployment

`next.config.mjs` sets `output: "export"`, so `npm run build` emits a fully
static site to `./out`. Deploy to Vercel (zero config) or any static host.

## Tech notes

- No `localStorage` / `sessionStorage`; all state lives in React.
- Files use CRLF line endings (`\r\n`) to match DNDC's Windows-oriented format.
