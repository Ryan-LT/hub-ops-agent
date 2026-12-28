"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { createContext, type CSSProperties, type ReactNode, useContext, useLayoutEffect, useState } from "react";
import { type Lang, pick, type Two } from "@/lib/copy";
import { type Deck, isDeck, move, STEPS, type Talk } from "@/lib/talk";

export const PANEL = "rounded-2xl bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.07)]";
export const CARD = `${PANEL} min-w-0 p-6 px-7 tall:p-8 tall:px-9`; // p-*, not py-*: only then does a py-* added to a card win

/** Where a deck is. `notes`: this is the presenter's copy, which shows the whole slide. */
export interface Place { at: number; step: number; steps: number; last: boolean; notes: boolean; onNext: () => void; onPick: (i: number) => void }
export const placeOf = (deck: Deck, talk: Talk, change: (to: (talk: Talk) => Partial<Talk>) => void, notes = false): Place => {
  const { at, step } = talk.decks[deck];
  return {
    at, step, steps: STEPS[deck][at], last: step === STEPS[deck][at] - 1, notes,
    onNext: () => change((t) => (isDeck(t.mode) ? move(t, 1) : t)),
    onPick: (i) => change((t) => ({ decks: { ...t.decks, [deck]: { at: i, step: 0 } } })),
  };
};

const Shown = createContext({ step: 0, notes: false });
/** The look of the part that comes with click `n`. It keeps its space before it is shown, so nothing on the slide moves; what is inside with a `go-…` class (see globals.css) starts to move when it is. `ring`: it can carry an outline in the notes. */
export function useShow() {
  const { step, notes } = useContext(Shown);
  return (n: number, ring = true) => {
    if (!notes) return n <= step ? "" : "off invisible";
    return n <= step ? "" : n > step + 1 ? "later opacity-35 [&_.later]:opacity-100" : ring ? "rounded-md outline-3 outline-offset-6 outline-model" : "";
  };
}
/** How long a moving part waits, in milliseconds, so that one follows the other. */
export const after = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
/** A text whose first number counts up when click `n` comes. It takes the room of the finished text from the start. */
export function Roll({ n = 0, wait = 0, time = 900, even, children: text }: { n?: number; wait?: number; time?: number; even?: boolean; children: string }) { // `even`: one step after the other, not slower at the end
  const { step, notes } = useContext(Shown);
  const still = useReducedMotion() || notes, on = n <= step;
  const [part, setPart] = useState(1);
  useLayoutEffect(() => {
    if (still || !on) return;
    setPart(0);
    const run = animate(0, 1, { delay: wait / 1000, duration: time / 1000, ease: even ? "linear" : [0.2, 0.7, 0.2, 1], onUpdate: setPart });
    return () => { run.stop(); setPart(1); };
  }, [still, on, wait, time, even]);
  if (part === 1) return <span className="inline-grid">{text}</span>;
  return (
    <span className="inline-grid *:[grid-area:1/1]">
      <span className="opacity-0">{text}</span>
      <span aria-hidden>{text.replace(/\d[\d,]*(\.\d+)?/, (x, d?: string) => (Number(x.replaceAll(",", "")) * part).toLocaleString("en", { minimumFractionDigits: d ? d.length - 1 : 0, maximumFractionDigits: d ? d.length - 1 : 0 }))}</span>
    </span>
  );
}
/** A slide of the story: a headline (or none, when the content has its own), the content, and under them the way through the deck, always in the same place. */
export default function Frame({ label, parts, place: { at, step, steps, last, notes, onNext, onPick }, lang, next, main, children }: {
  label: Two; parts: { tab: Two; title?: Two; note?: Two }[]; place: Place; lang: Lang; next: Two; main?: boolean; children: ReactNode;
}) {
  const { title, note } = parts[at];
  return (
    <Shown value={{ step, notes }}>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="stage min-h-0 flex-1">
          <motion.div key={at} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className={`flex h-full flex-col px-5 lg:px-18 ${notes ? "" : "live"}`}>
            {title && <h2 className="disp go-rise shrink-0 pt-8 pb-6 fs-30 lg:fs-32">{pick(lang, title)}</h2>}
            <div className={`flex min-h-0 grow flex-col ${title ? "" : "pt-10"}`}>{children}</div>
            <p className={`min-h-[1.5em] shrink-0 pt-4 pb-2 fs-11 text-soft ${last || notes ? "" : "invisible"}`}>{note && pick(lang, note)}</p>
          </motion.div>
        </div>
        <footer className="sticky bottom-0 z-10 flex shrink-0 items-center gap-6 bg-floor px-5 pt-2 pb-4 transition-colors duration-300 lg:gap-10 lg:px-[4.5vw] lg:pb-5">
          <nav aria-label={pick(lang, label)} className="flex grow gap-1.5">
            {parts.map((p, i) => ( // how far the talk is, filled click by click
              <button key={p.tab[0]} type="button" aria-current={i === at ? "true" : undefined} onClick={() => onPick(i)} className="group min-w-0 flex-1 py-2 text-left text-[13px] text-soft aria-[current]:font-semibold aria-[current]:text-ink">
                <span aria-hidden className="block h-[3px] overflow-hidden rounded-full bg-line"><span className="block h-full origin-left bg-ink transition-transform duration-500 ease-out" style={{ transform: `scaleX(${i < at ? 1 : i === at ? (step + 1) / steps : 0})` }} /></span>
                <span className="mt-1.5 hidden truncate group-hover:text-ink lg:block">{pick(lang, p.tab)}</span>
              </button>
            ))}
          </nav>
          <button type="button" onClick={onNext} className={`group flex w-56 shrink-0 items-center justify-between gap-3 rounded-lg px-4 py-2.5 text-left text-[14px] font-semibold whitespace-nowrap sm:w-82 ${main && last ? "bg-model text-panel" : "bg-ink text-floor"} hover:opacity-90`}>
            {pick(lang, last ? next : ["Next", "Tiếp"])}<svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </button>
        </footer>
      </div>
    </Shown>
  );
}

/** "Next: The problem" */
export const nextUp = (tab: Two): Two => [`Next: ${tab[0]}`, `Tiếp: ${tab[1]}`];

/** A number that is my estimate, not data. Once the room has given its own, the dashes go. */
export const Est = ({ on = true, children }: { on?: boolean; children: ReactNode }) => (
  <span className={`inline-block rounded-[0.35em] border bg-wash px-[0.5em] whitespace-nowrap tabular-nums ${on ? "border-dashed border-soft" : "border-line"}`}>{children}</span>
);
