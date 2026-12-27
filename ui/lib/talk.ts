import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "./copy.ts";
import { type Deal, MINE } from "./value.ts";

export type Mode = "problem" | "overview" | "value" | "how" | "architecture" | "golden" | "data";

/** How many clicks each slide takes to fill. The numbers given to useShow() in the slides run from 0 to one less than these. */
export const STEPS = { problem: [5, 4, 5, 3, 4, 4], value: [5, 5, 4, 7] };
export type Deck = keyof typeof STEPS;
export const isDeck = (mode: Mode): mode is Deck => mode in STEPS;

/** Everything two windows must agree on: the page the room sees and the notes only the presenter sees. */
export interface Talk { mode: Mode; lang: Lang; guess: number | null; deal: Deal; decks: Record<Deck, { at: number; steps: number[] }> }
const fresh = (deck: Deck) => ({ at: 0, steps: STEPS[deck].map(() => 0) });
export const START: Talk = { mode: "problem", lang: "en", guess: null, deal: MINE, decks: { problem: fresh("problem"), value: fresh("value") } };

const AFTER: Record<Deck, Mode> = { problem: "overview", value: "how" }, BEFORE: Partial<Record<Deck, Mode>> = { value: "overview" };
/** One click on: the next card, or the next slide once this one is full. One click back is the same, the other way. A slide someone returns to is as they left it. */
export function move(talk: Talk, by: 1 | -1): Talk {
  const { mode, decks } = talk;
  if (!isDeck(mode)) return talk;
  const { at, steps } = decks[mode], step = steps[at] + by;
  const deck = (to: Partial<Talk["decks"][Deck]>): Talk => ({ ...talk, decks: { ...decks, [mode]: { at, steps, ...to } } });
  if (step >= 0 && step < STEPS[mode][at]) return deck({ steps: steps.with(at, step) });
  if (STEPS[mode][at + by]) return deck({ at: at + by });
  return { ...talk, mode: (by > 0 ? AFTER : BEFORE)[mode] ?? mode };
}

/** The talk, the same in every window of this browser. A notes window takes over where the page is, and a page that is reloaded takes over where the notes are. */
export function useTalk(notes = false) {
  const [talk, setTalk] = useState(START);
  const now = useRef(START), line = useRef<BroadcastChannel>(null);
  useEffect(() => {
    const channel = (line.current = new BroadcastChannel("hub-ops-talk"));
    channel.onmessage = ({ data }: MessageEvent<Talk | { hello: boolean }>) => {
      if ("hello" in data) { if (data.hello !== notes) channel.postMessage(now.current); }
      else setTalk((now.current = data));
    };
    channel.postMessage({ hello: notes });
    return () => channel.close();
  }, [notes]);
  const change = useCallback((to: (talk: Talk) => Partial<Talk>) => {
    setTalk((now.current = { ...now.current, ...to(now.current) }));
    line.current?.postMessage(now.current);
  }, []);
  return [talk, change] as const;
}

/** The keys of a presentation, and of a clicker. */
export function useKeys(on: boolean, onMove: (by: 1 | -1) => void) {
  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea, select, dialog")) return;
      const by = ["ArrowRight", "PageDown"].includes(e.key) ? 1 : ["ArrowLeft", "PageUp"].includes(e.key) ? -1 : 0;
      if (by) { e.preventDefault(); onMove(by); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}
