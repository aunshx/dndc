// Default factories for each management event. Ids are placeholders — the list
// editor re-sequences them via reindex() on every add/remove. Values are
// intentionally valid-but-neutral so a freshly added event serializes cleanly.

import type {
  CutEvent,
  Fertilization,
  FertigationRow,
  FloodEvent,
  GrazingPeriod,
  IrrigationEvent,
  Manure,
  PlasticApplication,
  Tillage,
  WeedingDate,
} from "@/lib/dndc/types";

export const newTillage = (): Tillage => ({
  tillageId: 1,
  month: 1,
  day: 1,
  method: 3,
});

// Matches the base fertilization line format exactly (all amounts zero, one
// unit release rate, no inhibitors) so an added event is byte-clean.
export const newFertilization = (): Fertilization => ({
  fertilizationId: 1,
  month: 1,
  day: 1,
  method: 0,
  depth: 0.2,
  nitrate: 0,
  ammBic: 0,
  urea: 0,
  anh: 0,
  nh4no3: 0,
  nh42so4: 0,
  nh4hpo4: 0,
  releaseRate: 1,
  inhibitorEfficiency: 0,
  inhibitorDuration: 0,
});

export const newManure = (): Manure => ({
  applicationId: 1,
  month: 1,
  day: 1,
  manureType: 1,
  amount: 1000,
  cn: 20,
  method: 0,
});

export const newIrrigationEvent = (): IrrigationEvent => ({
  irrigationId: 1,
  month: 6,
  day: 1,
  amount: 20,
  method: 3,
});

export const newPlasticApplication = (): PlasticApplication => ({
  applicationId: 1,
  startMonth: 1,
  startDay: 1,
  endMonth: 12,
  endDay: 31,
});

export const newFloodEvent = (): FloodEvent => ({
  floodId: 1,
  startMonth: 6,
  startDay: 1,
  endMonth: 9,
  endDay: 1,
  floodingType: 1,
  nReceived: 0,
  leakRate: 0,
});

export const newGrazing = (): GrazingPeriod => ({
  grazingId: 1,
  startMonth: 5,
  startDay: 1,
  endMonth: 9,
  endDay: 30,
  hoursPerDay: 8,
  intensity: 2,
  livestockType: 1,
});

export const newCut = (): CutEvent => ({
  cutId: 1,
  month: 6,
  day: 1,
  cutPart: 2,
  cutFraction: 0.8,
});

export const newWeedingDate = (): WeedingDate => ({ month: 5, day: 1 });

export const newFertigationRow = (): FertigationRow => ({
  julianDay: 100,
  water: 1,
  nitrate: 0,
  ammBic: 0,
  urea: 0,
  anh: 0,
  nh4no3: 0,
  nh42so4: 0,
  nh4hpo4: 0,
});
