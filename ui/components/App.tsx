"use client";

import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { memo, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { actor, beatWho, describe, type Lang, type Place, station, ui } from "@/lib/copy";
import { NEEDS } from "@/lib/problem";
import { toRequest } from "@/lib/request";
import { type Beat, isBad, type Run, tour } from "@/lib/run";
import { GUIDE, needOf, type Sample } from "@/lib/samples";
import { isDeck, type Mode, move, useKeys, useTalk } from "@/lib/talk";
import { type Turn, useAgent } from "@/lib/useAgent";
import Architecture from "./Architecture";
import Chat from "./Chat";
import Data from "./Data";
import Draft, { type Drafting } from "./Draft";
import type { Box, Cover } from "./Floor";
import { placeOf } from "./Frame";
import Golden from "./Golden";
import Harness from "./Harness";
import Problem from "./Problem";
import StepBody from "./StepBody";
import Technical from "./Technical";
import Track from "./Track";
import Value from "./Value";

const Stage = dynamic(() => import("./Stage"), { ssr: false });
const getReplay = () => import("./Replay");
const Replay = dynamic(getReplay, { ssr: false });
const DEFAULT_MODEL = "qwen3:8b";
export const WHO = { you: "bg-ink", model: "bg-model", code: "bg-code" };

const STORY = ["problem", "overview", "value"] as const;
const PAGES = ["how", "architecture", "golden", "data"] as const; // for engineers, opened when someone asks

export default function App() {
  const { turns, ask, stop, reset, models } = useAgent();
  const [talk, change] = useTalk(); // what the notes window follows: the page, the card, the language, the guess about Thu Duc and the room's own numbers
  const { mode, lang, guess, deal } = talk;
  const [technical, setTechnical] = useState(false); // the same answer in Live demo, drawn for engineers
  const [seen, setSeen] = useState<Partial<Record<Mode, true>>>({ problem: true }); // a page someone opened stays as they left it
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [playbooks, setPlaybooks] = useState(true);
  const [active, setActive] = useState<number | null>(null); // which turn is shown; null: the latest
  const [picked, setPicked] = useState<number | null>(null); // which step; null: the latest
  const [playing, setPlaying] = useState(false); // walking through the finished steps by itself
  const [replaying, setReplaying] = useState<Turn | null>(null);
  const [met, setMet] = useState<number[]>([]); // the needs the demo has answered; a new chat keeps them
  const [drafts, setDrafts] = useState<Record<number, Drafting>>({}); // the requests to the city pool, by turn: what someone changed or approved
  const [drafting, setDrafting] = useState<number | null>(null); // the turn whose request is open
  const t = ui(lang);

  const turn = turns[active ?? turns.length - 1];
  const last = (turn?.run.beats.length ?? 0) - 1;
  const focus = Math.min(picked ?? last, last);
  const live = turns.some((x) => x.live);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { const soon = setTimeout(() => setSeen((s) => ({ ...s, overview: true })), 500); return () => clearTimeout(soon); }, []); // the 3D floor is built behind the first page, so it is there at once
  useEffect(() => { const later = setTimeout(getReplay, 3000); return () => clearTimeout(later); }, []); // and the code of the replay after that
  useEffect(() => { setPicked(null); setPlaying(false); }, [last, turn?.id]);
  const open = mode === "overview" && !replaying && !!turn && !turn.live && last > 0; // there are finished steps to walk through
  const closeDraft = () => setDrafting(null);
  const request = turn && drafting === turn.id ? toRequest(turn.run) : null;
  useEffect(() => {
    // a blocked answer shows only the third need: no made-up numbers
    const now = turns.flatMap(({ run: { result, question } }) => (result && (!result.blocked || needOf(question) === 2) ? [needOf(question)] : [])).filter((i) => i >= 0 && !met.includes(i));
    const all = [...met, ...now];
    if (now.length) setMet(GUIDE.every((_, i) => all.includes(i)) ? NEEDS.map((_, i) => i) : all); // the last need, their own files on this laptop, is what the whole demo has shown
  }, [turns, met]);
  const pickStep = (i: number) => { closeDraft(); setPlaying(false); setPicked(Math.max(0, Math.min(i, last))); };
  const beat = turn?.run.beats[focus];
  useEffect(() => {
    if (!playing || !open || !beat) return;
    if (focus === last) { setPlaying(false); return; }
    const next = setTimeout(() => setPicked(focus + 1), 1000 * (beat.kind === "playbook" ? tour(beat.visits) + 3.5 : 3.2));
    return () => clearTimeout(next);
  }, [playing, open, beat, focus, last]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea, select, dialog")) return;
      if (e.key === "ArrowLeft") pickStep(focus - 1);
      if (e.key === "ArrowRight") pickStep(focus + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const start = (question: string, sample?: Sample, settings = { model, playbooks }) => {
    if (!question.trim() || live) return;
    setActive(null);
    setPicked(null);
    closeDraft();
    ask(question.trim(), settings, sample && { id: sample.id, lang });
  };
  const go = (m: Mode) => change(() => ({ mode: m }));
  if (!seen[mode]) setSeen({ ...seen, [mode]: true }); // the notes window can open a page too
  useKeys(isDeck(mode), (by) => change((now) => move(now, by)));
  const page = (m: Mode, content: ReactNode) => seen[m] && <Page on={mode === m}>{content}</Page>;
  const fresh = () => { reset(); setActive(null); setDrafts({}); closeDraft(); };
  const showSteps = () => { if (!matchMedia("(min-width: 64rem)").matches) scrollTo({ top: 0, behavior: "smooth" }); }; // on a phone the steps are above the chat
  const demo = () => { setTechnical(false); go("overview"); };
  const wide = mode !== "overview"; // the other pages are not about one question, so the chat steps aside
  const shared = { id: turn?.id, run: turn?.run, recorded: !!turn?.recorded, focus, live: !!turn?.live, lang, onPick: pickStep };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col lg:h-dvh">
        <header className="z-30 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-line bg-panel/80 px-5 py-2.5 lg:grid-cols-[1fr_auto_1fr]">
          <h1 className="truncate text-[15px] font-semibold">Hub Ops Agent</h1>
          <div className="order-last col-span-2 overflow-x-auto lg:order-none lg:col-span-1">
            <nav aria-label={t("story")} className="mx-auto flex w-max gap-0.5 rounded-[9px] bg-ink/[0.07] p-0.5">
              {STORY.map((m, i) => {
                const on = mode === m;
                return (
                  <button key={m} type="button" aria-current={on ? "page" : undefined} onClick={() => go(m)} className={`flex items-center gap-1 rounded-[7px] py-[5px] pr-2 pl-1 text-[13px] font-semibold whitespace-nowrap sm:gap-2 sm:pr-5 sm:pl-2 sm:text-sm ${on ? "bg-panel shadow-[0_1px_3px_rgba(0,0,0,0.18)]" : ""}`}>
                    <span className={`grid size-[22px] place-items-center rounded-full text-xs ${on ? "bg-ink text-white" : "bg-ink/10"}`}>{i + 1}</span>{t(m)}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center justify-end gap-3">
            <button type="button" popoverTarget="pages" className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-medium whitespace-nowrap hover:bg-ink/5 ${PAGES.some((m) => m === mode) ? "bg-ink/[0.07]" : "text-soft"}`}>
              {t("pages")}<svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
            </button>
            <div id="pages" popover="auto" className="inset-auto top-12 right-24 w-52 rounded-xl border border-line bg-panel p-1.5 text-ink shadow-[0_8px_40px_rgba(0,0,0,0.22)]">
              {PAGES.map((m) => <button key={m} type="button" popoverTarget="pages" popoverTargetAction="hide" aria-current={mode === m ? "page" : undefined} onClick={() => go(m)} className="block w-full rounded-lg px-3 py-2 text-left font-medium hover:bg-wash aria-[current]:bg-ink/[0.07]">{t(m)}</button>)}
            </div>
            <Segmented value={lang} onChange={(to) => change(() => ({ lang: to }))} label={t("language")} options={[["en", "EN"], ["vi", "VI"]]} small />
          </div>
        </header>

        <div className="relative flex min-h-0 flex-1 flex-col">
        {/* keeps its size while another page is open, so the scene is never measured and built again */}
        <div className={`lg:grid-cols-[22rem_minmax(0,1fr)] ${wide ? "invisible absolute inset-0 grid max-lg:hidden" : "grid min-h-0 flex-1"}`}>
          <Chat turns={turns} lang={lang} live={live} offline={models !== undefined && !models?.includes(model)} shown={turn?.id} onAsk={start} onStop={stop} onReset={fresh}
            met={met} guess={guess} drafting={technical ? null : drafting}
            onDraft={(id) => { setActive(id); setTechnical(false); setPlaying(false); setDrafting(id); showSteps(); }}
            onNext={(s) => { // a new chat each time: with an earlier answer in front of it the AI can answer the same question differently
              if (s) { fresh(); start(s.q[lang], s); }
              else go("value");
            }}
            onShow={(id) => { closeDraft(); setActive(id); }} onReplay={setReplaying}
            onNumber={(id, call) => {
              const steps = turns[id].run.beats.flatMap((b, i) => (b.kind === "tool" || b.kind === "playbook" ? [i] : []));
              closeDraft();
              setActive(id);
              setPlaying(false);
              setTimeout(() => setPicked(steps[call]), 0); // after the turn change has cleared the old step
              showSteps();
            }} />
          <main className="order-first flex min-h-0 min-w-0 flex-col lg:order-none">
              <div className="relative z-20 flex min-h-12 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-3 text-[13px]">
                {open && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="group" aria-label={t("steps")} className="flex items-center gap-1 rounded-full xl:bg-panel xl:pr-3.5">
                    <StepButton label={t("stepBack")} disabled={focus === 0} onClick={() => pickStep(focus - 1)} path="M10 3.5 5.5 8l4.5 4.5" />
                    <StepButton label={t(playing ? "pause" : "play")} onClick={() => { closeDraft(); if (!playing && focus === last) setPicked(0); setPlaying(!playing); }} path={playing ? "M6 4v8M10 4v8" : "M6 4v8l6-4z"} fill={!playing} />
                    <StepButton label={t("stepOn")} disabled={focus === last} onClick={() => pickStep(focus + 1)} path="M6 3.5 10.5 8 6 12.5" />
                    <span className="ml-1.5 whitespace-nowrap text-soft tabular-nums">{t("step")} {focus + 1}/{last + 1}</span>
                  </motion.div>
                )}
                {technical && (
                  <>
                    <label className="flex items-center gap-2">
                      <span className="whitespace-nowrap text-soft">{t("playbooks")}</span>
                      <input type="checkbox" role="switch" checked={playbooks} disabled={live} onChange={(e) => setPlaybooks(e.target.checked)} className="peer sr-only" />
                      <span aria-hidden className="relative h-[22px] w-9 rounded-full bg-line transition-colors peer-checked:bg-[#34c759] peer-focus-visible:ring-3 peer-focus-visible:ring-model/50 after:absolute after:top-0.5 after:left-0.5 after:size-[18px] after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-3.5" />
                    </label>
                    <select aria-label={t("model")} value={model} onChange={(e) => setModel(e.target.value)} disabled={live} className="rounded-md bg-ink/5 px-2 py-1 font-medium">
                      {[...new Set([DEFAULT_MODEL, ...(models ?? [])])].map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </>
                )}
                {!technical && <p className="ml-auto hidden items-center gap-1.5 rounded-full bg-panel/90 px-3 py-1 text-soft min-[1360px]:flex"><span className={`size-2 rounded-full ${WHO.model}`} />AI<span className={`ml-2 size-2 rounded-full ${WHO.code}`} />Code</p>}
                <div className={`rounded-lg bg-floor ${technical ? "ml-auto" : "ml-auto min-[1360px]:ml-0"}`}>
                  <Segmented value={technical ? "technical" : "simple"} onChange={(v) => setTechnical(v === "technical")} label={t("detail")} options={[["simple", t("simple")], ["technical", t("technical")]]} />
                </div>
              </div>
            {!wide && technical && <Technical {...shared} model={model} />}
            {seen.overview && <Overview {...shared} hidden={technical} paused={wide || !!replaying} draft={request && <Draft key={turn!.id} request={request} lang={lang} state={drafts[turn!.id] ?? { approved: false }} onChange={(d) => setDrafts({ ...drafts, [turn!.id]: d })} onClose={closeDraft} />} />}
          </main>
        </div>
        {page("problem", <Problem lang={lang} place={placeOf("problem", talk, change)} guess={guess} onGuess={(i) => change(() => ({ guess: i }))} deal={deal} onDeal={(to) => change(() => ({ deal: to }))} />)}
        {page("value", <Value lang={lang} deal={deal} place={placeOf("value", talk, change)} onDeal={(to) => change(() => ({ deal: to }))} />)}
        {/* a new chat with the usual settings, because the page promises this exact mistake */}
        {page("how", <Harness lang={lang} busy={live} onTry={(s) => { fresh(); demo(); setModel(DEFAULT_MODEL); setPlaybooks(true); start(s.q[lang], s, { model: DEFAULT_MODEL, playbooks: true }); }} />)}
        {page("architecture", <Architecture lang={lang} />)}
        {page("golden", <Golden lang={lang} />)}
        {page("data", <Data lang={lang} />)}
        </div>
      </div>
      {replaying && <Replay run={replaying.run} lang={lang} onClose={() => setReplaying(null)} />}
    </MotionConfig>
  );
}

/** A page someone opened. While it is hidden nothing in it is worked out again. */
const Page = memo(function Page({ on, children }: { on: boolean; children: ReactNode }) {
  return <main hidden={!on} className="flex min-h-0 flex-1 flex-col">{children}</main>;
}, (a, b) => !a.on && !b.on);

function Segmented<T extends string>({ value, onChange, options, label, small }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string; small?: boolean }) {
  return (
    <div role="group" aria-label={label} className="flex w-max rounded-lg bg-ink/[0.07] p-0.5">
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`relative rounded-[7px] text-[13px] font-medium ${small ? "px-2.5 py-1" : "grow px-3 py-1 whitespace-nowrap lg:min-w-24 lg:px-4"}`}>
          {value === v && <motion.span layoutId={`segment-${label}`} className="absolute inset-0 rounded-[7px] bg-panel shadow-[0_1px_3px_rgba(0,0,0,0.18)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span className="relative">{text}</span>
        </button>
      ))}
    </div>
  );
}

function StepButton({ label, path, fill, ...button }: { label: string; path: string; fill?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} {...button} className="grid size-8 place-items-center rounded-full bg-panel shadow-[0_1px_3px_rgba(0,0,0,0.18)] enabled:hover:bg-wash disabled:opacity-35">
      <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
    </button>
  );
}

export interface ViewProps { id?: number; run?: Run; recorded: boolean; focus: number; live: boolean; lang: Lang; onPick: (step: number) => void }

/** What a hub manager sees: one sentence about what is happening, the floor, and the result. Never taken away once opened: building the 3D floor again is a visible hitch. */
function Overview({ id, run, focus, live, lang, onPick, hidden, paused, draft }: ViewProps & { hidden: boolean; paused: boolean; draft: ReactNode }) {
  const [place, setPlace] = useState<Place | null>(null); // a station someone clicked
  const t = ui(lang);
  const calm = useReducedMotion();
  const beats = run?.beats ?? [];
  const step: Beat | undefined = beats[focus];
  const [again, setAgain] = useState<number | null>(null); // a finished playbook someone went back to: it runs through its lookups once more
  useLayoutEffect(() => {
    if (live || calm || step?.kind !== "playbook") return;
    setAgain(step.id);
    const end = setTimeout(() => setAgain(null), 1000 * tour(step.visits) + 300);
    return () => { clearTimeout(end); setAgain(null); };
  }, [live, calm, step]);
  const beat = step && step.id === again ? { ...step, running: true } : step;
  const onFloor = live ? beats.length - 1 : focus; // while it runs, the floor stays with the parcel
  const began = useRef(0);
  useLayoutEffect(() => { began.current = performance.now(); }, [onFloor, id]);
  useEffect(() => { setPlace(null); }, [focus, id]);
  const [bare, setBare] = useState(false); // only the scene, the steps put away
  const words = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const cover = (): Cover => {
    const top = words.current?.offsetHeight ?? 0;
    return [top || 64, beat && !bare && panel.current ? panel.current.offsetHeight + 16 : 0, top ? 0 : 16 + (card.current?.offsetWidth ?? 0)];
  };
  const over = (): Box[] => { // the words, when they are a card in the corner, and the buttons of Stage
    const top = words.current?.offsetHeight ?? 0, width = card.current?.offsetWidth ?? 0, height = card.current?.offsetHeight ?? 0, side = card.current?.offsetParent?.clientWidth ?? 0;
    return [[side - 32, (top || 48) + 104, 48, 208], ...(top ? [] : [[16 + width / 2, 56 + height / 2, width, height] as Box])];
  };
  const elapsed = useCallback(() => (calm ? 999 : (performance.now() - began.current) / 1000), [calm]);
  const who = run && beat && !place && !draft ? actor(run, focus, lang) : "";
  const head = draft ? { title: t("requestTitle"), what: t("requestWhat") } : place ? station(place, lang) : beat ? describe(beat, lang) : { title: t("idleTitle"), what: t("idleWhat") };

  return (
    <div hidden={hidden} className="flex min-h-0 flex-1 flex-col [--head:11.5rem] sm:[--head:7.6rem] min-[1140px]:[--head:5.8rem] xl:[--head:3rem]">
      {/* one height for every step, so the floor under it never moves; on a wide screen a card in the corner, so the scene has the whole height */}
      <div ref={words} className="pointer-events-none relative z-10 h-(--head) shrink-0 px-8 pt-1 text-center min-[1140px]:-mt-7 xl:mt-0 xl:h-0 xl:p-0 xl:text-left" aria-live="polite">
        <div ref={card} className="xl:absolute xl:top-2 xl:left-4 xl:min-h-36 xl:w-[23rem] xl:rounded-2xl xl:bg-panel xl:px-5 xl:py-4 xl:shadow-[0_2px_16px_rgba(0,0,0,0.07)]">
          <motion.div key={who + head.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }}>
          <p className={`mb-1 flex h-6 items-center justify-center gap-2 text-[13px] font-medium xl:justify-start ${who ? "" : "xl:hidden"}`}>
            {who && <><span className={`size-2 rounded-full ${isBad(beat!) ? "bg-stop" : WHO[beatWho(beat!)]}`} />{who}</>}
          </p>
          <h2 className={`text-[1.75rem] leading-tight xl:text-[1.375rem] font-semibold text-balance ${beat && !place && !draft && isBad(beat) ? "text-stop" : ""}`}>{head.title}</h2>
          <p className="mx-auto mt-1 max-w-[78ch] text-balance text-soft xl:text-sm xl:text-pretty">{head.what}</p>
        </motion.div>
        </div>
      </div>
      <div className="relative flex flex-1 flex-col">
        {/* the scene fills the space behind the words and the steps too: they lie over it and the camera makes room, so the canvas never changes size */}
        <div className="absolute inset-x-0 -top-(--head) bottom-0">
          <Stage beats={beats} focus={onFloor} elapsed={elapsed} lang={lang} selected={place} onStation={(p) => setPlace(place === p ? null : p)} cover={cover} over={over} calm={!!calm} paused={hidden || paused} bare={bare} onBare={beat && !draft ? () => setBare(!bare) : undefined} />
        </div>
        <div className={`pointer-events-none min-h-[15rem] flex-1 ${draft ? "lg:min-h-56" : ""}`} />
        <AnimatePresence>
          {beat && run && (!bare || draft) && (
            <motion.section ref={panel} aria-label={t("steps")} initial={{ opacity: 0, y: 48 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 48 }} transition={{ type: "spring", stiffness: 210, damping: 30 }}
              className={`relative mx-4 mb-4 flex h-[clamp(14.5rem,36dvh,20.5rem)] lg:h-68 shrink-0 flex-col overflow-hidden rounded-2xl bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.07)] ${draft ? "max-lg:h-auto lg:min-h-[17.5rem]" : ""}`}>
              {draft || (
                <>
                  <Track key={id} beats={beats} focus={focus} lang={lang} onPick={(i) => { setPlace(null); onPick(i); }} label={t("steps")} />
                  <div className="@container min-h-0 flex-1 overflow-y-auto mask-b-from-[calc(100%-1.5rem)] px-7 pt-3 pb-6 lg:mask-b-from-[calc(100%-0.75rem)] lg:pb-3">{/* more below fades out instead of being cut through a line */}
                    <motion.div key={`${id} ${beat.id} ${beat.kind === "playbook" && beat.running}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}><StepBody beat={beat} run={run} lang={lang} /></motion.div>
                  </div>
                </>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
