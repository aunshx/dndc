"use client";

import { useMemo, useState } from "react";
import { ScenarioForm, type ConfigUpdater } from "@/components/ScenarioForm";
import {
  SweepPanel,
  parseValues,
  type EditableAxis,
} from "@/components/SweepPanel";
import { PreviewPane } from "@/components/PreviewPane";
import { defaultScenario } from "@/lib/dndc/defaultScenario";
import { getAxisDef } from "@/lib/dndc/sweepAxes";
import {
  generateSweep,
  countCombinations,
  type SweepAxis,
} from "@/lib/dndc/sweep";
import { downloadSweepZip } from "@/lib/dndc/download";
import type { ScenarioConfig } from "@/lib/dndc/types";

export default function Page() {
  const [config, setConfig] = useState<ScenarioConfig>(() =>
    structuredClone(defaultScenario),
  );
  const [axes, setAxes] = useState<EditableAxis[]>([]);
  const [batchBasePath, setBatchBasePath] = useState("C:\\Database\\");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Immutable config updater passed to the form.
  const update: ConfigUpdater = (fn) =>
    setConfig((prev) => {
      const draft = structuredClone(prev);
      fn(draft);
      return draft;
    });

  // Convert the editable axis rows into concrete SweepAxis objects.
  const sweepAxes: SweepAxis[] = useMemo(() => {
    return axes
      .map((a) => {
        const def = getAxisDef(a.axisKey);
        if (!def) return null;
        const values = parseValues(a.valuesText);
        if (values.length === 0) return null;
        return { key: def.key, path: def.path, values };
      })
      .filter((a): a is SweepAxis => a !== null);
  }, [axes]);

  const fileCount = useMemo(
    () => (sweepAxes.length ? countCombinations(sweepAxes) : 1),
    [sweepAxes],
  );

  // Build the full sweep result (used for the preview and the download). Kept
  // in a memo so the preview updates live as inputs change.
  const result = useMemo(() => {
    try {
      const r = generateSweep(config, sweepAxes, {
        baseName: config.siteName,
        batchBasePath,
      });
      return { ok: true as const, r };
    } catch (e) {
      return { ok: false as const, message: (e as Error).message };
    }
  }, [config, sweepAxes, batchBasePath]);

  const preview = result.ok
    ? result.r.files[0]
    : { filename: "—", content: "" };
  const batchList = result.ok ? result.r.batchList : "";

  const onDownload = async () => {
    if (!result.ok) return;
    setBusy(true);
    setError(null);
    try {
      await downloadSweepZip(result.r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-[1400px] px-4 py-6">
      {/* Header */}
      <header className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">
          DNDC .dnd Generator & Sweep Builder
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure one base scenario, sweep parameters across value lists, and
          download a zip of DNDC v9.5 <code>.dnd</code> files plus a batch-list.
          Everything runs in your browser — nothing is uploaded.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Left: base scenario form */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Base scenario
          </h2>
          <ScenarioForm config={config} update={update} />
        </section>

        {/* Right: sweep + preview + download */}
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Sweep & output
          </h2>

          <div className="card p-4">
            <SweepPanel
              axes={axes}
              onChange={setAxes}
              batchBasePath={batchBasePath}
              onBatchBasePathChange={setBatchBasePath}
              fileCount={fileCount}
            />
          </div>

          {!result.ok ? (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
              {result.message}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <button
            type="button"
            className="btn-primary"
            onClick={onDownload}
            disabled={!result.ok || busy}
          >
            {busy
              ? "Building zip…"
              : `Download zip (${fileCount} file${fileCount === 1 ? "" : "s"} + batch-list)`}
          </button>

          <div className="h-[520px]">
            <PreviewPane
              filename={preview.filename}
              dndContent={preview.content}
              batchList={batchList}
            />
          </div>
        </section>
      </div>

      <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-400">
        DNDC v9.5 <code>.dnd</code> files are regenerated from a typed config on
        every change — count blocks are always derived, never hardcoded. Crop
        physiology and non-loam soil rows are placeholders pending lab
        verification (see the TODOs in <code>lib/dndc/</code>).
      </footer>
    </div>
  );
}
