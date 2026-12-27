"use client";

import { motion } from "motion/react";
import { createContext, type ReactNode, useContext } from "react";
import { type Lang, pick, type Two } from "@/lib/copy";
import { type Deck, isDeck, move, STEPS, type Talk } from "@/lib/talk";
import PartNav from "./PartNav";
import Stack from "./Stack";

export const PANEL = "rounded-2xl bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.07)]";
export const CARD = `${PANEL} min-w-0 p-6 px-7 tall:p-8 tall:px-9`; // p-*, not py-*: only then does a py-* added to a card win

/** Where a deck is. `notes`: this is the presenter's copy, which shows the whole slide. */
export interface Place { at: number; step: number; last: boolean; notes: boolean; onNext: () => void; onPick: (i: number) => void }
export const placeOf = (deck: Deck, talk: Talk, change: (to: (talk: Talk) => Partial<Talk>) => void, notes = false): Place => {
  const { at, steps } = talk.decks[deck];
  return {
    at, step: steps[at], last: steps[at] === STEPS[deck][at] - 1, notes,
    onNext: () => change((t) => (isDeck(t.mode) ? move(t, 1) : t)),
    onPick: (i) => change((t) => ({ decks: { ...t.decks, [deck]: { ...t.decks[deck], at: i } } })),
  };
};

const Shown = createContext({ step: 0, notes: false });
/** The look of the part that comes with click `n`. It keeps its space before it is shown, so nothing on the slide moves. `ring`: it can carry an outline in the notes. */
export function useShow() {
  const { step, notes } = useContext(Shown);
  return (n: number, ring = true) => {
    if (!notes) return `transition-[opacity,translate,visibility] duration-300 ease-out motion-reduce:transition-none ${n <= step ? "" : "invisible translate-y-2 opacity-0"}`;
    return n <= step ? "" : n > step + 1 ? "later opacity-35 [&_.later]:opacity-100" : ring ? "rounded-2xl outline-3 outline-offset-3 outline-model" : "";
  };
}
/** Words for the presenter to say. The room never sees them. */
export function Aside({ className = "", children }: { className?: string; children: ReactNode }) {
  return useContext(Shown).notes && <p className={`text-tight ${className}`}>{children}</p>;
}

/** A slide of the story: numbered parts, a headline, the content, and one button that always sits in the same place. */
export default function Frame({ label, parts, place: { at, step, last, notes, onNext, onPick }, lang, next, main, children }: {
  label: Two; parts: { tab: Two; title: Two; intro: Two; note?: Two }[]; place: Place; lang: Lang; next: Two; main?: boolean; children: ReactNode;
}) {
  const { note } = parts[at];
  return (
    <Shown value={{ step, notes }}>
      <div className="mx-auto flex min-h-0 w-full max-w-[86rem] flex-1 flex-col px-4 pt-4 lg:overflow-y-auto lg:px-6">{/* every part fills the same frame, so the button stays put */}
        <PartNav label={pick(lang, label)} tabs={parts.map((p) => p.tab)} at={at} lang={lang} onPick={onPick} />
        <header className="shrink-0 px-2 pt-5 pb-4 text-center tall:pt-8 tall:pb-7">
          <Stack at={at} items={parts.map((p) => (
            <>
              <h2 className="text-[1.75rem] leading-tight font-semibold text-balance lg:text-[2.1rem] tall:text-[2.4rem]">{pick(lang, p.title)}</h2>
              <Aside className="mx-auto mt-1.5 max-w-[100ch] text-balance lg:text-[17px]">{pick(lang, p.intro)}</Aside>
            </>
          ))} />
        </header>
        <motion.div key={at} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="flex shrink-0 grow flex-col lg:max-h-[46rem] tall:text-[17px] tall:leading-normal">{children}</motion.div>
        <footer className="sticky bottom-0 z-10 mt-auto flex shrink-0 flex-wrap items-center justify-between gap-x-8 gap-y-3 bg-linear-to-t from-floor from-[length:calc(100%-1rem)] to-transparent px-2 pt-4 pb-5 lg:h-20 lg:flex-nowrap">
          <p className={`max-w-[105ch] text-[13px] text-soft ${last || notes ? "" : "invisible"}`}>{note && pick(lang, note)}</p>
          <button type="button" onClick={onNext} className={`ml-auto min-w-64 shrink-0 rounded-lg px-5 py-2 font-medium text-white ${main && last ? "bg-model hover:bg-model/85" : "bg-ink hover:bg-ink/85"}`}>{pick(lang, last ? next : ["Next", "Tiếp"])}</button>
        </footer>
      </div>
    </Shown>
  );
}

/** "Next: The problem" */
export const nextUp = (tab: Two): Two => [`Next: ${tab[0]}`, `Tiếp: ${tab[1]}`];

/** A number that is my estimate, not data. Once the room has given its own, the dashes go. */
export const Est = ({ on = true, children }: { on?: boolean; children: ReactNode }) => (
  <span className={`inline-block rounded-lg border bg-wash px-2.5 whitespace-nowrap tabular-nums ${on ? "border-dashed border-soft" : "border-line"}`}>{children}</span>
);
