// lib/dndc/factories.ts
// Factories for the structural units a user can add/remove in the form: a crop
// within a year, and a whole cycle year. Values match the base .dnd format so a
// freshly added unit serializes cleanly (empty management, one strawberry crop
// physiology block).

import { applyCropPreset } from "./cropPresets";
import type { Crop, CycleYear } from "./types";

// A new crop, defaulting to the strawberry preset physiology. Timing/yield are
// sensible starting values the user then edits.
export function newCrop(cropId = 1): Crop {
  return applyCropPreset(
    {
      cropId,
      cropType: 33,
      plantMonth: 10,
      plantDay: 15,
      harvestMonth: 6,
      harvestDay: 15,
      yearOfHarvest: 1,
      groundResidue: 0.9,
      yield: 3000,
      // Physiology below is overwritten by the preset:
      leafFraction: 0,
      leafCN: 0,
      psnEfficiency: 0,
      psnMaximum: 0,
      initialBiomass: 0,
      coverCrop: 0,
      perennialCrop: 0,
      grainFraction: 0,
      shootFraction: 0,
      rootFraction: 0,
      grainCN: 0,
      stemCN: 0,
      rootCN: 0,
      tdd: 0,
      waterRequirement: 0,
      optimumTemp: 0,
      nFixation: 0,
      vascularity: 0,
    },
    33,
  );
}

// A new cycle year with an empty management block (no crops, no events). This
// mirrors the "empty year tail" used by the reference scenarios, so it emits
// the base format with all counts at zero.
export function newCycleYear(yearId = 1): CycleYear {
  return {
    yearId,
    crops: [],
    tillages: [],
    fertilizations: [],
    fertilizationOption: 0,
    manures: [],
    plasticFilm: 0,
    ventilation: 0,
    floodNumber: 0,
    leakType: 1,
    waterControl: 0,
    leakRate: 0,
    waterGather: 1,
    wtFile: "None0.000000",
    empiricalParameters: [0, 0, 0, 0, 0, 0],
    irrigationNumber: 0,
    irrigationType: 0,
    irrigationIndex: 0,
    grazingNumber: 0,
    cutNumber: 0,
  };
}
