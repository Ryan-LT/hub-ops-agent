import { type Lang, word } from "./copy.ts";
import type { DOCKS } from "./route.ts";
import { type Beat, type Check, figures } from "./run.ts";

/* eslint-disable @typescript-eslint/no-explicit-any -- tool results are free-form JSON from Python */

type Dock = (typeof DOCKS)[number];
export interface Readout { hub: string; value: string; alert: boolean | null } // alert: worse than it should be; null: nobody can tell

/** The one figure each lookup is remembered by, for the screen of its machine on the floor: of the hub that was asked about,
 *  or of the worst one. A lookup without such a figure has none, and its screen says nothing. */
export function readouts(b: Beat, lang: Lang): Partial<Record<Dock, Readout>> {
  const r = b.step?.result as any;
  if (!r || r.error) return {};
  const out: Partial<Record<Dock, Readout>> = {};
  const put = (dock: Dock, hub: string | undefined, value: string | null, alert: boolean | null) => { if (value) out[dock] = { hub: hub ? word(hub, lang) : "", value, alert }; };
  const pct = (n: unknown) => (typeof n === "number" ? `${n.toFixed(1)}%` : null);
  const gap = (short: unknown, unknown: unknown) => {
    if (unknown) return lang === "vi" ? "chưa có dự báo" : "no forecast";
    if (typeof short !== "number") return null;
    return short > 0 ? (lang === "vi" ? `thiếu ${short}` : `${short} short`) : lang === "vi" ? "đủ người" : "enough";
  };
  if (b.kind === "playbook") {
    const top = r.facts ? r : r.hubs?.[0]; // the hub it ranked first
    const f = top?.facts;
    if (!f) return {};
    put("failed_deliveries", top.hub, pct(f.rate), f.rate > f.target);
    put("staffing_gap", top.hub, gap(f.short_by, f.forecast_missing), f.forecast_missing ? null : f.short_by > 0);
    put("early_attrition", top.hub, pct(f.attrition_rate), f.attrition_rate > f.attrition_company);
  } else if (b.tool === "failed_deliveries") {
    const worst = r.by_hub?.find((h: any) => h.hub === r.highest_rate_hub);
    put(b.tool, worst?.hub ?? (r.hub === "all hubs" ? undefined : r.hub), pct(worst?.failed_rate_pct ?? r.failed_rate_pct), (worst?.failed_rate_pct ?? r.failed_rate_pct) > r.target_pct);
  } else if (b.tool === "staffing_gap" && r.hubs?.length) {
    const worst = r.hubs.reduce((a: any, h: any) => ((h.short_by ?? 0) > (a.short_by ?? 0) ? h : a));
    put(b.tool, worst.hub, gap(worst.short_by, String(worst.status).startsWith("unknown")), String(worst.status).startsWith("unknown") ? null : worst.short_by > 0);
  } else if (b.tool === "early_attrition") {
    const worst = r.by_hub_recent?.hubs?.[0];
    put(b.tool, worst?.hub, pct(worst?.rate_pct ?? r.cohorts?.findLast((c: any) => c.complete)?.rate_pct), !!worst);
  }
  return out;
}

/** What a lookup found, as something to count with the eyes on top of its machine. Only figures from the result, never made up:
 *  a playbook passes on fewer of them than the lookup itself, so its pictures are simpler. */
export type Picture =
  | { kind: "bars"; bars: { value: number; alert: boolean }[]; line?: number } // line: the target
  | { kind: "crew"; here: number; missing: number } // one figure for each shipper; `here` can end in .5
  | { kind: "leavers"; stayed: number; left: number };

export function pictures(b: Beat): Partial<Record<Dock, Picture>> {
  const r = b.step?.result as any;
  if (!r || r.error) return {};
  const out: Partial<Record<Dock, Picture>> = {};
  const bars = (dock: Dock, values: (number | null | undefined)[], line?: number, alert = (v: number) => line !== undefined && v > line) => {
    const known = values.filter((v) => typeof v === "number");
    if (known.length) out[dock] = { kind: "bars", bars: known.map((value) => ({ value, alert: alert(value) })), line };
  };
  const crew = (here: unknown, required: unknown) => {
    if (typeof here === "number") out.staffing_gap = { kind: "crew", here, missing: typeof required === "number" ? Math.max(0, required - Math.floor(here)) : 0 };
  };
  if (b.kind === "playbook") {
    const all = r.facts ? [r] : (r.hubs ?? []);
    const f = all[0]?.facts;
    if (!f) return {};
    bars("failed_deliveries", r.facts ? [f.rate_prev, f.rate] : all.map((h: any) => h.facts.rate), f.target);
    crew(f.confirmed, f.short_by > 0 ? f.required : undefined);
    bars("early_attrition", r.facts ? [f.attrition_company, f.attrition_rate] : all.map((h: any) => h.facts.attrition_rate), undefined, (v) => v > f.attrition_company);
  } else if (b.tool === "failed_deliveries") {
    bars(b.tool, r.by_hub?.length ? r.by_hub.map((h: any) => h.failed_rate_pct) : [r.previous_period?.failed_rate_pct, r.failed_rate_pct], r.target_pct);
  } else if (b.tool === "staffing_gap" && r.hubs?.length) {
    const worst = r.hubs.reduce((a: any, h: any) => ((h.short_by ?? 0) > (a.short_by ?? 0) ? h : a));
    crew(worst.confirmed_shippers, worst.short_by > 0 ? worst.required_shippers : undefined);
  } else if (b.tool === "early_attrition") {
    const worst = r.by_hub_recent?.hubs?.[0];
    if (worst) out[b.tool] = { kind: "leavers", stayed: worst.hired - worst.left_within_30d, left: worst.left_within_30d };
  }
  return out;
}

/** Whether the number check found no source for this figure. */
export const unfound = (figure: string, check: Check): boolean => check.ungrounded.some((u) => figure.split(/[A-Z:%-]/i).includes(u));

/** The figures of a draft as the number check stamps them, each once. When there are too many to show, those without a source stay. */
export function stamps(b: Beat | undefined, most = 8): { text: string; ok: boolean }[] {
  if (b?.kind !== "check") return [];
  const all = [...new Set(figures(b.draft!).filter((f) => f.checked).map((f) => f.text))].map((text) => ({ text, ok: !unfound(text, b.check!) }));
  let room = most - all.filter((s) => !s.ok).length;
  return all.filter((s) => !s.ok || room-- > 0);
}
