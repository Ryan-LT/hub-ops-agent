"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { argWords, draftText, type Lang, pick, type Place, PLAYBOOK_FOR, station, toolName, ui, word } from "@/lib/copy";
import { FIVE_RULES } from "@/lib/harness";
import { unfound } from "@/lib/readout";
import { type Beat, figures, type Run } from "@/lib/run";
import { LIBRARY } from "@/lib/tech";
import ToolResult, { Lines, Plan } from "./ToolResult";

/** A number takes the same room before and after it is checked, so no line moves when it is stamped. */
const NUMBER = "rounded-md px-0.5 font-semibold whitespace-nowrap";
const unchecked = (s: string) => figures(s).map((f, i) => f.checked ? <span key={i} className={NUMBER}>{f.text}</span> : f.text);

/** What a step shows, under a line that says what it is. */
const Shown = ({ caption, color = "text-soft", children }: { caption?: ReactNode; color?: string; children: ReactNode }) => (
  <figure>
    {caption && <figcaption className={`mb-2 text-[13px] leading-snug font-semibold ${color}`}>{caption}</figcaption>}
    {children}
  </figure>
);

/** The visible outcome of one step. Shared by the card under the scene, which is `slim`: the presenter does the explaining, the replay, which has little room and is `brief`, and the How it works page, which is `bare`: it has its own captions. */
export default function StepBody({ beat, run, lang, bare, brief, slim }: { beat: Beat; run: Run; lang: Lang; bare?: boolean; brief?: boolean; slim?: boolean }) {
  const t = ui(lang);
  switch (beat.kind) {
    case "question":
      return (
        <>
          <p className={`text-xl leading-snug font-medium text-balance ${slim ? "mb-2" : "mb-4"}`}>“{run.question}”</p>
          <Shown caption={t("sentAlong")}>
            <ol className="list-inside list-decimal gap-10 space-y-0.5 text-sm marker:text-soft @2xl:columns-2">{FIVE_RULES.map((r) => <li key={r[0]}>{pick(lang, r)}</li>)}</ol>
          </Shown>
        </>
      );
    case "find":
    case "section": {
      const books = beat.kind === "find";
      return ( // a list and not chips: chips here were taken for buttons
        <Shown caption={!bare && t(books ? "library" : "sections")}>
          <ul className={`gap-x-12 text-sm ${slim ? "@2xl:grid @2xl:grid-cols-2" : "max-w-2xl @4xl:grid @4xl:max-w-5xl @4xl:grid-cols-2"}`}>
            {LIBRARY[books ? 0 : 1].items.map((n) => {
              const chosen = beat.pick?.name === n;
              return (
                <li key={n} className={`grid grid-cols-[1fr_auto] items-center gap-x-6 border-line not-first:border-t ${slim ? "@2xl:nth-2:border-t-0" : "@4xl:nth-2:border-t-0"} ${slim ? "py-1" : books ? "py-2.5" : "py-1 tall:py-1.5"}`}>
                  <div>
                    <p className={`first-letter:uppercase ${chosen ? "font-semibold" : ""}`}>{word(n, lang)}{chosen && beat.pick?.hub && `: ${word(beat.pick.hub, lang)}`}</p>
                    {books && <p className="text-[13px] text-soft">{pick(lang, PLAYBOOK_FOR[n])}</p>}
                  </div>
                  {!beat.running && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`text-[13px] whitespace-nowrap ${chosen ? "font-semibold text-model" : "text-soft"}`}>{chosen ? `✓ ${t("chosen")}` : t("notChosen")}</motion.span>}
                </li>
              );
            })}
          </ul>
        </Shown>
      );
    }
    case "think":
    case "rewrite": {
      const calls = beat.step?.tool_calls;
      if (calls?.length) return (
        <Shown caption={!bare && t("request")}>
          <ul className={slim ? "grid gap-x-12 gap-y-1.5 @2xl:grid-cols-2" : "max-w-2xl space-y-3"}>
            {calls.map((c, i) => (
              <motion.li key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <p className="text-lg font-semibold">{toolName(c.name, lang)}{argWords(c.arguments, lang) && `: ${argWords(c.arguments, lang)}`}</p>
                <p className="text-sm text-soft">{station(c.name as Place, lang).what}</p>
              </motion.li>
            ))}
          </ul>
        </Shown>
      );
      const text = draftText(beat);
      if (!text) return <Dots />;
      return (
        <Shown caption={!bare && t("draft")} color="text-model">
          <Lines text={text} line={unchecked} tail={beat.running && <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-model" />} />
        </Shown>
      );
    }
    case "tool":
      return beat.step && !beat.running ? <ToolResult step={beat.step} lang={lang} slim={slim} /> : <Dots code />;
    case "playbook":
      return (
        <div className="space-y-4">
          {(beat.running || (!!beat.args?.hub && !slim)) && <Plan visits={beat.visits ?? []} lang={lang} done={!beat.running} />}
          {beat.step && !beat.running && <ToolResult step={beat.step} lang={lang} brief={brief} slim={slim} />}
        </div>
      );
    case "check":
      return (
        <Shown caption={!bare && (beat.check!.checked || !beat.check!.ok ? `${t("green")}${beat.check!.ok ? "" : ` ${t("red")}`}` : t("noNumbers"))}>
          <NumberCheck beat={beat} lang={lang} />
        </Shown>
      );
    case "answer": { // the evidence behind it
      const seen = run.beats.findLast((b) => b.step?.tool && !("error" in b.step.result!))?.step;
      return seen ? <Shown caption={!slim && t(beat.blocked ? "lookedUp" : "basedOn")}><ToolResult step={seen} lang={lang} brief={brief} slim={slim} /></Shown> : <p className="text-soft">{t("noEvidence")}</p>;
    }
    case "nudge":
      return (
        <Shown caption={t(beat.refusal ? "refusedEarly" : "nudge")} color="text-stop">
          <Lines text={draftText(run.beats[beat.id - 1])} line={(s) => beat.refusal ? <span className="text-soft">{unchecked(s)}</span> : <s className="text-soft">{unchecked(s)}</s>} />
        </Shown>
      );
    default:
      return null;
  }
}

function Dots({ code }: { code?: boolean }) {
  return (
    <div className="flex gap-1.5 py-2" aria-hidden>
      {[0, 1, 2].map((i) => <motion.span key={i} className={`size-2 rounded-full ${code ? "bg-code" : "bg-model"}`} animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }} />)}
    </div>
  );
}

/** The draft with every number stamped found or not found, one after the other. */
export function NumberCheck({ beat, lang, className }: { beat: Beat; lang: Lang; className?: string }) {
  const check = beat.check!;
  let n = 0;
  return (
    <Lines text={beat.draft!} className={className} line={(s) =>
      figures(s).map(({ text: part, checked }, i) => {
        if (!checked) return part;
        const bad = unfound(part, check);
        const delay = 0.6 + Math.min(n++, 14) * 0.07;
        return (
          <motion.span key={i} initial={{ backgroundColor: "#ffffff00", color: "#1d1d1f" }} animate={{ backgroundColor: bad ? "#d70015" : "#e5f4e9", color: bad ? "#ffffff" : "#1d1d1f" }} transition={{ delay, duration: 0.2 }}
            className={NUMBER}>{part}<span className="sr-only">{bad ? ui(lang)("noSource") : ""}</span></motion.span>
        );
      })} />
  );
}
