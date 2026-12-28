"use client";

import { type ReactNode, type SyntheticEvent, useId, useMemo } from "react";
import { type Lang, sourceWords, ui } from "@/lib/copy";
import { claims, type Run } from "@/lib/run";

/** Moves a number's note sideways so the edge of the chat never cuts it. */
function keepInside(e: SyntheticEvent<HTMLElement>) {
  const note = e.currentTarget.lastElementChild as HTMLElement, chat = note.closest("aside")!.getBoundingClientRect();
  note.style.marginLeft = "0";
  const { left, right } = note.getBoundingClientRect();
  note.style.marginLeft = `${Math.max(chat.left + 8 - left, Math.min(0, chat.right - 8 - right))}px`;
}

/** The answer text: bold, bullets, and a source behind every number. */
export default function Answer({ run, lang, onNumber }: { run: Run; lang: Lang; onNumber: (call: number) => void }) {
  const r = run.result!;
  const id = useId();
  const answer = r.blocked ? `${ui(lang)("blocked")}${r.number_check.ungrounded.join(", ")}.` : r.answer;
  const blocks = useMemo(() => {
    let at = 0;
    return answer.split("\n").map((line) => {
      const start = at;
      at += line.length + 1;
      const bullet = line.match(/^(\s*)[-*•] /);
      return { start: start + (bullet?.[0].length ?? 0), text: line.slice(bullet?.[0].length ?? 0), indent: bullet ? (bullet[1].length ? 2 : 1) : 0 };
    }).filter((b) => b.text.trim());
  }, [answer]);

  const found = useMemo(() => claims(run), [run]);

  const numbers = (text: string, start: number): ReactNode[] => {
    const out: ReactNode[] = [];
    let done = 0;
    for (const { text: shown, at, source: s } of found) {
      const i = at - start;
      if (i < done || i + shown.length > text.length) continue;
      const open = text[i - 1] === "(" && i > done ? "(" : ""; // brackets stay on the number's line
      out.push(text.slice(done, i - open.length));
      const close = text.slice(i + shown.length).match(/^[).,;:]*/)![0];
      const where = sourceWords(s, run.result!, lang);
      const call = typeof s.call === "number" && s.call < run.result!.tool_calls.length ? s.call : null;
      out.push(
        <span key={at} className="whitespace-nowrap">{open}<button type="button" tabIndex={0 /* Safari only focuses a tapped button that has one */} aria-describedby={id + at} onClick={() => call !== null && onNumber(call)} onMouseEnter={keepInside} onFocus={keepInside}
          className={`group relative rounded-md whitespace-nowrap px-0.5 font-medium text-ink ${s.call === null ? "bg-wash" : "bg-code-wash"} ${call === null ? "cursor-help" : "hover:bg-code hover:text-white"}`}>
          {shown}
          <span role="tooltip" id={id + at} className={`pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 hidden w-max max-w-56 -translate-x-1/2 rounded-lg whitespace-normal bg-ink px-2.5 py-1.5 text-left text-xs leading-snug font-normal text-white group-hover:block group-focus-visible:block ${call === null ? "group-focus:block" : ""}`}>
            {s.call !== null && <span className="text-white/65">{ui(lang)("foundIn")} </span>}{where}
          </span>
        </button>{close}</span>,
      );
      done = i + shown.length + close.length;
    }
    out.push(text.slice(done));
    return out;
  };
  const inline = (text: string, start: number) => {
    let at = start;
    return text.split(/(\*\*)/).reduce<{ bold: boolean; nodes: ReactNode[] }>((acc, part) => {
      if (part === "**") acc.bold = !acc.bold;
      else acc.nodes.push(acc.bold ? <strong key={at} className="font-bold">{numbers(part, at)}</strong> : <span key={at}>{numbers(part, at)}</span>);
      at += part.length;
      return acc;
    }, { bold: false, nodes: [] }).nodes;
  };

  return (
    <div className="space-y-2.5 text-[15.5px]">
      {blocks.map((b) => b.indent ? (
        <div key={b.start} className="flex gap-2" style={{ paddingLeft: (b.indent - 1) * 16 }}>
          <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-ink" />
          <div>{inline(b.text, b.start)}</div>
        </div>
      ) : <p key={b.start}>{inline(b.text, b.start)}</p>)}
    </div>
  );
}
