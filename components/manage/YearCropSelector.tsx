"use client";

// Selector for which cycle year and which crop the Crop + Management sections
// edit. Management lives at the year level, so this drives both. Years and
// crops can be added/removed; the parent re-sequences ids and derives all
// counts from array length.

function Tabs({
  items,
  activeIdx,
  onSelect,
  onRemove,
  canRemove,
  addLabel,
  onAdd,
}: {
  items: string[];
  activeIdx: number;
  onSelect: (i: number) => void;
  onRemove: (i: number) => void;
  canRemove: boolean;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((label, i) => {
        const active = i === activeIdx;
        return (
          <span
            key={i}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              active
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <button type="button" onClick={() => onSelect(i)}>
              {label}
            </button>
            {active && canRemove ? (
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="text-emerald-500 hover:text-red-600"
                aria-label={`Remove ${label}`}
                title={`Remove ${label}`}
              >
                <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </button>
            ) : null}
          </span>
        );
      })}
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500 hover:border-emerald-300 hover:text-emerald-700"
      >
        <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          <path d="M10 4a.75.75 0 01.75.75v4.5h4.5a.75.75 0 010 1.5h-4.5v4.5a.75.75 0 01-1.5 0v-4.5h-4.5a.75.75 0 010-1.5h4.5v-4.5A.75.75 0 0110 4z" />
        </svg>
        {addLabel}
      </button>
    </div>
  );
}

export function YearCropSelector({
  yearCount,
  yearIdx,
  onSelectYear,
  onAddYear,
  onRemoveYear,
  cropLabels,
  cropIdx,
  onSelectCrop,
  onAddCrop,
  onRemoveCrop,
}: {
  yearCount: number;
  yearIdx: number;
  onSelectYear: (i: number) => void;
  onAddYear: () => void;
  onRemoveYear: (i: number) => void;
  cropLabels: string[];
  cropIdx: number;
  onSelectCrop: (i: number) => void;
  onAddCrop: () => void;
  onRemoveCrop: (i: number) => void;
}) {
  const single = yearCount === 1 && cropLabels.length <= 1;
  return (
    <div className="card space-y-3 p-3.5">
      <div>
        <div className="text-sm font-semibold text-slate-800">
          Rotation structure
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
          A rotation runs over one or more <strong>years</strong>. Each year has
          its own management (tillage, fertilizer, irrigation…) and can grow
          one, several, or zero <strong>crops</strong>. Pick a year and crop
          below to edit them.
          {single ? " Your scenario is a single year with one crop — you can ignore this unless you need more." : ""}
        </p>
      </div>

      <div>
        <div className="field-label">Year to edit</div>
        <Tabs
          items={Array.from({ length: yearCount }, (_, i) => `Year ${i + 1}`)}
          activeIdx={yearIdx}
          onSelect={onSelectYear}
          onRemove={onRemoveYear}
          canRemove={yearCount > 1}
          addLabel="Add year"
          onAdd={onAddYear}
        />
      </div>

      <div>
        <div className="field-label">
          Crops grown in year {yearIdx + 1}
          {cropLabels.length === 0 ? " (none — fallow year)" : ""}
        </div>
        <Tabs
          items={cropLabels}
          activeIdx={cropIdx}
          onSelect={onSelectCrop}
          onRemove={onRemoveCrop}
          canRemove={cropLabels.length > 0}
          addLabel="Add crop"
          onAdd={onAddCrop}
        />
      </div>
    </div>
  );
}
