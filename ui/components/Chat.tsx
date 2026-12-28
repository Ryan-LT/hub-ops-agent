"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { describe, type Lang, message, pick, ui } from "@/lib/copy";
import { GUESSES, NEEDS } from "@/lib/problem";
import { toRequest } from "@/lib/request";
import type { Run } from "@/lib/run";
import { GUIDE, needOf, type Sample, SAMPLES, sampleOf } from "@/lib/samples";
import type { Turn } from "@/lib/useAgent";
import Answer from "./Answer";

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
  onAsk: (q: string, sample?: Sample) => void;
  onStop: () => void;
  onReset: () => void;
  onShow: (id: number) => void;
  onReplay: (turn: Turn) => void;
  onNumber: (id: number, call: number) => void;
}

export default function Chat({ turns, lang, live, offline, shown, met, guess, drafting, onDraft, onAsk, onStop, onReset, onShow, onReplay, onNumber }: Props) {
  const t = ui(lang);
  const [text, setText] = useState("");
  const [open, setOpen] = useState<"needs" | "samples" | null>(null); // what a small button has opened
  const end = useRef<HTMLDivElement>(null);
  const latest = turns[turns.length - 1];
  useEffect(() => { // an answer longer than the chat is read from its question on
    if (!end.current || !turns.length) return;
    const box = end.current.parentElement!, turn = box.querySelector("ol > :last-child")!;
    const long = turn.clientHeight > box.clientHeight;
    const top = long ? box.scrollTop + turn.getBoundingClientRect().top - box.getBoundingClientRect().top - 16 : box.scrollHeight;
    if (box.scrollHeight > box.clientHeight) box.scrollTo({ top, behavior: "smooth" }); // only the chat: scrollIntoView moves the page around it too
    else end.current.scrollIntoView({ behavior: "smooth", block: "nearest" }); // on a phone the page scrolls, not the chat
  }, [turns.length, latest?.live, !latest?.run.beats.length, latest?.run.result]); // the first step brings the line that says what it is doing
  useEffect(() => { // Escape or a click elsewhere closes it
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest("[data-opens]")) setOpen(null); };
    addEventListener("keydown", close);
    addEventListener("pointerdown", close);
    return () => { removeEventListener("keydown", close); removeEventListener("pointerdown", close); };
  }, [open]);
  const [sending, setSending] = useState(false); // a ready-made question is in the box, about to go
  const busy = live || sending;
  const submit = () => {
    if (busy || !text.trim()) return;
    setOpen(null);
    onAsk(text);
    setText("");
  };
  /** Writes the question in the box first, then sends it: whoever watches sees where the message comes from. */
  const send = (s: Sample) => {
    setOpen(null);
    setText(s.q[lang]);
    setSending(true);
    setTimeout(() => { setSending(false); setText(""); onAsk(s.q[lang], s); }, 700);
  };
  const on = needOf(turns.find((x) => x.id === shown)?.run.question);
  const left = GUIDE.filter((_, i) => !met.includes(i)); // the questions of the demo not asked yet: all of them to start with, then one at a time
  const ready = left.length ? left.slice(0, turns.length ? 1 : 3).map(sampleOf) : turns.length ? [] : SAMPLES[0].samples;
  const small = "grid size-9 shrink-0 place-items-center rounded-full text-soft hover:bg-ink/5 hover:text-ink aria-expanded:bg-ink/[0.07] aria-expanded:text-ink";
  const pop = { initial: { opacity: 0, scale: 0.97 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.97 }, transition: { duration: 0.15 } };

  return (
    <aside className="flex min-h-0 flex-col border-r border-line bg-panel">
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line pr-2 pl-4" data-opens>
        <span className="relative"><Face /><span aria-hidden className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-panel ${offline ? "bg-tight" : "bg-code"}`} /></span>
        <div className="min-w-0 grow leading-tight"><h2 className="truncate text-[15px] font-semibold">{t("chat")}</h2><p className="mt-0.5 truncate text-xs text-soft">{t(offline ? "replayed" : "local")}</p></div>
        <button type="button" onClick={() => setOpen(open === "needs" ? null : "needs")} aria-expanded={open === "needs"} className="shrink-0 rounded-full px-2.5 py-1 text-[13px] font-medium text-soft tabular-nums hover:bg-ink/5 hover:text-ink aria-expanded:bg-ink/[0.07] aria-expanded:text-ink">
          {t("needs")} <motion.span key={met.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className={`inline-block ${met.length ? "font-semibold text-code" : ""}`}>{met.length}/{NEEDS.length}</motion.span>
        </button>
        <button type="button" onClick={() => { setOpen(null); onReset(); }} disabled={!turns.length} aria-label={t("newChat")} title={t("newChat")} className={`${small} disabled:pointer-events-none disabled:opacity-35`}><Icon d="M12 5H6.500A2.500 2.500 0 0 0 4 7.500v10A2.500 2.500 0 0 0 6.500 20h10a2.500 2.500 0 0 0 2.500-2.500V12M18.500 3.500a1.700 1.700 0 0 1 2.400 2.400L12 14.500l-3.200.8.800-3.200z" /></button>
        <AnimatePresence>{open === "needs" && <motion.div {...pop} className="absolute inset-x-3 top-[calc(100%+0.375rem)] origin-top-right rounded-2xl border border-line bg-panel p-3 shadow-[0_8px_40px_rgb(16_32_58/0.2)]"><Needs lang={lang} on={on} met={met} /></motion.div>}</AnimatePresence>
      </header>
      <div className="relative min-h-0 flex-1 overflow-y-auto bg-[#f3f6fa] px-4 py-4 max-lg:min-h-96">
        <p className="mb-4 text-center text-xs text-soft">{t("today")}</p>
        {!turns.length && <div className="flex items-start gap-2"><Face /><p className={HEARD}>{t("hello")}</p></div>}
        <ol aria-live="polite" className="space-y-6">
          {turns.map((turn) => {
            const { run } = turn;
            const beat = run.beats[run.beats.length - 1];
            return (
              <li key={turn.id} className="scroll-mt-3 space-y-3">
                {turn.topic && turn.id > 0 && <p className="flex items-center gap-3 pb-2 text-xs text-soft before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line">{t("topic")}</p>}
                <motion.p initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.75, 0.2, 1] }} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md bg-ink px-4 py-2.5 text-white">{run.question}</motion.p>
                {run.result ? (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2">
                    <Face />
                    <div className="min-w-0 grow">
                      <div className={run.result.blocked ? `${HEARD} !border-stop/25 !bg-stop-wash` : HEARD}>
                        <Answer run={run} lang={lang} onNumber={(call) => onNumber(turn.id, call)} />
                        <Ask run={run} lang={lang} guess={guess} open={drafting === turn.id} onDraft={() => onDraft(turn.id)} />
                      </div>
                      <Actions turn={turn} lang={lang} shown={shown === turn.id} onShow={() => onShow(turn.id)} onReplay={() => onReplay(turn)} />
                    </div>
                  </motion.div>
                ) : beat?.kind === "error" ? (
                  <p className="rounded-2xl bg-stop-wash px-4 py-3" role="alert">{message(beat.message!, lang)}</p>
                ) : turn.live && beat ? (
                  <div aria-hidden className="flex items-start gap-2">{/* what it is doing now; the stage shows the steps and reads them out */}
                    <Face />
                    <p className={`${HEARD} flex items-center gap-3 text-soft`}>
                      <span className="flex gap-1">{[0, 1, 2].map((i) => <motion.span key={i} animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }} transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.16 }} className="size-1.5 rounded-full bg-soft" />)}</span>
                      <motion.span key={beat.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{describe(beat, lang).title}</motion.span>
                    </p>
                  </div>
                ) : !turn.live ? <p className="text-soft">{t("stopped")}</p> : null}
              </li>
            );
          })}
        </ol>
        <div ref={end} className="h-3" />
      </div>

      {/* what the manager writes: a few questions that fit now, and the box they go into */}
      <div data-opens className="shrink-0 border-t border-line p-3">
        {offline && <p role="status" className="mb-2 rounded-xl bg-tight-wash px-3 py-2 text-[13px] leading-snug text-tight">{t("offline")}</p>}
        {!live && ready.length > 0 && (
          <motion.section key={turns.length} aria-labelledby="suggested" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="mb-2.5">
            <h3 id="suggested" className="px-1 pb-1 text-xs font-medium text-soft">{t("suggested")}</h3>
            <ul>{ready.map((s) => (
              <li key={s.id}><button type="button" disabled={busy} onClick={() => send(s)} title={s.shows[lang]} className="flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left leading-snug enabled:hover:bg-model-wash enabled:hover:text-model"><span className="mt-px text-model"><Icon d={SAY} /></span>{s.q[lang]}</button></li>
            ))}</ul>
          </motion.section>
        )}
        <div className="relative">
        <AnimatePresence>{open === "samples" && <motion.div {...pop} className="absolute inset-x-0 bottom-[calc(100%+0.5rem)] z-30 max-h-[68dvh] origin-bottom-left overflow-y-auto rounded-2xl border border-line bg-panel p-4 shadow-[0_8px_40px_rgb(16_32_58/0.2)]"><Samples lang={lang} disabled={busy} onPick={send} /></motion.div>}</AnimatePresence>
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className={`rounded-2xl border bg-panel p-2 focus-within:border-model focus-within:ring-3 focus-within:ring-model/20 ${sending ? "border-model ring-3 ring-model/20" : "border-line"}`}>
          <textarea rows={2} value={text} readOnly={sending} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
            maxLength={500} placeholder={t("placeholder")} aria-label={t("placeholder")} className="block w-full resize-none bg-transparent px-2 pt-1 leading-snug outline-none placeholder:text-soft" />
          <div className="mt-1 flex items-center justify-between">
            <button type="button" onClick={() => setOpen(open === "samples" ? null : "samples")} aria-expanded={open === "samples"} className="flex h-9 items-center gap-2 rounded-full px-2.5 text-[13px] font-medium text-soft hover:bg-ink/5 hover:text-ink aria-expanded:bg-ink/[0.07] aria-expanded:text-ink"><Icon d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" />{t("samples")}</button>
            {live ? (
              <button type="button" onClick={onStop} aria-label={t("stop")} title={t("stop")} className="grid size-9 shrink-0 place-items-center rounded-full bg-ink"><span className="size-3 rounded-[2px] bg-white" /></button>
            ) : (
              <button type="submit" disabled={!text.trim()} aria-label={t("send")} title={t("send")} className="grid size-9 shrink-0 place-items-center rounded-full bg-model text-white disabled:bg-line"><Icon d={SEND} /></button>
            )}
          </div>
        </form>
        </div>
      </div>
    </aside>
  );
}

const SAY = "M20 11.500a7.500 7.500 0 0 1-11 6.600L4 19.500l1.400-4.500A7.500 7.500 0 1 1 20 11.500z"; // a speech bubble
const SEND = "M12 19V5M5.5 11.500 12 5l6.500 6.500";
const HEARD = "w-fit rounded-2xl rounded-tl-md border border-line/80 bg-panel px-4 py-3"; // what the agent says
const Icon = ({ d }: { d: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
/** The agent, beside what it says. */
const Face = () => (
  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-white"><svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d="M12 3.500 19.500 7.500v9L12 20.500 4.500 16.500v-9zM4.500 7.500 12 11.500l7.500-4M12 11.500v9" /></svg></span>
);

/** What tab 1 said is needed, ticked off as the demo answers it. */
function Needs({ lang, on, met }: { lang: Lang; on: number; met: number[] }) {
  const t = ui(lang);
  return (
    <section aria-labelledby="asked">
      <h3 id="asked" className="px-2 pb-2 text-[15px] font-semibold">{t("asked")}</h3>
      <ol>
        {NEEDS.map((n, i) => {
          const done = met.includes(i);
          return (
            <li key={n.icon} aria-current={i === on ? "step" : undefined} className={`flex items-center gap-3 rounded-lg px-2 py-2 leading-tight ${i === on ? "bg-wash font-semibold" : ""}`}>
              <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[13px] ${done ? "bg-code text-white" : "bg-ink/10"}`}>{done ? <><Icon d="M5 12.500l4.500 4.500L19 7.500" /><span className="sr-only">{t("shownOf")}:</span></> : i + 1}</span>{pick(lang, n.short ?? n.ask).replace(/\.$/, "")}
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
    <div className="mt-3.5 border-t border-line pt-3.5">
      {guess !== null && <p className="mb-2.5">{t("youSaid")} <strong className="font-semibold">{pick(lang, GUESSES[guess]).toLowerCase()}</strong>. {t("filesSay")} <strong className="font-semibold text-stop">{pick(lang, [`${r.short} short`, `thiếu ${r.short}`])}</strong>.</p>}
      <button type="button" onClick={() => !open && onDraft()} aria-disabled={open} className="w-full rounded-full bg-model px-4 py-2.5 font-semibold text-white not-aria-disabled:hover:bg-model/85 aria-disabled:cursor-default aria-disabled:opacity-50">{pick(lang, [`Draft the request for ${r.short} shippers`, `Soạn yêu cầu xin ${r.short} shipper`])}</button>
    </div>
  );
}

function Samples({ lang, disabled, onPick }: { lang: Lang; disabled: boolean; onPick: (s: Sample) => void }) {
  return (
    <div className="space-y-4">
      {SAMPLES.map((g) => (
        <section key={g.title.en}>
          <h3 className="mb-1 px-2 text-[13px] font-semibold tracking-normal text-soft">{g.title[lang]}</h3>
          <ul>
            {g.samples.map((s) => (
              <li key={s.id}>
                <button type="button" disabled={disabled} onClick={() => onPick(s)} title={s.shows[lang]} className="group flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left leading-snug enabled:hover:bg-model-wash enabled:hover:text-model disabled:cursor-default disabled:opacity-45">{s.q[lang]}<span aria-hidden className="shrink-0 opacity-0 group-hover:opacity-100"><Icon d={SEND} /></span></button>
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
  const button = "flex h-8 items-center gap-1 rounded-full px-2 text-[13px] font-medium text-soft hover:bg-ink/5 hover:text-ink aria-pressed:bg-ink/10 aria-pressed:text-ink";
  return (
    <div className="mt-1">
      <div className="flex flex-wrap items-center">
        <button type="button" onClick={onReplay} aria-label={t("replay")} title={t("replay")} className={button}><Icon d={PLAY} /></button>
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
