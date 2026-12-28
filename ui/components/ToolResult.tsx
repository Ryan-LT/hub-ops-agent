"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { argWords, findingWords, type Lang, message, toolName, ui, word } from "@/lib/copy";
import { type Json, pace, type Step, type Visit } from "@/lib/run";

/* eslint-disable @typescript-eslint/no-explicit-any -- tool results are free-form JSON from Python */

/** One labelled bar. `mark` draws a reference tick on the same scale. */
function Bar({ label, value, max, text, color = "bg-code", mark, note, wide, i = 0 }: { label: string; value: number; max: number; text: string; color?: string; mark?: number; note?: string; wide?: boolean; i?: number }) {
  return (
    <div className={`grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-[13px] ${wide ? "@xl:grid-cols-[11.5rem_1fr_auto]" : "@md:grid-cols-[7.5rem_1fr_auto]"}`}>
      <span className="leading-tight">{label}</span>
      <span className="relative h-3.5">
        <motion.span initial={{ width: 0 }} animate={{ width: `${(100 * value) / max}%` }} transition={{ duration: 0.6, delay: i * 0.07, ease: "easeOut" }} className={`absolute inset-y-0 left-0 rounded-r-[4px] ${color}`} />
        {mark !== undefined && <span aria-hidden className="absolute -inset-y-1 border-l-[1.5px] border-dashed border-soft" style={{ left: `${(100 * mark) / max}%` }} />}
      </span>
      <span className={`${note ? "min-w-22" : "min-w-16"} text-right font-medium tabular-nums`}>{/* one width, so the bars of a chart share a scale */}{text}{note && <span className="ml-2 font-normal text-soft">{note}</span>}</span>
    </div>
  );
}
const Panel = ({ title, children, note, keep }: { title: string; children: ReactNode; note?: string; keep?: boolean }) => (
  <section className="min-w-0 space-y-2 @4xl:space-y-1.5">
    <h4 data-keep={keep} className="text-[13px] leading-snug font-semibold">{title}{note && <span className="block text-xs font-normal text-soft @4xl:ml-2 @4xl:inline">{note}</span>}</h4>
    {children}
  </section>
);
/** Text as it reads: no Markdown signs, points with a bullet, and two columns when there is room. `line` draws one line. */
export function Lines({ text, line = (s) => s, tail, className = "max-w-prose @2xl:max-w-none @2xl:columns-2 @2xl:gap-10" }: { text: string; line?: (s: string) => ReactNode; tail?: ReactNode; className?: string }) {
  const lines = text.replaceAll("**", "").split("\n").filter((l) => l.trim());
  return (
    <div className={`text-sm leading-relaxed ${className}`}>
      {lines.map((l, i) => {
        const [, indent, rest] = l.match(/^(\s*)[-*•] (.*)/) ?? [];
        return (
          <div key={i} className="flex break-inside-avoid gap-2 pb-1" style={{ paddingLeft: indent ? 14 : 0 }}>
            {rest !== undefined && <span aria-hidden className="text-soft">•</span>}
            <div className="min-w-0">{line(rest ?? l)}{i === lines.length - 1 && tail}</div>
          </div>
        );
      })}
    </div>
  );
}
const pct = (n: number) => `${n.toFixed(1)}%`;
const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}`;

const CHIP: Record<string, string> = {
  short: "bg-stop-wash text-stop", "act today": "bg-stop-wash text-stop",
  tight: "bg-tight-wash text-tight", "this week": "bg-tight-wash text-tight",
  ok: "bg-code-wash text-code", watch: "bg-wash text-soft",
};
const Chip = ({ kind, lang, by }: { kind: string; lang: Lang; by?: number }) => (
  <span className={`inline-block shrink-0 rounded-full px-2 py-px text-xs font-semibold whitespace-nowrap ${CHIP[kind] ?? "bg-wash text-soft"}`}>{word(kind, lang)}{by ? (lang === "vi" ? ` ${by}` : ` by ${by}`) : ""}</span>
);

/** What a query returned, drawn for someone who does not read JSON. `slim`: no headings (still read out) and no advice, for the card under the scene. */
export default function ToolResult({ slim, ...props }: { step: Step; lang: Lang; brief?: boolean; slim?: boolean }) {
  return slim ? <div className="[&_[data-more]]:hidden [&_h4:not([data-keep])]:sr-only"><Drawn {...props} /></div> : <Drawn {...props} />;
}

function Drawn({ step, lang, brief }: { step: Step; lang: Lang; brief?: boolean }) {
  const t = ui(lang);
  const r = step.result as any;
  if (!r) return null;
  if (r.error) return <p className="rounded bg-stop-wash px-3 py-2 text-sm"><span className="font-semibold">{t("sentBack")}</span> {r.error}</p>;
  if (step.tool === "failed_deliveries" && r.attempts) {
    const hubs: any[] = r.by_hub ?? [
      { hub: t("thisPeriod"), failed_rate_pct: r.failed_rate_pct, change_pct_points: r.change_pct_points },
      ...(r.previous_period ? [{ hub: t("before"), failed_rate_pct: r.previous_period.failed_rate_pct }] : []),
    ];
    const max = Math.max(20, ...hubs.map((h) => h.failed_rate_pct));
    return (
      <div className="grid gap-6 @xl:grid-cols-2">
        <Panel title={r.by_hub ? t("byHub") : `${t("byHub")}, ${word(r.hub, lang)}`} note={`${t("target")} ${r.target_pct}% ${t("change")}`}>
          {hubs.map((h, i) => <Bar key={h.hub} i={i} label={word(h.hub, lang)} value={h.failed_rate_pct} max={max} mark={r.target_pct} text={pct(h.failed_rate_pct)} color={h.failed_rate_pct > r.target_pct ? "bg-stop" : "bg-code"} note={h.change_pct_points != null ? signed(h.change_pct_points) : undefined} />)}
        </Panel>
        <Panel title={t("reasons")} note={t("reasonShare")}>
          {r.top_reasons.map((x: any, i: number) => <Bar key={x.reason} i={i} label={word(x.reason, lang)} value={x.share_of_failed_pct} max={Math.max(50, r.top_reasons[0].share_of_failed_pct)} text={pct(x.share_of_failed_pct)} color="bg-kraft" wide />)}
        </Panel>
      </div>
    );
  }
  if (step.tool === "staffing_gap" && r.hubs) {
    const max = Math.max(...r.hubs.map((h: any) => Math.max(h.confirmed_shippers, h.target_with_buffer ?? 0))) * 1.05;
    return (
      <Panel title={t("confirmed")} note={t("halfShift")}>
        {r.hubs.map((h: any, i: number) => {
          const status = h.status.split(":")[0];
          return (
            <div key={h.hub} className="grid items-center gap-x-3 gap-y-1 @md:grid-cols-[1fr_9.5rem] @2xl:grid-cols-[1fr_13.5rem] @4xl:grid-cols-[1fr_16rem]">
              <Bar i={i} label={word(h.hub, lang)} value={h.confirmed_shippers} max={max} mark={h.required_shippers} color={status === "short" ? "bg-stop" : status === "tight" ? "bg-[#ff9f0a]" : status === "ok" ? "bg-code" : "hatched"}
                text={h.required_shippers != null ? `${h.confirmed_shippers} / ${h.required_shippers}` : `${h.confirmed_shippers} / ?`} />
              {h.required_shippers != null ? <span><Chip kind={status} lang={lang} by={h.short_by} /></span> : <span className="text-xs leading-tight text-soft">{t(h.status.endsWith("no roster") ? "noRoster" : "noForecast")}</span>}
            </div>
          );
        })}
      </Panel>
    );
  }
  if (step.tool === "early_attrition" && r.cohorts) {
    return (
      <div className="grid gap-6 @xl:grid-cols-2">
        <Panel title={t("cohorts")} note={r.cohorts.some((c: any) => !c.complete) ? t("incomplete") : undefined}>
          {r.cohorts.map((c: any, i: number) => <Bar key={c.month} i={i} label={word(c.month, lang)} value={c.rate_pct ?? c.rate_so_far_pct} max={Math.max(40, ...r.cohorts.map((o: any) => o.rate_pct ?? o.rate_so_far_pct))} text={pct(c.rate_pct ?? c.rate_so_far_pct)} color={c.complete ? "bg-code" : "hatched"} />)}
        </Panel>
        <Panel title={t("recentHubs")} note={`${t("hired")} ${r.by_hub_recent.hires.split(" to ").map((d: string) => word(d.slice(0, 7), lang)).join(" – ").replaceAll("Tháng", "tháng")}. ${t("highest")}`}>
          {r.by_hub_recent.hubs.map((h: any, i: number) => <Bar key={h.hub} i={i} label={word(h.hub, lang)} value={h.rate_pct} max={Math.max(60, r.by_hub_recent.hubs[0].rate_pct)} text={pct(h.rate_pct)} color={i ? "bg-code" : "bg-stop"} />)}
        </Panel>
      </div>
    );
  }
  if (step.tool === "read_handbook") return <Lines text={r.text} />;
  if (step.tool === "run_playbook") return r.hubs ? <Review result={r} lang={lang} brief={brief} /> : <Findings result={r} lang={lang} most={brief ? 2 : undefined} />;
  return <p className="text-sm">{r.note ? message(r.note, lang) : r.data_notes?.join(". ")}</p>;
}

/** `most`: show this many, and say how many more there are. */
function Findings({ result, lang, most }: { result: any; lang: Lang; most?: number }) {
  const all = Array.isArray(result.findings) ? result.findings : [], found = all.slice(0, most);
  if (!found.length) return <p className="text-sm">{ui(lang)("nothingFlagged")}</p>;
  return (
    <ol className="space-y-2.5">
      {found.map((f: any, i: number) => {
        const [finding, next] = findingWords(f, lang);
        return (
        <motion.li key={f.rule} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="grid grid-cols-[6.75rem_1fr] gap-3 text-[13.5px] leading-snug">
          <span><Chip kind={f.severity} lang={lang} /></span>
          <span>{finding}<span data-more className="mt-0.5 block text-soft"><span className="font-semibold">{ui(lang)("nextStep")}:</span> {next}</span></span>
        </motion.li>
        );
      })}
      {all.length > found.length && <li className="pl-[6.25rem] text-[13px] text-soft">+ {all.length - found.length} {ui(lang)("more")}</li>}
    </ol>
  );
}

function Review({ result, lang, brief }: { result: any; lang: Lang; brief?: boolean }) {
  const max = Math.max(1, ...result.hubs.map((h: any) => h.priority));
  return (
    <div className="space-y-4">
      <Panel keep title={`${word(result.hubs[0].hub, lang)} ${ui(lang)("firstHub")}`}>
        <Findings result={result.hubs[0]} lang={lang} most={brief ? 2 : 3} />
      </Panel>
      {!brief && <Panel title={ui(lang)("priority")}>
        {result.hubs.map((h: any, i: number) => <Bar key={h.hub} i={i} label={word(h.hub, lang)} value={h.priority} max={max} text={String(h.priority)} color={i ? "bg-code" : "bg-stop"} />)}
      </Panel>}
    </div>
  );
}

const Tick = ({ n, delay }: { n: number; delay: number | null }) => (
  <motion.span initial={delay === null ? false : { backgroundColor: "#ffffff", color: "#6a6a6f" }} animate={{ backgroundColor: "#1d7a35", color: "#ffffff" }} transition={{ delay: delay ?? 0, duration: 0.2 }}
    className="grid size-5 shrink-0 place-items-center rounded-full border border-code text-xs font-semibold">{n}</motion.span>
);

/** The lookups the playbook makes, ticked off as the parcel reaches them, then its rules. */
export function Plan({ visits, lang, done }: { visits: Visit[]; lang: Lang; done: boolean }) {
  const t = ui(lang);
  const step = pace(visits);
  const tick = (n: number) => <Tick n={n} delay={done ? null : (n + 0.85) * step} />; // stop 0 is the shelf, so lookup n is stop n
  const hubs = [...new Set(visits.flatMap((v) => v.hub ?? []))];
  const at = (v: Visit) => visits.indexOf(v) + 1;
  const name = ({ tool, hub: _, ...when }: Visit) => [toolName(tool, lang), argWords(when, lang)].filter(Boolean).join(", ");
  const rules = <li className="flex items-center gap-2">{tick(visits.length + 1)}{t("nineRules")}</li>;
  if (hubs.length < 2) return (
    <Panel title={t("order")}>
      <ol className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {visits.map((v) => <li key={at(v)} className="flex items-center gap-2">{tick(at(v))}{name(v)}</li>)}
        {rules}
      </ol>
    </Panel>
  );
  const shared = visits.filter((v) => !v.hub), own = visits.filter((v) => v.hub);
  return (
    <Panel title={t("order")}>
      <table className="text-left text-[13px]">
        <thead><tr><td />{own.filter((v) => v.hub === hubs[0]).map((v) => <th key={at(v)} scope="col" className="pr-6 pb-1 font-normal text-soft">{name(v)}</th>)}</tr></thead>
        <tbody>
          {hubs.map((h) => (
            <tr key={h}><th scope="row" className="pr-6 font-medium whitespace-nowrap">{word(h, lang)}</th>{own.filter((v) => v.hub === h).map((v) => <td key={at(v)} className="py-px pr-6">{tick(at(v))}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <ol className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">{shared.map((v) => <li key={at(v)} className="flex items-center gap-2">{tick(at(v))}{name(v)}, {word("all", lang)}</li>)}{rules}</ol>
    </Panel>
  );
}

export const pretty = (value: Json | unknown) => JSON.stringify(value, null, 2);
