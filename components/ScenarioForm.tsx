"use client";

import { useState } from "react";
import { Accordion, SubSection } from "./Accordion";
import { FieldGrid, NumberField, SelectField, TextField } from "./Field";
import { ManagementEditor, type YearUpdater } from "./manage/ManagementEditor";
import { YearCropSelector } from "./manage/YearCropSelector";
import { applySoilTexture, SOIL_TEXTURE_PRESETS } from "@/lib/dndc/soilPresets";
import {
  applyCropPreset,
  CROP_PRESETS,
  getCropPreset,
} from "@/lib/dndc/cropPresets";
import { newCrop, newCycleYear } from "@/lib/dndc/factories";
import type { Crop, CycleYear, ScenarioConfig } from "@/lib/dndc/types";

export type ConfigUpdater = (fn: (draft: ScenarioConfig) => void) => void;

const LANDUSE_OPTIONS = [
  { value: 1, label: "1 · Upland cropland" },
  { value: 2, label: "2 · Rice paddy" },
  { value: 3, label: "3 · Grassland" },
  { value: 4, label: "4 · Forest" },
  { value: 5, label: "5 · Wetland" },
];

export function ScenarioForm({
  config,
  update,
}: {
  config: ScenarioConfig;
  update: ConfigUpdater;
}) {
  const rotation = config.rotations[0];
  const years = rotation.years;

  // Which cycle year and (within it) which crop the Crop/Management sections
  // edit. Clamped on every render so removing a year/crop never leaves a
  // dangling index.
  const [yearIdxRaw, setYearIdx] = useState(0);
  const [cropIdxRaw, setCropIdx] = useState(0);
  const yearIdx = Math.min(yearIdxRaw, years.length - 1);
  const year = years[yearIdx];
  const cropIdx = Math.min(cropIdxRaw, Math.max(year.crops.length - 1, 0));
  const crop: Crop | undefined = year.crops[cropIdx];

  // Management edits target the selected cycle year.
  const updateYear: YearUpdater = (fn: (yr: CycleYear) => void) =>
    update((d) => fn(d.rotations[0].years[yearIdx]));

  // Crop-field edits target the selected crop of the selected year.
  const updateCrop = (fn: (c: Crop) => void) =>
    update((d) => {
      const c = d.rotations[0].years[yearIdx].crops[cropIdx];
      if (c) fn(c);
    });

  // Re-sequence yearId / cropId to 1..N so ids stay contiguous (counts are
  // derived from array length regardless).
  const addYear = () =>
    update((d) => {
      const rot = d.rotations[0];
      rot.years.push(newCycleYear(rot.years.length + 1));
      rot.years.forEach((y, i) => (y.yearId = i + 1));
      rot.totalYears = rot.years.length;
    });
  const removeYear = (i: number) =>
    update((d) => {
      const rot = d.rotations[0];
      if (rot.years.length <= 1) return;
      rot.years.splice(i, 1);
      rot.years.forEach((y, k) => (y.yearId = k + 1));
      rot.totalYears = rot.years.length;
    });
  const addCrop = () =>
    update((d) => {
      const yr = d.rotations[0].years[yearIdx];
      yr.crops.push(newCrop(yr.crops.length + 1));
      yr.crops.forEach((c, i) => (c.cropId = i + 1));
    });
  const removeCrop = (i: number) =>
    update((d) => {
      const yr = d.rotations[0].years[yearIdx];
      yr.crops.splice(i, 1);
      yr.crops.forEach((c, k) => (c.cropId = k + 1));
    });

  return (
    <div className="space-y-3">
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
                { value: 0, label: "0 · Off" },
                { value: 1, label: "1 · On" },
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

      <Accordion
        title="Soil"
        subtitle="Texture preset drives coupled hydraulic fields"
      >
        <SubSection title="Texture (coupling: auto-fills clay, FC, WP, porosity, conductivity)">
          <FieldGrid>
            <SelectField
              label="Soil texture"
              value={config.soil.texture}
              options={SOIL_TEXTURE_PRESETS.map((p) => ({
                value: p.code,
                label: `${p.code} · ${p.name}`,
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
            Coupled fields below are read-only. Change the texture to update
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

      <YearCropSelector
        yearCount={years.length}
        yearIdx={yearIdx}
        onSelectYear={setYearIdx}
        onAddYear={addYear}
        onRemoveYear={removeYear}
        cropLabels={year.crops.map(
          (c, i) => getCropPreset(c.cropType)?.name ?? `Crop ${i + 1}`,
        )}
        cropIdx={cropIdx}
        onSelectCrop={setCropIdx}
        onAddCrop={addCrop}
        onRemoveCrop={removeCrop}
      />

      <Accordion
        title="Crop"
        subtitle={
          crop
            ? `Year ${yearIdx + 1}, crop ${cropIdx + 1} · type preset loads physiology`
            : `Year ${yearIdx + 1} has no crops`
        }
      >
        {crop ? (
          <>
            <SubSection title="Type (coupling: loads default physiology block)">
              <FieldGrid>
                <SelectField
                  label="Crop type"
                  value={crop.cropType}
                  options={CROP_PRESETS.map((p) => ({
                    value: p.code,
                    label: `${p.code} · ${p.name}`,
                  }))}
                  onChange={(v) =>
                    update((d) => {
                      const yr = d.rotations[0].years[yearIdx];
                      yr.crops[cropIdx] = applyCropPreset(
                        yr.crops[cropIdx],
                        Number(v),
                      );
                    })
                  }
                />
              </FieldGrid>
            </SubSection>

            <SubSection title="Timing & yield">
              <FieldGrid>
                <NumberField label="Plant month" value={crop.plantMonth} step={1} min={1} max={12} onChange={(v) => updateCrop((c) => void (c.plantMonth = v))} />
                <NumberField label="Plant day" value={crop.plantDay} step={1} min={1} max={31} onChange={(v) => updateCrop((c) => void (c.plantDay = v))} />
                <NumberField label="Harvest month" value={crop.harvestMonth} step={1} min={1} max={12} onChange={(v) => updateCrop((c) => void (c.harvestMonth = v))} />
                <NumberField label="Harvest day" value={crop.harvestDay} step={1} min={1} max={31} onChange={(v) => updateCrop((c) => void (c.harvestDay = v))} />
                <NumberField label="Year of harvest" value={crop.yearOfHarvest} step={1} min={1} onChange={(v) => updateCrop((c) => void (c.yearOfHarvest = v))} />
                <NumberField label="Yield" hint="kg C/ha" value={crop.yield} onChange={(v) => updateCrop((c) => void (c.yield = v))} />
                <NumberField label="Ground residue" hint="0-1, sweepable" value={crop.groundResidue} min={0} max={1} onChange={(v) => updateCrop((c) => void (c.groundResidue = v))} />
              </FieldGrid>
            </SubSection>
          </>
        ) : (
          <p className="text-xs text-slate-500">
            This year has no crops. Use &ldquo;Add crop&rdquo; above to add one,
            or leave it empty. A year may carry a full management block with
            zero crops.
          </p>
        )}
      </Accordion>

      <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        Management · year {yearIdx + 1}
      </div>
      <ManagementEditor year={year} update={updateYear} />
    </div>
  );
}
