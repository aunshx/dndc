// lib/dndc/soilPresets.ts
// Soil texture is a COUPLING, not a sweep axis. Selecting a texture code
// auto-populates the physically-linked hydraulic fields (clay fraction, field
// capacity, wilting point, porosity, hydraulic conductivity) so the user cannot
// produce an internally inconsistent soil.
//
// The 12 DNDC soil types are indexed by their DNDC texture code (1..12). The
// loam row (code 4) uses the values from the DNDC v9.5 User's Guide:
//   clay 0.19, porosity 0.451, conductivity 0.042, field capacity 0.49,
//   wilting point 0.22.
//
// TODO(lab): The other 11 rows are reasonable DNDC-style placeholders ordered
// sand -> clay. They MUST be verified against the DNDC Lib_soil files before
// the generated files are trusted for production runs.

export interface SoilTexturePreset {
  code: number;
  name: string;
  clayFraction: number;
  fieldCapacity: number;
  wiltingPoint: number;
  porosity: number;
  hydroConductivity: number;
  // A representative bulk density for the texture; used as the default when the
  // user switches texture. Density remains independently editable/sweepable.
  density: number;
}

// Ordered coarse -> fine. Codes follow the DNDC texture numbering used in the
// guide (loam == 4). TODO(lab): verify every non-loam row against Lib_soil.
export const SOIL_TEXTURE_PRESETS: SoilTexturePreset[] = [
  {
    code: 1,
    name: "Sand",
    clayFraction: 0.03,
    fieldCapacity: 0.16,
    wiltingPoint: 0.05,
    porosity: 0.395,
    hydroConductivity: 0.176,
    density: 1.6,
  },
  {
    code: 2,
    name: "Loamy sand",
    clayFraction: 0.06,
    fieldCapacity: 0.22,
    wiltingPoint: 0.08,
    porosity: 0.41,
    hydroConductivity: 0.156,
    density: 1.55,
  },
  {
    code: 3,
    name: "Sandy loam",
    clayFraction: 0.1,
    fieldCapacity: 0.32,
    wiltingPoint: 0.13,
    porosity: 0.435,
    hydroConductivity: 0.072,
    density: 1.45,
  },
  {
    // Reference row from the DNDC v9.5 User's Guide — do not change.
    code: 4,
    name: "Loam",
    clayFraction: 0.19,
    fieldCapacity: 0.49,
    wiltingPoint: 0.22,
    porosity: 0.451,
    hydroConductivity: 0.042,
    density: 1.4,
  },
  {
    code: 5,
    name: "Silt loam",
    clayFraction: 0.21,
    fieldCapacity: 0.53,
    wiltingPoint: 0.24,
    porosity: 0.485,
    hydroConductivity: 0.026,
    density: 1.35,
  },
  {
    code: 6,
    name: "Silt",
    clayFraction: 0.1,
    fieldCapacity: 0.51,
    wiltingPoint: 0.2,
    porosity: 0.49,
    hydroConductivity: 0.025,
    density: 1.35,
  },
  {
    code: 7,
    name: "Sandy clay loam",
    clayFraction: 0.27,
    fieldCapacity: 0.42,
    wiltingPoint: 0.25,
    porosity: 0.42,
    hydroConductivity: 0.022,
    density: 1.5,
  },
  {
    code: 8,
    name: "Clay loam",
    clayFraction: 0.34,
    fieldCapacity: 0.54,
    wiltingPoint: 0.3,
    porosity: 0.476,
    hydroConductivity: 0.015,
    density: 1.4,
  },
  {
    code: 9,
    name: "Silty clay loam",
    clayFraction: 0.34,
    fieldCapacity: 0.57,
    wiltingPoint: 0.32,
    porosity: 0.477,
    hydroConductivity: 0.011,
    density: 1.38,
  },
  {
    code: 10,
    name: "Sandy clay",
    clayFraction: 0.42,
    fieldCapacity: 0.5,
    wiltingPoint: 0.33,
    porosity: 0.426,
    hydroConductivity: 0.009,
    density: 1.45,
  },
  {
    code: 11,
    name: "Silty clay",
    clayFraction: 0.47,
    fieldCapacity: 0.58,
    wiltingPoint: 0.35,
    porosity: 0.482,
    hydroConductivity: 0.007,
    density: 1.35,
  },
  {
    code: 12,
    name: "Clay",
    clayFraction: 0.6,
    fieldCapacity: 0.6,
    wiltingPoint: 0.37,
    porosity: 0.475,
    hydroConductivity: 0.005,
    density: 1.35,
  },
];

export function getSoilPreset(code: number): SoilTexturePreset | undefined {
  return SOIL_TEXTURE_PRESETS.find((p) => p.code === code);
}

// Fields a texture selection controls. Everything else in Soil stays as-is.
export interface SoilCoupledFields {
  texture: number;
  clayFraction: number;
  fieldCapacity: number;
  wiltingPoint: number;
  porosity: number;
  hydroConductivity: number;
  density: number;
}

// Returns the coupled field values for a texture code (or the loam fallback).
export function applySoilTexture(code: number): SoilCoupledFields {
  const preset = getSoilPreset(code) ?? getSoilPreset(4)!;
  return {
    texture: preset.code,
    clayFraction: preset.clayFraction,
    fieldCapacity: preset.fieldCapacity,
    wiltingPoint: preset.wiltingPoint,
    porosity: preset.porosity,
    hydroConductivity: preset.hydroConductivity,
    density: preset.density,
  };
}
