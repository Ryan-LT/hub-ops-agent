import { HUBS, type Two } from "./copy.ts";
import type { Run } from "./run.ts";

export interface Request { hub: Two; day: Date; short: number; parcels: number; each: number; needed: number; working: number }

/** What to ask the city pool for, read from the lookup behind an answer. The handbook asks for it when a hub is short by more than 2 tomorrow.
 *  shortcut: one hub, the one that is shortest; write one request per hub when two can be short. */
export function toRequest(run?: Run): Request | null {
  if (!run?.result || run.result.blocked) return null;
  const day = run.result.tool_calls.find((c) => c.tool === "staffing_gap" && String(c.result.date).includes("(tomorrow"))?.result;
  const hubs = (day?.hubs ?? []) as { hub: string; short_by?: number; forecast_parcels: number; required_shippers: number; confirmed_shippers: number }[];
  const worst = hubs.filter((h) => (h.short_by ?? 0) > 2).sort((a, b) => b.short_by! - a.short_by!)[0];
  if (!worst) return null;
  return {
    hub: Object.values(HUBS).find((h) => h[0] === worst.hub) ?? [worst.hub, worst.hub], day: new Date(`${String(day!.date).slice(0, 10)}T00:00`),
    short: worst.short_by!, parcels: worst.forecast_parcels, each: parseInt(String(day!.standard)), needed: worst.required_shippers, working: worst.confirmed_shippers,
  };
}
