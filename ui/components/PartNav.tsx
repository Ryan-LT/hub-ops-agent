import type { CSSProperties } from "react";
import { type Lang, pick, type Two } from "@/lib/copy";

/** The numbered parts at the top of a page. */
export default function PartNav({ label, tabs, at, lang, onPick }: { label: string; tabs: Two[]; at: number; lang: Lang; onPick: (i: number) => void }) {
  return (
    <nav aria-label={label} style={{ "--parts": tabs.length } as CSSProperties} className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(var(--parts),minmax(0,1fr))]">
      {tabs.map((tab, i) => (
        <button key={tab[0]} type="button" aria-current={i === at ? "true" : undefined} onClick={() => onPick(i)}
          className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-left font-semibold transition-colors ${i === at ? "bg-ink text-white" : "bg-panel hover:bg-line/60"}`}>
          <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[13px] ${i === at ? "bg-white text-ink" : "bg-ink/[0.07]"}`}>{i + 1}</span>{pick(lang, tab)}
        </button>
      ))}
    </nav>
  );
}
