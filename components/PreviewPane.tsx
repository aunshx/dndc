"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export function PreviewPane({
  filename,
  dndContent,
  batchList,
}: {
  filename: string;
  dndContent: string;
  batchList: string;
}) {
  const [tab, setTab] = useState<"dnd" | "batch">("dnd");
  const [maximized, setMaximized] = useState(false);
  const content = tab === "dnd" ? dndContent : batchList;
  const lineCount = content.replace(/\r\n$/, "").split("\r\n").length;

  // While maximized: Escape closes it and the page behind is locked from
  // scrolling.
  useEffect(() => {
    if (!maximized) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMaximized(false);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [maximized]);

  const pane = (
    <div className="card flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-3 py-2">
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 pl-1 pr-1 sm:flex">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <div className="flex gap-1">
            <TabButton active={tab === "dnd"} onClick={() => setTab("dnd")}>
              .dnd preview
            </TabButton>
            <TabButton active={tab === "batch"} onClick={() => setTab("batch")}>
              batch-list
            </TabButton>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden truncate pl-2 font-mono text-[11px] text-slate-400 sm:inline">
            {tab === "dnd" ? filename : "dndc_batch_list.txt"} · {lineCount} lines
          </span>
          <button
            type="button"
            onClick={() => setMaximized((m) => !m)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-600 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700"
            aria-label={maximized ? "Minimize preview" : "Maximize preview"}
            title={maximized ? "Minimize (Esc)" : "Maximize"}
          >
            {maximized ? <MinimizeIcon /> : <MaximizeIcon />}
            <span className="hidden sm:inline">
              {maximized ? "Minimize" : "Maximize"}
            </span>
          </button>
        </div>
      </div>
      <pre className="flex-1 overflow-auto bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-100 selection:bg-emerald-500/30">
        {content}
      </pre>
    </div>
  );

  return (
    <>
      {/* Inline pane keeps its place; hidden visually while the modal is open. */}
      <div className={`h-full ${maximized ? "invisible" : ""}`}>{pane}</div>

      {/* Rendered into <body> so it escapes the sticky column's stacking
          context and overflow, and covers the whole viewport above the nav. */}
      {maximized && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex justify-center bg-slate-900/70 p-3 backdrop-blur-sm sm:p-6"
              onClick={() => setMaximized(false)}
              role="dialog"
              aria-modal="true"
              aria-label="Maximized .dnd preview"
            >
              <div
                className="h-full w-full max-w-6xl"
                onClick={(e) => e.stopPropagation()}
              >
                {pane}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-3 py-1 text-xs font-medium transition ${
        active
          ? "bg-emerald-600 text-white"
          : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

function MaximizeIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M4 4h4a1 1 0 010 2H6.414l3.293 3.293a1 1 0 01-1.414 1.414L5 7.414V9a1 1 0 01-2 0V4a1 1 0 011-1zm12 12h-4a1 1 0 010-2h1.586l-3.293-3.293a1 1 0 011.414-1.414L15 12.586V11a1 1 0 012 0v5a1 1 0 01-1 1z" />
    </svg>
  );
}

function MinimizeIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M9 9V4a1 1 0 012 0v1.586l3.293-3.293a1 1 0 111.414 1.414L12.414 7H14a1 1 0 010 2H9zm-5 2h5v5a1 1 0 01-2 0v-1.586l-3.293 3.293a1 1 0 01-1.414-1.414L5.586 13H4a1 1 0 010-2z" />
    </svg>
  );
}
