import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import type { Lang } from "./copy.ts";
import { pictures, readouts, stamps } from "./readout.ts";
import { ARRIVES, AT, HOME, pose, ride } from "./route.ts";
import { newRun, parseEvents, reduce, tour } from "./run.ts";

const play = (id: string, lang: Lang = "en") => parseEvents(fs.readFileSync(new URL(`../public/runs/${id}.${lang}.jsonl`, import.meta.url), "utf8")).reduce(reduce, newRun());
const read = (id: string, lang: Lang = "en") => Object.assign({}, ...play(id, lang).beats.map((b) => readouts(b, lang)));

test("each machine shows the figure its lookup returned", () => {
  assert.deepEqual(read("why"), {
    failed_deliveries: { hub: "Thu Duc", value: "18.9%", alert: true }, staffing_gap: { hub: "Thu Duc", value: "7 short", alert: true }, early_attrition: { hub: "Thu Duc", value: "57.1%", alert: true },
  });
  assert.deepEqual(read("failed"), { failed_deliveries: { hub: "Thu Duc", value: "18.9%", alert: true } });
  assert.deepEqual(read("staffing", "vi").staffing_gap.value, "thiếu 7");
  assert.deepEqual(read("attrition"), { early_attrition: { hub: "Thu Duc", value: "57.1%", alert: true } });
  assert.deepEqual(read("missing").staffing_gap, { hub: "Binh Thanh", value: "no forecast", alert: null }); // never a number that is not known
  assert.deepEqual(read("rules"), {}); // the handbook is text
  assert.deepEqual(read("future"), {});
});

test("the check stamps every figure once and never hides one without a source", () => {
  const check = (id: string) => play(id).beats.find((b) => b.kind === "check")!;
  assert.ok(stamps(check("why")).every((s) => s.ok));
  assert.ok(stamps(check("why")).length <= 8);
  assert.deepEqual(stamps(check("caught"), 1), [{ text: "58.5", ok: false }]);
  assert.deepEqual(stamps(undefined), []);
});

test("a machine counts as reached once the parcel has been there", () => {
  const { beats } = play("why");
  const i = beats.findIndex((b) => b.kind === "playbook");
  assert.deepEqual(pose(beats, i, 0)!.seen, []);
  assert.deepEqual(pose(beats, i, 2)!.seen, ["book", "failed_deliveries"]);
  assert.ok(pose(beats, i, tour(beats[i].visits))!.seen.includes("early_attrition"));
});

test("the pictures on the machines hold the figures of the lookup, and nothing else", () => {
  const drawn = (id: string) => Object.assign({}, ...play(id).beats.map(pictures));
  assert.deepEqual(drawn("staffing").staffing_gap, { kind: "crew", here: 16.5, missing: 7 }); // the seven of "7 short"
  assert.deepEqual(drawn("missing").staffing_gap, { kind: "crew", here: 22.5, missing: 0 }); // no forecast, so nobody can be called missing
  assert.deepEqual(drawn("attrition").early_attrition, { kind: "leavers", stayed: 6, left: 8 });
  assert.deepEqual(drawn("failed").failed_deliveries.bars.map((b: { value: number }) => b.value), [18.9, 12.2, 10.4, 9.2]);
  assert.deepEqual(drawn("why").failed_deliveries, { kind: "bars", bars: [{ value: 15.4, alert: true }, { value: 18.9, alert: true }], line: 10 });
  assert.deepEqual(drawn("why").early_attrition.bars, [{ value: 26.9, alert: false }, { value: 57.1, alert: true }]);
  assert.equal(drawn("first").early_attrition.bars.length, 4);
  assert.deepEqual(drawn("rules"), {});
});

test("the bike takes the answer from the end of the belt to the manager without a jump", () => {
  assert.equal(ride(0).parcel, null);
  const near = (a: number[], b: number[], d: number) => assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) < d, `${a} is not near ${b}`);
  near(ride(0.7).parcel!, [AT.out[0], 0.44, AT.out[1]], 0.01);
  near(ride(999).parcel!, [HOME[0], 0, HOME[1]], 1.3);
  for (let t = 0.75; t < ARRIVES + 1; t += 1 / 60) near(ride(t).parcel!, ride(t - 1 / 60).parcel!, 0.6);
});
