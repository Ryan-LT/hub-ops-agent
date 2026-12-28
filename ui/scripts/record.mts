// Records every sample question with the real model into public/runs/, for the days the model server is off.
//   npm run record
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { SAMPLES } from "../lib/samples.ts";

mkdirSync("public/runs", { recursive: true });
for (const s of SAMPLES.flatMap((g) => g.samples)) {
  for (const lang of ["en", "vi"] as const) {
    const run = spawnSync("python3", ["-m", "hubops.live"], { cwd: "..", input: JSON.stringify({ question: s.q[lang] }), encoding: "utf8" });
    const last = JSON.parse(run.stdout.trim().split("\n").pop() || "{}");
    if (last.kind !== "done") throw new Error(`${s.id}.${lang}: ${last.message ?? run.stderr}`);
    writeFileSync(`public/runs/${s.id}.${lang}.jsonl`, run.stdout);
    console.log(`\n${s.id}.${lang}  ${last.result.seconds} s  ${last.result.tool_calls.map((c: { tool: string; args: object }) => c.tool + JSON.stringify(c.args)).join(" + ") || "no tool"}` +
      `  check ${JSON.stringify(last.result.number_check)}${last.result.rewritten ? " rewritten" : ""}\n${last.result.answer}`);
  }
}
