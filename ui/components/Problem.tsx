"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { type Lang, pick } from "@/lib/copy";
import { ASKS, COSTS, CYCLE, FAILED, GUESSES, JOB, NEEDS, PARTS, SHEET, STOPS, WEEK } from "@/lib/problem";
import { type Deal, LIMITS, THU_DUC } from "@/lib/value";
import Frame, { CARD, nextUp, PANEL, type Place, useShow } from "./Frame";
import { Journey, Picture } from "./Pictures";

interface Props { lang: Lang; guess: number | null; onGuess: (i: number) => void; deal: Deal; onDeal: (d: Deal) => void }

/** The opening of the demo, told from the start: the company, what goes wrong, why it repeats, a hub to judge, what is needed, and whether the room knows this problem. One card at a time. */
export default function Problem({ place, ...props }: Props & { place: Place }) {
  const next = PARTS[place.at + 1];
  const View = { company: Company, cost: Cost, cycle: Cycle, call: Call, need: Need, you: You }[PARTS[place.at].id];
  return (
    <Frame label={["The problem", "Vấn đề"]} parts={PARTS} place={place} lang={props.lang} main={!next} next={next ? nextUp(next.tab) : ["See the agent solve it", "Xem agent giải quyết"]}>
      <View {...props} />
    </Frame>
  );
}

// ---- 1. who they are -------------------------------------------------------------
function Company({ lang }: Props) {
  const show = useShow();
  return (
    <div className="flex grow flex-col gap-3 tall:gap-4">
      <section className={`${PANEL} flex grow flex-col justify-center px-5 py-4 tall:py-6`}>
        <div className="mx-auto w-full md:max-w-[122dvh]">{/* narrower on a short screen, so the whole page fits */}
          <Journey company={pick(lang, ["This company", "Công ty này"])} label={STOPS.map((s) => pick(lang, s.name)).join(", ")} />
          <ol className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5 text-center md:grid-cols-4 tall:mt-5">
            {STOPS.map((s, i) => <li key={s.name[0]} className={show(i)}><p className="text-lg font-semibold tall:text-xl">{pick(lang, s.name)}</p><p className="mx-auto max-w-[27ch] text-balance text-soft">{pick(lang, s.what)}</p></li>)}
          </ol>
        </div>
      </section>
      <div className={`${PANEL} px-7 py-3.5 text-center tall:py-6 ${show(4)}`}>
        <p className="text-soft">{pick(lang, JOB.who)}</p>
        <p className="mt-0.5 text-[1.4rem] leading-snug font-semibold text-balance tall:text-[1.75rem]">{pick(lang, JOB.asks)}</p>
      </div>
    </div>
  );
}

// ---- 2. one hundred parcels ----------------------------------------------------
function Cost({ lang }: Props) {
  const show = useShow();
  return (
    <div className="grid grow gap-4 md:grid-cols-2">
      <section className={`${CARD} flex flex-wrap items-center justify-center gap-x-9 gap-y-4`}>
        <svg viewBox="0 0 100 100" className="w-64 max-w-full shrink-0 tall:w-[21rem]" role="img" aria-label={`${FAILED} / 100`}>
          {Array.from({ length: 100 }, (_, i) => {
            const x = (i % 10) * 10 + 0.8, y = Math.floor(i / 10) * 10 + 0.8, bad = i < FAILED;
            return (
              <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 + i * 0.006, duration: 0.2 }}>
                <rect x={x} y={y} width="8.4" height="8.4" rx="1.3" className={bad ? "fill-stop" : "fill-kraft/35"} />
                {bad ? <path d={`M${x + 2.7} ${y + 2.7}l3 3m0-3l-3 3`} stroke="#fff" strokeWidth="0.9" strokeLinecap="round" /> : <rect x={x + 3.5} y={y} width="1.4" height="8.4" className="fill-kraft/50" />}
              </motion.g>
            );
          })}
        </svg>
        <div>
          <p className="text-[4rem] leading-none font-semibold tracking-tight text-stop tall:text-[5.5rem]">{FAILED}</p>
          <p className="mt-1 text-lg font-semibold">{pick(lang, ["of 100 deliveries fail", "trên 100 lần giao thất bại"])}</p>
          <p className="text-soft">{pick(lang, ["The target: 10 at most", "Mục tiêu: không quá 10"])}</p>
        </div>
      </section>
      <section className={`${CARD} flex flex-col ${show(1, false)}`}>
        <h3 className="text-lg font-semibold tall:text-xl">{pick(lang, ["Each one costs", "Mỗi lần như vậy tốn thêm"])}</h3>
        <ul className="my-auto divide-y divide-line">
          {COSTS.map((c, i) => <li key={c.picture} className={`flex items-center gap-5 py-3 ${show(i + 1)}`}><Picture name={c.picture} className="h-16 w-[4.3rem] shrink-0 tall:h-[5.5rem] tall:w-24" /><div><p className="text-lg font-semibold tall:text-xl">{pick(lang, c.name)}</p><p className="text-soft">{pick(lang, c.what)}</p></div></li>)}
        </ul>
        <p className={`border-t border-line pt-3 ${show(3, false)}`}>{pick(lang, WEEK)}</p>
      </section>
    </div>
  );
}

// ---- 3. the loop ---------------------------------------------------------------
const SPOT = ["md:col-start-1 md:row-start-1", "md:col-start-3 md:row-start-1", "md:col-start-3 md:row-start-3", "md:col-start-1 md:row-start-3"];
const TURN = [["md:col-start-2 md:row-start-1", "md:-rotate-90"], ["md:col-start-3 md:row-start-2", ""], ["md:col-start-2 md:row-start-3", "md:rotate-90"], ["md:col-start-1 md:row-start-2", "md:rotate-180"]];
function Cycle({ lang }: Props) {
  const show = useShow();
  return (
    <div className="mx-auto grid w-full max-w-[68rem] grow items-center md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)] md:grid-rows-[1fr_auto_1fr]">
      {CYCLE.flatMap((c, i) => [
        <div key={c.name[0]} className={`${CARD} flex h-full items-center ${SPOT[i]} ${show(i)}`}>
          <div className="flex items-center gap-6">
            <Picture name={c.picture} className="h-20 w-[5.4rem] shrink-0 tall:h-28 tall:w-30" />
            <div>
              <p className="text-lg font-semibold">{pick(lang, c.name)}</p>
              <p className="text-[2rem] leading-tight font-semibold tracking-tight text-stop tall:text-[2.7rem]">{pick(lang, c.figure)}</p>
              <p className="text-soft">{pick(lang, c.what)}</p>
            </div>
          </div>
        </div>,
        <div key={`to-${i}`} className={`grid place-items-center py-1.5 ${TURN[i][0]} ${show(i + 1)}`}>
          <svg viewBox="0 0 24 44" aria-hidden className={`h-11 w-6 ${TURN[i][1]} ${i === 3 ? "max-md:rotate-180" : ""}`}><path d="M12 3v36m-8-9 8 9 8-9" fill="none" stroke="var(--color-stop)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {i === 3 && <span className="text-sm text-soft md:hidden">{pick(lang, ["and back to 1", "rồi quay lại bước 1"])}</span>}
        </div>,
      ])}
    </div>
  );
}

// ---- 4. the same sheet the manager has, and the room decides ----------------------
function Call({ lang, guess, onGuess }: Props) {
  const show = useShow();
  const say = (en: string, vi: string) => pick(lang, [en, vi]);
  const half = Math.ceil(SHEET.length / 2);
  const facts = [
    [say("Parcels tomorrow", "Số kiện ngày mai"), THU_DUC.parcels], [say("Parcels one shipper delivers", "Số kiện mỗi shipper giao"), THU_DUC.each],
    [say("Shippers needed", "Số shipper cần có"), THU_DUC.needed], [say("Lines in the sheet", "Số dòng trong lịch"), SHEET.length],
  ];
  return (
    <div className="grid grow items-stretch gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <section className={`${CARD} flex flex-col py-4 tall:py-6`}>
        <h3 className="font-semibold">{say("Shift sheet, Thu Duc, tomorrow", "Lịch làm việc, Thủ Đức, ngày mai")}</h3>
        <div className="mt-2 grid grow gap-x-10 sm:grid-cols-2">
          {[0, half].map((from) => (
            <table key={from} className="h-full w-full table-fixed border-collapse text-[15px] tabular-nums">
              <thead><tr className="text-left text-[13px] text-soft"><th className="w-9 font-medium"><span className="sr-only">{say("Line", "Dòng")}</span></th><th className="font-medium">hub</th><th className="font-medium">shipper</th><th className="font-medium">shift</th></tr></thead>
              <tbody>{SHEET.slice(from, from + half).map((r, i) => (
                <tr key={i} className="border-t border-line"><td className="py-px text-[13px] tall:py-0.5 text-soft">{from + i + 1}</td>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
              ))}</tbody>
            </table>
          ))}
        </div>
      </section>
      <section className={`${CARD} flex flex-col py-4 tall:py-6 ${show(1)}`}>
        <dl className="divide-y divide-line">
          {facts.map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-4 py-1 tall:py-1.5"><dt className="text-soft">{k}</dt><dd className="text-xl font-semibold tabular-nums tall:text-2xl">{v}</dd></div>)}
        </dl>
        <div className={`mt-auto pt-4 ${show(2)}`}>
          <h3 className="text-xl font-semibold tall:text-2xl">{say("You are the manager. What do you say?", "Nếu là quản lý, bạn trả lời sao?")}</h3>
          <div role="group" aria-label={say("Your answer", "Câu trả lời của bạn")} className="mt-3 grid gap-2">
            {GUESSES.map((g, i) => (
              <button key={g[0]} type="button" aria-pressed={guess === i} onClick={() => onGuess(i)} className={`rounded-xl border px-5 py-2 text-left font-semibold tall:py-2.5 ${guess === i ? "border-ink bg-ink text-white" : "border-line bg-panel hover:bg-wash"}`}>{pick(lang, g)}</button>
            ))}
          </div>
          <p role="status" className="mt-3 min-h-6 text-soft">{guess !== null && say("Keep that answer. The agent gives its own next.", "Nhớ câu này nhé. Lát nữa agent sẽ đưa câu trả lời của nó.")}</p>
        </div>
      </section>
    </div>
  );
}

// ---- 5. what they ask for --------------------------------------------------------
function Need({ lang }: Props) {
  const show = useShow();
  return (
    <ul className="grid grow gap-4 md:grid-cols-2">
      {NEEDS.map((n, i) => (
        <li key={n.icon} className={`${CARD} flex items-center gap-6 tall:min-h-48 ${show(i)}`}>
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-wash tall:size-[4.5rem]"><svg viewBox="0 0 24 24" aria-hidden className="size-7 tall:size-9" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={n.icon} /></svg></span>
          <div>
            <h3 className="text-xl leading-snug font-semibold text-balance tall:text-2xl">“{pick(lang, n.ask)}”</h3>
            <p className="mt-1.5 text-code tall:mt-2.5"><span className="font-semibold">Agent:</span> {pick(lang, n.so)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---- 6. is it theirs too? ----------------------------------------------------------
function You({ lang, deal, onDeal }: Props) {
  const show = useShow();
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-3">
        {ASKS.map((a, i) => (
          <div key={a.key} className={`${CARD} flex flex-col ${show(i)}`}>
            <label htmlFor={a.key} className="text-xl leading-snug font-semibold text-balance lg:min-h-[2lh] tall:text-2xl">{pick(lang, a.ask)}</label>
            <div className="my-5 flex items-baseline gap-3 tall:my-8"><Field id={a.key} value={deal[a.key]} range={LIMITS[a.key]} whole={a.key !== "cost"} onChange={(x) => onDeal({ ...deal, [a.key]: x })} /><span className="text-lg text-soft">{pick(lang, a.unit)}</span></div>
            <p className="text-soft">{pick(lang, a.what)}</p>
          </div>
        ))}
      </div>
      <div className={`${CARD} text-center ${show(3)}`}>
        <p className="text-xl font-semibold text-balance tall:text-2xl">{pick(lang, ["If this is not your problem, tell me now.", "Nếu bạn không gặp vấn đề này, hãy nói ngay bây giờ."])}</p>
        <p className="mt-1 text-soft">{pick(lang, ["Then we talk about the one you do have.", "Khi đó ta nói về vấn đề bạn đang gặp."])}</p>
      </div>
    </div>
  );
}

/** A big number to type over. What is typed counts as soon as it is within range; leaving the box puts anything else back in range. */
function Field({ id, value, range: [min, max], whole, onChange }: { id: string; value: number; range: readonly [number, number]; whole: boolean; onChange: (x: number) => void }) {
  const [typing, setTyping] = useState<string | null>(null);
  const read = (text: string) => (whole ? Math.round : (x: number) => Math.round(x * 100) / 100)(Number(text.replace(",", ".")));
  const leave = () => {
    const x = typing?.trim() ? read(typing) : NaN;
    if (!Number.isNaN(x)) onChange(Math.min(max, Math.max(min, x)));
    setTyping(null);
  };
  return (
    <span className={`flex items-baseline rounded-xl border border-soft bg-wash px-4 text-[2.6rem] leading-tight font-semibold tracking-tight focus-within:border-model focus-within:ring-3 focus-within:ring-model/20 tall:text-[3.2rem] ${whole ? "w-32 tall:w-36" : "w-44 tall:w-56"}`}>
      {!whole && <span aria-hidden>$</span>}
      <input id={id} inputMode={whole ? "numeric" : "decimal"} autoComplete="off" value={typing ?? (whole ? value : value.toFixed(2))} onBlur={leave} onFocus={(e) => e.target.select()} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        onChange={(e) => { setTyping(e.target.value); const x = read(e.target.value); if (x >= min && x <= max) onChange(x); }} className="w-full min-w-0 bg-transparent outline-none" />
    </span>
  );
}
