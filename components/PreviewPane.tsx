"use client";

import { useState } from "react";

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
  const content = tab === "dnd" ? dndContent : batchList;
  const lineCount = content.replace(/\r\n$/, "").split("\r\n").length;

  return (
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
        <span className="truncate pl-2 font-mono text-[11px] text-slate-400">
          {tab === "dnd" ? filename : "dndc_batch_list.txt"} · {lineCount} lines
        </span>
      </div>
      <pre className="flex-1 overflow-auto bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-100 selection:bg-emerald-500/30">
        {content}
      </pre>
    </div>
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
