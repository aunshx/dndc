// lib/dndc/defaultScenario.ts
// The demo base scenario: a single strawberry field, 1 simulated year, upland
// cropland (landuse 1), loam soil (texture 4), one fertilization event, one
// tillage event, drip irrigation. It is structurally valid out of the box.
//
// TODO(lab): the strawberry physiology comes from cropPresets.ts and is
// placeholder-but-valid — replace with the lab's real strawberry parameters.

import { applyCropPreset } from "./cropPresets";
import { applySoilTexture } from "./soilPresets";
import type { Crop, ScenarioConfig } from "./types";

// A base crop object; physiology is then stamped from the strawberry preset so
// there is exactly one source of truth for crop physiology.
const strawberryBase: Crop = applyCropPreset(
  {
    cropId: 1,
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

const loam = applySoilTexture(4);

export const defaultScenario: ScenarioConfig = {
  siteName: "Strawberry_Field",
  simulatedYears: 1,
  latitude: 36.6,
  dailyRecord: 1,
  climate: {
    dataType: 1,
    no3nh4InRainfall: 1.0,
    no3Atmosphere: 0.06,
    baseCO2: 350.0,
    climateFiles: [
      { index: 1, path: "C:\\DNDC\\Climate\\Strawberry_2023.txt" },
    ],
    climateFileMode: 0,
    co2IncreaseRate: 0,
  },
  soil: {
    texture: loam.texture,
    landuseType: 1,
    density: loam.density,
    pH: 6.5,
    socAtSurface: 0.015,
    clayFraction: loam.clayFraction,
    bypassFlow: 0,
    litterSOC: 0.01,
    humadsSOC: 0.048,
    humusSOC: 0.942,
    soilNO3: 0.5,
    soilNH4: 0.05,
    moisture: 0.3,
    temperature: 15,
    fieldCapacity: loam.fieldCapacity,
    wiltingPoint: loam.wiltingPoint,
    hydroConductivity: loam.hydroConductivity,
    porosity: loam.porosity,
    socProfileA: 0.2,
    socProfileB: 2.0,
    dcLitterFactor: 1,
    dcHumadsFactor: 1,
    dcHumusFactor: 1,
    humadCN: 10,
    humusCN: 10,
    passiveC: 0,
    microbialIndex: 1,
    highestWTDepth: 9.99,
    depthWRL: 9.99,
    slope: 0,
    salinity: 0,
    scsCurveUse: 0,
  },
  rotations: [
    {
      rotationId: 1,
      totalYears: 1,
      yearsOfCycle: 1,
      years: [
        {
          yearId: 1,
          crops: [strawberryBase],
          tillages: [{ tillageId: 1, month: 10, day: 1, method: 3 }],
          fertilizations: [
            {
              fertilizationId: 1,
              month: 10,
              day: 10,
              method: 0,
              depth: 0.1,
              nitrate: 0,
              ammBic: 0,
              urea: 0,
              anh: 0,
              nh4no3: 120,
              nh42so4: 0,
              nh4hpo4: 0,
              releaseRate: 1,
              inhibitorEfficiency: 0,
              inhibitorDuration: 0,
            },
          ],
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
          // Drip irrigation (type 4 in DNDC), one scheduled index.
          irrigationNumber: 1,
          irrigationType: 4,
          irrigationIndex: 0.5,
          grazingNumber: 0,
          cutNumber: 0,
        },
      ],
    },
  ],
  cropModelApproach: 0,
};
