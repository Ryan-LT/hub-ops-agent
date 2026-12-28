import type { Place } from "./copy.ts";
import { type Beat, HOP, pace } from "./run.ts";

/** Where the parcel is on the sorting floor at any moment: a pure function of the beats and the time since the
 *  current beat began, so the live view and the Remotion replay draw exactly the same journey. */

type XZ = [x: number, z: number];
const MAIN = 2; // the belt from question to answer
const HALL = -1.2; // the belt in front of the query docks
const FRONT = 4.1; // the way back from the number check
const DOCK_STOP = -1.85; // short of the machine, so its screen can be read over the parcel

export const AT: Record<Place, XZ> = {
  in: [-9.6, MAIN],
  book: [-5, MAIN],
  model: [0, MAIN],
  post: [2.5, MAIN],
  gate: [5, MAIN],
  out: [9.5, MAIN],
  failed_deliveries: [-6.9, DOCK_STOP],
  staffing_gap: [-2.6, DOCK_STOP],
  early_attrition: [2.6, DOCK_STOP],
  read_handbook: [6.9, DOCK_STOP],
  data: [0, -8],
};
export const DOCKS = ["failed_deliveries", "staffing_gap", "early_attrition", "read_handbook"] as const;
const isDock = (p: Place) => (DOCKS as readonly string[]).includes(p);

/** The stops this beat makes. */
function stops(b: Beat): Place[] {
  switch (b.kind) {
    case "question":
      return ["in"];
    case "find": // the model picks the playbook; code opens it in the next beat
    case "section":
    case "think":
    case "rewrite":
    case "error":
      return ["model"];
    case "tool":
      return [isDock(b.tool as Place) ? (b.tool as Place) : "model"]; // an unknown tool never leaves the model
    case "playbook": // the shelf holds the steps and the rules, so the parcel comes back to it with the numbers
      return ["book", ...((b.visits ?? []).map((v) => v.tool) as Place[]), "book"];
    case "nudge":
      return ["post"];
    case "check":
      return ["gate"];
    case "answer":
      return [b.blocked ? "gate" : "out"];
  }
}

export function leg(a: Place, b: Place): XZ[] {
  const [ax, az] = AT[a];
  const [bx, bz] = AT[b];
  if (a === b) return [AT[a]];
  if (isDock(a) || isDock(b)) return [[ax, az], [ax, HALL], [bx, HALL], [bx, bz]];
  if (a === "gate" && bx < ax) return [[ax, az], [ax, FRONT], [bx, FRONT], [bx, bz]];
  return [[ax, az], [bx, bz]];
}

function along(points: XZ[], u: number): XZ {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = u * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] && lengths[i] > 0) {
      const f = left / lengths[i];
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f];
    }
    left -= lengths[i];
  }
  return points[points.length - 1];
}

const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2);

export interface Pose {
  x: number;
  z: number;
  stop: Place; // where it is heading, or already is
  at: Place | null; // the stop it has reached, null while moving
  path: XZ[]; // the belts it is using
  evidence: number; // query results collected so far
  seen: Place[]; // the stops of this beat it has already reached
}

export function pose(beats: Beat[], index: number, t: number): Pose | null {
  const b = beats[index];
  if (!b) return null;
  let from: Place = "in";
  for (let i = 0; i < index; i++) from = stops(beats[i]).at(-1) ?? from;
  const route = [from, ...stops(b)];
  const step = b.kind === "playbook" ? pace(b.visits) : HOP;
  const hop = Math.max(0, Math.min(Math.floor(t / step), route.length - 2));
  const u = Math.max(0, Math.min((t - hop * step) / (step * 0.65), 1));
  const path = leg(route[hop], route[hop + 1] ?? from);
  const [x, z] = along(path, ease(u));
  const collected = beats.slice(0, index).reduce((n, p) => n + (p.kind === "playbook" ? stops(p).length - 2 : p.kind === "tool" ? 1 : 0), 0);
  const reached = hop + (u >= 1 && t - hop * step > step * 0.85 ? 1 : 0);
  const now = b.kind === "tool" ? reached : b.kind === "playbook" ? Math.max(0, Math.min(reached - 1, stops(b).length - 2)) : 0; // the shelf holds no data
  const stop = route[hop + 1] ?? from;
  return { x, z, stop, at: u >= 1 ? stop : null, path, evidence: collected + now, seen: route.slice(1, reached + 1) };
}

// ---- the way back to the person who asked: a motorbike takes the checked answer round the block --------
/** A quarter turn, as short straight pieces. */
const bend = (x: number, z: number, r: number, from: number): XZ[] =>
  Array.from({ length: 9 }, (_, i) => { const a = from + (i / 8) * (Math.PI / 2); return [x + r * Math.cos(a), z + r * Math.sin(a)]; });
export const HOME: XZ = [-9, 5]; // where the manager waits
export const WAY: XZ[] = [[10.95, MAIN], ...bend(12, 3.1, 1.1, -Math.PI / 2), ...bend(11.85, 5.5, 1.25, 0), [-6.2, 6.75]];
const LEAVES = 1.35;
export const ARRIVES = 5;

export interface Ride {
  bike: { x: number; z: number; turn: number; gone: number }; // gone: how much of the way is behind it, 0 to 1
  parcel: [x: number, y: number, z: number] | null; // null while it is still on the belt
}
/** Where the bike and the answer are, `t` seconds after the answer was let through. */
export function ride(t: number): Ride {
  const gone = ease(Math.max(0, Math.min((t - LEAVES) / (ARRIVES - LEAVES), 1)));
  const [x, z] = along(WAY, gone);
  const [bx, bz] = along(WAY, Math.max(0, gone - 0.004));
  const [ax, az] = along(WAY, Math.min(1, gone + 0.004));
  const turn = Math.atan2(-(az - bz), ax - bx);
  const rack: [number, number, number] = [x - 0.85 * Math.cos(turn), 0.76, z + 0.85 * Math.sin(turn)];
  const hop = (a: [number, number, number], b: [number, number, number], u: number, high: number): [number, number, number] =>
    [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + high * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
  const on = Math.max(0, Math.min((t - 0.7) / 0.5, 1)), off = Math.max(0, Math.min((t - ARRIVES - 0.1) / 0.55, 1));
  const parcel = t < 0.7 ? null : off ? hop(rack, [HOME[0] + 1.15, 0, HOME[1] + 0.4], off, 1) : hop([AT.out[0], 0.44, MAIN], rack, on, 0.7);
  return { bike: { x, z, turn, gone }, parcel };
}
