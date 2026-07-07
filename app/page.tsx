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
    : { filename: "no file", content: "" };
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
    <div className="min-h-screen">
      {/* Top navigation */}
      <nav className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <div className="leading-tight">
              <div className="text-sm font-bold text-slate-900">DNDC Studio</div>
              <div className="text-[11px] text-slate-500">
                v9.5 .dnd generator
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="badge border-emerald-200 bg-emerald-50 text-emerald-700">
              <Dot className="text-emerald-500" />
              Runs in your browser
            </span>
            <span className="badge hidden border-slate-200 bg-slate-50 text-slate-600 sm:inline-flex">
              Static · no upload
            </span>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1400px] px-4 py-8">
        {/* Hero header */}
        <header className="mb-8 max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            Generate DNDC input files and parameter sweeps
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Configure one base agricultural scenario, sweep parameters across
            value lists, and download a zip of DNDC v9.5{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px] text-slate-700">
              .dnd
            </code>{" "}
            files plus a batch-list. Everything is computed locally; nothing is
            uploaded.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Left: base scenario form */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">
                <StepBadge n={1} />
                Base scenario
              </span>
            </div>
            <ScenarioForm config={config} update={update} />
          </section>

          {/* Right: sweep + preview + download */}
          <section className="flex flex-col gap-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">
                <StepBadge n={2} />
                Sweep &amp; output
              </span>
            </div>

            <div className="card p-5">
              <SweepPanel
                axes={axes}
                onChange={setAxes}
                batchBasePath={batchBasePath}
                onBatchBasePathChange={setBatchBasePath}
                fileCount={fileCount}
              />
            </div>

            {!result.ok ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <WarnIcon />
                <span>{result.message}</span>
              </div>
            ) : null}
            {error ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <WarnIcon />
                <span>{error}</span>
              </div>
            ) : null}

            {/* Download card */}
            <div className="card flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-800">
                  Ready to export
                </div>
                <div className="text-xs text-slate-500">
                  {fileCount} .dnd file{fileCount === 1 ? "" : "s"} plus{" "}
                  <code className="text-slate-600">dndc_batch_list.txt</code>,
                  bundled as a zip.
                </div>
              </div>
              <button
                type="button"
                className="btn-primary shrink-0"
                onClick={onDownload}
                disabled={!result.ok || busy}
              >
                {busy ? (
                  <>
                    <Spinner />
                    Building zip
                  </>
                ) : (
                  <>
                    <DownloadIcon />
                    Download zip
                  </>
                )}
              </button>
            </div>

            <div className="h-[520px]">
              <PreviewPane
                filename={preview.filename}
                dndContent={preview.content}
                batchList={batchList}
              />
            </div>
          </section>
        </div>

        <footer className="mt-12 border-t border-slate-200/70 pt-5 text-xs leading-relaxed text-slate-400">
          DNDC v9.5{" "}
          <code className="text-slate-500">.dnd</code> files are regenerated from
          a typed config on every change, so count blocks are always derived and
          never hardcoded. Crop physiology and non-loam soil rows are
          placeholders pending lab verification (see the TODOs in{" "}
          <code className="text-slate-500">lib/dndc/</code>).
        </footer>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Small presentational helpers                                               */
/* -------------------------------------------------------------------------- */

function BrandMark() {
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-md shadow-emerald-600/25">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 3c0 4-3 5-3 9a3 3 0 006 0c0-4-3-5-3-9z"
          fill="currentColor"
          opacity="0.9"
        />
        <path
          d="M12 21v-4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
      {n}
    </span>
  );
}

function Dot({ className = "" }: { className?: string }) {
  return (
    <svg className={`h-2 w-2 ${className}`} viewBox="0 0 8 8" aria-hidden>
      <circle cx="4" cy="4" r="4" fill="currentColor" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M10 3a.75.75 0 01.75.75v7.19l2.72-2.72a.75.75 0 111.06 1.06l-4 4a.75.75 0 01-1.06 0l-4-4a.75.75 0 111.06-1.06l2.72 2.72V3.75A.75.75 0 0110 3z" />
      <path d="M3.5 13.5a.75.75 0 01.75.75v1.25c0 .138.112.25.25.25h11a.25.25 0 00.25-.25V14.25a.75.75 0 011.5 0v1.25A1.75 1.75 0 0115.5 17.25h-11A1.75 1.75 0 012.75 15.5V14.25a.75.75 0 01.75-.75z" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg
      className="mt-0.5 h-4 w-4 shrink-0"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 8a1 1 0 100-2 1 1 0 000 2z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden>
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        fill="none"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
      />
    </svg>
  );
}
