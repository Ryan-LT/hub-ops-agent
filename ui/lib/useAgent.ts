"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "./copy.ts";
import { type Ev, hold, newRun, parseEvents, reduce, type Run } from "./run.ts";

export interface Turn { id: number; run: Run; recorded: boolean; live: boolean; topic: boolean } // topic: it starts a new one
export interface Settings { model: string; playbooks: boolean }

/** Waits, or returns at once when Stop is pressed or was pressed before. */
const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((done) => {
  if (signal?.aborted) return done();
  const timer = setTimeout(done, ms);
  signal?.addEventListener("abort", () => { clearTimeout(timer); done(); }, { once: true });
});

/** The earlier answers the AI gets with a follow-up question: at most three, and none from before the topic began. */
export const context = (turns: Pick<Turn, "run" | "recorded" | "topic">[]) =>
  turns.slice(Math.max(0, turns.findLastIndex((t) => t.topic))).filter((t) => t.run.result && !t.recorded).slice(-3).map((t) => t.run.result!.trace_id);

export const LOST = "The web page lost its server. Start it again with: npm run dev";
/** Events as they arrive from the live agent. */
export async function* fromAgent(body: object, signal: AbortSignal): AsyncGenerator<Ev> {
  const res = await fetch("/api/ask", { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => { throw new Error(LOST); });
  if (!res.ok || !res.body) throw new Error(await res.text());
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "", last = "";
  for (;;) {
    const { value, done } = await reader.read().catch(() => { throw new Error(LOST); });
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop()!;
    for (const line of lines) if (line) {
      const e: Ev = JSON.parse(line);
      last = e.kind;
      yield e;
    }
  }
  if (last !== "done" && last !== "error") throw new Error("The answer was cut off before the end. Ask again.");
}

/** A recorded run, with the model's thinking pauses kept but shortened. */
async function* fromRecording(id: string, lang: Lang, signal: AbortSignal): AsyncGenerator<Ev> {
  const res = await fetch(`/runs/${id}.${lang}.jsonl`, { signal });
  if (!res.ok) throw new Error(`No recorded run for ${id}`);
  let t = 0;
  for (const e of parseEvents(await res.text())) {
    await sleep(Math.min(1000 * (e.t - t), 900), signal);
    if (signal.aborted) return;
    t = e.t;
    yield e;
  }
}

export function useAgent() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [models, setModels] = useState<string[] | null | undefined>(undefined); // undefined: not known yet
  const stopper = useRef<AbortController | null>(null);

  const checkModels = useCallback(async () => {
    const r = await fetch("/api/ask").then((x) => x.json()).catch(() => ({ models: null }));
    setModels(r.models);
    return r.models as string[] | null;
  }, []);
  useEffect(() => {
    checkModels();
    fetch("/api/ask?warm").catch(() => {}); // gets the model into memory now: done at the first question, it takes seconds and makes the page stutter
    return () => stopper.current?.abort();
  }, [checkModels]);

  const ask = useCallback(async (question: string, settings: Settings, sample?: { id: string; lang: Lang }) => {
    if (stopper.current) return; // one question at a time, also on a double click
    const stop = new AbortController();
    stopper.current = stop;
    const current = () => stopper.current === stop; // false once a new chat has begun: turn ids start again there
    let id = 0;
    let history: string[] = [];
    setTurns((all) => {
      id = all.length;
      history = sample ? [] : context(all); // with an earlier answer in front of it the AI can answer the same question differently
      return [...all, { id, run: newRun(question), recorded: false, live: true, topic: !!sample }];
    });
    const recorded = !(await checkModels())?.includes(settings.model) && !!sample; // the question is on screen before this answer comes back
    if (!current()) return;
    const update = (change: (t: Turn) => Turn) => { if (current()) setTurns((all) => all.map((t) => (t.id === id ? change(t) : t))); };

    if (recorded) update((t) => ({ ...t, recorded }));

    // Events go through a queue: the agent can be faster than a person can follow, so each step is held on screen.
    const queue: Ev[] = [];
    let open = true;
    const reading = (async () => {
      try {
        const events = recorded
          ? fromRecording(sample.id, sample.lang, stop.signal)
          : fromAgent({ question, history, ...settings }, stop.signal);
        for await (const e of events) {
          queue.push(e);
        }
      } catch (e) {
        if (!stop.signal.aborted) queue.push({ kind: "error", t: 0, message: e instanceof Error ? e.message : String(e) });
      }
      open = false;
    })();
    while ((open || queue.length) && !stop.signal.aborted) {
      const batch = queue.splice(0, 1);
      if (!batch.length) {
        await sleep(25);
        continue;
      }
      while (batch[0].kind === "token" && queue[0]?.kind === "token" && batch.length < 1 + queue.length / 12) batch.push(queue.shift()!);
      update((t) => ({ ...t, run: batch.reduce(reduce, t.run) }));
      await (batch[0].kind === "token" ? sleep(16) : sleep(hold(batch[0]), stop.signal));
    }
    await reading;
    update((t) => ({ ...t, live: false, run: { ...t.run, beats: t.run.beats.filter((b) => !b.running) } })); // a stopped run ends on its last finished step
    if (current()) stopper.current = null;
  }, [checkModels]);

  const stop = useCallback(() => stopper.current?.abort(), []);
  const reset = useCallback(() => {
    stopper.current?.abort();
    stopper.current = null;
    setTurns([]);
  }, []);
  return { turns, ask, stop, reset, models };
}
