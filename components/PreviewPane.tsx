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
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
        <div className="flex gap-1">
          <TabButton active={tab === "dnd"} onClick={() => setTab("dnd")}>
            .dnd preview
          </TabButton>
          <TabButton active={tab === "batch"} onClick={() => setTab("batch")}>
            batch-list
          </TabButton>
        </div>
        <span className="truncate pl-2 font-mono text-xs text-slate-400">
          {tab === "dnd" ? filename : "dndc_batch_list.txt"} · {lineCount} lines
        </span>
      </div>
      <pre className="flex-1 overflow-auto bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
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
