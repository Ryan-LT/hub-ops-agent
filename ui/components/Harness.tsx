"use client";

import { useEffect, useRef, useState } from "react";
import { type Lang, pick, type Two } from "@/lib/copy";
import { FIVE_RULES, type Part, PARTS, SAVES } from "@/lib/harness";
import { newRun, parseEvents, reduce, type Run } from "@/lib/run";
import { type Sample, SAMPLES } from "@/lib/samples";
import Stack from "./Stack";
import StepBody from "./StepBody";
import { Lines } from "./ToolResult";

const CARD = "rounded-2xl bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.07)]";
const HUE = { model: { dot: "bg-model", text: "text-model", on: "border-model bg-model-wash" }, code: { dot: "bg-code", text: "text-code", on: "border-code bg-code-wash" } };

/** How the agent is built, for someone who has never built one. */
export default function Harness({ lang, busy, onTry }: { lang: Lang; busy: boolean; onTry: (s: Sample) => void }) {
  const say = (...two: Two) => pick(lang, two);
  const [at, setAt] = useState(0);
  const [runs, setRuns] = useState<Record<string, Run>>({});
  useEffect(() => { // the examples are real recorded steps, not drawings
    let on = true;
    Promise.all(["staffing", "first"].map(async (id) => [id, parseEvents(await (await fetch(`/runs/${id}.${lang}.jsonl`)).text()).reduce(reduce, newRun())] as const))
      .then((all) => on && setRuns(Object.fromEntries(all)), () => {}); // no recording: the step is explained without an example
    return () => { on = false; };
  }, [lang]);

  return (
    <div className="relative mx-auto w-full max-w-[86rem] min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 [scrollbar-gutter:stable] lg:px-6">{/* relative: holds the hidden labels, which would otherwise make the whole page longer */}
      <header className="px-2 text-center">
        <h2 className="text-[1.75rem] leading-tight font-semibold text-balance">{say("The AI understands and writes. Code does the rest.", "AI lo phần hiểu và viết. Phần còn lại do code làm.")}</h2>
        <p className="mx-auto mt-1 max-w-[82ch] text-balance text-soft">{say("An AI left on its own can guess and get sums wrong. So code surrounds it: it hands the AI the data and checks what the AI writes. That code is called a harness.", "Để AI tự làm hết thì nó có thể đoán bừa và tính sai. Vì vậy code đứng bao quanh: đưa dữ liệu cho AI và kiểm tra những gì AI viết. Lớp code đó gọi là harness.")}</p>
      </header>

      <section aria-label={say("The seven steps", "Bảy bước")} className={`${CARD} overflow-x-auto p-4`}>
        <Flow at={at} lang={lang} onPick={setAt} />
      </section>

      <section aria-live="polite" className={`${CARD} grid gap-x-10 gap-y-5 px-7 py-6 lg:min-h-[19rem] lg:grid-cols-2`}>
        <div className="flex flex-col">
          <Stack at={at} items={PARTS.map((p, i) => (
            <>
              <p className={`text-[13px] font-semibold ${HUE[p.who].text}`}>{say(`Step ${i + 1} of ${PARTS.length}`, `Bước ${i + 1}/${PARTS.length}`)} · {p.who === "model" ? say("done by the AI", "AI làm") : say("done by code", "code làm")}</p>
              <h3 className="mt-0.5 text-[1.4rem] font-semibold">{pick(lang, p.name)}</h3>
              <p className="mt-1.5 max-w-prose">{pick(lang, p.what)}</p>
              <p className="mt-3 max-w-prose text-soft"><span className="font-semibold text-ink">{say("Why:", "Vì sao:")}</span> {pick(lang, p.why)}</p>
            </>
          ))} />
          <div className="mt-auto flex gap-2 pt-5">
            <button type="button" disabled={at === 0} onClick={() => setAt(at - 1)} className="rounded-lg bg-wash px-4 py-1.5 text-sm font-medium hover:bg-ink/10 disabled:cursor-default disabled:opacity-40">{say("Back", "Quay lại")}</button>
            <button type="button" disabled={at === PARTS.length - 1} onClick={() => setAt(at + 1)} className="rounded-lg bg-ink px-4 py-1.5 text-sm font-medium text-white hover:bg-ink/85 disabled:cursor-default disabled:opacity-40">{say("Next step", "Bước tiếp")}</button>
          </div>
        </div>
        <Stack at={at} className="@container min-w-0" items={PARTS.map((p) => <Example key={p.name[0]} part={p} run={runs[p.example.run]} lang={lang} />)} />
      </section>

      <section aria-labelledby="saves">
        <h2 id="saves" className="px-2 pt-2 text-lg font-semibold">{say("When something goes wrong", "Khi có trục trặc, code xử lý ra sao")}</h2>
        <div className="mt-2 grid gap-4 md:grid-cols-3">
          {SAVES.map((s) => (
            <article key={s.sample} className={`${CARD} flex flex-col px-6 py-5`}>
              <h3 className="font-semibold">{pick(lang, s.name)}</h3>
              <p className="mt-1 mb-4 text-sm text-soft">{pick(lang, s.what)}</p>
              <button type="button" disabled={busy} onClick={() => onTry(SAMPLES.flatMap((g) => g.samples).find((x) => x.id === s.sample)!)} className="mt-auto self-start py-1 text-sm font-medium text-model hover:underline disabled:opacity-40">{say("See it happen", "Xem thử")}<span className="sr-only">: {pick(lang, s.name)}</span></button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

// ---- the picture -------------------------------------------------------------
// Seven equal columns. The AI's steps sit in the upper lane, the code's in the lower one.
const AI = 86, CODE = 206, HALF = 42, HEIGHT = 256; // middle of each lane, half a card, total height, in px
const X = (column: number) => `${((column - 0.5) / 7) * 100}%`; // middle of a column
const EDGE = (column: number) => `${(column / 7) * 100}%`; // gap after a column
type Point = [x: string, y: number];
const WAYS: { to: number; points: Point[]; back?: boolean }[] = [
  { to: 1, points: [[X(1), CODE], [X(1), AI], [EDGE(1), AI]] },
  { to: 2, points: [[X(2), AI], [EDGE(2), AI]] },
  { to: 3, points: [[X(3), AI], [X(4), AI], [X(4), CODE - HALF - 9]] },
  { to: 3, points: [[X(2), AI], [X(2), CODE], [EDGE(3), CODE]] }, // a playbook needs no request: code runs it at once
  { to: 4, points: [[X(4), CODE], [X(4.75), CODE], [X(4.75), AI + HALF + 9]] },
  { to: 5, points: [[X(5), AI], [X(6), AI], [X(6), CODE - HALF - 9]] },
  { to: 6, points: [[X(6), CODE], [EDGE(6), CODE]] },
  { to: 4, back: true, points: [[X(5), AI], [X(5), 24], [X(3), 24], [X(3), AI - HALF - 9]] },
  { to: 5, back: true, points: [[X(6), CODE], [X(5.25), CODE], [X(5.25), AI + HALF + 9]] },
];

function Flow({ at, lang, onPick }: { at: number; lang: Lang; onPick: (i: number) => void }) {
  const say = (...two: Two) => pick(lang, two);
  const drawing = useRef<HTMLDivElement>(null);
  useEffect(() => { // on a narrow screen the drawing scrolls sideways: keep the step in view
    const el = drawing.current!, box = el.parentElement!;
    box.scrollTo({ left: ((at + 0.5) / PARTS.length) * el.scrollWidth - box.clientWidth / 2, behavior: "smooth" });
  }, [at]);
  return (
    <div ref={drawing} className="grid min-w-[70rem] grid-cols-[4.5rem_minmax(0,1fr)]">
      <div className="relative text-[13px] font-semibold" aria-hidden>
        <span className="absolute -translate-y-1/2 text-model" style={{ top: AI }}>{say("AI", "AI")}</span>
        <span className="absolute -translate-y-1/2 text-code" style={{ top: CODE }}>{say("Code", "Code")}</span>
      </div>
      <div className="relative" style={{ height: HEIGHT }}>
        <svg aria-hidden width="100%" height={HEIGHT} className="absolute inset-0 overflow-visible">
          <defs>
            {(["ink", "line", "soft"] as const).map((c) => (
              <marker key={c} id={`tip-${c}`} markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" orient="auto" overflow="visible">
                <path d="M0 0H8M3 -4.5L8 0L3 4.5" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={{ ink: "stroke-ink", line: "stroke-[#b4b4bb]", soft: "stroke-soft" }[c]} />
              </marker>
            ))}
          </defs>
          {WAYS.map((w, i) => {
            const passed = !w.back && at >= w.to;
            return w.points.slice(1).map((b, j) => {
              const a = w.points[j];
              const end = j === w.points.length - 2;
              return <line key={`${i}-${j}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={1.75} strokeDasharray={w.back ? "4 4" : undefined} strokeLinecap="round"
                className={w.back ? "stroke-soft" : passed ? "stroke-ink" : "stroke-[#b4b4bb]"} markerEnd={end ? `url(#tip-${w.back ? "soft" : passed ? "ink" : "line"})` : undefined} />;
            });
          })}
        </svg>
        <Note x={X(4)} y={24}>{say("Something missing? Ask again", "Còn thiếu thì yêu cầu thêm")}</Note>
        <Note x={EDGE(2.25)} y={CODE}>{say("Playbook picked?\nCode runs it", "Có chọn quy trình\nthì code chạy luôn")}</Note>
        <Note x={X(5)} y={CODE + 28}>{say("Not in the data?\nRewrite once, then block", "Không có trong dữ liệu:\nviết lại một lần, rồi chặn")}</Note>
        <ol>
          {PARTS.map((p, i) => (
            <li key={i} className="absolute px-2" style={{ left: EDGE(i), width: `${100 / 7}%`, top: (p.who === "model" ? AI : CODE) - HALF, height: HALF * 2 }}>
              <button type="button" aria-current={i === at ? "step" : undefined} onClick={() => onPick(i)}
                className={`relative flex size-full flex-col justify-center rounded-xl border-[1.5px] px-2.5 text-left leading-tight transition-colors ${i === at ? HUE[p.who].on : "border-line bg-panel hover:border-soft"}`}>
                <span className={`absolute -top-2.5 -left-2.5 grid size-5 place-items-center rounded-full text-[11px] font-semibold text-white ring-3 ring-panel ${HUE[p.who].dot}`}>{i + 1}</span>
                <span className="text-sm font-semibold">{pick(lang, p.name)}</span>
                <span className="mt-1 text-xs text-balance text-soft">{pick(lang, p.short)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const Note = ({ x, y, children }: { x: string; y: number; children: string }) => (
  <p className="absolute -translate-x-1/2 -translate-y-1/2 bg-panel px-2 text-center text-xs leading-tight font-medium whitespace-pre text-soft" style={{ left: x, top: y }}>{children}</p>
);

// ---- a real example of the step ------------------------------------------------
function Example({ part, run, lang }: { part: Part; run?: Run; lang: Lang }) {
  const beat = run?.beats.find(part.example.find);
  if (!run || !beat) return null;
  return (
    <figure className="flex h-full flex-col rounded-xl bg-wash p-5">
      <figcaption className="mb-3 text-[13px] font-semibold text-soft">{pick(lang, part.example.label)}</figcaption>
      {beat.kind === "question" ? (
        <ol className="list-decimal space-y-1.5 pl-5 text-sm marker:font-semibold marker:text-code">{FIVE_RULES.map((r) => <li key={r[0]} className="pl-1">{pick(lang, r)}</li>)}</ol>
      ) : beat.kind === "answer" ? (
        <div className="self-start rounded-2xl rounded-bl-md bg-panel px-4 py-3 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"><Lines text={run.result!.answer} className="max-w-prose" /></div>
      ) : <div className="@container"><StepBody beat={beat} run={run} lang={lang} bare /></div>}
    </figure>
  );
}
