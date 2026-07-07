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
  inhibitorEfficiency: number;
  inhibitorDuration: number;
}

export interface Manure {
  applicationId: number;
  month: number;
  day: number;
  manureType: number;
  amount: number;
  cn: number;
  method: number;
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
