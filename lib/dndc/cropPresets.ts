// lib/dndc/cropPresets.ts
// Selecting a crop type loads a default physiology block. Crop physiology is a
// COUPLING (not a sweep axis): the many CN ratios, fractions, TDD, water
// requirement etc. move together per crop, so we store them as a preset keyed
// by DNDC crop code.
//
// TODO(lab): These physiology values — ESPECIALLY strawberry (code 33) — are
// placeholder-but-valid numbers so the generated file is structurally sound out
// of the box. They MUST be replaced with the lab's real measured parameters
// before results are trusted.

import type { Crop } from "./types";

// The physiology fields a crop preset controls. Timing (plant/harvest),
// residue, and yield are left to the scenario/user since they vary per run.
export type CropPhysiology = Omit<
  Crop,
  | "cropId"
  | "plantMonth"
  | "plantDay"
  | "harvestMonth"
  | "harvestDay"
  | "yearOfHarvest"
  | "groundResidue"
  | "yield"
>;

export interface CropPreset {
  code: number;
  name: string;
  physiology: CropPhysiology;
}

// TODO(lab): replace with the lab's measured strawberry parameters.
const strawberryPhysiology: CropPhysiology = {
  cropType: 33,
  leafFraction: 0.15,
  leafCN: 25,
  psnEfficiency: 0,
  psnMaximum: 0,
  initialBiomass: 0,
  coverCrop: 0,
  perennialCrop: 1,
  grainFraction: 0.35,
  shootFraction: 0.4,
  rootFraction: 0.25,
  grainCN: 30,
  stemCN: 45,
  rootCN: 55,
  tdd: 2200,
  waterRequirement: 450,
  optimumTemp: 20,
  nFixation: 1.0,
  vascularity: 1,
  // TODO(lab): sensible placeholder canopy limits; verify with the lab.
  maxLAI: 3.0,
  maxHeight: 0.3,
};

// A couple of extra common crops so the UI has more than one option. All
// TODO(lab): verify against DNDC Lib_crop.
const winterWheatPhysiology: CropPhysiology = {
  cropType: 2,
  leafFraction: 0.1,
  leafCN: 46,
  psnEfficiency: 0,
  psnMaximum: 0,
  initialBiomass: 0,
  coverCrop: 0,
  perennialCrop: 0,
  grainFraction: 0.49,
  shootFraction: 0.32,
  rootFraction: 0.09,
  grainCN: 45,
  stemCN: 85,
  rootCN: 75,
  tdd: 3200,
  waterRequirement: 508,
  optimumTemp: 22,
  nFixation: 1.2,
  vascularity: 1,
};

const cornPhysiology: CropPhysiology = {
  cropType: 25,
  leafFraction: 0.1,
  leafCN: 46,
  psnEfficiency: 0,
  psnMaximum: 0,
  initialBiomass: 0,
  coverCrop: 0,
  perennialCrop: 0,
  grainFraction: 0.49,
  shootFraction: 0.32,
  rootFraction: 0.09,
  grainCN: 45,
  stemCN: 85,
  rootCN: 75,
  tdd: 3200,
  waterRequirement: 508,
  optimumTemp: 22,
  nFixation: 1.2,
  vascularity: 1,
};

export const CROP_PRESETS: CropPreset[] = [
  { code: 33, name: "Strawberry", physiology: strawberryPhysiology },
  { code: 2, name: "Winter wheat", physiology: winterWheatPhysiology },
  { code: 25, name: "Corn / Maize", physiology: cornPhysiology },
];

export function getCropPreset(code: number): CropPreset | undefined {
  return CROP_PRESETS.find((p) => p.code === code);
}

// Apply a crop preset's physiology onto an existing crop, preserving its timing,
// id, residue, and yield. Returns a new Crop object.
export function applyCropPreset(existing: Crop, code: number): Crop {
  const preset = getCropPreset(code) ?? CROP_PRESETS[0];
  return {
    ...existing,
    ...preset.physiology,
  };
}
