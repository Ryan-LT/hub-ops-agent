import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BOARDS } from "./architecture.ts";
import { CODE, cut } from "./code.ts";
import { COLUMNS, FILES, FOR_NOW, PROBLEMS } from "./data.ts";
import { type Item, mustSay, NO_ANSWER, NOTES, RUNS } from "./golden.ts";
import { PARTS, SAVES } from "./harness.ts";
import { newRun, parseEvents, reduce } from "./run.ts";
import { SAMPLES } from "./samples.ts";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("every cleaning rule and every raw column has plain words", () => {
  const rules = [...read("../../hubops/clean.py").matchAll(/^ {4}"([A-Z]\d)": \(/gm)].map((m) => m[1]);
  assert.equal(rules.length, 18);
  assert.deepEqual(rules.sort(), Object.keys(PROBLEMS).sort());
  for (const [, rule] of read("../../hubops/clean.py").matchAll(/unrecognised\["([A-Z]\d)"/g)) assert.ok(FOR_NOW[rule], rule);
  for (const file of Object.keys(FILES)) for (const c of read(`../../data/raw/${file}.csv`).split(/\r?\n/, 1)[0].split(",")) assert.ok(COLUMNS[c], c);
});

test("every step of How it works finds its example, and every mistake has a question that shows it", () => {
  for (const lang of ["en", "vi"]) for (const p of PARTS) {
    const run = parseEvents(read(`../public/runs/${p.example.run}.${lang}.jsonl`)).reduce(reduce, newRun());
    assert.ok(run.beats.find(p.example.find), `${p.name[0]} (${lang})`);
  }
  const ids = SAMPLES.flatMap((g) => g.samples.map((s) => s.id));
  for (const s of SAVES) assert.ok(ids.includes(s.sample));
});

test("the mistakes quoted on the page are the ones in the recordings", () => {
  for (const [i, lang] of ["en", "vi"].entries()) {
    const quoted = (sample: string) => SAVES.find((s) => s.sample === sample)!.what[i];
    const wrong = parseEvents(read(`../public/runs/caught.${lang}.jsonl`)).find((e) => e.kind === "check")!.check.ungrounded[0];
    assert.ok(quoted("caught").includes(wrong), `${lang}: ${wrong}`);
    const guess = parseEvents(read(`../public/runs/memory.${lang}.jsonl`)).find((e) => e.kind === "step_end" && e.step.type === "model" && e.step.content);
    const number = (guess as { step: { content: string } }).step.content.match(/\d+/)![0];
    assert.ok(quoted("memory").includes(number), `${lang}: ${number}`);
  }
});

test("every drawing holds together, and every piece of code it opens is still there", () => {
  const used = new Set<string>();
  for (const b of BOARDS) {
    assert.deepEqual([...new Set(b.boxes.map((x) => x.part))].sort(), Object.keys(b.parts).sort(), b.id);
    for (const p of Object.values(b.parts)) {
      if (p.code) { assert.ok(CODE[p.code], p.code); used.add(p.code); }
      for (const c of p.table?.rows.flat() ?? []) if (!Array.isArray(c)) assert.ok(PROBLEMS[c.count], c.count);
    }
  }
  assert.deepEqual([...used].sort(), Object.keys(CODE).sort());
  for (const [name, piece] of Object.entries(CODE)) {
    const found = cut(read(`../../${piece.file}`), piece);
    assert.ok(found && found.code.split("\n").length < 60, name);
    for (const k of piece.key) assert.ok(found.code.includes(k), `${name}: ${k}`);
  }
});

test("the golden dataset page tells what is in eval/", () => {
  const lines = (path: string) => read(path).trim().split("\n").map((l) => JSON.parse(l));
  const saved = [...lines("../../eval/results/qwen3-8b.jsonl"), ...lines("../../eval/results/qwen3-8b-holdout.jsonl")];
  for (const { item, score, result } of saved) {
    assert.equal(!!item.refuse, item.id in NO_ANSWER, item.id);
    if (!score.pass) assert.ok(NOTES[item.id], `${item.id} is wrong: say why`);
    if (NOTES[item.id]) assert.ok(result.answer.includes(NOTES[item.id].says), item.id);
  }
  const items: Item[] = JSON.parse(execFileSync("python3", ["-m", "hubops.golden"], { cwd: new URL("../..", import.meta.url), encoding: "utf8" }));
  for (const x of items) for (const r of x.right) for (const lang of ["en", "vi"] as const) assert.ok(mustSay(r, lang).label || r.field === "reason", `${x.id} ${r.field ?? r.values}: say what it is`);
  const table = [...read("../../docs/DESIGN.md").split("\nConsistency on")[0].matchAll(/^\| v\d+ \| (\d+)\/(\d+)[^|]*\| (?:(\d+)\/(\d+)|—)/gm)].map((m) => m.slice(1).map(Number));
  assert.deepEqual(RUNS.map((r) => [...r.golden, ...(r.holdout ?? [NaN, NaN])]), table);
  assert.deepEqual([RUNS.at(-1)!.golden, RUNS.at(-1)!.holdout], ["qwen3-8b", "qwen3-8b-holdout"].map((f) => { const all = lines(`../../eval/results/${f}.jsonl`); return [all.filter((x) => x.score.pass).length, all.length]; }));
});
