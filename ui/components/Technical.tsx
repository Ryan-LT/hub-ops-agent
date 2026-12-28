"use client";

import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { beatWho, draftText, type Lang, message, pick, seconds, sourceWords, type Two } from "@/lib/copy";
import { type Beat, claims, isBad, type PromptMessage, type Result, type Run } from "@/lib/run";
import { beatFor, callText, LIBRARY, loopRow, modelCalls, type Part, part, partsOf, picked, tables, turnOf } from "@/lib/tech";
import { type ViewProps, WHO } from "./App";
import { NumberCheck } from "./StepBody";
import { Lines, pretty } from "./ToolResult";

type Say = (en: string, vi: string) => string;
const sayIn = (lang: Lang): Say => (...two) => pick(lang, two as Two);
const n = (x: number | null | undefined) => (x ?? 0).toLocaleString("en");

/** What an engineer wants to see: the parts, the loop turn by turn, and the real data inside each part. */
export default function Technical({ run, recorded, focus, live, lang, onPick, model }: ViewProps & { model: string }) {
  const beat: Beat | undefined = run?.beats[focus];
  const [chosen, setChosen] = useState<Part | null>(null); // a part someone clicked; null: follow the step
  useEffect(() => { setChosen(null); }, [beat?.id, run?.question]);
  const open = chosen ?? (beat ? partsOf(beat)[0] : "harness");
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-3 pb-4 lg:overflow-hidden">
      <Diagram run={run} beat={beat} open={open} lang={lang} model={model} onOpen={setChosen} />
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[4fr_5fr] 2xl:grid-cols-[5fr_7fr]">
        <Loop run={run} focus={focus} live={live} lang={lang} onPick={(i) => { setChosen(null); onPick(i); }} />
        <Inspector p={open} run={run} recorded={recorded} focus={focus} lang={lang} model={model} />
      </div>
    </div>
  );
}

const CARD = "rounded-2xl bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.06)]";

// ---- the parts and how a question moves through them ------------------------
function Diagram({ run, beat, open, lang, model, onOpen }: { run?: Run; beat?: Beat; open: Part; lang: Lang; model: string; onOpen: (p: Part) => void }) {
  const say = sayIn(lang);
  const lit = beat ? partsOf(beat) : [];
  const hue = beat && (isBad(beat) ? "stop" : beatWho(beat) === "model" ? "model" : "code");
  const node = (p: Part) => {
    const on = lit.includes(p);
    return (
      <button type="button" onClick={() => onOpen(p)} aria-pressed={open === p}
        className={`relative w-full min-w-0 rounded-xl border px-2.5 py-2 text-left leading-tight transition-colors duration-300 ${on ? { stop: "border-stop bg-stop-wash", model: "border-model bg-model-wash", code: "border-code bg-code-wash" }[hue!] : "border-transparent bg-wash hover:bg-ink/[0.07]"} ${open === p ? "ring-2 ring-ink/70 ring-offset-2 ring-offset-panel" : ""}`}>
        {lit[0] === p && <motion.span layoutId="packet" aria-hidden transition={{ type: "spring", stiffness: 260, damping: 28 }} className={`absolute -top-1.5 -right-1.5 size-3.5 rounded-full ring-3 ring-panel ${{ stop: "bg-stop", model: "bg-model", code: "bg-code" }[hue!]}`} />}
        <span className="block text-[13px] font-semibold">{part(p, lang).name}</span>
        <span className="mt-0.5 block min-h-8 text-xs break-words text-soft tabular-nums">{fact(p, run, lang, model)}</span>
      </button>
    );
  };
  const turn = run ? turnOf(run, beat?.id ?? 0) : 0;
  return (
    <section aria-label={say("How the agent is built", "Agent được dựng thế nào")} className={`${CARD} shrink-0 overflow-x-auto p-4`}>
      <div className="grid min-w-[52rem] grid-cols-[5.2rem_0.8rem_6rem_0.8rem_minmax(0,1fr)_0.8rem_6.4rem_0.8rem_6.6rem] items-center gap-x-1.5">
        {node("chat")}<Arrow />{node("harness")}<Arrow />
        <div className="rounded-2xl border border-line px-3 pt-2 pb-2.5">
          <p className="mb-2 flex justify-between text-xs text-soft"><span className="font-semibold text-ink">{say("Agent loop", "Vòng lặp (agent loop)")}</span><span className="tabular-nums">{turn ? say(`turn ${turn} of at most ${run!.start?.limits?.steps ?? 6}`, `vòng ${turn}, tối đa ${run!.start?.limits?.steps ?? 6}`) : say("at most 6 turns, after the playbook step", "tối đa 6 vòng, sau bước chọn quy trình")}</span></p>
          <div className="grid grid-cols-[minmax(0,1fr)_0.8rem_minmax(0,1fr)_0.8rem_minmax(0,1.1fr)] items-center gap-x-1.5">
            <div className="space-y-2">{node("model")}{node("cache")}</div><Arrow />
            {node("permission")}<Arrow />
            <div className="space-y-2">{node("rag")}{node("data")}</div>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-soft"><Arrow back /><span className="h-px flex-1 bg-line" /><span>{say("results go back to the model, which asks again or answers", "kết quả quay lại mô hình để nó hỏi tiếp hoặc trả lời")}</span></div>
        </div>
        <Arrow />{node("check")}<Arrow />{node("trace")}
      </div>
    </section>
  );
}
const Arrow = ({ back }: { back?: boolean }) => (
  <svg aria-hidden viewBox="0 0 16 10" className={`h-2.5 w-full max-w-4 shrink-0 text-soft ${back ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M1 5h13M10.500 1.500 14 5l-3.500 3.500" /></svg>
);

/** The one live figure on each part. */
function fact(p: Part, run: Run | undefined, lang: Lang, model: string): string {
  const say = sayIn(lang);
  const idle = part(p, lang).idle;
  if (p === "model" && !run) return model;
  if (!run?.beats.length) return idle;
  const calls = modelCalls(run);
  const sum = (k: "prompt_tokens" | "cached_tokens" | "output_tokens") => calls.reduce((a, b) => a + (b.step![k] ?? 0), 0);
  const tools = run.beats.filter((b) => b.step?.tool);
  switch (p) {
    case "chat": return run.start?.history_turns ? say(`+ ${run.start.history_turns} earlier turns`, `+ ${run.start.history_turns} lượt trước`) : idle;
    case "model": return calls.length ? say(`called ${calls.length} ${calls.length === 1 ? "time" : "times"}`, `gọi ${calls.length} lần`) : run.model;
    case "cache": return calls.some((b) => b.step!.cached_tokens) ? say(`${Math.round((100 * sum("cached_tokens")) / sum("prompt_tokens"))}% reused`, `Dùng lại ${Math.round((100 * sum("cached_tokens")) / sum("prompt_tokens"))}%`) : idle;
    case "permission": {
      const no = tools.filter((b) => b.step!.trace?.refused).length;
      return tools.length ? (no ? say(`${no} refused`, `Từ chối ${no}`) : say(`${tools.length} allowed`, `Cho phép ${tools.length}`)) : idle;
    }
    case "rag": return picked(run).join(", ") || (run.result ? say("None opened", "Không mở gì") : idle);
    case "data": {
      const rows = tools.reduce((a, b) => a + (b.step!.trace?.rows ?? 0), 0);
      return rows ? say(`${n(rows)} rows read`, `Đọc ${n(rows)} dòng`) : run.result ? say("Not called", "Không gọi") : idle;
    }
    case "check": {
      const c = run.beats.findLast((b) => b.check)?.check;
      return c ? (c.ok ? !c.checked ? say("Nothing to check", "Không có số cần kiểm") : say(`${c.checked} of ${c.checked} have a source`, `${c.checked}/${c.checked} số có nguồn`) : say(`Stopped ${c.ungrounded.join(", ")}`, `Chặn ${c.ungrounded.join(", ")}`)) : idle;
    }
    default: return idle;
  }
}

// ---- the loop, turn by turn --------------------------------------------------
function Loop({ run, focus, live, lang, onPick }: { run?: Run; focus: number; live: boolean; lang: Lang; onPick: (i: number) => void }) {
  const say = sayIn(lang);
  const list = useRef<HTMLOListElement>(null);
  const beats = run?.beats ?? [];
  useEffect(() => { if (live) list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [beats.length, live]);
  const end = Math.max(0.001, ...beats.map((b) => b.t + (b.step?.seconds ?? 0)));
  return (
    <section aria-label="Agent loop" className={`${CARD} flex min-h-64 flex-col overflow-hidden`}>
      <h2 className="flex items-baseline justify-between px-5 pt-4 pb-2 text-[17px] font-semibold">{say("What happened, step by step", "Diễn biến từng bước")}{run?.result && <span className="text-[13px] font-normal text-soft tabular-nums">{seconds(run.result.seconds)}</span>}</h2>
      {!beats.length && <p className="px-5 pb-5 text-soft">{say("Ask a question. Every model call, tool call and document will be listed here.", "Đặt một câu hỏi. Mỗi lần gọi mô hình, gọi công cụ và mở tài liệu sẽ hiện ở đây.")}</p>}
      <ol ref={list} className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {beats.map((b, i) => {
          const row = loopRow(run!, i, lang);
          const nested = b.kind === "tool" || b.kind === "playbook";
          const color = isBad(b) ? "bg-stop" : WHO[beatWho(b)];
          return (
            <motion.li key={b.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
              <button type="button" onClick={() => onPick(i)} aria-current={i === focus ? "step" : undefined} className={`grid w-full ${b.step ? "grid-cols-[minmax(0,1fr)_4rem_2.9rem] 2xl:grid-cols-[minmax(0,1fr)_6rem_3.2rem]" : ""} items-center gap-3 rounded-xl py-2 pr-3 text-left ${nested ? "pl-9" : "pl-3"} ${i === focus ? "bg-ink/[0.06]" : "hover:bg-ink/[0.03]"}`}>
                <span className="flex min-w-0 gap-2.5">
                  <span className={`relative mt-[0.42rem] size-2 shrink-0 rounded-full ${color}`}>{b.running && <motion.span className={`absolute inset-0 rounded-full ${color}`} animate={{ opacity: [0.5, 0], scale: [1, 2.8] }} transition={{ duration: 1.2, repeat: Infinity }} />}</span>
                  <span className="min-w-0">
                    <span className={`block leading-snug break-words ${nested ? "font-mono text-[12.5px] font-medium" : "text-sm font-medium"}`}>{row.label}</span>
                    <span className={`block text-[13px] leading-snug ${isBad(b) ? "text-stop" : "text-soft"}`}>{row.detail}</span>
                  </span>
                </span>
                {b.step && (
                  <>
                    <span aria-hidden className="relative h-1.5 rounded-full bg-ink/[0.05]"><motion.span initial={{ width: 0 }} animate={{ left: `${(100 * b.t) / end}%`, width: `${(100 * b.step.seconds) / end}%` }} className={`absolute inset-y-0 min-w-1 rounded-full ${color}`} /></span>
                    <span className="text-right text-xs text-soft tabular-nums">{seconds(b.step.seconds)}</span>
                  </>
                )}
              </button>
              {row.calls && row.calls.length > 0 && (
                <ul className="mb-1 ml-[3.4rem] space-y-0.5 border-l border-line pl-3 font-mono text-xs text-soft">
                  {row.calls.slice(0, 4).map((c) => <li key={c} className="break-words">{c}</li>)}
                  {row.calls.length > 4 && <li className="font-sans">{say(`and ${row.calls.length - 4} more`, `và ${row.calls.length - 4} lệnh nữa`)}</li>}
                </ul>
              )}
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}

// ---- inside one part ----------------------------------------------------------
function Inspector({ p, run, recorded, focus, lang, model }: { p: Part; run?: Run; recorded: boolean; focus: number; lang: Lang; model: string }) {
  const { name, how, code } = part(p, lang);
  const beat = run && beatFor(p, run, focus);
  return (
    <section aria-label={name} className={`${CARD} min-h-64 overflow-y-auto`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={`${p}-${beat?.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className="@container space-y-5 px-6 pt-4 pb-6">
          <header>
            <h2 className="text-[17px] font-semibold">{name}</h2>
            <p className="mt-1 max-w-[70ch] text-sm text-soft">{how}</p>
          </header>
          <Inside p={p} run={run} recorded={recorded} beat={beat} lang={lang} model={model} />
          <p className="font-mono text-xs whitespace-pre-line text-soft">{code}</p>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function Inside({ p, run, recorded, beat, lang, model }: { p: Part; run?: Run; recorded: boolean; beat?: Beat; lang: Lang; model: string }) {
  const say = sayIn(lang);
  const step = beat?.step;
  const tr = step?.trace;
  switch (p) {
    case "chat":
      return run?.start ? <Facts items={[[say("Model", "Mô hình"), run.start.model], [say("Earlier questions sent along", "Câu hỏi trước gửi kèm"), String(run.start.history_turns)], [say("Expert playbooks", "Quy trình chuyên gia"), run.start.playbooks ? say("On", "Bật") : say("Off", "Tắt")]]} /> : null;

    case "harness": {
      const last = run?.beats.findLast((b) => b.prompt && b.kind !== "find" && b.kind !== "section");
      const used = last?.step?.prompt_tokens;
      const limits = run?.start?.limits ?? { steps: 6, context: 8192 };
      return (
        <>
          {beat?.kind === "error" && <p className="rounded-xl bg-stop-wash px-4 py-3 text-sm">{message(beat.message!, lang)}</p>}
          <Facts items={[[say("Turns at most", "Số vòng tối đa"), String(limits.steps)], [say("Send-backs at most", "Số lần trả lại tối đa"), "1"], [say("Rewrites at most", "Số lần viết lại tối đa"), "1"], [say("Token limit", "Giới hạn token"), n(limits.context)]]} />
          {last?.prompt && (
            <Group title={say("What the model read last", "Nội dung mô hình đọc gần nhất")} note={used ? say(`${n(used)} of ${n(limits.context)} tokens`, `${n(used)} trên ${n(limits.context)} token`) : undefined}>
              {used && <Meter parts={[[used / limits.context, "bg-code"]]} />}
              <ol className="divide-y divide-line">{last.prompt.messages.map((m, i) => <Message key={i} m={m} lang={lang} />)}</ol>
            </Group>
          )}
        </>
      );
    }

    case "model": {
      if (!beat) return <Facts items={[[say("Model", "Mô hình"), model]]} />;
      const text = draftText(beat);
      const speed = step?.write_ms && step.output_tokens ? step.output_tokens / (step.write_ms / 1000) : null;
      return (
        <>
          {step && <Facts items={[[say("Tokens read", "Token đã đọc"), n(step.prompt_tokens)], [say("Tokens written", "Token đã viết"), n(step.output_tokens)], [say("Tokens written per second", "Token viết mỗi giây"), speed ? String(Math.round(speed)) : "–"], [say("Time", "Thời gian"), seconds(step.seconds)]]} />}
          <Group title={step?.tool_calls ? say("The tool it asks for", "Công cụ nó yêu cầu") : say("What it wrote", "Nội dung nó viết")}>
            {step?.tool_calls ? step.tool_calls.map((c, i) => <Code key={i} tone="model">{callText(c.name, c.arguments)}</Code>)
              : text ? <Lines text={text} className="max-w-[70ch]" /> : <p className="text-sm text-soft">{say("Reading", "Đang đọc")}</p>}
          </Group>
          {beat.kind === "find" || beat.kind === "section" ? <Group title={say("What it can choose from", "Những gì nó có thể chọn")}>
            <Tags items={[...LIBRARY[beat.kind === "find" ? 0 : 1].items, "none"]} on={beat.running ? [] : [beat.pick?.name ?? "none"]} />
          </Group> : beat.prompt && <Group title={say("Tools it can ask for", "Các công cụ nó có thể yêu cầu")}>
            {beat.prompt.tools.length ? <Tags items={beat.prompt.tools} on={step?.tool_calls?.map((c) => c.name)} /> : <p className="text-sm text-soft">{say("None: in this call it can only write.", "Không có: lần này nó chỉ được viết.")}</p>}
          </Group>}
        </>
      );
    }

    case "cache": {
      const calls = run ? modelCalls(run).filter((b) => b.step!.cached_tokens != null) : [];
      if (!calls.length) return null;
      const max = Math.max(...calls.map((b) => b.step!.prompt_tokens!));
      return (
        <Group title={say("Tokens the model had to read, call by call", "Số token mô hình phải đọc, từng lần gọi")} note={<span className="flex gap-4"><Key color="bg-code" text={say("Already read", "Đã đọc sẵn")} /><Key color="bg-model" text={say("New", "Phần mới")} /></span>}>
          <ul className="space-y-3">
            {calls.map((b) => {
              const s = b.step!;
              return (
                <li key={b.id} className="grid grid-cols-[9rem_1fr_auto] items-center gap-3 text-[13px]">
                  <span className="truncate">{loopRow(run!, b.id, lang).label}</span>
                  <Meter thick parts={[[s.cached_tokens! / max, "bg-code"], [(s.prompt_tokens! - s.cached_tokens!) / max, "bg-model"]]} />
                  <span className="min-w-28 text-right text-soft tabular-nums">{n(s.prompt_tokens! - s.cached_tokens!)} {say("new", "mới")}{s.read_ms != null && `, ${seconds(s.read_ms / 1000)}`}</span>
                </li>
              );
            })}
          </ul>
        </Group>
      );
    }

    case "permission": {
      const refused = tr?.refused;
      const order = ["tool", "arguments", "values"] as const;
      const state = (k: (typeof order)[number]) => (!beat ? null : !refused ? true : order.indexOf(k) < order.indexOf(refused) ? true : k === refused ? false : null);
      const checks: [boolean | null, string, string][] = [
        [state("tool"), say("The tool is on the list", "Công cụ có trong danh sách"), say("There are five: the four lookups and the one that runs a playbook. None can change data.", "Có năm công cụ: bốn mục tra cứu và một công cụ chạy quy trình. Không cái nào sửa được dữ liệu.")],
        [state("arguments"), say("The inputs are the ones this tool takes", "Tham số đúng loại công cụ này nhận"), say("Anything extra is refused, not ignored.", "Có tham số lạ thì từ chối, không bỏ qua.")],
        [state("values"), say("The values are real", "Giá trị có thật"), say("The hub, date or handbook section must exist.", "Hub, ngày hoặc mục sổ tay phải tồn tại.")],
        [beat && !refused ? true : null, say("The database is read-only", "Cơ sở dữ liệu chỉ đọc"), say("The SQL is written in advance, and the database itself refuses any change.", "Câu SQL viết sẵn, và chính cơ sở dữ liệu từ chối mọi thay đổi.")],
      ];
      return (
        <>
          {beat && <Code tone={refused ? "stop" : "code"}>{callText(beat.tool!, beat.args)}</Code>}
          <ul className="space-y-3">
            {checks.map(([ok, title, note], i) => (
              <motion.li key={title} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.09 }} className="flex gap-3">
                <Mark ok={ok} label={ok === null ? "" : ok ? say("Passed", "Đạt") : say("Refused", "Từ chối")} />
                <span className="text-sm leading-snug"><span className="font-medium">{title}</span><span className="block text-soft">{note}</span></span>
              </motion.li>
            ))}
          </ul>
          {refused && <p className="text-sm text-stop">{String(step!.result!.error)}</p>}
          <p className="max-w-[70ch] text-sm text-soft">{say("Not built yet: sign-in, and limits on which hubs a person may see. A pilot would use the customer's own single sign-on.", "Chưa làm: đăng nhập và phân quyền theo hub. Khi chạy thử thật, agent sẽ dùng hệ thống đăng nhập (single sign-on) của khách hàng.")}</p>
        </>
      );
    }

    case "rag": {
      const found = run ? picked(run) : [];
      const book = run?.beats.findLast((b) => b.tool === "read_handbook" && b.step?.result?.text);
      const play = run?.beats.findLast((b) => b.kind === "playbook" && b.step)?.step!.result;
      const plan = (play?.steps ?? play?.steps_per_hub) as string[] | undefined;
      return (
        <>
          <div className="grid gap-5 @lg:grid-cols-2">
            {LIBRARY.map((l) => <Group key={l.file} title={<code className="font-mono text-xs">{l.file}</code>}><Tags items={l.items} on={found} /></Group>)}
          </div>
          {plan && <Group title={say("Steps in this playbook", "Các bước trong quy trình này")}><ol className="list-inside list-decimal space-y-1 text-sm marker:text-soft">{plan.map((s) => <li key={s}>{s}</li>)}</ol></Group>}
          {book && <Group title={say("The text given to the model", "Nội dung đưa cho mô hình")} note={book.step!.trace?.source}><Lines text={String(book.step!.result!.text)} className="max-w-[70ch]" /></Group>}
          {run?.result && !found.length && <p className="text-sm text-soft">{say("No document was opened for this question.", "Câu này không cần mở tài liệu nào.")}</p>}
        </>
      );
    }

    case "data": {
      if (!step || !tr) return null;
      const notes = Object.entries(beat!.ruleNotes ?? {});
      return (
        <>
          <Code tone="code">{callText(beat!.tool!, beat!.args)}</Code>
          <Facts items={[[say("Rows read", "Dòng đã đọc"), n(tr.rows)], [say("SQL queries", "Câu SQL"), String(tr.sql?.length ?? 0)], [say("Time", "Thời gian"), seconds(step.seconds)], [say("Tables", "Bảng"), tables(tr.sql).join(", ") || "–"]]} />
          <div className="divide-y divide-line border-y border-line">
            {!!tr.sql?.length && <More title="SQL"><pre className="overflow-x-auto font-mono text-xs leading-relaxed">{tr.sql.join(";\n\n")};</pre></More>}
            {!!notes.length && <More title={say(`How this data was cleaned (${notes.length} rules)`, `Dữ liệu này đã được làm sạch thế nào (${notes.length} quy tắc)`)}><ul className="space-y-1.5 text-[13px]">{notes.map(([id, text]) => <li key={id} className="flex gap-3"><code className="w-6 shrink-0 font-mono text-xs leading-5 font-semibold">{id}</code>{text}</li>)}</ul></More>}
            <More title={say("Result sent to the model", "Kết quả gửi cho mô hình")}><pre className="overflow-x-auto font-mono text-xs leading-relaxed">{pretty(step.result)}</pre></More>
          </div>
        </>
      );
    }

    case "check": {
      if (!beat?.check) return null;
      const done = run!.result && beat.id === run!.beats.findLast((b) => b.check)!.id;
      const seen = done ? claims(run!).filter((c, i, all) => all.findIndex((o) => o.text === c.text) === i) : [];
      return (
        <>
          <NumberCheck beat={beat} lang={lang} className="max-w-[70ch]" />
          {seen.length > 0 && (
            <Group title={say("Where each number came from", "Mỗi con số đến từ đâu")}>
              <table className="w-full text-[13px]"><tbody>
                {seen.map((c) => <tr key={c.at} className="border-t border-line first:border-0"><td className="w-28 py-1.5 font-semibold tabular-nums">{c.text}</td><td className="py-1.5 text-soft">{sourceWords(c.source, run!.result as Result, lang)}</td></tr>)}
              </tbody></table>
            </Group>
          )}
        </>
      );
    }

    case "trace": {
      const r = run?.result;
      if (!r) return null;
      return (
        <>
          <Facts items={[[say("Time taken", "Thời gian chạy"), seconds(r.seconds)], [say("Model calls", "Số lần gọi mô hình"), String(r.model_calls)], [say("Tokens read", "Token đã đọc"), n(r.tokens.prompt)], [say("Tokens written", "Token đã viết"), n(r.tokens.output)], [say("Prompt version", "Phiên bản prompt"), run!.start?.prompt_version ?? "–"]]} />
          {!recorded && <Group title={say("Open this run again", "Mở lại lượt chạy này")}><Code>{`python3 ask.py --trace ${r.trace_id}`}</Code></Group>}
        </>
      );
    }
  }
}

// ---- small pieces -------------------------------------------------------------
const Facts = ({ items }: { items: [string, string][] }) => (
  <dl className="flex flex-wrap gap-x-9 gap-y-3">
    {items.map(([k, v]) => <div key={k} className="flex min-w-0 flex-col-reverse"><dt className="text-xs text-soft">{k}</dt><dd className="text-[17px] leading-snug font-semibold tabular-nums">{v}</dd></div>)}
  </dl>
);
const Group = ({ title, note, children }: { title: ReactNode; note?: ReactNode; children: ReactNode }) => (
  <section className="space-y-2">
    <h3 className="flex flex-wrap items-baseline justify-between gap-x-4 text-[13px] font-semibold tracking-normal">{title}{note && <span className="font-normal text-soft tabular-nums">{note}</span>}</h3>
    {children}
  </section>
);
const Code = ({ children, tone }: { children: ReactNode; tone?: "model" | "code" | "stop" }) => (
  <code className={`block w-fit max-w-full rounded-lg px-3 py-2 font-mono text-[12.5px] break-words ${tone ? { model: "bg-model-wash", code: "bg-code-wash", stop: "bg-stop-wash" }[tone] : "bg-wash"}`}>{children}</code>
);
const Tags = ({ items, on = [] }: { items: string[]; on?: string[] }) => (
  <ul className="flex flex-wrap gap-1.5">
    {items.map((x) => <li key={x} className={`rounded-full px-3 py-1 font-mono text-xs ${on.includes(x) ? "bg-code font-semibold text-white" : "bg-wash text-soft"}`}>{x}{on.includes(x) && " ✓"}</li>)}
  </ul>
);
const Key = ({ color, text }: { color: string; text: string }) => <span className="flex items-center gap-1.5"><span aria-hidden className={`size-2 rounded-full ${color}`} />{text}</span>;
const Meter = ({ parts, thick }: { parts: [number, string][]; thick?: boolean }) => (
  <div aria-hidden className={`flex gap-0.5 overflow-hidden rounded-full bg-ink/[0.06] ${thick ? "h-3" : "h-1.5"}`}>
    {parts.map(([share, color], i) => <motion.span key={i} initial={{ width: 0 }} animate={{ width: `${100 * share}%` }} transition={{ duration: 0.5, delay: i * 0.1 }} className={`${color} min-w-0.5`} />)}
  </div>
);
const Mark = ({ ok, label }: { ok: boolean | null; label: string }) => (
  <span role="img" aria-label={label} className={`mt-px grid size-[18px] shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${ok === null ? "border border-line" : ok ? "bg-code" : "bg-stop"}`}>{ok === null ? "" : ok ? "✓" : "✕"}</span>
);
const More = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className="group py-2.5">
    <summary className="flex list-none items-center justify-between rounded text-sm font-medium [&::-webkit-details-marker]:hidden">{title}<span aria-hidden className="text-soft transition-transform group-open:rotate-90">›</span></summary>
    <div className="pt-3">{children}</div>
  </details>
);

const ROLE: Record<string, Two> = { system: ["Instructions", "Chỉ dẫn"], user: ["User", "Người dùng"], assistant: ["Model", "Mô hình"], tool: ["Tool result", "Kết quả công cụ"] };
function Message({ m, lang }: { m: PromptMessage; lang: Lang }) {
  return (
    <li>
      <details className="group py-2">
        <summary className="grid list-none grid-cols-[7.5rem_1fr_auto] items-center gap-3 rounded text-[13px] [&::-webkit-details-marker]:hidden">
          <span className="font-medium">{ROLE[m.role] ? pick(lang, ROLE[m.role]) : m.role}</span>
          <span className="truncate text-soft">{m.tool ? `${m.tool}: ` : ""}{m.content.slice(0, 160)}</span>
          <span aria-hidden className="text-soft transition-transform group-open:rotate-90">›</span>
        </summary>
        <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-wash p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">{m.content}</pre>
      </details>
    </li>
  );
}
