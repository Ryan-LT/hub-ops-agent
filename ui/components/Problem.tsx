"use client";

import { type Lang, pick } from "@/lib/copy";
import { ASKS, COSTS, CYCLE, FAILED, GUESSES, JOB, NEEDS, PARTS, SHEET, STOPS, WEEK } from "@/lib/problem";
import { MINE, THU_DUC, usd } from "@/lib/value";
import Frame, { after, nextUp, type Place, Roll, useShow } from "./Frame";
import { Ask, Journey, Picture, Scene } from "./Pictures";

interface Props { lang: Lang; guess: number | null; onGuess: (i: number) => void }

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
    <>
      <div className="my-auto lg:mx-auto lg:w-[calc(var(--u)*91)]">{/* the width of a slide without its margins, and less in a low window */}
        <Journey company={pick(lang, ["This company", "Công ty này"])} label={STOPS.map((s) => pick(lang, s.name)).join(", ")} />
        <ol className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 text-center md:grid-cols-4">
          {STOPS.map((s, i) => <li key={s.name[0]} style={after(i === 2 ? 650 : 250)} className={`go-rise ${show(s.click)}`}><p className="disp fs-19">{pick(lang, s.name)}</p><p className="mx-auto mt-1 max-w-[27ch] text-balance text-soft">{pick(lang, s.what)}</p></li>)}
        </ol>
      </div>
      <div className={`shrink-0 rounded-[calc(var(--u)*.8)] bg-ink px-10 py-5 text-center text-panel go-open max-lg:mt-8 ${show(STOPS.at(-1)!.click + 1)}`}>
        <p className="go-rise text-panel/75" style={after(250)}>{pick(lang, JOB.who)}</p>
        <p className="disp go-rise mt-1 fs-20 lg:fs-27" style={after(400)}>{pick(lang, JOB.asks)}</p>
      </div>
    </>
  );
}

// ---- 2. one hundred parcels ----------------------------------------------------
const FAILS = 600; // first all of them are there, then one after the other goes wrong, and the number counts along
function Cost({ lang }: Props) {
  const show = useShow();
  return (
    <div className="grid grow items-center gap-x-20 gap-y-10 lg:grid-cols-[auto_minmax(0,1fr)]">
      <div className="flex flex-wrap items-center gap-x-12 gap-y-6">
        <svg viewBox="0 0 100 100" className="w-120 max-w-full lg:w-[min(calc(var(--u)*37),74cqh)]" role="img" aria-label={`${FAILED} / 100`}>
          {Array.from({ length: 100 }, (_, i) => {
            const x = (i % 10) * 10 + 0.7, y = Math.floor(i / 10) * 10 + 0.7, bad = i < FAILED;
            return (
              <g key={i} className="go-fade" style={after((i % 10 + Math.floor(i / 10)) * 25)}>
                <rect x={x} y={y} width="8.6" height="8.6" rx="1" className="fill-kraft/60" /><rect x={x + 3.4} y={y} width="1.8" height="8.6" className="fill-kraft/50" />
                {bad && <g className="go-pop" style={after(FAILS + i * 75)}><rect x={x} y={y} width="8.6" height="8.6" rx="1" className="fill-stop" /><path d={`M${x + 2.8} ${y + 2.8}l3 3m0-3l-3 3`} className="stroke-panel" strokeWidth="1.1" strokeLinecap="round" /></g>}
              </g>
            );
          })}
        </svg>
        <div>
          <p className="num -ml-1.5 fs-140 text-stop"><Roll wait={FAILS} time={FAILED * 75} even>{String(FAILED)}</Roll></p>
          <p className="disp mt-3 max-w-[10ch] fs-22">{pick(lang, ["of 100 deliveries fail", "trên 100 lần giao thất bại"])}</p>
        </div>
      </div>
      <div className={`flex min-w-0 flex-col ${show(1, false)}`}>
        <h3 className="disp go-rise fs-20">{pick(lang, ["Each one costs", "Mỗi lần như vậy tốn thêm"])}</h3>
        <ul className="mt-4">
          {COSTS.map((c, i) => (
            <li key={c.picture} className={`flex items-center gap-6 border-t border-line py-5 ${show(i + 1)}`}>
              <span className="grid h-26 w-28 shrink-0 go-pop place-items-center rounded-[calc(var(--u)*.6)] bg-white p-2.5"><Picture name={c.picture} className="h-full" /></span>
              <div className="go-rise" style={after(120)}><p className="disp fs-20">{pick(lang, c.name)}</p><p className="mt-0.5 text-soft">{pick(lang, c.what)}</p></div>
            </li>
          ))}
        </ul>
        <p style={after(350)} className={`go-fade border-t border-line pt-4 ${show(3, false)}`}>{pick(lang, WEEK)}</p>
      </div>
    </div>
  );
}

// ---- 3. the loop ---------------------------------------------------------------
const ARROW = 450; // the arrow gets there first, then what it leads to
const SPOT = ["lg:col-start-1 lg:row-start-1", "lg:col-start-3 lg:row-start-1", "lg:col-start-3 lg:row-start-2", "lg:col-start-1 lg:row-start-2"];
function Cycle({ lang }: Props) {
  const show = useShow();
  return (
    <ol className="grid grow items-center gap-y-8 lg:grid-cols-[minmax(0,1fr)_calc(var(--u)*22)_minmax(0,1fr)] lg:grid-rows-2 lg:gap-x-7">
      {CYCLE.map((c, i) => (
        <li key={c.name[0]} className={`flex items-center gap-5 ${SPOT[i]} ${show(i)}`}>
          <span style={after(i ? ARROW : 150)} className="go-pop grid size-34 shrink-0 place-items-center rounded-full bg-wash"><Picture name={c.picture} className="h-21" /></span>
          <div style={after(i ? ARROW + 100 : 250)} className="go-rise min-w-0">
            <p className="disp fs-18">{pick(lang, c.name)}</p>
            <p className="num mt-2 fs-34 text-stop"><Roll n={i} wait={i ? ARROW + 100 : 250}>{pick(lang, c.figure)}</Roll></p>
            <p className="mt-1.5 text-soft">{pick(lang, c.what)}</p>
          </div>
        </li>
      ))}
      <li aria-hidden className="relative max-lg:hidden lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <svg viewBox="0 0 200 200" className="w-full" fill="none" stroke="var(--color-stop)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {CYCLE.map((c, i) => <g key={c.picture} className={show(i + 1, false)}><g transform={`rotate(${i * 90} 100 100)`}><path pathLength={1} className="go-draw" d="M45.200 34.700A85 85 0 0 1 152.300 32.700" /><path className="go-fade" style={after(ARROW - 50)} d="M139 32.500l14.500.8 1.200-14.500" /></g></g>)}
          <g className={show(CYCLE.length, false)}><circle cx="100" cy="15" r="6" fill="var(--color-floor)" strokeWidth="4" className="go-round origin-[100px_100px]" /></g>{/* round and round */}
        </svg>
        <p className="disp absolute inset-0 grid place-items-center fs-24">{pick(lang, ["Thu Duc", "Thủ Đức"])}</p>
      </li>
    </ol>
  );
}

// ---- 4. the same sheet the manager has, and the room decides ----------------------
function Call({ lang, guess, onGuess }: Props) {
  const show = useShow();
  const say = (en: string, vi: string) => pick(lang, [en, vi]);
  const half = Math.ceil(SHEET.length / 2);
  const sum = [
    ["", say("Parcels tomorrow", "Số kiện ngày mai"), THU_DUC.parcels], ["÷", say("Parcels one shipper delivers", "Số kiện mỗi shipper giao"), THU_DUC.each],
    ["=", say("Shippers needed, rounded up", "Số shipper cần có, làm tròn lên"), THU_DUC.needed], ["−", say("Lines in the sheet", "Số dòng trong lịch"), SHEET.length],
  ] as const;
  return (
    <div className="grid grow items-stretch gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <section className="flex flex-col overflow-hidden rounded-[calc(var(--u)*.7)] border border-line shadow-[0_calc(var(--u)*.4)_calc(var(--u)*2)_rgb(16_32_58/0.1)]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-line bg-wash px-6 py-3">
          <h3 className="disp fs-15">{say("Shift sheet: raw input data from employees", "Lịch làm việc: dữ liệu thô do nhân viên nhập")}</h3>
          <p className="fs-12 text-soft">{say("Thu Duc, tomorrow", "Thủ Đức, ngày mai")}</p>
        </div>
        <div className="grid grow sm:grid-cols-2">
          {[0, half].map((from) => (
            <table key={from} className="h-full w-full table-fixed border-collapse fs-15 leading-tight tabular-nums odd:sm:border-r-3 odd:sm:border-line">
              <thead><tr className="text-left text-soft"><th className="w-10 border-r border-line bg-wash"><span className="sr-only">{say("Line", "Dòng")}</span></th>{["hub", "shipper", "shift"].map((x) => <th key={x} className="border-r border-line px-3 py-1 font-medium last:border-0">{x}</th>)}</tr></thead>
              <tbody>{SHEET.slice(from, from + half).map((r, i) => (
                <tr key={i} style={after(200 + (from + i) * 35)} className="go-fade border-t border-line"><td className="border-r border-line bg-wash text-center fs-11 text-soft">{from + i + 1}</td>{r.map((c, j) => <td key={j} className="border-r border-line px-3 py-1 last:border-0">{c}</td>)}</tr>
              ))}</tbody>
            </table>
          ))}
        </div>
      </section>
      <section className={`flex flex-col ${show(1)}`}>
        <dl className="grid grow auto-rows-fr">
          {sum.map(([sign, k, v], i) => <div key={k} style={after(i * 260)} className={`go-rise flex items-center gap-3 ${sign === "=" ? "border-t-2 border-ink" : ""}`}><dt className="flex grow items-center gap-4 fs-16"><Sign>{sign}</Sign>{k}</dt><dd className="num text-right fs-34"><Roll n={1} wait={i * 260} time={600}>{String(v)}</Roll></dd></div>)}
        </dl>
        <div className={`border-t-2 border-ink pt-4 ${show(2)}`}>
          <h3 className="disp go-rise flex items-center gap-4 fs-17"><Sign>=</Sign>{say("You are the manager. What do you say?", "Nếu là quản lý, bạn trả lời sao?")}</h3>
          <div role="group" aria-label={say("Your answer", "Câu trả lời của bạn")} className="mt-4 grid gap-2">
            {GUESSES.map((g, i) => (
              <button key={g[0]} type="button" aria-pressed={guess === i} onClick={() => onGuess(i)} style={after(150 + i * 110)} className={`go-rise transition-colors duration-200 rounded-[calc(var(--u)*.5)] border-2 px-5 py-2 text-left fs-15 font-semibold ${guess === i ? "border-ink bg-ink text-panel" : "border-line hover:border-ink"}`}>{pick(lang, g)}</button>
            ))}
          </div>
          <p role="status" className="mt-2.5 min-h-[1.4em] text-soft">{guess !== null && say("Keep that answer. The agent gives its own next.", "Nhớ câu này nhé. Lát nữa agent sẽ đưa câu trả lời của nó.")}</p>
        </div>
      </section>
    </div>
  );
}

/** The sign in front of a line of the sum. */
const Sign = ({ children }: { children: string }) => <span className={`grid size-9 shrink-0 place-items-center rounded-full fs-17 leading-none font-semibold ${children && "bg-ink text-panel"}`}>{children}</span>;

// ---- 5. what they ask for --------------------------------------------------------
function Need({ lang }: Props) {
  const show = useShow();
  return (
    <ul className="grid grow gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
      {NEEDS.map((n, i) => (
        <li key={n.picture} className={`flex min-w-0 flex-col ${show(i)}`}>
          <div className="go-lift grid min-h-60 grow place-items-center rounded-[calc(var(--u)*.8)] bg-wash p-6 lg:min-h-0"><Scene name={n.picture} className="h-full max-h-68 w-full" /></div>
          <h3 style={after(250)} className="disp go-rise mt-5 fs-22 lg:min-h-[4lh]">“{pick(lang, n.ask)}”</h3>
          <p style={after(600)} className="go-rise mt-3 border-t-2 border-code pt-3 fs-15 text-code lg:min-h-[calc(4lh+var(--u))]"><span className="font-bold">Agent:</span> {pick(lang, n.so)}</p>
        </li>
      ))}
    </ul>
  );
}

// ---- 6. is it theirs too? ----------------------------------------------------------
function You({ lang }: Props) {
  const show = useShow();
  return (
    <>
      <ul className="grid grow gap-x-10 gap-y-10 lg:grid-cols-3">
        {ASKS.map((a, i) => (
          <li key={a.key} className={`flex min-w-0 flex-col ${show(i)}`}>
            <div className="go-rise relative h-56 grow rounded-[calc(var(--u)*.8)] bg-white lg:h-0"><Ask name={a.key} className="absolute inset-0 size-full p-4" /></div>
            <h3 style={after(150)} className="disp go-rise mt-5 fs-20 lg:min-h-[2lh]">{pick(lang, a.ask)}</h3>
            <p style={after(400)} className="go-rise mt-3 flex items-baseline gap-3"><span className="num fs-80"><Roll n={i} wait={400}>{a.key === "cost" ? usd(MINE.cost) : String(MINE[a.key])}</Roll></span><span className="fs-20 text-soft">{pick(lang, a.unit)}</span></p>
            <p style={after(550)} className="go-rise mt-2 text-soft lg:min-h-[2lh]">{pick(lang, a.what)}</p>
          </li>
        ))}
      </ul>
      <div className={`mt-4 shrink-0 border-t border-line pt-4 max-lg:mt-10 ${show(3)}`}>
        <p className="disp go-rise fs-24">{pick(lang, ["If this is not your problem, tell me now.", "Nếu bạn không gặp vấn đề này, hãy nói ngay bây giờ."])}</p>
        <p style={after(250)} className="go-rise mt-1 fs-15 text-soft">{pick(lang, ["Then we talk about the one you do have.", "Khi đó ta nói về vấn đề bạn đang gặp."])}</p>
      </div>
    </>
  );
}
