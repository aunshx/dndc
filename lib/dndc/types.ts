// lib/dndc/types.ts
// Typed representation of a DNDC v9.5 ".dnd" scenario.
//
// The whole app is built on ONE principle: the scenario is a fully-typed
// object, and lib/dndc/serialize.ts regenerates the entire .dnd file from that
// object every time. Count blocks (Fertil_number, Crop_total_Number, ...) are
// NEVER stored here as fields — they are derived from array lengths at
// serialization time. That guarantees a config can never drift out of sync
// with its own count blocks.

export interface ClimateFile {
  index: number;
  path: string;
}

export interface Climate {
  dataType: number;
  no3nh4InRainfall: number;
  no3Atmosphere: number;
  baseCO2: number;
  climateFiles: ClimateFile[];
  climateFileMode: number;
  co2IncreaseRate: number;
}

export interface Soil {
  texture: number;
  landuseType: number;
  density: number;
  pH: number;
  socAtSurface: number;
  clayFraction: number;
  bypassFlow: number;
  litterSOC: number;
  humadsSOC: number;
  humusSOC: number;
  soilNO3: number;
  soilNH4: number;
  moisture: number;
  temperature: number;
  fieldCapacity: number;
  wiltingPoint: number;
  hydroConductivity: number;
  porosity: number;
  socProfileA: number;
  socProfileB: number;
  dcLitterFactor: number;
  dcHumadsFactor: number;
  dcHumusFactor: number;
  humadCN: number;
  humusCN: number;
  passiveC: number;
  microbialIndex: number;
  highestWTDepth: number;
  depthWRL: number;
  slope: number;
  salinity: number;
  scsCurveUse: number;
}

export interface Crop {
  cropId: number;
  cropType: number;
  plantMonth: number;
  plantDay: number;
  harvestMonth: number;
  harvestDay: number;
  yearOfHarvest: number;
  groundResidue: number;
  yield: number;
  leafFraction: number;
  leafCN: number;
  psnEfficiency: number;
  psnMaximum: number;
  initialBiomass: number;
  coverCrop: number;
  perennialCrop: number;
  grainFraction: number;
  shootFraction: number;
  rootFraction: number;
  grainCN: number;
  stemCN: number;
  rootCN: number;
  tdd: number;
  waterRequirement: number;
  optimumTemp: number;
  nFixation: number;
  vascularity: number;

  // Listed on the manual's crop / Crop Creator pages but NOT explicit lines in
  // the Arrou example. Optional so existing configs are unaffected.
  // TODO(verify): confirm whether and where maxLAI / maxHeight serialize into
  // the .dnd (they are currently carried in the model but not emitted).
  maxLAI?: number; // maximum leaf area index
  maxHeight?: number; // maximum canopy height (m)
}

// Tillage method codes (DNDC v9.5 User's Guide, input pages 5-11):
//   1 = no-till (0 cm), 2 = slight (5 cm), 3 = disk/chisel (10 cm),
//   4 = moldboard (20 cm), 5 = deep (30 cm).
export const TILLAGE_METHODS = [
  { code: 1, label: "No-till (0 cm)" },
  { code: 2, label: "Slight (5 cm)" },
  { code: 3, label: "Disk/chisel (10 cm)" },
  { code: 4, label: "Moldboard (20 cm)" },
  { code: 5, label: "Deep (30 cm)" },
] as const;

export interface Tillage {
  tillageId: number;
  month: number;
  day: number;
  method: number;
}

// FertilizationOption: the three application modes the manual describes.
//   0 = manual application (per-event Fertilization blocks)
//   1 = auto-fertilization (DNDC adds urea daily to meet the N deficit; no events)
//   2 = fertigation (year points to a fertigation file; see FertigationFile)
export enum FertilizationOption {
  Manual = 0,
  Auto = 1,
  Fertigation = 2,
}

// The seven fertilizer types the manual lists, in column order. Each amount is
// kg N/ha and maps to the like-named Fertilization field.
export const FERTILIZER_TYPES = [
  { key: "nitrate", label: "Nitrate" },
  { key: "ammBic", label: "Ammonium bicarbonate" },
  { key: "urea", label: "Urea" },
  { key: "anh", label: "Anhydrous ammonia" },
  { key: "nh4no3", label: "Ammonium nitrate (NH4NO3)" },
  { key: "nh42so4", label: "Ammonium sulfate ((NH4)2SO4)" },
  { key: "nh4hpo4", label: "Ammonium phosphate (NH4HPO4)" },
] as const;

// Fertilizer placement: surface (default 0.2 cm) or subsurface injection
// (default 15 cm). This selects the numeric `depth` value.
export type FertilizerDepthMode = "surface" | "injection";
export const FERTILIZER_DEPTH_DEFAULTS: Record<FertilizerDepthMode, number> = {
  surface: 0.2,
  injection: 15,
};

export interface Fertilization {
  fertilizationId: number;
  month: number;
  day: number;
  method: number;
  depth: number;
  nitrate: number;
  ammBic: number;
  urea: number;
  anh: number;
  nh4no3: number;
  nh42so4: number;
  nh4hpo4: number;
  releaseRate: number;
  // Existing inhibitor pair = the NITRIFICATION inhibitor (efficiency 0-1,
  // duration in days). Always serialized (matches the Arrou example).
  inhibitorEfficiency: number;
  inhibitorDuration: number;

  // --- Extensions (optional; omitted => byte-identical to the base format) ---
  // Placement mode; purely informational, drives the numeric `depth` above.
  depthMode?: FertilizerDepthMode;
  // Controlled-release fertilizer: when on, N is released over `releaseDuration`
  // days. `releaseRate` already models the base rate; this adds the duration.
  controlledRelease?: boolean;
  releaseDuration?: number;
  // Separate UREASE inhibitor (the manual lists nitrification AND urease
  // inhibitors independently). Efficiency 0-1, duration in days.
  ureaseInhibitorEfficiency?: number;
  ureaseInhibitorDuration?: number;
}

// The ten manure types the manual lists (enum 1-10).
export const MANURE_TYPES = [
  { code: 1, label: "Farmyard manure" },
  { code: 2, label: "Green manure" },
  { code: 3, label: "Straw" },
  { code: 4, label: "Slurry (animal waste)" },
  { code: 5, label: "Compost" },
  { code: 6, label: "Bean cake" },
  { code: 7, label: "Human waste" },
  { code: 8, label: "Poultry waste" },
  { code: 9, label: "Sewage sludge" },
  { code: 10, label: "Meat/blood meal" },
] as const;

// Manure application method.
export const MANURE_METHODS = [
  { code: 0, label: "Surface spreading" },
  { code: 1, label: "Incorporation" },
] as const;

export interface Manure {
  applicationId: number;
  month: number;
  day: number;
  manureType: number; // MANURE_TYPES code 1-10
  amount: number; // kg C/ha
  cn: number; // C/N ratio
  method: number; // MANURE_METHODS code (0 surface, 1 incorporation)
}

// Irrigation method codes for event-mode irrigation.
export const IRRIGATION_METHODS = [
  { code: 1, label: "Flood" },
  { code: 2, label: "Sprinkler" },
  { code: 3, label: "Drip" },
] as const;

// Event-mode irrigation entry (Mode B). Mode A uses only irrigationIndex.
export interface IrrigationEvent {
  irrigationId: number;
  month: number;
  day: number;
  amount: number; // water amount (mm)
  method: number; // IRRIGATION_METHODS code
}

// Plastic covering method.
export const PLASTIC_METHODS = [
  { code: 1, label: "Greenhouse" },
  { code: 2, label: "Film mulch" },
] as const;

// A plastic-covering application window.
export interface PlasticApplication {
  applicationId: number;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
}

// Flooding water-control modes (manual controls 1-4).
export const FLOOD_CONTROLS = [
  { code: 1, label: "Scheduled (explicit events)" },
  { code: 2, label: "Rainfed (watershed index)" },
  { code: 3, label: "Observed (water-table file)" },
  { code: 4, label: "Empirical (6 parameters)" },
] as const;

// Flooding water-depth regime for a scheduled flood event.
export const FLOODING_TYPES = [
  { code: 1, label: "Conventional (~10 cm)" },
  { code: 2, label: "Marginal (-5 to 5 cm)" },
] as const;

// A scheduled flood event (Control 1).
export interface FloodEvent {
  floodId: number;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  floodingType: number; // FLOODING_TYPES code
  nReceived: number; // N received with flood water (kg N/ha)
  leakRate: number; // water leaking rate (mm/day)
}

// Livestock type for grazing periods.
// TODO(verify): livestock codes are INFERRED; confirm against a real grazing
// scenario (e.g. a grassland sample).
export const LIVESTOCK_TYPES = [
  { code: 1, label: "Cattle" },
  { code: 2, label: "Sheep" },
  { code: 3, label: "Goat" },
  { code: 4, label: "Other" },
] as const;

// The plant part removed by a grass cut.
export const CUT_PARTS = [
  { code: 1, label: "Grain/fruit" },
  { code: 2, label: "Leaf" },
  { code: 3, label: "Stem" },
  { code: 4, label: "Root" },
] as const;

// A grazing period.
export interface GrazingPeriod {
  grazingId: number;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  hoursPerDay: number;
  intensity: number; // heads/ha
  livestockType: number; // LIVESTOCK_TYPES code
}

// A grass-cutting event.
export interface CutEvent {
  cutId: number;
  month: number;
  day: number;
  cutPart: number; // CUT_PARTS code
  cutFraction: number; // 0-1, default 0.8
}

// One row of a fertigation schedule file. Column order matches the manual:
// Julian day, irrigated water (cm), then kg N/ha per fertilizer in the order
// nitrate, ammonium bicarbonate, urea, anhydrous ammonia, ammonium nitrate,
// ammonium sulfate, ammonium phosphate.
export interface FertigationRow {
  julianDay: number;
  water: number; // irrigated water (cm)
  nitrate: number;
  ammBic: number;
  urea: number;
  anh: number;
  nh4no3: number;
  nh42so4: number;
  nh4hpo4: number;
}

// A fertigation schedule file. `name` is the filename the .dnd references (must
// match where the user places the file on their Windows machine). Used only
// when a year's FertilizationOption = 2 (Fertigation).
export interface FertigationFile {
  name: string;
  rows: FertigationRow[];
}

// Weed severity levels (used by the manual's Rothamsted case study).
export const WEED_SEVERITY_LEVELS = [
  { code: 0, label: "None" },
  { code: 1, label: "Low" },
  { code: 2, label: "Medium" },
  { code: 3, label: "High" },
] as const;

// A weeding (weed-removal) date.
export interface WeedingDate {
  month: number;
  day: number;
}

// Management lives at the YEAR level of a rotation cycle, NOT inside a crop.
// A year can have zero crops and still carry a full management block.
export interface CycleYear {
  yearId: number;
  crops: Crop[];
  tillages: Tillage[];
  fertilizations: Fertilization[];
  fertilizationOption: number;
  manures: Manure[];
  plasticFilm: number;
  ventilation: number;
  floodNumber: number;
  leakType: number;
  waterControl: number;
  leakRate: number;
  waterGather: number;
  wtFile: string;
  empiricalParameters: number[];
  irrigationNumber: number;
  irrigationType: number;
  irrigationIndex: number;
  grazingNumber: number;
  cutNumber: number;

  // --- Section extensions (all optional; absent => base format unchanged) ---
  // Irrigation Mode A ("index", default) uses irrigationIndex only. Mode B
  // ("events") drives Irrigation_number from the events array length.
  irrigationMode?: "index" | "events";
  irrigations?: IrrigationEvent[];

  // Plastic film: method (greenhouse / film mulch), one or more covering
  // windows, and the covered fraction (0-1, used for film mulch).
  plasticFilmMethod?: number;
  plasticApplications?: PlasticApplication[];
  coveredFraction?: number;

  // Flooding. floodControl selects the manual's control 1-4. Control 1 uses
  // floodEvents; Control 2 uses watershedIndex; Control 3 uses the existing
  // wtFile; Control 4 uses the existing empiricalParameters (documented below).
  //   empiricalParameters[0] = initial water-table depth
  //   empiricalParameters[1] = surface inflow fraction
  //   empiricalParameters[2] = lowest WT ceasing surface outflow
  //   empiricalParameters[3] = intensity factor for surface outflow
  //   empiricalParameters[4] = lowest WT ceasing ground outflow
  //   empiricalParameters[5] = intensity factor for ground outflow
  floodControl?: number;
  floodEvents?: FloodEvent[];
  watershedIndex?: number;

  // Grazing periods and grass cuts. When present, the counts (Grazing_number /
  // Cut_number) derive from these array lengths.
  grazings?: GrazingPeriod[];
  cuts?: CutEvent[];

  // Fertigation schedule, used when fertilizationOption = 2 (Fertigation). The
  // .dnd references it by name; the file itself is generated separately and
  // must be shipped alongside the .dnd on the user's machine.
  fertigation?: FertigationFile;

  // Weeds (per the manual's Rothamsted case study): a severity level plus zero
  // or more weeding dates.
  weedSeverity?: number; // WEED_SEVERITY_LEVELS code
  weedingDates?: WeedingDate[];
}

export interface Rotation {
  rotationId: number;
  totalYears: number;
  yearsOfCycle: number;
  years: CycleYear[];
}

export interface ScenarioConfig {
  siteName: string;
  simulatedYears: number;
  latitude: number;
  dailyRecord: number;
  climate: Climate;
  soil: Soil;
  rotations: Rotation[];
  cropModelApproach: number;
}
