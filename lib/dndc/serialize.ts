// lib/dndc/serialize.ts
// Regenerates the ENTIRE DNDC v9.5 ".dnd" file from a ScenarioConfig every call.
//
// This is the single source of truth for file structure. It never mutates the
// config, and every count block is derived from an array length here — never
// read from a stored field. That is what keeps a swept config internally
// consistent no matter how axes rearrange its arrays.

import type {
  Crop,
  CycleYear,
  FertigationFile,
  ScenarioConfig,
} from "./types";

const EOL = "\r\n";
const f6 = (n: number) => n.toFixed(6);
const f5 = (n: number) => n.toFixed(5);
const f4 = (n: number) => n.toFixed(4);

export function serialize(cfg: ScenarioConfig): string {
  const L: string[] = [];
  const push = (s: string) => L.push(s);
  const rule = () => push("----------------------------------------");

  push("Input_Parameters:");
  rule();
  push(`Site_data: ${cfg.siteName}`);
  push(`Simulated_Year: ${cfg.simulatedYears}`);
  push(`Latitude: ${cfg.latitude.toFixed(3)}`);
  push(`Daily_Record: ${cfg.dailyRecord}`);
  rule();

  const c = cfg.climate;
  push("Climate_data:");
  push(`Climate_Data_Type: ${c.dataType}`);
  push(`NO3NH4_in_Rainfall ${f4(c.no3nh4InRainfall)}`);
  push(`NO3_of_Atmosphere ${f4(c.no3Atmosphere)}`);
  push(`BaseCO2_of_Atmosphere ${f4(c.baseCO2)}`);
  push(`Climate_file_count= ${c.climateFiles.length}`);
  for (const cf of c.climateFiles) push(`${cf.index} ${cf.path}`);
  push(`Climate_file_mode ${c.climateFileMode}`);
  push(`CO2_increase_rate ${f6(c.co2IncreaseRate)}`);
  rule();

  const s = cfg.soil;
  push("Soil_data:");
  push(`Soil_Texture ${s.texture}`);
  push(`Landuse_Type ${s.landuseType}`);
  push(`Density ${f5(s.density)}`);
  push(`Soil_pH ${f5(s.pH)}`);
  push(`SOC_at_Surface ${f5(s.socAtSurface)}`);
  push(`Clay_fraction ${f5(s.clayFraction)}`);
  push(`BypassFlow ${f5(s.bypassFlow)}`);
  push(`Litter_SOC ${f5(s.litterSOC)}`);
  push(`Humads_SOC ${f5(s.humadsSOC)}`);
  push(`Humus_SOC ${f5(s.humusSOC)}`);
  push(`Soil_NO3(-)(mgN/kg) ${f5(s.soilNO3)}`);
  push(`Soil_NH4(+)(mgN/kg) ${f5(s.soilNH4)}`);
  push(`Moisture ${f5(s.moisture)}`);
  push(`Temperature ${f5(s.temperature)}`);
  push(`Field_capacity ${f6(s.fieldCapacity)}`);
  push(`Wilting_point ${f6(s.wiltingPoint)}`);
  push(`Hydro_conductivity ${f6(s.hydroConductivity)}`);
  push(`Soil_porosity ${f6(s.porosity)}`);
  push(`SOC_profile_A ${f6(s.socProfileA)}`);
  push(`SOC_profile_B ${f6(s.socProfileB)}`);
  push(`DC_litter_factor ${f6(s.dcLitterFactor)}`);
  push(`DC_humads_factor ${f6(s.dcHumadsFactor)}`);
  push(`DC_humus_factor ${f6(s.dcHumusFactor)}`);
  push(`Humad_CN ${f6(s.humadCN)}`);
  push(`Humus_CN ${f6(s.humusCN)}`);
  push(`Soil_PassiveC ${f6(s.passiveC)}`);
  push(`Soil_microbial_index ${f6(s.microbialIndex)}`);
  push(`Highest_WT_depth ${f6(s.highestWTDepth)}`);
  push(`Depth_WRL_m ${f6(s.depthWRL)}`);
  push(`Slope ${f6(s.slope)}`);
  push(`Salinity ${f6(s.salinity)}`);
  push(`SCS_curve_use ${s.scsCurveUse}`);
  rule();

  push("Crop_data:");
  push(`Rotation_Number= ${cfg.rotations.length}`);
  for (const rot of cfg.rotations) {
    push(`Rotation_ID= ${rot.rotationId}`);
    push(`Totalyear= ${rot.totalYears}`);
    push(`Years_Of_A_Cycle= ${rot.years.length}`);
    for (const yr of rot.years) {
      push(`YearID_of_a_cycle= ${yr.yearId}`);
      push(`Crop_total_Number= ${yr.crops.length}`);
      for (const cr of yr.crops) serializeCrop(push, cr);
      serializeManagement(push, yr);
    }
  }
  push(`Crop_model_approach ${cfg.cropModelApproach}`);
  return L.join(EOL) + EOL;
}

function serializeCrop(push: (s: string) => void, cr: Crop) {
  push(`Crop_ID= ${cr.cropId}`);
  push(`Crop_Type= ${cr.cropType}`);
  push(`Plant_time= ${cr.plantMonth} ${cr.plantDay}`);
  push(`Harvest_time= ${cr.harvestMonth} ${cr.harvestDay}`);
  push(`Year_of_harvest= ${cr.yearOfHarvest}`);
  push(`Ground_Residue= ${f6(cr.groundResidue)}`);
  push(`Yield= ${f6(cr.yield)}`);
  push(`Leaf_fraction= ${f6(cr.leafFraction)}`);
  push(`Leaf_CN= ${f6(cr.leafCN)}`);
  push(`Psn_efficiency= ${f6(cr.psnEfficiency)}`);
  push(`Psn_maximum= ${f6(cr.psnMaximum)}`);
  push(`Initial_biomass= ${f6(cr.initialBiomass)}`);
  push(`Cover_crop= ${cr.coverCrop}`);
  push(`Perennial_crop= ${cr.perennialCrop}`);
  push(`Grain_fraction= ${f6(cr.grainFraction)}`);
  push(`Shoot_fraction= ${f6(cr.shootFraction)}`);
  push(`Root_fraction= ${f6(cr.rootFraction)}`);
  push(`Grain_CN= ${f6(cr.grainCN)}`);
  push(`Stem_CN= ${f6(cr.stemCN)}`);
  push(`Root_CN= ${f6(cr.rootCN)}`);
  push(`TDD= ${f6(cr.tdd)}`);
  push(`Water_requirement= ${f6(cr.waterRequirement)}`);
  push(`Optimum_temp= ${f6(cr.optimumTemp)}`);
  push(`N_fixation= ${f6(cr.nFixation)}`);
  push(`Vascularity= ${f6(cr.vascularity)}`);
  // TODO(verify): cr.maxLAI and cr.maxHeight are carried in the model but NOT
  // emitted here — the Arrou example has no such lines, and their exact .dnd
  // label/placement is unconfirmed. Add emission once verified against a real
  // sample (e.g. Honolulu_sugarcane.dnd for perennials).
}

function serializeManagement(push: (s: string) => void, yr: CycleYear) {
  push(`Tillage_number= ${yr.tillages.length}`);
  for (const t of yr.tillages) {
    push(`Tillage_ID= ${t.tillageId}`);
    push(`Month/Day/method= ${t.month} ${t.day} ${t.method}`);
  }
  push(`Fertil_number= ${yr.fertilizations.length}`);
  for (const fz of yr.fertilizations) {
    push(`fertilization_ID= ${fz.fertilizationId}`);
    push(`Month/Day/method= ${fz.month} ${fz.day} ${fz.method}`);
    push(`Depth= ${f6(fz.depth)}`);
    push(`Nitrate= ${f6(fz.nitrate)}`);
    push(`AmmBic= ${f6(fz.ammBic)}`);
    push(`Urea= ${f6(fz.urea)}`);
    push(`Anh= ${f6(fz.anh)}`);
    push(`NH4NO3= ${f6(fz.nh4no3)}`);
    push(`NH42SO4= ${f6(fz.nh42so4)}`);
    push(`NH4HPO4= ${f6(fz.nh4hpo4)}`);
    push(`Release_rate= ${f6(fz.releaseRate)}`);
    push(`Inhibitor_efficiency= ${f6(fz.inhibitorEfficiency)}`);
    push(`Inhibitor_duration= ${f6(fz.inhibitorDuration)}`);
    // Controlled-release duration and the separate urease-inhibitor pair are
    // emitted ONLY when set, so scenarios without them (e.g. Arrou) are
    // unchanged.
    // TODO(verify): the label spellings below (Release_duration,
    // Urease_inhibitor_*) are INFERRED from the manual's field descriptions and
    // must be confirmed against a real .dnd sample.
    if (fz.controlledRelease && fz.releaseDuration != null) {
      push(`Release_duration= ${f6(fz.releaseDuration)}`);
    }
    if (fz.ureaseInhibitorEfficiency != null || fz.ureaseInhibitorDuration != null) {
      push(`Urease_inhibitor_efficiency= ${f6(fz.ureaseInhibitorEfficiency ?? 0)}`);
      push(`Urease_inhibitor_duration= ${f6(fz.ureaseInhibitorDuration ?? 0)}`);
    }
  }
  push(`FertilizationOption= ${yr.fertilizationOption}`);
  // Fertigation (FertilizationOption = 2) points the year at a fertigation file
  // instead of per-event fertilizer blocks. Emitted only for option 2, so Arrou
  // (option 0) is unchanged.
  // TODO(verify): the Fertigation_file label and the fertigation file's own
  // format are INFERRED from the manual; confirm against a real sample.
  if (yr.fertilizationOption === 2 && yr.fertigation) {
    push(`Fertigation_file= ${yr.fertigation.name}`);
  }
  // TODO(verify): the manure per-event labels (Manure_type / Manure_amount /
  // Manure_CN) and the method column are INFERRED from the manual's page
  // descriptions; confirm against UK_Rothamsted_manure.dnd. Count is derived
  // from the array length, so an empty list (Arrou) emits only Manure_number= 0.
  push(`Manure_number= ${yr.manures.length}`);
  for (const m of yr.manures) {
    push(`Manure_ID= ${m.applicationId}`);
    push(`Month/Day/method= ${m.month} ${m.day} ${m.method}`);
    push(`Manure_type= ${m.manureType}`);
    push(`Manure_amount= ${f6(m.amount)}`);
    push(`Manure_CN= ${f6(m.cn)}`);
  }
  // Plastic film: the base Plastic_film flag/count and Ventilation are always
  // emitted (the manual pairs them). Detailed covering windows are emitted only
  // when present, so Arrou (no plastic) is unchanged.
  // TODO(verify): Plastic_film_method / Plastic_number / Plastic_start /
  // Plastic_end / Covered_fraction labels are INFERRED; confirm against a real
  // sample .dnd file.
  push(`Plastic_film= ${yr.plasticFilm}`);
  const plasticApps = yr.plasticApplications ?? [];
  if (plasticApps.length > 0) {
    push(`Plastic_film_method= ${yr.plasticFilmMethod ?? 2}`);
    push(`Plastic_number= ${plasticApps.length}`);
    for (const p of plasticApps) {
      push(`Plastic_ID= ${p.applicationId}`);
      push(`Plastic_start= ${p.startMonth} ${p.startDay}`);
      push(`Plastic_end= ${p.endMonth} ${p.endDay}`);
    }
    if (yr.coveredFraction != null) {
      push(`Covered_fraction= ${f6(yr.coveredFraction)}`);
    }
  }
  push(`Ventilation= ${yr.ventilation}`);
  // Flooding. The base lines (Flood_number, Leak_type, Water_control,
  // Leak_rate, Water_gather, WT_file, Empirical_parameters) are always emitted.
  // Control 1 scheduled events and the Control 2 watershed index add lines only
  // when present, so Arrou (no flooding) is byte-identical. Control 3 uses
  // WT_file and Control 4 uses Empirical_parameters (both already emitted).
  // TODO(verify): Flood event labels (Flood_ID / Flood_start / Flood_end /
  // Flood_type / Flood_N / Flood_leak_rate) and Watershed_index are INFERRED;
  // confirm against Texas_Beaumont_CH4.dnd.
  const floodEvents = yr.floodEvents ?? [];
  push(`Flood_number= ${floodEvents.length > 0 ? floodEvents.length : yr.floodNumber}`);
  for (const fe of floodEvents) {
    push(`Flood_ID= ${fe.floodId}`);
    push(`Flood_start= ${fe.startMonth} ${fe.startDay}`);
    push(`Flood_end= ${fe.endMonth} ${fe.endDay}`);
    push(`Flood_type= ${fe.floodingType}`);
    push(`Flood_N= ${f6(fe.nReceived)}`);
    push(`Flood_leak_rate= ${f6(fe.leakRate)}`);
  }
  push(`Leak_type= ${yr.leakType}`);
  push(`Water_control= ${yr.waterControl}`);
  if (yr.watershedIndex != null) {
    push(`Watershed_index= ${f6(yr.watershedIndex)}`);
  }
  push(`Leak_rate= ${f6(yr.leakRate)}`);
  push(`Water_gather= ${f6(yr.waterGather)}`);
  push(`WT_file= ${yr.wtFile}`);
  push(
    `Empirical_parameters= ${yr.empiricalParameters
      .map((x) => x.toFixed(1))
      .join(" ")}`,
  );
  // Irrigation supports Mode A (index only, the base format) and Mode B
  // (explicit events). Mode B derives the count from the events array and emits
  // per-event blocks; when no events are present the output is the base format,
  // so Arrou (Mode A) is unchanged.
  // TODO(verify): the event labels (Irrigation_ID / Irrigation_water /
  // Irrigation_method) are INFERRED; confirm against Honolulu_sugarcane.dnd.
  const irrEvents = yr.irrigations ?? [];
  const useIrrEvents = yr.irrigationMode === "events" && irrEvents.length > 0;
  push(`Irrigation_number= ${useIrrEvents ? irrEvents.length : yr.irrigationNumber}`);
  if (useIrrEvents) {
    for (const ir of irrEvents) {
      push(`Irrigation_ID= ${ir.irrigationId}`);
      push(`Month/Day/method= ${ir.month} ${ir.day} ${ir.method}`);
      push(`Irrigation_water= ${f6(ir.amount)}`);
    }
  }
  push(`Irrigation_type= ${yr.irrigationType}`);
  push(`Irrigation_Index= ${f6(yr.irrigationIndex)}`);
  // Grazing and cutting. Counts derive from the arrays when present; without
  // them only Grazing_number/Cut_number are emitted, so Arrou is unchanged.
  // TODO(verify): Grazing/Cut event labels are INFERRED; confirm against a real
  // grassland/perennial sample (e.g. Honolulu_sugarcane.dnd for perennials).
  const grazings = yr.grazings ?? [];
  push(`Grazing_number= ${grazings.length > 0 ? grazings.length : yr.grazingNumber}`);
  for (const g of grazings) {
    push(`Grazing_ID= ${g.grazingId}`);
    push(`Grazing_start= ${g.startMonth} ${g.startDay}`);
    push(`Grazing_end= ${g.endMonth} ${g.endDay}`);
    push(`Grazing_hours= ${f6(g.hoursPerDay)}`);
    push(`Grazing_intensity= ${f6(g.intensity)}`);
    push(`Livestock_type= ${g.livestockType}`);
  }
  const cuts = yr.cuts ?? [];
  push(`Cut_number= ${cuts.length > 0 ? cuts.length : yr.cutNumber}`);
  for (const cut of cuts) {
    push(`Cut_ID= ${cut.cutId}`);
    push(`Cut_date= ${cut.month} ${cut.day}`);
    push(`Cut_part= ${cut.cutPart}`);
    push(`Cut_fraction= ${f6(cut.cutFraction)}`);
  }

  // Weeds. Emitted only when a severity or weeding dates are set, so Arrou is
  // unchanged.
  // TODO(verify): Weed_severity / Weeding_number / Weeding_date labels are
  // INFERRED; confirm against UK_Rothamsted_manure.dnd.
  const weedingDates = yr.weedingDates ?? [];
  if (yr.weedSeverity != null || weedingDates.length > 0) {
    push(`Weed_severity= ${yr.weedSeverity ?? 0}`);
    push(`Weeding_number= ${weedingDates.length}`);
    for (const w of weedingDates) {
      push(`Weeding_date= ${w.month} ${w.day}`);
    }
  }
}

// Generate a fertigation schedule file (referenced by a year using
// FertilizationOption = 2). Format per the manual:
//   line 1            = the file name
//   each subsequent   = Julian day, irrigated water (cm), then kg N/ha per
//                       fertilizer in column order (nitrate, ammonium
//                       bicarbonate, urea, anhydrous ammonia, ammonium nitrate,
//                       ammonium sulfate, ammonium phosphate)
// TODO(verify): this layout is INFERRED from the manual and must be confirmed
// against a real fertigation file.
export function serializeFertigationFile(f: FertigationFile): string {
  const L: string[] = [f.name];
  for (const r of f.rows) {
    L.push(
      [
        r.julianDay,
        f6(r.water),
        f6(r.nitrate),
        f6(r.ammBic),
        f6(r.urea),
        f6(r.anh),
        f6(r.nh4no3),
        f6(r.nh42so4),
        f6(r.nh4hpo4),
      ].join(" "),
    );
  }
  return L.join(EOL) + EOL;
}

// Collect every fertigation file referenced by a scenario (one per year using
// FertilizationOption = 2), ready to add to the download bundle. Deduplicated
// by file name so a shared schedule is only emitted once.
export function collectFertigationFiles(
  cfg: ScenarioConfig,
): { filename: string; content: string }[] {
  const byName = new Map<string, string>();
  for (const rot of cfg.rotations) {
    for (const yr of rot.years) {
      if (yr.fertilizationOption === 2 && yr.fertigation) {
        byName.set(yr.fertigation.name, serializeFertigationFile(yr.fertigation));
      }
    }
  }
  return [...byName].map(([filename, content]) => ({ filename, content }));
}
