"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Lang, message, pick, type Two } from "@/lib/copy";
import { type Item, KINDS, kindName, mustSay, NO_ANSWER, NOTES, RUNS, SETS } from "@/lib/golden";
import { LOST } from "@/lib/useAgent";
import { CARD, PANEL } from "./Frame";
import PartNav from "./PartNav";
import Stack from "./Stack";

const PARTS: { tab: Two; title: Two; intro: Two }[] = [
  { tab: ["The questions", "Các câu hỏi"], title: ["Golden dataset: 47 questions with known answers", "Golden dataset: 47 câu hỏi đã biết đáp án"], intro: ["After a change, I ask the agent again and compare the score.", "Mỗi lần sửa, tôi hỏi lại agent rồi so điểm."] },
  { tab: ["The right answers", "Đáp án đúng"], title: ["Where a right answer comes from", "Đáp án đúng lấy từ đâu"], intro: ["One question, from start to finish.", "Theo một câu từ đầu đến cuối."] },
  { tab: ["The score over time", "Điểm qua từng lần sửa"], title: ["A change that makes it worse shows at once", "Sửa mà hỏng chỗ khác là thấy ngay"], intro: ["The questions kept aside give the fairer score, though they are no longer fully fresh.", "Điểm của các câu để riêng công bằng hơn, dù không còn hoàn toàn khách quan."] },
];
const START = "ST2"; // the 7 shippers missing at Thu Duc, the number the demo is about

/** "What is your golden dataset?": the questions, how one is made, and what the score did after each change. */
export default function Golden({ lang }: { lang: Lang }) {
  const [at, setAt] = useState(0);
  const [items, setItems] = useState<Item[]>();
  const [error, setError] = useState("");
  useEffect(() => {
    let on = true;
    fetch("/api/golden").catch(() => { throw new Error(LOST); })
      .then(async (r) => { if (!r.ok) throw new Error(await r.text()); return r.json(); })
      .then((x) => on && setItems(x), (e) => on && setError(e.message));
    return () => { on = false; };
  }, []);
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[92rem] flex-1 flex-col px-4 py-4 lg:overflow-y-auto lg:px-6">
      <PartNav label={pick(lang, ["Golden dataset", "Golden dataset"])} tabs={PARTS.map((p) => p.tab)} at={at} lang={lang} onPick={setAt} />
      <header className="shrink-0 px-2 pt-5 pb-5 text-center tall:pt-8 tall:pb-7">
        <Stack at={at} items={PARTS.map((p) => (
          <>
            <h2 className="text-[1.75rem] leading-tight font-semibold text-balance lg:text-[2.1rem] tall:text-[2.4rem]">{pick(lang, p.title)}</h2>
            <p className="mt-1.5 text-balance text-soft lg:text-[17px]">{pick(lang, p.intro)}</p>
          </>
        ))} />
      </header>
      {!items ? <p role="status" className="m-auto text-soft">{message(error, lang) || pick(lang, ["Opening the questions", "Đang mở các câu hỏi"])}</p>
        : at === 0 ? <Questions items={items} lang={lang} /> : at === 1 ? <Made item={items.find((x) => x.id === START)!} lang={lang} /> : <Score lang={lang} />}
    </div>
  );
}

// ---- 1. the questions: one square each -----------------------------------------------
function Questions({ items, lang }: { items: Item[]; lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const [id, setId] = useState(START);
  const open = items.find((x) => x.id === id)!;
  return (
    <div className="grid gap-4 lg:h-[29rem] lg:grid-cols-[auto_minmax(0,1fr)] tall:h-[34rem]">
      <section aria-label={say("All questions", "Tất cả câu hỏi")} className={`${CARD} flex overflow-x-auto`}>
        <table className="m-auto border-separate border-spacing-y-1.5 text-left tall:border-spacing-y-3">
          <thead>
            <tr className="align-bottom">
              <td />
              {SETS.map(({ set, name }) => {
                const all = items.filter((x) => x.set === set);
                return <th key={set} scope="col" className="pb-3 pl-6 font-normal whitespace-nowrap"><span className="block text-soft">{pick(lang, name)}</span><span className="text-2xl font-semibold tabular-nums">{all.filter((x) => x.pass).length}<span className="text-soft"> {say("of", "/")} {all.length} {say("right", "đúng")}</span></span></th>;
              })}
            </tr>
          </thead>
          <tbody>
            {KINDS.map((kind) => (
              <tr key={kind}>
                <th scope="row" className="font-medium whitespace-nowrap">{kindName(kind, lang)}</th>
                {SETS.map(({ set }) => (
                  <td key={set} className="pl-6"><div className="flex gap-1.5">
                    {items.filter((x) => x.set === set && x.kind === kind).map((x) => (
                      <button key={x.id} type="button" aria-pressed={x.id === id} aria-label={`${x.question} ${x.pass ? say("Right", "Đúng") : say("Wrong", "Sai")}`} title={x.question} onClick={() => setId(x.id)}
                        className={`grid size-8 place-items-center rounded-lg tall:size-9 font-semibold text-white transition-colors aria-pressed:outline-[3px] aria-pressed:outline-offset-2 aria-pressed:outline-ink ${x.pass ? "bg-code/75 hover:bg-code aria-pressed:bg-code" : "bg-stop"}`}>{x.pass ? "" : "✕"}</button>
                    ))}
                  </div></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Question key={id} item={open} lang={lang} />
    </div>
  );
}

const Label = ({ color, children }: { color: string; children: ReactNode }) => <p className={`text-[13px] font-semibold ${color}`}>{children}</p>;

function Question({ item, lang }: { item: Item; lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const [all, setAll] = useState(false); // the whole answer, not only how it begins
  const lines = item.answer.split("\n").filter((l) => l.trim());
  const more = lines.length > 1 || item.answer.length > 180;
  const note = NOTES[item.id] && item.answer.includes(NOTES[item.id].says) ? NOTES[item.id].note : null;
  return (
    <section aria-live="polite" className={`${CARD} flex min-h-0 flex-col`}>
      <h3 className="flex min-h-[5.2rem] items-center text-xl leading-snug font-semibold text-pretty tall:min-h-[6rem] tall:text-[1.4rem]">{item.question}</h3>
      <div className="mt-3 min-h-[6.9rem] border-t border-line pt-3">
        <Label color="text-soft">{say("Right answer", "Đáp án đúng")}</Label>
        <ul className="mt-0.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 tall:gap-x-6">
          {(item.right.length ? item.right.map((r) => mustSay(r, lang)) : [{ value: say("“I can’t answer that”", "“Tôi không trả lời được”"), label: pick(lang, NO_ANSWER[item.id]) }]).map(({ value, label }) => (
            <li key={value + label}><span className={`block leading-tight font-semibold tabular-nums ${value.length > 10 ? "text-lg" : item.right.length > 3 ? "text-2xl" : "text-[1.9rem]"}`}>{value}</span><span className="text-sm text-soft">{label}</span></li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex min-h-0 flex-1 flex-col border-t border-line pt-3">
        <div className="flex items-center justify-between"><Label color="text-model">{say("The AI said", "AI trả lời")}</Label><span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${item.pass ? "bg-code-wash text-code" : "bg-stop-wash text-stop"}`}>{item.pass ? say("✓ Right", "✓ Đúng") : say("✕ Wrong", "✕ Sai")}</span></div>
        {all ? <div tabIndex={0} className="mt-1.5 min-h-0 space-y-1.5 overflow-y-auto mask-b-from-[calc(100%-1.5rem)] pb-6 tall:text-[17px]">{lines.map((l, i) => <Line key={i} text={l} />)}</div> : (
          <>
            <div className="mt-1.5 shrink-0 lg:line-clamp-3 tall:line-clamp-4 tall:text-[17px]"><Line text={lines[0]} /></div>
            {more && <button type="button" onClick={() => setAll(true)} className="shrink-0 self-start py-1 text-sm font-medium text-model hover:underline">{say("Show the whole answer", "Xem cả câu trả lời")}</button>}
          </>
        )}
        {note && (all || !item.pass) && <p className={`mt-auto rounded-xl px-4 py-2.5 text-sm ${item.pass ? "bg-tight-wash" : "bg-stop-wash"}`}>{pick(lang, note)}</p>}
      </div>
    </section>
  );
}

/** One line of an answer: bold, and a bullet if it has one. */
function Line({ text }: { text: string }) {
  const bullet = text.match(/^\s*[-*•] /);
  return (
    <p className={bullet ? "flex gap-2 text-soft" : ""}>
      {bullet && <span aria-hidden>•</span>}<span>{text.slice(bullet?.[0].length ?? 0).split("**").map((x, i) => (i % 2 ? <strong key={i} className="font-semibold text-ink">{x}</strong> : x))}</span>
    </p>
  );
}

// ---- 2. how one is made ----------------------------------------------------------------
function Made({ item, lang }: { item: Item; lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const answer = mustSay(item.right[0], lang);
  const steps: { name: string; show: ReactNode; what: string }[] = [
    { name: say("Write the question", "Viết câu hỏi"), what: say("The way a hub manager asks it.", "Đúng cách quản lý hub hay hỏi."), show: <p className="text-xl leading-snug font-medium text-balance">“{item.question}”</p> },
    { name: say("Work out the answer", "Tính đáp án"), what: say("Two separate programs must agree. No AI.", "Hai chương trình phải ra cùng số. Không AI."), show: <p><span className="block text-[4.5rem] leading-none font-semibold tabular-nums">{answer.value}</span><span className="mt-1.5 block text-[17px] font-medium">{answer.label}</span></p> },
    {
      name: say("Score what the AI says", "Chấm câu AI trả lời"), what: say("Code scores it, not another AI.", "Code chấm, không nhờ AI khác."),
      show: <ul className="space-y-2 text-[17px] font-medium">{[say("Right lookup", "Tra đúng chỗ"), say("Right hub and day", "Đúng hub, đúng ngày"), say("Right number", "Đúng con số"), say("Every number has a source", "Số nào cũng có nguồn")].map((x) => <li key={x} className="flex items-center gap-2.5"><span aria-hidden className="grid size-6 place-items-center rounded-full bg-code-wash text-[13px] text-code">✓</span>{x}</li>)}</ul>,
    },
  ];
  return (
    <div className="flex flex-col gap-4 tall:gap-6">
      <ol className="grid gap-4 lg:h-[23.5rem] lg:grid-cols-3 lg:gap-12 tall:h-[27rem]">
        {steps.map((s, i) => (
          <li key={s.name} className={`${CARD} relative flex flex-col`}>
            <h3 className="flex items-center gap-3 text-lg font-semibold tall:text-xl"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm text-white">{i + 1}</span>{s.name}</h3>
            <div className="flex min-h-44 flex-1 items-center py-4">{s.show}</div>
            <p className="text-soft">{s.what}</p>
            {i < 2 && <svg viewBox="0 0 24 24" aria-hidden className="absolute top-1/2 left-full ml-3 size-6 -translate-y-1/2 text-soft max-lg:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h17M14 6l6 6-6 6" /></svg>}
          </li>
        ))}
      </ol>
      <p className={`${PANEL} px-7 py-4 text-center text-[17px]`}>{say("These 47 are made up for the demo. ", "47 câu này tự đặt ra cho bản demo. ")}<span className="font-semibold">{say("In a pilot, your hub managers write them.", "Khi chạy thử thật, quản lý hub của bạn sẽ viết.")}</span></p>
    </div>
  );
}

// ---- 3. the score after each change -----------------------------------------------------
const TOP = 28, FOOT = 40, LOW = 0.6; // px above and under the lines; the lowest score drawn
function Score({ lang }: { lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const [at, setAt] = useState(4); // the change that made things worse: what the dataset is for
  const box = useRef<HTMLDivElement>(null);
  const [[w, h], setSize] = useState([1100, 320]);
  useLayoutEffect(() => {
    const fit = () => setSize([box.current!.clientWidth, box.current!.clientHeight]);
    const seen = new ResizeObserver(fit);
    fit();
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  const left = 44, right = w < 600 ? 128 : 170, col = (w - left - right) / RUNS.length;
  const X = (i: number) => left + (i + 0.5) * col, Y = (v: number) => TOP + ((1 - v) / (1 - LOW)) * (h - TOP - FOOT);
  const of = ([a, b]: [number, number]) => say(`${a} of ${b}`, `${a}/${b}`);
  const lines = SETS.map(({ set, name }) => ({ set, name, points: RUNS.flatMap((r, i) => (r[set] ? [{ i, score: r[set], x: X(i), y: Y(r[set][0] / r[set][1]) }] : [])) }));
  return (
    <section className={`${CARD} flex min-h-[24rem] grow flex-col lg:max-h-[36rem]`}>
      <div ref={box} className="relative min-h-0 flex-1">
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={say("Share of right answers after each change", "Tỷ lệ trả lời đúng sau mỗi lần sửa")} className="absolute inset-0 size-full tabular-nums" fontSize="13">
          {[0.6, 0.8, 1].map((v) => <g key={v}><path d={`M${left} ${Y(v)}H${w - right}`} stroke="var(--color-line)" strokeWidth="0.8" /><text x={left - 8} y={Y(v)} dy="4" textAnchor="end" fill="var(--color-soft)">{v * 100}%</text></g>)}
          <text x={left - 8} y={h - 9} textAnchor="end" fill="var(--color-soft)">{say("Run", "Lần")}</text>
          <rect x={X(at) - col / 2} y={TOP - 14} width={col} height={h - TOP - FOOT + 28} rx="10" fill="var(--color-ink)" fillOpacity="0.05" />
          {lines.map(({ set, name, points }) => {
            const main = set === "holdout", color = main ? "var(--color-ink)" : "#8e8e93", first = points[0], last = points.at(-1)!;
            return (
              <g key={set}>
                <path d={`M${points.map((p) => `${p.x} ${p.y}`).join("L")}`} fill="none" stroke={color} strokeWidth={main ? 3 : 2.25} strokeLinejoin="round" strokeLinecap="round" />
                {points.map((p) => <circle key={p.i} cx={p.x} cy={p.y} r={p.i === at ? 7 : 4.5} fill={color} stroke="#fff" strokeWidth="2" />)}
                <text x={first.x} y={first.y} dy="26" textAnchor="middle" fontSize="15" fontWeight="600" fill={main ? "var(--color-ink)" : "var(--color-soft)"}>{of(first.score)}</text>
                <text x={w - right + 10} y={last.y} dy="6" fontSize={w < 600 ? 17 : 22} fontWeight="600" fill={main ? "var(--color-ink)" : "var(--color-soft)"}>{of(last.score)}</text>
                <text x={w - right + 10} y={last.y} dy="25" fill="var(--color-soft)">{pick(lang, name)}</text>
              </g>
            );
          })}
        </svg>
        {RUNS.map((r, i) => (
          <button key={i} type="button" aria-pressed={i === at} aria-label={`${i + 1}. ${pick(lang, r.what)}`} onClick={() => setAt(i)} style={{ left: X(i) - col / 2, width: col }}
            className={`absolute inset-y-0 flex items-end justify-center rounded-lg pb-1 text-[13px] tabular-nums ${i === at ? "font-semibold" : "text-soft hover:bg-ink/[0.03]"}`}>{i + 1}</button>
        ))}
      </div>
      <Stack at={at} className="mt-4 border-t border-line pt-4" items={RUNS.map((r, i) => (
        <p key={i} className="flex flex-wrap items-baseline justify-between gap-x-8 text-lg"><span className="font-semibold">{i + 1}. {pick(lang, r.what)}</span><span className="text-soft tabular-nums">{of(r.golden)}{r.holdout && say(`, kept aside ${of(r.holdout)}`, `, để riêng ${of(r.holdout)}`)}</span></p>
      ))} />
    </section>
  );
}
