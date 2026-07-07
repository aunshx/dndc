"use client";

import { Accordion } from "../Accordion";
import { NumberField, SelectField, TextField, FieldGrid } from "../Field";
import {
  CheckboxField,
  Disclosure,
  Repeatable,
  RowShell,
  reindex,
} from "./primitives";
import * as make from "./factories";
import {
  CUT_PARTS,
  FERTILIZER_DEPTH_DEFAULTS,
  FERTILIZER_TYPES,
  FLOOD_CONTROLS,
  FLOODING_TYPES,
  IRRIGATION_METHODS,
  LIVESTOCK_TYPES,
  MANURE_METHODS,
  MANURE_TYPES,
  PLASTIC_METHODS,
  TILLAGE_METHODS,
  WEED_SEVERITY_LEVELS,
  type CycleYear,
  type Fertilization,
  type FertigationRow,
} from "@/lib/dndc/types";

// A mutation applied to the edited year; the parent clones before calling this.
export type YearUpdater = (fn: (yr: CycleYear) => void) => void;

interface SectionProps {
  year: CycleYear;
  update: YearUpdater;
}

// Build <select> options from a { code, label } enum table.
function codeOpts(arr: readonly { code: number; label: string }[]) {
  return arr.map((o) => ({ value: o.code, label: `${o.code} · ${o.label}` }));
}

// Centralized, immutable list operations for one array field of the year.
// idKey (when present) re-sequences ids on every add/remove; this is the single
// place that guarantees the array stays internally consistent, which in turn
// keeps the serializer's derived counts correct.
function listOps<T>(
  update: YearUpdater,
  get: (yr: CycleYear) => T[] | undefined,
  set: (yr: CycleYear, list: T[]) => void,
  idKey: keyof T | null,
  factory: () => T,
) {
  const norm = (list: T[]) => (idKey ? reindex(list, idKey) : list);
  return {
    add: () => update((yr) => set(yr, norm([...(get(yr) ?? []), factory()]))),
    removeAt: (i: number) =>
      update((yr) => set(yr, norm((get(yr) ?? []).filter((_, j) => j !== i)))),
    patchAt: (i: number, patch: Partial<T>) =>
      update((yr) => {
        const list = [...(get(yr) ?? [])];
        list[i] = { ...list[i], ...patch };
        set(yr, list);
      }),
  };
}

// Two adjacent month/day number fields.
function MonthDay({
  prefix,
  month,
  day,
  onMonth,
  onDay,
}: {
  prefix: string;
  month: number;
  day: number;
  onMonth: (v: number) => void;
  onDay: (v: number) => void;
}) {
  return (
    <>
      <NumberField label={`${prefix} month`} value={month} step={1} min={1} max={12} onChange={onMonth} />
      <NumberField label={`${prefix} day`} value={day} step={1} min={1} max={31} onChange={onDay} />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Tillage                                                                    */
/* -------------------------------------------------------------------------- */
function TillageSection({ year, update }: SectionProps) {
  const list = year.tillages ?? [];
  const ops = listOps(update, (y) => y.tillages, (y, l) => void (y.tillages = l), "tillageId", make.newTillage);
  return (
    <Accordion title="Tillage" subtitle={`${list.length} event(s)`} defaultOpen>
      <Repeatable count={list.length} addLabel="Add tillage event" onAdd={ops.add} emptyLabel="No tillage events.">
        {list.map((t, i) => (
          <RowShell key={i} title={`Tillage ${i + 1}`} onRemove={() => ops.removeAt(i)}>
            <FieldGrid>
              <MonthDay prefix="Till" month={t.month} day={t.day} onMonth={(v) => ops.patchAt(i, { month: v })} onDay={(v) => ops.patchAt(i, { day: v })} />
              <SelectField label="Method" value={t.method} options={codeOpts(TILLAGE_METHODS)} onChange={(v) => ops.patchAt(i, { method: Number(v) })} />
            </FieldGrid>
          </RowShell>
        ))}
      </Repeatable>
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Fertilization (+ FertilizationOption modes and fertigation)                */
/* -------------------------------------------------------------------------- */
function FertilizationSection({ year, update }: SectionProps) {
  const option = year.fertilizationOption;
  const list = year.fertilizations ?? [];
  const ops = listOps(update, (y) => y.fertilizations, (y, l) => void (y.fertilizations = l), "fertilizationId", make.newFertilization);

  const setOption = (opt: number) =>
    update((yr) => {
      yr.fertilizationOption = opt;
      // Auto and fertigation have no manual per-event fertilizer blocks.
      if (opt !== 0) yr.fertilizations = [];
      if (opt === 2 && !yr.fertigation) yr.fertigation = { name: "fertigation.txt", rows: [] };
    });

  const fertOps = listOps(
    update,
    (y) => y.fertigation?.rows,
    (y, l) => {
      if (!y.fertigation) y.fertigation = { name: "fertigation.txt", rows: [] };
      y.fertigation.rows = l;
    },
    null,
    make.newFertigationRow,
  );

  return (
    <Accordion
      title="Fertilization"
      subtitle={option === 0 ? `${list.length} event(s)` : option === 1 ? "auto-fertilization" : "fertigation"}
      defaultOpen
    >
      <div className="mb-3">
        <SelectField
          label="Fertilization mode"
          value={option}
          options={[
            { value: 0, label: "0 · Manual (per-event)" },
            { value: 1, label: "1 · Auto (DNDC meets N deficit)" },
            { value: 2, label: "2 · Fertigation (file)" },
          ]}
          onChange={(v) => setOption(Number(v))}
        />
      </div>

      {option === 1 ? (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          DNDC adds urea daily to meet the crop N deficit. No fertilization events are written.
        </p>
      ) : null}

      {option === 0 ? (
        <Repeatable count={list.length} addLabel="Add fertilization event" onAdd={ops.add} emptyLabel="No fertilization events.">
          {list.map((f, i) => (
            <RowShell key={i} title={`Fertilization ${i + 1}`} onRemove={() => ops.removeAt(i)}>
              <FieldGrid>
                <MonthDay prefix="Apply" month={f.month} day={f.day} onMonth={(v) => ops.patchAt(i, { month: v })} onDay={(v) => ops.patchAt(i, { day: v })} />
                <SelectField
                  label="Placement"
                  value={f.depthMode ?? "surface"}
                  options={[
                    { value: "surface", label: "Surface (0.2 cm)" },
                    { value: "injection", label: "Injection (15 cm)" },
                  ]}
                  onChange={(v) =>
                    ops.patchAt(i, {
                      depthMode: v as "surface" | "injection",
                      depth: FERTILIZER_DEPTH_DEFAULTS[v as "surface" | "injection"],
                    })
                  }
                />
                <NumberField label="Depth" hint="cm" value={f.depth} onChange={(v) => ops.patchAt(i, { depth: v })} />
              </FieldGrid>
              <div className="mt-2">
                <p className="field-label">Fertilizer N (kg N/ha)</p>
                <FieldGrid>
                  {FERTILIZER_TYPES.map((ft) => (
                    <NumberField
                      key={ft.key}
                      label={ft.label}
                      value={f[ft.key]}
                      onChange={(v) => ops.patchAt(i, { [ft.key]: v } as Partial<Fertilization>)}
                    />
                  ))}
                </FieldGrid>
              </div>
              <Disclosure label="Inhibitors & controlled release">
                <FieldGrid>
                  <NumberField label="Nitrif. inhibitor eff." hint="0-1" value={f.inhibitorEfficiency} onChange={(v) => ops.patchAt(i, { inhibitorEfficiency: v })} />
                  <NumberField label="Nitrif. inhibitor days" value={f.inhibitorDuration} onChange={(v) => ops.patchAt(i, { inhibitorDuration: v })} />
                  <NumberField label="Urease inhibitor eff." hint="0-1" value={f.ureaseInhibitorEfficiency ?? 0} onChange={(v) => ops.patchAt(i, { ureaseInhibitorEfficiency: v })} />
                  <NumberField label="Urease inhibitor days" value={f.ureaseInhibitorDuration ?? 0} onChange={(v) => ops.patchAt(i, { ureaseInhibitorDuration: v })} />
                  <NumberField label="Release rate" value={f.releaseRate} onChange={(v) => ops.patchAt(i, { releaseRate: v })} />
                </FieldGrid>
                <div className="mt-2 flex items-center gap-4">
                  <CheckboxField label="Controlled release" checked={!!f.controlledRelease} onChange={(v) => ops.patchAt(i, { controlledRelease: v })} />
                  {f.controlledRelease ? (
                    <div className="w-40">
                      <NumberField label="Release duration (days)" value={f.releaseDuration ?? 0} onChange={(v) => ops.patchAt(i, { releaseDuration: v })} />
                    </div>
                  ) : null}
                </div>
              </Disclosure>
            </RowShell>
          ))}
        </Repeatable>
      ) : null}

      {option === 2 ? (
        <div className="space-y-2">
          <TextField
            label="Fertigation file name (Windows path on the DNDC machine)"
            value={year.fertigation?.name ?? ""}
            onChange={(v) =>
              update((yr) => {
                if (!yr.fertigation) yr.fertigation = { name: v, rows: [] };
                else yr.fertigation.name = v;
              })
            }
          />
          <Repeatable
            count={year.fertigation?.rows.length ?? 0}
            addLabel="Add fertigation row"
            onAdd={fertOps.add}
            emptyLabel="No fertigation rows."
          >
            {(year.fertigation?.rows ?? []).map((r, i) => (
              <RowShell key={i} title={`Row ${i + 1}`} onRemove={() => fertOps.removeAt(i)}>
                <FieldGrid>
                  <NumberField label="Julian day" value={r.julianDay} step={1} min={1} max={366} onChange={(v) => fertOps.patchAt(i, { julianDay: v })} />
                  <NumberField label="Water" hint="cm" value={r.water} onChange={(v) => fertOps.patchAt(i, { water: v })} />
                  {FERTILIZER_TYPES.map((ft) => (
                    <NumberField key={ft.key} label={ft.label} value={r[ft.key]} onChange={(v) => fertOps.patchAt(i, { [ft.key]: v } as Partial<FertigationRow>)} />
                  ))}
                </FieldGrid>
              </RowShell>
            ))}
          </Repeatable>
        </div>
      ) : null}
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Manure                                                                     */
/* -------------------------------------------------------------------------- */
function ManureSection({ year, update }: SectionProps) {
  const list = year.manures ?? [];
  const ops = listOps(update, (y) => y.manures, (y, l) => void (y.manures = l), "applicationId", make.newManure);
  return (
    <Accordion title="Manure" subtitle={`${list.length} application(s)`}>
      <Repeatable count={list.length} addLabel="Add manure application" onAdd={ops.add} emptyLabel="No manure applications.">
        {list.map((m, i) => (
          <RowShell key={i} title={`Manure ${i + 1}`} onRemove={() => ops.removeAt(i)}>
            <FieldGrid>
              <MonthDay prefix="Apply" month={m.month} day={m.day} onMonth={(v) => ops.patchAt(i, { month: v })} onDay={(v) => ops.patchAt(i, { day: v })} />
              <SelectField label="Type" value={m.manureType} options={codeOpts(MANURE_TYPES)} onChange={(v) => ops.patchAt(i, { manureType: Number(v) })} />
              <NumberField label="Amount" hint="kg C/ha" value={m.amount} onChange={(v) => ops.patchAt(i, { amount: v })} />
              <NumberField label="C/N ratio" value={m.cn} onChange={(v) => ops.patchAt(i, { cn: v })} />
              <SelectField label="Method" value={m.method} options={codeOpts(MANURE_METHODS)} onChange={(v) => ops.patchAt(i, { method: Number(v) })} />
            </FieldGrid>
          </RowShell>
        ))}
      </Repeatable>
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Irrigation (index or events)                                               */
/* -------------------------------------------------------------------------- */
function IrrigationSection({ year, update }: SectionProps) {
  const mode = year.irrigationMode ?? "index";
  const list = year.irrigations ?? [];
  const ops = listOps(update, (y) => y.irrigations, (y, l) => void (y.irrigations = l), "irrigationId", make.newIrrigationEvent);
  return (
    <Accordion title="Irrigation" subtitle={mode === "events" ? `${list.length} event(s)` : "index mode"}>
      <div className="mb-3">
        <SelectField
          label="Irrigation mode"
          value={mode}
          options={[
            { value: "index", label: "Index (single 0-1 value)" },
            { value: "events", label: "Events (dated applications)" },
          ]}
          onChange={(v) => update((yr) => void (yr.irrigationMode = v as "index" | "events"))}
        />
      </div>
      <FieldGrid>
        <SelectField label="Type" value={year.irrigationType} options={codeOpts(IRRIGATION_METHODS)} onChange={(v) => update((yr) => void (yr.irrigationType = Number(v)))} />
        <NumberField label="Irrigation index" hint="0-1" value={year.irrigationIndex} min={0} max={1} onChange={(v) => update((yr) => void (yr.irrigationIndex = v))} />
        {mode === "index" ? (
          <NumberField label="Number of events" value={year.irrigationNumber} step={1} min={0} onChange={(v) => update((yr) => void (yr.irrigationNumber = v))} />
        ) : null}
      </FieldGrid>
      {mode === "events" ? (
        <div className="mt-3">
          <Repeatable count={list.length} addLabel="Add irrigation event" onAdd={ops.add} emptyLabel="No irrigation events.">
            {list.map((ir, i) => (
              <RowShell key={i} title={`Irrigation ${i + 1}`} onRemove={() => ops.removeAt(i)}>
                <FieldGrid>
                  <MonthDay prefix="Apply" month={ir.month} day={ir.day} onMonth={(v) => ops.patchAt(i, { month: v })} onDay={(v) => ops.patchAt(i, { day: v })} />
                  <NumberField label="Water" hint="mm" value={ir.amount} onChange={(v) => ops.patchAt(i, { amount: v })} />
                  <SelectField label="Method" value={ir.method} options={codeOpts(IRRIGATION_METHODS)} onChange={(v) => ops.patchAt(i, { method: Number(v) })} />
                </FieldGrid>
              </RowShell>
            ))}
          </Repeatable>
        </div>
      ) : null}
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Plastic film                                                               */
/* -------------------------------------------------------------------------- */
function PlasticSection({ year, update }: SectionProps) {
  const enabled = year.plasticFilm > 0;
  const list = year.plasticApplications ?? [];
  const ops = listOps(update, (y) => y.plasticApplications, (y, l) => void (y.plasticApplications = l), "applicationId", make.newPlasticApplication);
  const toggle = (on: boolean) =>
    update((yr) => {
      yr.plasticFilm = on ? 1 : 0;
      if (!on) {
        yr.plasticApplications = [];
        yr.coveredFraction = undefined;
        yr.ventilation = 0;
      } else if (yr.plasticFilmMethod == null) {
        yr.plasticFilmMethod = 2;
      }
    });
  return (
    <Accordion title="Plastic film" subtitle={enabled ? `${list.length} window(s)` : "off"}>
      <CheckboxField label="Use plastic film" checked={enabled} onChange={toggle} />
      {enabled ? (
        <div className="mt-3 space-y-3">
          <FieldGrid>
            <SelectField label="Method" value={year.plasticFilmMethod ?? 2} options={codeOpts(PLASTIC_METHODS)} onChange={(v) => update((yr) => void (yr.plasticFilmMethod = Number(v)))} />
            <NumberField label="Covered fraction" hint="0-1" value={year.coveredFraction ?? 0} min={0} max={1} onChange={(v) => update((yr) => void (yr.coveredFraction = v))} />
            <SelectField label="Ventilation" value={year.ventilation} options={[{ value: 0, label: "Off" }, { value: 1, label: "On" }]} onChange={(v) => update((yr) => void (yr.ventilation = Number(v)))} />
          </FieldGrid>
          <Repeatable count={list.length} addLabel="Add covering window" onAdd={ops.add} emptyLabel="No covering windows.">
            {list.map((p, i) => (
              <RowShell key={i} title={`Window ${i + 1}`} onRemove={() => ops.removeAt(i)}>
                <FieldGrid>
                  <MonthDay prefix="Start" month={p.startMonth} day={p.startDay} onMonth={(v) => ops.patchAt(i, { startMonth: v })} onDay={(v) => ops.patchAt(i, { startDay: v })} />
                  <MonthDay prefix="End" month={p.endMonth} day={p.endDay} onMonth={(v) => ops.patchAt(i, { endMonth: v })} onDay={(v) => ops.patchAt(i, { endDay: v })} />
                </FieldGrid>
              </RowShell>
            ))}
          </Repeatable>
        </div>
      ) : null}
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Flooding (water-control modes 0-4)                                         */
/* -------------------------------------------------------------------------- */
function FloodingSection({ year, update }: SectionProps) {
  const control = year.waterControl;
  const floods = year.floodEvents ?? [];
  const emp = year.empiricalParameters ?? [0, 0, 0, 0, 0, 0];
  const ops = listOps(update, (y) => y.floodEvents, (y, l) => void (y.floodEvents = l), "floodId", make.newFloodEvent);

  const setControl = (c: number) =>
    update((yr) => {
      yr.waterControl = c;
      yr.floodControl = c;
      // Reset the data belonging to the controls that are now inactive so no
      // stale lines leak into the .dnd.
      if (c !== 1) yr.floodEvents = [];
      if (c !== 2) yr.watershedIndex = undefined;
      else if (yr.watershedIndex == null) yr.watershedIndex = 1;
      if (c !== 3) yr.wtFile = "None0.000000";
      if (c !== 4) yr.empiricalParameters = [0, 0, 0, 0, 0, 0];
    });

  const EMP_LABELS = [
    "Initial WT depth",
    "Surface inflow fraction",
    "Lowest WT ceasing surface outflow",
    "Intensity factor surface outflow",
    "Lowest WT ceasing ground outflow",
    "Intensity factor ground outflow",
  ];

  return (
    <Accordion title="Flooding" subtitle={control === 0 ? "off" : `control ${control}`}>
      <SelectField
        label="Water control"
        value={control}
        options={[{ value: 0, label: "0 · None" }, ...codeOpts(FLOOD_CONTROLS)]}
        onChange={(v) => setControl(Number(v))}
      />

      {control === 1 ? (
        <div className="mt-3">
          <Repeatable count={floods.length} addLabel="Add flood event" onAdd={ops.add} emptyLabel="No flood events.">
            {floods.map((fe, i) => (
              <RowShell key={i} title={`Flood ${i + 1}`} onRemove={() => ops.removeAt(i)}>
                <FieldGrid>
                  <MonthDay prefix="Start" month={fe.startMonth} day={fe.startDay} onMonth={(v) => ops.patchAt(i, { startMonth: v })} onDay={(v) => ops.patchAt(i, { startDay: v })} />
                  <MonthDay prefix="End" month={fe.endMonth} day={fe.endDay} onMonth={(v) => ops.patchAt(i, { endMonth: v })} onDay={(v) => ops.patchAt(i, { endDay: v })} />
                  <SelectField label="Flooding type" value={fe.floodingType} options={codeOpts(FLOODING_TYPES)} onChange={(v) => ops.patchAt(i, { floodingType: Number(v) })} />
                  <NumberField label="N in flood water" hint="kg N/ha" value={fe.nReceived} onChange={(v) => ops.patchAt(i, { nReceived: v })} />
                  <NumberField label="Leak rate" hint="mm/day" value={fe.leakRate} onChange={(v) => ops.patchAt(i, { leakRate: v })} />
                </FieldGrid>
              </RowShell>
            ))}
          </Repeatable>
        </div>
      ) : null}

      {control === 2 ? (
        <div className="mt-3">
          <FieldGrid>
            <NumberField label="Watershed index" hint="≥1" value={year.watershedIndex ?? 1} min={1} onChange={(v) => update((yr) => void (yr.watershedIndex = v))} />
          </FieldGrid>
        </div>
      ) : null}

      {control === 3 ? (
        <div className="mt-3">
          <TextField label="Water-table data file" value={year.wtFile} onChange={(v) => update((yr) => void (yr.wtFile = v))} />
        </div>
      ) : null}

      {control === 4 ? (
        <div className="mt-3">
          <FieldGrid>
            {EMP_LABELS.map((lbl, k) => (
              <NumberField
                key={k}
                label={lbl}
                value={emp[k] ?? 0}
                onChange={(v) =>
                  update((yr) => {
                    const next = [...(yr.empiricalParameters ?? [0, 0, 0, 0, 0, 0])];
                    next[k] = v;
                    yr.empiricalParameters = next;
                  })
                }
              />
            ))}
          </FieldGrid>
        </div>
      ) : null}

      <Disclosure label="Advanced (leak type, leak rate, water gather)">
        <FieldGrid>
          <NumberField label="Leak type" value={year.leakType} step={1} onChange={(v) => update((yr) => void (yr.leakType = v))} />
          <NumberField label="Leak rate" value={year.leakRate} onChange={(v) => update((yr) => void (yr.leakRate = v))} />
          <NumberField label="Water gather" value={year.waterGather} onChange={(v) => update((yr) => void (yr.waterGather = v))} />
        </FieldGrid>
      </Disclosure>
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Grazing & cutting                                                          */
/* -------------------------------------------------------------------------- */
function GrazingCuttingSection({ year, update }: SectionProps) {
  const grazings = year.grazings ?? [];
  const cuts = year.cuts ?? [];
  const gOps = listOps(update, (y) => y.grazings, (y, l) => void (y.grazings = l), "grazingId", make.newGrazing);
  const cOps = listOps(update, (y) => y.cuts, (y, l) => void (y.cuts = l), "cutId", make.newCut);
  return (
    <Accordion title="Grazing & cutting" subtitle={`${grazings.length} grazing, ${cuts.length} cut(s)`}>
      <p className="field-label">Grazing periods</p>
      <Repeatable count={grazings.length} addLabel="Add grazing period" onAdd={gOps.add} emptyLabel="No grazing periods.">
        {grazings.map((g, i) => (
          <RowShell key={i} title={`Grazing ${i + 1}`} onRemove={() => gOps.removeAt(i)}>
            <FieldGrid>
              <MonthDay prefix="Start" month={g.startMonth} day={g.startDay} onMonth={(v) => gOps.patchAt(i, { startMonth: v })} onDay={(v) => gOps.patchAt(i, { startDay: v })} />
              <MonthDay prefix="End" month={g.endMonth} day={g.endDay} onMonth={(v) => gOps.patchAt(i, { endMonth: v })} onDay={(v) => gOps.patchAt(i, { endDay: v })} />
              <NumberField label="Hours/day" value={g.hoursPerDay} onChange={(v) => gOps.patchAt(i, { hoursPerDay: v })} />
              <NumberField label="Intensity" hint="heads/ha" value={g.intensity} onChange={(v) => gOps.patchAt(i, { intensity: v })} />
              <SelectField label="Livestock" value={g.livestockType} options={codeOpts(LIVESTOCK_TYPES)} onChange={(v) => gOps.patchAt(i, { livestockType: Number(v) })} />
            </FieldGrid>
          </RowShell>
        ))}
      </Repeatable>

      <p className="field-label mt-4">Grass cuts</p>
      <Repeatable count={cuts.length} addLabel="Add cut" onAdd={cOps.add} emptyLabel="No cuts.">
        {cuts.map((cut, i) => (
          <RowShell key={i} title={`Cut ${i + 1}`} onRemove={() => cOps.removeAt(i)}>
            <FieldGrid>
              <MonthDay prefix="Cut" month={cut.month} day={cut.day} onMonth={(v) => cOps.patchAt(i, { month: v })} onDay={(v) => cOps.patchAt(i, { day: v })} />
              <SelectField label="Cut part" value={cut.cutPart} options={codeOpts(CUT_PARTS)} onChange={(v) => cOps.patchAt(i, { cutPart: Number(v) })} />
              <NumberField label="Cut fraction" hint="0-1" value={cut.cutFraction} min={0} max={1} onChange={(v) => cOps.patchAt(i, { cutFraction: v })} />
            </FieldGrid>
          </RowShell>
        ))}
      </Repeatable>
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Weeds                                                                      */
/* -------------------------------------------------------------------------- */
function WeedsSection({ year, update }: SectionProps) {
  const severity = year.weedSeverity ?? 0;
  const dates = year.weedingDates ?? [];
  const ops = listOps(update, (y) => y.weedingDates, (y, l) => void (y.weedingDates = l), null, make.newWeedingDate);
  return (
    <Accordion title="Weeds" subtitle={severity > 0 ? `severity ${severity}` : "none"}>
      <SelectField
        label="Weed severity"
        value={severity}
        options={codeOpts(WEED_SEVERITY_LEVELS)}
        onChange={(v) =>
          update((yr) => {
            const n = Number(v);
            // "None" clears weeds entirely so nothing is written.
            yr.weedSeverity = n === 0 ? undefined : n;
            if (n === 0) yr.weedingDates = [];
          })
        }
      />
      {severity > 0 ? (
        <div className="mt-3">
          <Repeatable count={dates.length} addLabel="Add weeding date" onAdd={ops.add} emptyLabel="No weeding dates.">
            {dates.map((w, i) => (
              <RowShell key={i} title={`Weeding ${i + 1}`} onRemove={() => ops.removeAt(i)}>
                <FieldGrid>
                  <MonthDay prefix="Weeding" month={w.month} day={w.day} onMonth={(v) => ops.patchAt(i, { month: v })} onDay={(v) => ops.patchAt(i, { day: v })} />
                </FieldGrid>
              </RowShell>
            ))}
          </Repeatable>
        </div>
      ) : null}
    </Accordion>
  );
}

/* -------------------------------------------------------------------------- */
/* Composer                                                                   */
/* -------------------------------------------------------------------------- */
export function ManagementEditor({ year, update }: SectionProps) {
  return (
    <div className="space-y-3">
      <TillageSection year={year} update={update} />
      <FertilizationSection year={year} update={update} />
      <ManureSection year={year} update={update} />
      <IrrigationSection year={year} update={update} />
      <PlasticSection year={year} update={update} />
      <FloodingSection year={year} update={update} />
      <GrazingCuttingSection year={year} update={update} />
      <WeedsSection year={year} update={update} />
    </div>
  );
}
