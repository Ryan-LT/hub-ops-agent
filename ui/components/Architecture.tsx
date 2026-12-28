"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Board, BOARDS, type Cell, type Part, type Trail, type Who } from "@/lib/architecture";
import { CODE } from "@/lib/code";
import { argWords, type Lang, pick, toolName, type Two, ui } from "@/lib/copy";
import { PROBLEMS, type RawPage } from "@/lib/data";
import { newRun, parseEvents, reduce, type Result } from "@/lib/run";
import PartNav from "./PartNav";
import Stack from "./Stack";
import { Lines } from "./ToolResult";

const CARD = "rounded-2xl bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.07)]";
const HUE: Record<Who, { dot: string; text: string; on: string; name: Two }> = {
  model: { dot: "bg-model", text: "text-model", on: "border-model bg-model-wash", name: ["AI", "AI"] },
  code: { dot: "bg-code", text: "text-code", on: "border-code bg-code-wash", name: ["Code", "Code"] },
  data: { dot: "bg-kraft", text: "text-tight", on: "border-kraft bg-tight-wash", name: ["Files and data", "File và dữ liệu"] },
};
const n = (x: number) => x.toLocaleString("en");

/** For the technical half hour: how it is built, the data, the checks, and where one number comes from. */
export default function Architecture({ lang }: { lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<Record<string, string>>({}); // the box last opened on each drawing
  const [code, setCode] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({}); // rows each cleaning rule touched
  const [trail, setTrail] = useState<Trail | null>(); // null: could not be read
  const [run, setRun] = useState<Result>(); // the recorded answer the trail starts from
  useEffect(() => { // every figure on the page is read from the project, not typed in; without it the text still stands
    let on = true;
    fetch("/api/data").then((r) => r.json()).then((p: RawPage) => on && setCounts(Object.fromEntries(p.files.flatMap((f) => f.problems.map((x) => [x.rule, x.rows])))), () => {});
    fetch("/api/trail").then((r) => r.json()).then((t: Trail) => on && setTrail(t), () => on && setTrail(null));
    return () => { on = false; };
  }, []);
  useEffect(() => {
    let on = true;
    fetch(`/runs/staffing.${lang}.jsonl`).then((r) => r.text()).then((t) => on && setRun(parseEvents(t).reduce(reduce, newRun()).result), () => {});
    return () => { on = false; };
  }, [lang]);

  const board = BOARDS[at];
  const id = picked[board.id] ?? (board.id === "build" ? "agent" : board.boxes[0].part);
  const part = board.parts[id];
  const table = part.table && <Table head={part.table.head} rows={part.table.rows} counts={counts} lang={lang} />;
  const lists = part.list && (
    <div className="grid gap-x-10 gap-y-4 text-sm md:grid-cols-2">
      {part.list.map((l) => (
        <div key={l.name[0]}>
          <p className="font-semibold">{pick(lang, l.name)}</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 marker:text-soft">{l.items.map((x) => <li key={x[0]}>{pick(lang, x)}</li>)}</ol>
        </div>
      ))}
    </div>
  );
  // the long things go under the drawing, last on the page, so opening them moves nothing
  const below = board.id !== "numbers" ? table ?? lists : (trail && run ? <Proof id={id} trail={trail} run={run} lang={lang} />
    : <p role="status" className="text-soft">{trail === null ? say("The files could not be read just now.", "Chưa đọc được các file lúc này.") : say("Reading the files", "Đang đọc các file")}</p>);

  return (
    <div className="mx-auto w-full max-w-[92rem] min-h-0 flex-1 overflow-y-auto px-4 py-4 [scrollbar-gutter:stable] lg:px-6">
      <PartNav label={say("Four questions", "Bốn câu hỏi")} tabs={BOARDS.map((b) => b.tab)} at={at} lang={lang} onPick={setAt} />
      <header className="px-2 pt-5 pb-4 text-center">
        <Stack at={at} items={BOARDS.map((b) => (
          <>
            <h2 className="text-[1.75rem] leading-tight font-semibold text-balance">{pick(lang, b.title)}</h2>
            <p className="mx-auto mt-1 max-w-[110ch] text-balance text-soft">{pick(lang, b.intro)}</p>
          </>
        ))} />
      </header>

      <div className="grid items-start gap-4 xl:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_20rem] min-[1440px]:grid-cols-[minmax(0,1fr)_23rem]">
        <section aria-label={pick(lang, board.tab)} className={`${CARD} min-w-0 overflow-x-auto p-4`}>
          <Map board={board} open={id} lang={lang} onPick={(p) => setPicked({ ...picked, [board.id]: p })} />
        </section>
        <section aria-live="polite" className={`${CARD} min-w-0 px-6 py-5 xl:row-span-2`}>
          <Stack key={board.id} at={Object.keys(board.parts).indexOf(id)} items={Object.values(board.parts).map((part) => (
          <div key={part.name[0]} className="flex h-full flex-col">
          <p className={`text-[13px] font-semibold ${HUE[part.who].text}`}>{pick(lang, HUE[part.who].name)}</p>
          <h3 className="text-[1.4rem] leading-tight font-semibold">{pick(lang, part.name)}</h3>
          <p className="mt-2">{pick(lang, part.what)}</p>
          {part.why && <p className="mt-3"><span className="font-semibold">{board.id === "numbers" ? "" : say("Why: ", "Vì sao: ")}</span><span className="text-soft">{pick(lang, part.why)}</span></p>}
          {part.limit && <p className="mt-3"><span className="font-semibold">{pick(lang, board.limit)}: </span><span className="text-soft">{pick(lang, part.limit)}</span></p>}
          {(part.code || part.file) && (
            <div className="mt-auto pt-4"><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4">
              {part.file && <span className="font-mono text-[13px] text-soft">{part.file}</span>}
              {part.code && <button type="button" onClick={() => setCode(part.code!)} className="ml-auto rounded-lg bg-ink px-4 py-1.5 text-sm font-medium text-white hover:bg-ink/85">{say("Open the code", "Mở code")}</button>}
            </div></div>
          )}
          </div>
          ))} />
        </section>
        {below && <section aria-label={pick(lang, part.name)} className={`${CARD} min-w-0 px-6 py-5`}>{below}</section>}
      </div>
      {code && <Code part={code} title={pick(lang, part.name)} lang={lang} onClose={() => setCode(null)} />}
    </div>
  );
}

// ---- the drawing ---------------------------------------------------------------
const PITCH = 160, HALF = 46, TOP = 84; // px: between rows, half a box, middle of the first row

function Map({ board, open, lang, onPick }: { board: Board; open: string; lang: Lang; onPick: (part: string) => void }) {
  const flat = !board.zones; // one row and no captions: no room needed above it
  const x = (c: number) => `${((c - 0.5) / board.columns) * 100}%`;
  const y = (r: number) => (flat ? HALF + 16 : TOP) + (r - 1) * PITCH;
  const height = y(board.rows) + HALF + (flat ? 16 : 14);
  return (
    <div className="relative min-w-[53rem]" style={{ height }}>
      {board.zones?.map((z) => (
        <div key={z.name[0]} className="absolute rounded-xl bg-wash" style={{ left: x(z.from[0] - 0.49), width: `${((z.to[0] - z.from[0] + 0.98) / board.columns) * 100}%`, top: y(z.from[1]) - HALF - 34, height: (z.to[1] - z.from[1]) * PITCH + HALF * 2 + 46 }}>
          <p className="px-3 pt-1.5 text-[13px] font-semibold text-soft">{pick(lang, z.name)}</p>
        </div>
      ))}
      <svg aria-hidden width="100%" height={height} className="absolute inset-0 overflow-visible">
        <defs>
          <marker id="arch-tip" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" orient="auto-start-reverse" overflow="visible">
            <path d="M0 0H8M3 -4.5L8 0L3 4.5" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="stroke-soft" />
          </marker>
        </defs>
        {board.links.map((l, i) => l.points.slice(1).map((b, j) => (
          <line key={`${i}-${j}`} x1={x(l.points[j][0])} y1={y(l.points[j][1])} x2={x(b[0])} y2={y(b[1])} strokeWidth={1.75} strokeLinecap="round" className="stroke-soft"
            markerStart={l.both && j === 0 ? "url(#arch-tip)" : undefined} markerEnd={j === l.points.length - 2 ? "url(#arch-tip)" : undefined} />
        )))}
      </svg>
      {board.links.map((l) => l.label && (
        <p key={l.label[0]} className="absolute -translate-x-1/2 -translate-y-1/2 text-center text-[13px] leading-tight text-balance text-soft" style={{ left: x(l.labelAt![0]), top: y(l.labelAt![1]), width: `${90 / board.columns}%` }}>{pick(lang, l.label)}</p>
      ))}
      <ol>
        {board.boxes.map((b) => {
          const p = board.parts[b.part];
          const on = b.part === open;
          return (
            <li key={`${b.at}`} className="absolute -translate-x-1/2" style={{ left: x(b.at[0]), top: y(b.at[1]) - HALF, width: `${(board.columns === 4 ? 82 : 81) / board.columns}%`, height: HALF * 2 }}>
              <button type="button" aria-pressed={on} onClick={() => onPick(b.part)}
                className={`flex size-full flex-col justify-center rounded-xl border-[1.5px] px-2.5 text-left leading-tight transition-colors ${on ? HUE[p.who].on : "border-line bg-panel hover:border-soft"}`}>
                <span className="flex items-center gap-1.5 text-[15px] font-semibold"><span aria-hidden className={`size-2 shrink-0 rounded-full ${HUE[p.who].dot}`} />{pick(lang, b.name ?? p.name)}</span>
                <span className="mt-1 text-[13px] text-balance text-soft">{pick(lang, b.sub)}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {board.id === "build" && ( // the empty corner says what the colours mean
        <ul className="absolute space-y-1 pl-3 text-[13px] font-medium text-soft" style={{ left: x(4.55), top: y(3) - 32 }}>
          {Object.values(HUE).map((h) => <li key={h.dot} className="flex items-center gap-2"><span aria-hidden className={`size-2 rounded-full ${h.dot}`} />{pick(lang, h.name)}</li>)}
        </ul>
      )}
    </div>
  );
}

// ---- what sits under the drawing -------------------------------------------------
const TH = "border-b border-line py-2 pr-5 font-semibold last:pr-0", TD = "border-b border-line/60 py-2 pr-5 align-top last:pr-0";

function Table({ head, rows, counts, lang }: { head: Two[]; rows: Cell[][]; counts: Record<string, number>; lang: Lang }) {
  return (
    <table className="w-full border-separate border-spacing-0 text-left text-sm">
      <thead><tr>{head.map((h) => <th key={h[0]} scope="col" className={TH}>{pick(lang, h)}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={`${TD} ${j ? "" : "font-medium"} tabular-nums`}>{Array.isArray(c) ? pick(lang, c) : c.count in counts ? n(counts[c.count]) : ""}</td>)}</tr>)}</tbody>
    </table>
  );
}

/** The real thing behind each box of the last drawing. */
function Proof({ id, trail, run, lang }: { id: string; trail: Trail; run: Result; lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const { hub, rows } = trail;
  const { tool, args } = run.tool_calls[0];
  const full = rows.filter((r) => r.days === 1).length, half = rows.filter((r) => r.days === 0.5).length;
  const Mono = ({ children }: { children: ReactNode }) => <pre className="mt-2 overflow-x-auto rounded-xl bg-wash px-4 py-3 font-mono text-[13px] leading-relaxed">{children}</pre>;
  if (id === "said") return (
    <>
      <p className="text-sm font-semibold">{say("What the agent wrote", "Agent đã viết")}</p>
      <Lines text={run.answer} className="mt-2 max-w-prose rounded-2xl rounded-bl-md bg-wash px-4 py-3" line={(l) =>
        l.split(/(\b7\b(?= shipper))/).map((s, i) => (i % 2 ? <mark key={i} className="rounded bg-code-wash px-1 font-semibold text-code">{s}</mark> : s))} />
    </>
  );
  if (id === "asked") return (
    <>
      <p className="text-sm font-semibold">{say("The request, exactly as sent", "Yêu cầu, đúng như lúc gửi đi")}</p>
      <Mono>{JSON.stringify({ name: tool, arguments: args })}</Mono>
      <p className="mt-2 text-sm text-soft">{say("In plain words", "Nói dễ hiểu")}: {toolName(tool, lang)}, {argWords(args, lang)}</p>
    </>
  );
  if (id === "sum") return (
    <ol className="divide-y divide-line/60">
      {([
        [["Shippers needed", "Số shipper cần"], `${n(hub.forecast_parcels)} ÷ ${trail.per_shipper} = ${trail.exact_need}`, `${hub.required_shippers}`, ["parcels forecast ÷ parcels per shipper, rounded up", "số kiện dự báo ÷ số kiện mỗi shipper, làm tròn lên"]],
        [["Shippers working", "Số shipper đi làm"], `${full} × 1 + ${half} × 0.5`, `${hub.confirmed_shippers}`, [`${full} full days and ${half} half days`, `${full} người làm cả ngày và ${half} người làm nửa ngày`]],
        [["Still missing", "Còn thiếu"], `${hub.required_shippers} − ${hub.confirmed_shippers}`, `${trail.exact_gap}`, ["needed − working", "số cần − số đi làm"]],
        [["The answer", "Đáp án"], `${trail.exact_gap} → ${hub.short_by}`, `${hub.short_by}`, ["rounded up, because you cannot call in half a person", "làm tròn lên, vì không thể gọi thêm nửa người"]],
      ] as [Two, string, string, Two][]).map(([name, sum, out, how], i) => (
        <li key={name[0]} className="grid grid-cols-2 items-baseline gap-x-4 gap-y-1 py-2.5 md:grid-cols-[11rem_12rem_4rem_1fr]">
          <span className="font-medium">{pick(lang, name)}</span><span className="font-mono text-[15px]">{sum}</span>
          <span className={`text-[1.4rem] leading-none font-semibold tabular-nums ${i === 3 ? "text-code" : ""}`}>{out}</span><span className="text-sm text-soft">{pick(lang, how)}</span>
        </li>
      ))}
    </ol>
  );
  if (id === "query") return (
    <>
      <p className="text-sm font-semibold">{say("What the database was asked", "Câu hỏi gửi tới database")}</p>
      <Mono>{trail.sql.replace(" WHERE", "\nWHERE").replace(" GROUP", "\nGROUP")}</Mono>
      <ul className="mt-3 space-y-1 text-sm text-soft">
        <li><code className="font-mono text-ink">:day</code> {say("is", "là")} {trail.params.day}</li>
        <li><code className="font-mono text-ink">excluded_by IS NULL</code> {say("skips the lines that cleaning left out; a blank shift adds nothing", "bỏ qua các dòng bị loại ở bước làm sạch; ca để trống thì không cộng gì")}</li>
        <li>{say("Result for Thu Duc", "Kết quả cho Thủ Đức")}: <span className="font-semibold text-ink">{hub.confirmed_shippers}</span></li>
      </ul>
    </>
  );
  return (
    <>
      <p className="text-sm"><span className="font-semibold">forecast.csv</span>, {say("line", "dòng")} {trail.forecast.line}: <code className="font-mono text-[13px]">{trail.forecast.text}</code></p>
      <p className="mt-4 text-sm"><span className="font-semibold">roster_sheet.csv</span>, {say("tomorrow at Thu Duc", "ngày mai ở Thủ Đức")}</p>
      <div className="mt-1 gap-6 md:columns-2 text-sm">
        {rows.map((r) => (
          <p key={r.line} className={`grid break-inside-avoid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-2 border-b border-line/60 py-1 ${r.days ? "" : "text-stop"}`}>
            <span className="text-right text-soft tabular-nums">{r.line}</span><code className="font-mono text-[13px] whitespace-pre-wrap wrap-anywhere">{r.text}</code>
            <span className="font-medium">{r.days ? `+${r.days}` : pick(lang, PROBLEMS[r.rule!].name)}</span>
          </p>
        ))}
      </div>
      <p className="mt-3 text-right font-semibold">{say("Total", "Tổng cộng")}: {hub.confirmed_shippers}</p>
    </>
  );
}

// ---- the real code -----------------------------------------------------------------
function Code({ part, title, lang, onClose }: { part: string; title: string; lang: Lang; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [piece, setPiece] = useState<{ file: string; line: number; code: string } | string | null>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { fetch(`/api/code?part=${part}`).then(async (r) => setPiece(r.ok ? await r.json() : await r.text()), (e) => setPiece(String(e))); }, [part]);
  const shown = piece && typeof piece === "object" ? piece : null;
  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()} aria-label={title} className="m-auto max-h-[92dvh] w-[min(94vw,76rem)] max-w-none flex-col overflow-hidden rounded-2xl bg-panel text-ink backdrop:bg-ink/60 open:flex">
      <div className="flex shrink-0 items-center justify-between gap-6 border-b border-line px-6 py-3">
        <h2 className="truncate font-semibold">{title}{shown && <span className="ml-3 font-mono text-[13px] font-normal text-soft">{shown.file}:{shown.line}</span>}</h2>
        <button type="button" onClick={() => dialog.current?.close()} className="rounded-full bg-ink/[0.07] px-4 py-1.5 text-[13px] font-medium hover:bg-ink/10">{ui(lang)("close")}</button>
      </div>
      {typeof piece === "string" && <p role="alert" className="px-6 py-5 text-stop">{piece}</p>}
      {shown && (
        <ol className="min-h-0 overflow-auto py-3 font-mono text-[13.5px] leading-[1.6]">
          {shown.code.split("\n").map((text, i) => (
            <li key={i} className={`grid w-max min-w-full grid-cols-[4rem_1fr] ${CODE[part].key.some((k) => text.includes(k)) ? "bg-[#fff8d6]" : ""}`}>
              <span aria-hidden className="pr-4 text-right text-soft/70 select-none">{shown.line + i}</span>
              <span className={`pr-6 whitespace-pre ${/^\s*(#|""")/.test(text) ? "text-soft" : ""}`}>{text || " "}</span>
            </li>
          ))}
        </ol>
      )}
    </dialog>
  );
}
