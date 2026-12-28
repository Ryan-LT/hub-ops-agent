import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "./copy.ts";
import { type Deal, MINE } from "./value.ts";

export type Mode = "problem" | "overview" | "value" | "how" | "architecture" | "golden" | "data";

/** How many clicks each slide takes to fill. The numbers given to useShow() in the slides run from 0 to one less than these. */
export const STEPS = { problem: [4, 4, 5, 3, 4, 4], value: [5, 5, 4, 7] };
export type Deck = keyof typeof STEPS;
export const isDeck = (mode: Mode): mode is Deck => mode in STEPS;
/** The slides on a dark ground: how much goes wrong, the questions to the room, what it costs. */
const DARK: Record<Deck, number[]> = { problem: [1, 5], value: [0] };
export const toneOf = ({ mode, decks }: Talk) => (!isDeck(mode) ? undefined : DARK[mode].includes(decks[mode].at) ? "dark" : "light");

/** Everything two windows must agree on: the page the room sees and the notes only the presenter sees. */
export interface Talk { mode: Mode; lang: Lang; guess: number | null; deal: Deal; decks: Record<Deck, { at: number; step: number }> }
export const START: Talk = { mode: "problem", lang: "en", guess: null, deal: MINE, decks: { problem: { at: 0, step: 0 }, value: { at: 0, step: 0 } } };
/** Opens a page from the menu. A deck starts at its first card, however far it was before. */
export const open = (talk: Talk, mode: Mode): Talk => ({ ...talk, mode, decks: isDeck(mode) ? { ...talk.decks, [mode]: START.decks[mode] } : talk.decks });

const AFTER: Record<Deck, Mode> = { problem: "overview", value: "how" }, BEFORE: Partial<Record<Deck, Mode>> = { value: "overview" };
/** One click on: the next card, or the next slide once this one is full. One click back takes away what the last click showed. So a slide is empty when the talk moves on to it, even the second time, and full when it steps back into it. */
export function move(talk: Talk, by: 1 | -1): Talk {
  const { mode, decks } = talk;
  if (!isDeck(mode)) return talk;
  const { at } = decks[mode], step = decks[mode].step + by, slide = at + by;
  const to = (at: number, step: number): Talk => ({ ...talk, decks: { ...decks, [mode]: { at, step } } });
  if (step >= 0 && step < STEPS[mode][at]) return to(at, step);
  if (STEPS[mode][slide]) return to(slide, by > 0 ? 0 : STEPS[mode][slide] - 1);
  return { ...talk, mode: (by > 0 ? AFTER : BEFORE)[mode] ?? mode };
}

/** The talk, the same in every window of this browser. A notes window that opens takes over where the page is. A page that is loaded, or loaded again, starts the talk over in all of them. */
export function useTalk(notes = false) {
  const [talk, setTalk] = useState(START);
  const now = useRef(START), line = useRef<BroadcastChannel>(null);
  useEffect(() => {
    const channel = (line.current = new BroadcastChannel("hub-ops-deck"));
    channel.onmessage = ({ data }: MessageEvent<Talk | "where">) => {
      if (data !== "where") setTalk((now.current = data));
      else if (!notes) channel.postMessage(now.current);
    };
    channel.postMessage(notes ? "where" : START);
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
      if (by) { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); onMove(by); } // no focus ring left on the last thing that was clicked
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}
