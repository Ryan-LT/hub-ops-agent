// The recorded runs are real event streams, so they check the reducer, the parcel's route and the technical view together.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { actor, describe as words, findingWords, message, MESSAGES, sourceWords, ui, word } from "./copy.ts";
import { CYCLE, FAILED, SHEET, STOPS, WEEK } from "./problem.ts";
import { toRequest } from "./request.ts";
import { pose } from "./route.ts";
import { claims, figures, newRun, pace, parseEvents, reduce, tour, whoActs } from "./run.ts";
import { GUIDE, needOf, sampleOf, SAMPLES } from "./samples.ts";
import { context, fromAgent } from "./useAgent.ts";
import { beatFor, LIBRARY, loopRow, type Part, partsOf, picked, tables } from "./tech.ts";
import { THU_DUC } from "./value.ts";

const load = (name: string) => parseEvents(readFileSync(`public/runs/${name}.jsonl`, "utf8")).reduce(reduce, newRun());
const files = readdirSync("public/runs").map((f) => f.replace(".jsonl", ""));

test("every sample question has a recorded run in both languages, asking exactly that question", () => {
  const samples = SAMPLES.flatMap((g) => g.samples);
  assert.deepEqual(files.toSorted(), samples.flatMap((s) => [`${s.id}.en`, `${s.id}.vi`]).toSorted());
  for (const s of samples) for (const lang of ["en", "vi"] as const) assert.equal(load(`${s.id}.${lang}`).question, s.q[lang]);
});

test("every recorded run ends in an answer, and each step can be drawn and named", () => {
  for (const name of files) {
    const run = load(name);
    assert.equal(run.beats.at(-1)!.kind, "answer", name);
    run.beats.forEach((b, i) => {
      assert.equal(b.running, false, `${name} step ${i} never finished`);
      assert.ok(pose(run.beats, i, 999)!.at, `${name} step ${i}: the parcel is lost`);
      for (const lang of ["en", "vi"] as const) assert.ok(words(b, lang).title && loopRow(run, i, lang).label);
      assert.equal(beatFor(partsOf(b)[0], run, i), b);
    });
    for (const c of claims(run)) assert.equal(run.result!.answer.slice(c.at, c.at + c.text.length), c.text);
  }
});

test("the map shows every step where it really happens", () => {
  // where the parcel must be when each kind of step ends, and who does the work there
  const where = { question: "in", find: "model", section: "model", think: "model", rewrite: "model", playbook: "book", nudge: "post", check: "gate" } as Record<string, string>;
  for (const name of files) {
    const run = load(name), { beats, result } = run;
    let lookups = 0;
    beats.forEach((b, i) => {
      const end = pose(beats, i, 999)!;
      const expected = b.kind === "tool" ? b.tool : b.kind === "answer" ? (b.blocked ? "gate" : "out") : where[b.kind];
      assert.equal(end.at, expected, `${name} step ${i} (${b.kind})`);
      assert.equal(whoActs(b.kind) === "model", !!b.step?.output_tokens, `${name} step ${i}: blue means the model wrote something`);
      if (b.kind === "tool") lookups += 1;
      if (b.kind === "playbook") {
        const made = b.step!.trace!.params as { tool: string }[];
        assert.deepEqual(b.visits!.map((v) => v.tool), made.map((c) => c.tool), `${name}: the lookups shown are the ones made`);
        const route = ["book", ...made.map((c) => c.tool), "book"];
        assert.deepEqual(route.map((_, n) => pose(beats, i, (n + 0.01) * pace(b.visits))!.stop), route);
        assert.equal(pose(beats, i, 0.99 * pace(b.visits))!.evidence, 0, "the shelf holds no data");
        assert.equal(tour(b.visits), route.length * pace(b.visits));
        lookups += made.length;
      }
      assert.equal(end.evidence, lookups, `${name} step ${i}: one green cube for each lookup`);
    });
    assert.equal(beats.filter((b) => whoActs(b.kind) === "model").length, result!.model_calls, `${name}: every AI call has its own step`);
    assert.match(actor(run, beats.length - 1, "en"), new RegExp(` ${result!.model_calls} times`));
    assert.equal(beats.at(-1)!.plain, !/[0-9]/.test(result!.answer) || beats.at(-1)!.blocked, name);
  }
});

test("numbers point at the figure, not at digits in a name", () => {
  const run = load("staffing.en");
  const seven = claims(run).find((c) => c.text === "7")!;
  assert.equal(sourceWords(seven.source, run.result!, "en"), "Shippers per hub: Thu Duc, shippers missing");
  assert.ok(claims(load("missing.en")).some((c) => c.text === "2026-12-22"), "a date is one thing");
  const marked = (s: string) => figures(s).filter((f) => f.checked).map((f) => f.text);
  assert.deepEqual(marked("Top 3: 12.3% on 2026-12-21 at 15:00, SP0116 left (rule C1), District 7, quận 7 and Q7 ok, -7, 5%, 16.5/23, 6/2026, 22/12/2026"),
    ["12.3%", "2026-12-21", "15:00", "SP0116", "7", "5%", "16.5", "23", "6/2026", "22/12/2026"]);
  assert.ok(claims(load("attrition.vi")).some((c) => c.text === "10/2026"), "so is a month");
});

test("an answer from memory is set aside and the handbook section is opened", () => {
  const run = load("memory.en");
  assert.deepEqual(run.beats.map((b) => b.kind), ["question", "find", "think", "nudge", "section", "tool", "think", "check", "answer"]);
  assert.deepEqual(picked(run), ["staffing"]);
  assert.match(run.result!.answer, /\b40\b/);
});

test("a draft that says it cannot answer is not called a guess", () => {
  const sentBack = (name: string) => load(name).beats.find((b) => b.kind === "nudge");
  for (const lang of ["en", "vi"]) assert.equal(sentBack(`memory.${lang}`)!.refusal, false, lang);
  for (const lang of ["en", "vi"]) assert.notEqual(sentBack(`future.${lang}`)?.refusal, false, lang); // no nudge at all is fine too
});

test("the page names the day the demo data calls today", () => {
  const today = new Date(readFileSync("../hubops/tools.py", "utf8").match(/^TODAY = .*?"?(\d{4})[-, ]+(\d+)[-, ]+(\d+)/m)!.slice(1).join("-"));
  assert.ok(ui("en")("today").includes(today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^(\w+) /, "$1, ")));
  assert.ok(ui("vi")("today").includes(`thứ Hai, ${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`));
});

test("an answer that is cut off, and a server that is gone, are said in words", async () => {
  const real = globalThis.fetch;
  const all = async () => { for await (const _ of fromAgent({}, new AbortController().signal)); };
  try {
    globalThis.fetch = async () => new Response('{"kind":"start","t":0}\n');
    await assert.rejects(all, /cut off before the end/);
    globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
    await assert.rejects(all, /lost its server/);
  } finally { globalThis.fetch = real; }
});

test("a number the model added up itself never gets out", () => {
  const kinds = load("caught.en").beats.map((b) => (b.kind === "check" ? `check ${b.check!.ok}` : b.kind));
  assert.deepEqual(kinds, ["question", "find", "think", "tool", "think", "check false", "rewrite", "check false", "answer"]);
  assert.equal(load("caught.en").beats.at(-1)!.blocked, true);
});

test("every rule the playbooks can report has a Vietnamese sentence with all its numbers", () => {
  for (const r of JSON.parse(readFileSync("../knowledge/rules.json", "utf8")) as { id: string; finding: string; next_step: string }[]) {
    const vi = findingWords({ rule: r.id, finding: r.finding.replace(/\{\w+\}/g, "8.5"), next_step: r.next_step }, "vi");
    assert.notEqual(vi[0], r.finding, r.id);
    assert.notEqual(vi[1], r.next_step, r.id);
    assert.ok(!/[{}?]/.test(vi[0]), `${r.id}: ${vi[0]}`);
  }
  const found = load("why.vi").beats.find((b) => b.kind === "playbook")!.step!.result!.findings as { rule: string; finding: string; next_step: string }[];
  assert.equal(findingWords(found[1], "vi")[0], "Ngày mai thiếu 7 shipper: có 16.5, cần 23.");
});

test("what Python says is said in Vietnamese on the Vietnamese page", () => {
  const python = ["agent.py", "tools.py", "live.py", "raw.py"].map((f) => readFileSync(`../hubops/${f}`, "utf8")).join("\n") + ["app/api/ask/route.ts", "lib/useAgent.ts"].map((f) => readFileSync(f, "utf8")).join("\n");
  for (const [english] of MESSAGES) { // the sentence is still in the code, so a new wording there fails here
    const start = english.source.replace(/^\^(\(\\S\+\))?/, "").split(/[\\(.$]/)[0];
    assert.ok(start.length > 8 && python.includes(start), start);
  }
  assert.equal(message("No model server at http://localhost:11434 (refused). Start it with: ollama serve", "vi"), "Không kết nối được mô hình AI ở http://localhost:11434. Hãy chạy: ollama serve");
  assert.equal(message("The model server does not have qwen3:8b. Run: ollama pull qwen3:8b", "vi"), "Máy này chưa cài mô hình qwen3:8b. Hãy chạy: ollama pull qwen3:8b");
  assert.deepEqual(["HUB-TD", "Thu Duc", "Thu Duc (HUB-TD)"].map((h) => word(h, "vi")), ["Thủ Đức", "Thủ Đức", "Thủ Đức"]);
});

test("an error drops the step that was running", () => {
  const cut = parseEvents(readFileSync("public/runs/staffing.en.jsonl", "utf8")).slice(0, 2).reduce(reduce, newRun());
  assert.equal(cut.beats.at(-1)!.running, true);
  assert.deepEqual(reduce(cut, { kind: "error", t: 1, message: "off" }).beats.map((b) => b.kind), ["question", "error"]);
});

test("the technical view names the real documents and tables", () => {
  assert.deepEqual(LIBRARY[0].items, JSON.parse(readFileSync("../knowledge/playbooks.json", "utf8")).map((p: { name: string }) => p.name));
  assert.deepEqual(LIBRARY[1].items, [...readFileSync("../data/docs/hub_ops_handbook.md", "utf8").matchAll(/^## (.+)$/gm)].map((m) => m[1].trim()));
  assert.deepEqual(picked(load("rules.en")), ["escalation"]);
  assert.deepEqual(picked(load("why.en")), ["diagnose_hub"]);
  assert.deepEqual(tables(beatFor("data" as Part, load("staffing.en"), 0)!.step!.trace!.sql), ["roster", "forecast"]);
});

test("the numbers on the opening page are the demo data's own", () => {
  const call = (name: string, tool: string) => load(name).result!.tool_calls.find((c) => c.tool === tool)!.result as any;
  const said = (parts: { [k: string]: any }[], ...numbers: (string | number)[]) => {
    for (const lang of [0, 1]) for (const x of numbers) assert.ok(parts.some((p) => Object.values(p).some((v) => String(v?.[lang]).includes(String(x)))), `${x} is not on the page (${lang})`);
  };
  const failed = call("failed.en", "failed_deliveries"), thuDuc = failed.by_hub.find((h: any) => h.hub === "Thu Duc");
  assert.equal(FAILED, Math.round(failed.failed_rate_pct));
  said([{ WEEK }], failed.failed.toLocaleString("en"));
  assert.equal(thuDuc.failed_rate_pct, Math.max(...failed.by_hub.map((h: any) => h.failed_rate_pct))); // "where deliveries fail most often"
  const day = call("staffing.en", "staffing_gap"), hub = day.hubs.find((h: any) => h.hub === "Thu Duc");
  const left = call("attrition.en", "early_attrition").by_hub_recent.hubs.find((h: any) => h.hub === "Thu Duc");
  said(CYCLE, Math.round(thuDuc.failed_rate_pct), Math.round(thuDuc.previous_failed_rate_pct), left.left_within_30d, left.hired);
  const lines = readFileSync("../data/raw/roster_sheet.csv", "utf8").normalize().split("\n").filter((l) => /^22\/12\/2026,\s*(hub-td|td|thu duc|thủ đức)\s*,/i.test(l));
  assert.deepEqual(SHEET, lines.map((l) => l.split(",").slice(1, 4).map((c) => c.trim())));
  assert.deepEqual([hub.forecast_parcels, parseInt(day.standard), hub.required_shippers, hub.confirmed_shippers], [THU_DUC.parcels, THU_DUC.each, THU_DUC.needed, THU_DUC.working]); // "40 parcels per shipper per day, …"
  said([STOPS[2]], THU_DUC.each);
  said([CYCLE[1]], THU_DUC.each);
});

test("the demo walks through the first three needs, and the request comes from the lookup", () => {
  for (const [i, id] of GUIDE.entries()) for (const lang of ["en", "vi"] as const) assert.equal(needOf(sampleOf(id).q[lang]), i);
  assert.equal(needOf("something else"), -1);
  for (const lang of ["en", "vi"]) {
    const { day, ...rest } = toRequest(load(`staffing.${lang}`))!;
    assert.deepEqual(rest, { hub: ["Thu Duc", "Thủ Đức"], short: 7, parcels: THU_DUC.parcels, each: THU_DUC.each, needed: THU_DUC.needed, working: THU_DUC.working });
    assert.deepEqual([day.getDate(), day.getMonth() + 1], [22, 12]);
  }
  const run = load("staffing.en"), result = run.result!;
  assert.equal(toRequest({ ...run, result: { ...result, blocked: true } }), null);
  assert.equal(toRequest(load("failed.en")), null);
  const with2 = JSON.parse(JSON.stringify(result));
  for (const c of with2.tool_calls) for (const h of c.result.hubs ?? []) h.short_by = 2;
  assert.equal(toRequest({ ...run, result: with2 }), null); // the handbook asks for more than 2
});

test("a follow-up question brings the answers of its own topic, and nothing from before it", () => {
  const turn = (id: string, topic = false, recorded = false) => ({ topic, recorded, run: { ...newRun(), result: { trace_id: id } as never } });
  assert.deepEqual(context([]), []);
  assert.deepEqual(context([turn("a"), turn("b")]), ["a", "b"]); // typed questions only
  assert.deepEqual(context([turn("a", true), turn("b"), turn("c", true), turn("d")]), ["c", "d"]);
  assert.deepEqual(context([turn("a", true), turn("b"), turn("c"), turn("d")]), ["b", "c", "d"]); // three at most
  assert.deepEqual(context([turn("a", true, true)]), []); // a recording has no trace here
});
