"use client";

import { AnimatePresence, motion } from "motion/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { beatWho, describe, type Lang, message, pick, ui } from "@/lib/copy";
import { GUESSES, NEEDS } from "@/lib/problem";
import { toRequest } from "@/lib/request";
import { isBad, type Run } from "@/lib/run";
import { GUIDE, needOf, type Sample, SAMPLES, sampleOf } from "@/lib/samples";
import type { Turn } from "@/lib/useAgent";
import Answer from "./Answer";
import { WHO } from "./App";

interface Props {
  turns: Turn[];
  lang: Lang;
  live: boolean;
  offline: boolean;
  shown?: number;
  met: number[]; // the needs already answered, by their place in NEEDS
  guess: number | null; // what the room said in tab 1
  drafting: number | null; // the turn whose request is open
  onDraft: (id: number) => void;
  onNext: (sample?: Sample) => void; // no sample: the demo is over
  onAsk: (q: string, sample?: Sample) => void;
  onStop: () => void;
  onReset: () => void;
  onShow: (id: number) => void;
  onReplay: (turn: Turn) => void;
  onNumber: (id: number, call: number) => void;
}

export default function Chat({ turns, lang, live, offline, shown, met, guess, drafting, onDraft, onNext, onAsk, onStop, onReset, onShow, onReplay, onNumber }: Props) {
  const t = ui(lang);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false); // the sample questions, once a chat has started
  const end = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const latest = turns[turns.length - 1];
  useEffect(() => { if (turns.length) end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns.length, latest?.live, latest?.run.result]);
  useEffect(() => { // Escape or a click elsewhere closes the samples
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !dock.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", close);
    addEventListener("pointerdown", close);
    return () => { removeEventListener("keydown", close); removeEventListener("pointerdown", close); };
  }, [open]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (live || !text.trim()) return;
    setOpen(false);
    onAsk(text);
    setText("");
  };
  const on = needOf(turns.find((x) => x.id === shown)?.run.question);
  const next = GUIDE.find((_, i) => !met.includes(i) && !(live && i === on));
  const samples = <Samples lang={lang} disabled={live} onPick={(s) => { setOpen(false); onAsk(s.q[lang], s); }} />;

  return (
    <aside className="flex min-h-0 flex-col border-r border-line bg-panel">
      <Needs lang={lang} on={on} met={met} />
      <div className="relative min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <AnimatePresence initial={false} mode="popLayout">
          {!turns.length && <motion.div key="samples" initial={{ opacity: 0 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.2 }}>{samples}</motion.div>}
        </AnimatePresence>
        <ol aria-live="polite" className="space-y-7">
          {turns.map((turn) => {
            const { run } = turn;
            const beat = run.beats[run.beats.length - 1];
            return (
              <li key={turn.id} className="space-y-3.5">
                <motion.p initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 30, delay: 0.1 }} className="ml-auto w-fit max-w-[88%] rounded-[1.15rem] bg-[#e9e9eb] px-4 py-2">{run.question}</motion.p>
                {run.result ? (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <Answer run={run} lang={lang} onNumber={(call) => onNumber(turn.id, call)} />
                    <Ask run={run} lang={lang} guess={guess} open={drafting === turn.id} onDraft={() => onDraft(turn.id)} />
                    <Actions turn={turn} lang={lang} shown={shown === turn.id} onShow={() => onShow(turn.id)} onReplay={() => onReplay(turn)} />
                  </motion.div>
                ) : beat?.kind === "error" ? (
                  <p className="rounded-xl bg-stop-wash px-4 py-3" role="alert">{message(beat.message!, lang)}</p>
                ) : turn.live && beat ? (
                  <p aria-hidden className="flex items-baseline gap-2.5 text-soft">{/* the stage already reads each step out */}
                    <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.3, repeat: Infinity }} className={`size-2 shrink-0 -translate-y-px rounded-full ${isBad(beat) ? "bg-stop" : WHO[beatWho(beat)]}`} />{describe(beat, lang).title}
                  </p>
                ) : !turn.live ? <p className="text-soft">{t("stopped")}</p> : null}
              </li>
            );
          })}
        </ol>
        <div ref={end} />
      </div>

      <div ref={dock} className="relative p-4 pt-2">
        <AnimatePresence>
          {open && turns.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.16 }}
              className="absolute inset-x-3 bottom-full z-30 max-h-[70vh] overflow-y-auto rounded-2xl bg-panel p-4 shadow-[0_8px_40px_rgba(0,0,0,0.22)]">{samples}</motion.div>
          )}
        </AnimatePresence>
        {turns.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-2 flex justify-between px-1 text-[13px] font-medium text-model">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="rounded py-1 hover:underline">{t("samples")}</button>
            <button type="button" onClick={() => { setOpen(false); onReset(); }} className="rounded py-1 hover:underline">{t("newChat")}</button>
          </motion.div>
        )}
        {offline && <p role="status" className="mb-2 rounded-xl bg-tight-wash px-3 py-2 text-[13px] leading-snug text-tight">{t("offline")}</p>}
        {/* always here, so the presenter finds the next move in one place; aria-disabled keeps the keyboard on it while an answer runs */}
        <button type="button" aria-disabled={live} onClick={() => { if (live) return; setOpen(false); onNext(next && sampleOf(next.id)); }} className="mb-2 w-full rounded-lg bg-ink px-4 py-2 font-medium text-white not-aria-disabled:hover:bg-ink/85 aria-disabled:cursor-default aria-disabled:opacity-40 tall:mb-3">{next ? next.next[lang] : t("worth")}</button>
        <form onSubmit={submit} className="flex items-center rounded-full border border-line bg-panel py-1 pr-1 pl-4 focus-within:border-model focus-within:ring-3 focus-within:ring-model/20">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={t("placeholder")} aria-label={t("placeholder")} className="min-w-0 flex-1 bg-transparent py-1 outline-none placeholder:text-soft" />
          {live ? (
            <button type="button" onClick={onStop} aria-label={t("stop")} title={t("stop")} className="grid size-9 shrink-0 place-items-center rounded-full bg-ink"><span className="size-3 rounded-[2px] bg-white" /></button>
          ) : (
            <button type="submit" disabled={!text.trim()} aria-label={t("send")} title={t("send")} className="grid size-9 shrink-0 place-items-center rounded-full bg-model text-white disabled:bg-line"><Icon d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></button>
          )}
        </form>
        <p className="mt-2 text-center text-xs text-soft">{t("today")}</p>
      </div>
    </aside>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/** What tab 1 said is needed, ticked off as the demo answers it. */
function Needs({ lang, on, met }: { lang: Lang; on: number; met: number[] }) {
  const t = ui(lang);
  return (
    <section aria-labelledby="asked" className="shrink-0 border-b border-line px-4 py-2 tall:py-4">
      <div className="flex items-baseline justify-between px-1 pb-1 tall:pb-2"><h2 id="asked" className="text-[15px] font-semibold tall:text-[17px]">{t("asked")}</h2><span className="text-[13px] text-soft tabular-nums">{met.length}/{NEEDS.length} {t("shownOf")}</span></div>
      <ol className="grid gap-0.5">
        {NEEDS.map((n, i) => {
          const done = met.includes(i);
          return (
            <li key={n.icon} aria-current={i === on ? "step" : undefined} className={`flex items-center gap-3 rounded-[10px] px-3 py-1 leading-tight tall:py-2 ${i === on ? "bg-ink text-white [-webkit-text-stroke:0.45px]" : ""}`}>
              <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[13px] ${done ? "bg-code text-white" : i === on ? "bg-white text-ink [-webkit-text-stroke:0]" : "bg-ink/10"}`}>{done ? <><Icon d="M5 12.5l4.500 4.500L19 7.500" /><span className="sr-only">{t("shownOf")}:</span></> : i + 1}</span>{pick(lang, n.short ?? n.ask).replace(/\.$/, "")}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Under an answer that finds a hub short tomorrow: what the room guessed, and the request to send. */
function Ask({ run, lang, guess, open, onDraft }: { run: Run; lang: Lang; guess: number | null; open: boolean; onDraft: () => void }) {
  const t = ui(lang), r = toRequest(run);
  if (!r) return null;
  return (
    <div className="mt-4 rounded-xl bg-wash px-4 py-3">
      {guess !== null && <p className="mb-2.5">{t("youSaid")} <strong className="font-semibold">{pick(lang, GUESSES[guess]).toLowerCase()}</strong>. {t("filesSay")} <strong className="font-semibold text-stop">{pick(lang, [`${r.short} short`, `thiếu ${r.short}`])}</strong>.</p>}
      <button type="button" onClick={() => !open && onDraft()} aria-disabled={open} className="w-full rounded-lg bg-model px-4 py-2 font-medium text-white not-aria-disabled:hover:bg-model/85 aria-disabled:cursor-default aria-disabled:opacity-50">{pick(lang, [`Draft the request for ${r.short} shippers`, `Soạn yêu cầu xin ${r.short} shipper`])}</button>
    </div>
  );
}

function Samples({ lang, disabled, onPick }: { lang: Lang; disabled: boolean; onPick: (s: Sample) => void }) {
  return (
    <div className="space-y-5">
      {SAMPLES.map((g) => (
        <section key={g.title.en}>
          <h2 className="mb-1.5 px-1 text-[13px] font-semibold tracking-normal text-soft">{g.title[lang]}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-xl bg-wash">
            {g.samples.map((s) => (
              <li key={s.id}>
                <button type="button" disabled={disabled} onClick={() => onPick(s)} title={s.shows[lang]} className="w-full px-4 py-2.5 text-left leading-snug transition-colors enabled:hover:bg-ink/5 enabled:active:bg-ink/10 disabled:cursor-default disabled:opacity-45">{s.q[lang]}</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const PLAY = "M8 5.5v13l10.5-6.5z";
const UP = "M7 11v9H4v-9zM7 11l4-7c1.4 0 2.3 1 2 2.500L12.500 10H18c1.300 0 2.200 1.200 1.900 2.400l-1.500 6c-.2.900-1 1.600-1.900 1.600H7";
const DOWN = "M17 13V4h3v9zM17 13l-4 7c-1.400 0-2.300-1-2-2.500l.5-3.500H6c-1.300 0-2.200-1.200-1.900-2.400l1.500-6C5.800 4.700 6.600 4 7.500 4H17";

function Actions({ turn, lang, shown, onShow, onReplay }: { turn: Turn; lang: Lang; shown: boolean; onShow: () => void; onReplay: () => void }) {
  const t = ui(lang);
  const [mark, setMark] = useState<"right" | "wrong" | "failed" | null>(null);
  const r = turn.run.result!;
  const send = async (verdict: "right" | "wrong") => {
    const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trace_id: r.trace_id, verdict }) }).catch(() => null);
    setMark(res?.ok ? verdict : "failed");
  };
  const button = "flex h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-medium text-soft hover:bg-ink/5 hover:text-ink aria-pressed:bg-ink/10 aria-pressed:text-ink";
  return (
    <div className="mt-3 -ml-2.5">
      <div className="flex flex-wrap items-center">
        <button type="button" onClick={onReplay} className={button}><Icon d={PLAY} />{t("replay")}</button>
        {!turn.recorded && ([["right", UP], ["wrong", DOWN]] as const).map(([v, d]) => ( // a recorded run has no trace on this machine
          <button key={v} type="button" onClick={() => send(v)} aria-pressed={mark === v} aria-label={t(v)} title={t(v)} className={button}><Icon d={d} /></button>
        ))}
        {!shown && <button type="button" onClick={onShow} className={button}>{t("steps")}</button>}
        {turn.recorded && <span className="px-2.5 text-[13px] text-soft">{t("recorded")}</span>}
      </div>
      {mark && <p role="status" className="px-2.5 pt-1 text-[13px] text-soft">{t(mark === "failed" ? "notMarked" : "marked")}</p>}
    </div>
  );
}
