"use client";

import { Accordion, SubSection } from "./Accordion";
import { FieldGrid, NumberField, SelectField, TextField } from "./Field";
import { applySoilTexture, SOIL_TEXTURE_PRESETS } from "@/lib/dndc/soilPresets";
import { applyCropPreset, CROP_PRESETS } from "@/lib/dndc/cropPresets";
import type { ScenarioConfig } from "@/lib/dndc/types";

export type ConfigUpdater = (fn: (draft: ScenarioConfig) => void) => void;

const LANDUSE_OPTIONS = [
  { value: 1, label: "1 — Upland cropland" },
  { value: 2, label: "2 — Rice paddy" },
  { value: 3, label: "3 — Grassland" },
  { value: 4, label: "4 — Forest" },
  { value: 5, label: "5 — Wetland" },
];

const TILLAGE_OPTIONS = [
  { value: 1, label: "1 — Shallow (≤10 cm)" },
  { value: 2, label: "2 — Moderate (~15 cm)" },
  { value: 3, label: "3 — Medium (~20 cm)" },
  { value: 4, label: "4 — Deep (~25 cm)" },
  { value: 5, label: "5 — Plowing (≥30 cm)" },
];

const IRRIGATION_TYPE_OPTIONS = [
  { value: 0, label: "0 — None" },
  { value: 1, label: "1 — Flooding" },
  { value: 2, label: "2 — Sprinkler" },
  { value: 3, label: "3 — Furrow" },
  { value: 4, label: "4 — Drip" },
];

export function ScenarioForm({
  config,
  update,
}: {
  config: ScenarioConfig;
  update: ConfigUpdater;
}) {
  const year0 = config.rotations[0].years[0];
  const crop0 = year0.crops[0];
  const fert0 = year0.fertilizations[0];
  const till0 = year0.tillages[0];

  return (
    <div className="space-y-3">
      {/* ---------------- Site & Climate ---------------- */}
      <Accordion
        title="Site & Climate"
        subtitle="Location, simulation window, and climate driver"
        defaultOpen
      >
        <SubSection title="Site">
          <FieldGrid>
            <TextField
              label="Site name"
              value={config.siteName}
              onChange={(v) => update((d) => void (d.siteName = v))}
            />
            <NumberField
              label="Latitude"
              hint="°"
              value={config.latitude}
              onChange={(v) => update((d) => void (d.latitude = v))}
            />
            <NumberField
              label="Simulated years"
              value={config.simulatedYears}
              min={1}
              step={1}
              onChange={(v) => update((d) => void (d.simulatedYears = v))}
            />
            <SelectField
              label="Daily record"
              value={config.dailyRecord}
              options={[
                { value: 0, label: "0 — Off" },
                { value: 1, label: "1 — On" },
              ]}
              onChange={(v) => update((d) => void (d.dailyRecord = Number(v)))}
            />
          </FieldGrid>
        </SubSection>

        <SubSection title="Climate (kept constant across sweeps)">
          <FieldGrid>
            <NumberField
              label="Climate data type"
              value={config.climate.dataType}
              step={1}
              onChange={(v) => update((d) => void (d.climate.dataType = v))}
            />
            <NumberField
              label="NO3+NH4 in rainfall"
              hint="mg N/L"
              value={config.climate.no3nh4InRainfall}
              onChange={(v) =>
                update((d) => void (d.climate.no3nh4InRainfall = v))
              }
            />
            <NumberField
              label="NO3 of atmosphere"
              value={config.climate.no3Atmosphere}
              onChange={(v) =>
                update((d) => void (d.climate.no3Atmosphere = v))
              }
            />
            <NumberField
              label="Base CO2"
              hint="ppm"
              value={config.climate.baseCO2}
              onChange={(v) => update((d) => void (d.climate.baseCO2 = v))}
            />
            <NumberField
              label="CO2 increase rate"
              hint="ppm/yr"
              value={config.climate.co2IncreaseRate}
              onChange={(v) =>
                update((d) => void (d.climate.co2IncreaseRate = v))
              }
            />
          </FieldGrid>
          <div className="mt-3">
            <TextField
              label="Climate file #1 path (Windows path on the DNDC machine)"
              value={config.climate.climateFiles[0]?.path ?? ""}
              onChange={(v) =>
                update((d) => {
                  if (d.climate.climateFiles[0])
                    d.climate.climateFiles[0].path = v;
                })
              }
            />
          </div>
        </SubSection>
      </Accordion>

      {/* ---------------- Soil ---------------- */}
      <Accordion
        title="Soil"
        subtitle="Texture preset drives coupled hydraulic fields"
      >
        <SubSection title="Texture (coupling — auto-fills clay, FC, WP, porosity, conductivity)">
          <FieldGrid>
            <SelectField
              label="Soil texture"
              value={config.soil.texture}
              options={SOIL_TEXTURE_PRESETS.map((p) => ({
                value: p.code,
                label: `${p.code} — ${p.name}`,
              }))}
              onChange={(v) =>
                update((d) => {
                  const coupled = applySoilTexture(Number(v));
                  d.soil.texture = coupled.texture;
                  d.soil.clayFraction = coupled.clayFraction;
                  d.soil.fieldCapacity = coupled.fieldCapacity;
                  d.soil.wiltingPoint = coupled.wiltingPoint;
                  d.soil.porosity = coupled.porosity;
                  d.soil.hydroConductivity = coupled.hydroConductivity;
                  d.soil.density = coupled.density;
                })
              }
            />
            <SelectField
              label="Land-use type"
              value={config.soil.landuseType}
              options={LANDUSE_OPTIONS}
              onChange={(v) =>
                update((d) => void (d.soil.landuseType = Number(v)))
              }
            />
          </FieldGrid>
          <p className="mt-2 text-xs text-slate-500">
            Coupled fields below are read-only — change the texture to update
            them together.
          </p>
          <div className="mt-2">
            <FieldGrid>
              <NumberField
                label="Clay fraction"
                value={config.soil.clayFraction}
                disabled
                onChange={() => {}}
              />
              <NumberField
                label="Field capacity"
                value={config.soil.fieldCapacity}
                disabled
                onChange={() => {}}
              />
              <NumberField
                label="Wilting point"
                value={config.soil.wiltingPoint}
                disabled
                onChange={() => {}}
              />
              <NumberField
                label="Porosity"
                value={config.soil.porosity}
                disabled
                onChange={() => {}}
              />
              <NumberField
                label="Hydro conductivity"
                value={config.soil.hydroConductivity}
                disabled
                onChange={() => {}}
              />
            </FieldGrid>
          </div>
        </SubSection>

        <SubSection title="Independent soil parameters (sweep-eligible)">
          <FieldGrid>
            <NumberField
              label="Bulk density"
              hint="g/cm³"
              value={config.soil.density}
              onChange={(v) => update((d) => void (d.soil.density = v))}
            />
            <NumberField
              label="Soil pH"
              value={config.soil.pH}
              onChange={(v) => update((d) => void (d.soil.pH = v))}
            />
            <NumberField
              label="SOC at surface"
              hint="kg C/kg"
              value={config.soil.socAtSurface}
              onChange={(v) => update((d) => void (d.soil.socAtSurface = v))}
            />
            <NumberField
              label="Soil NO3⁻"
              hint="mg N/kg"
              value={config.soil.soilNO3}
              onChange={(v) => update((d) => void (d.soil.soilNO3 = v))}
            />
            <NumberField
              label="Soil NH4⁺"
              hint="mg N/kg"
              value={config.soil.soilNH4}
              onChange={(v) => update((d) => void (d.soil.soilNH4 = v))}
            />
            <NumberField
              label="Slope"
              value={config.soil.slope}
              onChange={(v) => update((d) => void (d.soil.slope = v))}
            />
          </FieldGrid>
        </SubSection>
      </Accordion>

      {/* ---------------- Crop ---------------- */}
      <Accordion
        title="Crop"
        subtitle="Type preset loads physiology; timing/yield editable"
      >
        <SubSection title="Type (coupling — loads default physiology block)">
          <FieldGrid>
            <SelectField
              label="Crop type"
              value={crop0.cropType}
              options={CROP_PRESETS.map((p) => ({
                value: p.code,
                label: `${p.code} — ${p.name}`,
              }))}
              onChange={(v) =>
                update((d) => {
                  const c = d.rotations[0].years[0].crops[0];
                  d.rotations[0].years[0].crops[0] = applyCropPreset(
                    c,
                    Number(v),
                  );
                })
              }
            />
          </FieldGrid>
        </SubSection>

        <SubSection title="Timing & yield">
          <FieldGrid>
            <NumberField
              label="Plant month"
              value={crop0.plantMonth}
              step={1}
              min={1}
              max={12}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].crops[0].plantMonth = v))
              }
            />
            <NumberField
              label="Plant day"
              value={crop0.plantDay}
              step={1}
              min={1}
              max={31}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].crops[0].plantDay = v))
              }
            />
            <NumberField
              label="Harvest month"
              value={crop0.harvestMonth}
              step={1}
              min={1}
              max={12}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].crops[0].harvestMonth = v),
                )
              }
            />
            <NumberField
              label="Harvest day"
              value={crop0.harvestDay}
              step={1}
              min={1}
              max={31}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].crops[0].harvestDay = v))
              }
            />
            <NumberField
              label="Year of harvest"
              value={crop0.yearOfHarvest}
              step={1}
              min={1}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].crops[0].yearOfHarvest = v),
                )
              }
            />
            <NumberField
              label="Yield"
              hint="kg C/ha"
              value={crop0.yield}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].crops[0].yield = v))
              }
            />
            <NumberField
              label="Ground residue"
              hint="0-1, sweepable"
              value={crop0.groundResidue}
              min={0}
              max={1}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].crops[0].groundResidue = v),
                )
              }
            />
          </FieldGrid>
        </SubSection>
      </Accordion>

      {/* ---------------- Management ---------------- */}
      <Accordion
        title="Management"
        subtitle="Tillage, fertilization, and irrigation (year-level)"
      >
        <SubSection title="Tillage event #1">
          <FieldGrid>
            <SelectField
              label="Method"
              hint="sweepable"
              value={till0.method}
              options={TILLAGE_OPTIONS}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].tillages[0].method = Number(v)),
                )
              }
            />
            <NumberField
              label="Month"
              value={till0.month}
              step={1}
              min={1}
              max={12}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].tillages[0].month = v))
              }
            />
            <NumberField
              label="Day"
              value={till0.day}
              step={1}
              min={1}
              max={31}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].tillages[0].day = v))
              }
            />
          </FieldGrid>
        </SubSection>

        <SubSection title="Fertilization event #1">
          <FieldGrid>
            <NumberField
              label="Month"
              value={fert0.month}
              step={1}
              min={1}
              max={12}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].fertilizations[0].month = v),
                )
              }
            />
            <NumberField
              label="Day"
              value={fert0.day}
              step={1}
              min={1}
              max={31}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].fertilizations[0].day = v))
              }
            />
            <NumberField
              label="Depth"
              hint="m"
              value={fert0.depth}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].fertilizations[0].depth = v),
                )
              }
            />
            <NumberField
              label="NH4NO3-N"
              hint="kg N/ha, sweepable"
              value={fert0.nh4no3}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].fertilizations[0].nh4no3 = v),
                )
              }
            />
            <NumberField
              label="Urea-N"
              hint="kg N/ha, sweepable"
              value={fert0.urea}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].fertilizations[0].urea = v))
              }
            />
          </FieldGrid>
        </SubSection>

        <SubSection title="Irrigation (year-level)">
          <FieldGrid>
            <SelectField
              label="Type"
              value={year0.irrigationType}
              options={IRRIGATION_TYPE_OPTIONS}
              onChange={(v) =>
                update(
                  (d) => void (d.rotations[0].years[0].irrigationType = Number(v)),
                )
              }
            />
            <NumberField
              label="Number of events"
              value={year0.irrigationNumber}
              step={1}
              min={0}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].irrigationNumber = v))
              }
            />
            <NumberField
              label="Irrigation index"
              hint="0-1, sweepable"
              value={year0.irrigationIndex}
              min={0}
              max={1}
              onChange={(v) =>
                update((d) => void (d.rotations[0].years[0].irrigationIndex = v))
              }
            />
          </FieldGrid>
        </SubSection>
      </Accordion>
    </div>
  );
}
