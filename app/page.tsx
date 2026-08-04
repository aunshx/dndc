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
import { getAxisDef, toSweepAxis } from "@/lib/dndc/sweepAxes";
import {
  generateSweep,
  countCombinations,
  sanitizeBaseName,
  type SweepAxis,
  type SweepMode,
} from "@/lib/dndc/sweep";
import { collectFertigationFiles, serialize } from "@/lib/dndc/serialize";
import { downloadSweepZip } from "@/lib/dndc/download";
import type { ScenarioConfig } from "@/lib/dndc/types";

export default function Page() {
  const [config, setConfig] = useState<ScenarioConfig>(() =>
    structuredClone(defaultScenario),
  );
  const [axes, setAxes] = useState<EditableAxis[]>([]);
  const [mode, setMode] = useState<SweepMode>("crossed");
  const [batchBasePath, setBatchBasePath] = useState("C:\\Database\\");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update: ConfigUpdater = (fn) =>
    setConfig((prev) => {
      const draft = structuredClone(prev);
      fn(draft);
      return draft;
    });

  const sweepAxes: SweepAxis[] = useMemo(() => {
    return axes.flatMap((a) => {
      const def = getAxisDef(a.axisKey);
      if (!def) return [];
      // Returns null when nothing is selected, which drops the axis entirely.
      const axis = toSweepAxis(def, {
        values: parseValues(a.valuesText),
        levelKeys: a.levelKeys,
      });
      return axis ? [axis] : [];
    });
  }, [axes]);

  const fileCount = useMemo(
    () => countCombinations(sweepAxes, mode),
    [sweepAxes, mode],
  );

  // Preview only. `serializeLimit: 1` keeps this cheap on every keystroke. A
  // 12-texture x 3-N sweep is 36 combinations, and serializing all of them per
  // character typed would crawl. Filenames and the batch list are still
  // complete; only files past the first are left without content.
  const result = useMemo(() => {
    try {
      const r = generateSweep(config, sweepAxes, {
        baseName: config.siteName,
        batchBasePath,
        serializeLimit: 1,
        mode,
      });
      return { ok: true as const, r };
    } catch (e) {
      return { ok: false as const, message: (e as Error).message };
    }
  }, [config, sweepAxes, batchBasePath, mode]);

  // Always-available serialization of the base scenario, so a broken sweep axis
  // (e.g. one pointing at a crop that was removed) never blanks the preview.
  const basePreview = useMemo(() => {
    try {
      return {
        filename: sanitizeBaseName(config.siteName) + ".dnd",
        content: serialize(config),
      };
    } catch {
      return { filename: "scenario.dnd", content: "" };
    }
  }, [config]);

  const preview = result.ok ? result.r.files[0] : basePreview;
  const batchList = result.ok ? result.r.batchList : "";

  // Live structure summary so the year/crop nesting is visible at a glance and
  // obviously reactive to add/remove.
  const structure = useMemo(() => {
    let years = 0;
    let crops = 0;
    for (const rot of config.rotations)
      for (const yr of rot.years) {
        years++;
        crops += yr.crops.length;
      }
    return { years, crops };
  }, [config]);

  // Fertigation files referenced by the base scenario (FertilizationOption = 2).
  const fertigationFiles = useMemo(
    () => collectFertigationFiles(config),
    [config],
  );

  const onDownload = async () => {
    if (!result.ok) return;
    setBusy(true);
    setError(null);
    try {
      // Regenerate WITHOUT serializeLimit: the preview's result has content
      // for the first file only, so zipping it would ship empty .dnd files.
      const full = generateSweep(config, sweepAxes, {
        baseName: config.siteName,
        batchBasePath,
        mode,
      });
      await downloadSweepZip(full, "dndc_sweep.zip", fertigationFiles);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className='min-h-screen'>
      <nav className='sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur-md'>
        <div className='mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3'>
          <div className='flex items-center gap-2.5'>
            <BrandMark />
            <div className='leading-tight'>
              <div className='flex items-center gap-1.5'>
                <span className='text-sm font-bold text-slate-900'>
                  DNDC Studio
                </span>
                <span className='rounded-full bg-emerald-100 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-emerald-700'>
                  Beta
                </span>
              </div>
              <div className='text-[11px] text-slate-500'>
                v9.5 .dnd generator
              </div>
            </div>
          </div>
          <div className='flex items-center gap-2'>
            <a
              href='https://www.dndc.sr.unh.edu/model/GuideDNDC95.pdf'
              target='_blank'
              rel='noopener noreferrer'
              className='badge hidden border-slate-200 bg-slate-50 text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 sm:inline-flex'
            >
              DNDC User Guide
              <ExternalLinkIcon />
            </a>
            <span className='badge hidden border-slate-200 bg-slate-50 text-slate-600 sm:inline-flex'>
              FALCA
            </span>
          </div>
        </div>
      </nav>

      <main className='mx-auto max-w-[1400px] px-4 py-8'>
        {/* <header className="mb-8 max-w-3xl">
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
        </header> */}

        <div className='grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
          <section>
            <div className='mb-3 flex items-center justify-between'>
              <span className='eyebrow'>
                <StepBadge n={1} />
                Base scenario
              </span>
            </div>
            <ScenarioForm config={config} update={update} />
          </section>

          <section className='flex flex-col gap-3 lg:sticky lg:top-20 lg:self-start lg:h-[calc(100dvh-6rem)] lg:overflow-hidden'>
            <div className='flex items-center justify-between'>
              <span className='eyebrow'>
                <StepBadge n={2} />
                Sweep &amp; output
              </span>
            </div>

            <div className='lg:min-h-0 lg:max-h-[42vh] lg:overflow-y-auto lg:pr-1'>
              <div className='card p-5'>
                <SweepPanel
                  axes={axes}
                  onChange={setAxes}
                  mode={mode}
                  onModeChange={setMode}
                  batchBasePath={batchBasePath}
                  onBatchBasePathChange={setBatchBasePath}
                  fileCount={fileCount}
                />
              </div>
            </div>

            {!result.ok ? (
              <div className='flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700'>
                <WarnIcon />
                <span>{result.message}</span>
              </div>
            ) : null}
            {error ? (
              <div className='flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700'>
                <WarnIcon />
                <span>{error}</span>
              </div>
            ) : null}

            <div className='card flex items-center justify-between gap-4 p-4'>
              <div className='min-w-0'>
                <div className='text-sm font-semibold text-slate-800'>
                  Ready to export
                </div>
                <div className='text-xs text-slate-500'>
                  {fileCount} .dnd file{fileCount === 1 ? "" : "s"} plus{" "}
                  <code className='text-slate-600'>dndc_batch_list.txt</code>
                  {sweepAxes.length > 0 ? (
                    <>
                      {" and "}
                      <code className='text-slate-600'>
                        dndc_run_manifest.csv
                      </code>
                    </>
                  ) : null}
                  {fertigationFiles.length > 0
                    ? ` and ${fertigationFiles.length} fertigation file${fertigationFiles.length === 1 ? "" : "s"}`
                    : ""}
                  , bundled as a zip.
                </div>
                {fertigationFiles.length > 0 ? (
                  <div className='mt-1 text-[11px] text-amber-700'>
                    Place the fertigation file(s) at the same Windows path your
                    .dnd references, or DNDC will not find them.
                  </div>
                ) : null}
              </div>
              <button
                type='button'
                className='btn-primary shrink-0'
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

            <div className='flex flex-wrap items-center gap-2 text-[11px] text-slate-500'>
              <span className='rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600'>
                {structure.years} year{structure.years === 1 ? "" : "s"} ·{" "}
                {structure.crops} crop{structure.crops === 1 ? "" : "s"} ·{" "}
                {fileCount} file{fileCount === 1 ? "" : "s"}
              </span>
              {result.ok && result.r.files[0]?.selections.length ? (
                <span>
                  Preview = combination 1 of {fileCount}:{" "}
                  <strong className='font-medium text-slate-600'>
                    {result.r.files[0].selections
                      .map((s) => `${s.key} = ${s.fragment}`)
                      .join(", ")}
                  </strong>
                </span>
              ) : (
                <span>
                  All years &amp; crops live in one file; scroll to see each.
                </span>
              )}
            </div>

            <div className='h-[640px] lg:h-auto lg:min-h-0 lg:flex-1'>
              <PreviewPane
                filename={preview.filename}
                dndContent={preview.content}
                batchList={batchList}
              />
            </div>
          </section>
        </div>

        <footer className='mt-12 flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 pt-5 text-xs text-slate-400 sm:flex-row'>
          <span className='font-medium text-slate-500'>DNDC Studio</span>
          <span>© 2026 DNDC Studio. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}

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

function ExternalLinkIcon() {
  return (
    <svg className='h-3 w-3' viewBox='0 0 20 20' fill='currentColor' aria-hidden>
      <path d='M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z' />
      <path d='M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z' />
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
