/** One question's journey, built from the events hubops/live.py prints. The live view and the replay both read this. */

export type Who = "you" | "model" | "code";
export type Kind = "question" | "find" | "section" | "think" | "rewrite" | "tool" | "playbook" | "nudge" | "check" | "answer" | "error";
export type Json = Record<string, unknown>;

export interface Step {
  type: string;
  seconds: number;
  prompt_tokens?: number | null;
  cached_tokens?: number | null; // the part of the prompt the server had already read
  output_tokens?: number | null;
  load_ms?: number | null;
  read_ms?: number | null;
  write_ms?: number | null;
  tool_calls?: { name: string; arguments: Json }[] | null;
  content?: string | null;
  tool?: string;
  args?: Json;
  result?: Json;
  trace?: { sql?: string[]; params?: unknown; rules?: string[]; rows?: number; source?: string; refused?: "tool" | "arguments" | "values" };
}
export interface Check { ok: boolean; checked: number; ungrounded: string[] }
export interface Source { text: string; at: number; call: number | "question" | "instructions" | null; path: string | null }
export interface Result {
  trace_id: string;
  model: string;
  question: string;
  answer: string;
  blocked: boolean;
  rewritten: boolean;
  tool_calls: { tool: string; args: Json; result: Json }[];
  number_check: Check;
  model_calls: number;
  seconds: number;
  tokens: { prompt: number; output: number };
}
export interface PromptMessage { role: string; tool: string | null; content: string }

/** One lookup a playbook makes. */
export interface Visit { tool: string; hub?: string; period?: string; date?: string }

export type Ev = { t: number } & (
  | { kind: "start"; question: string; model: string; playbooks: boolean; history_turns: number; prompt_version: string; limits: { steps: number; context: number } }
  | { kind: "step_start"; type: "find" | "section" | "model" | "rewrite" | "tool"; tool?: string; args?: Json; visits?: Visit[] }
  | { kind: "prompt"; messages: PromptMessage[]; tools: string[] }
  | { kind: "token"; text: string }
  | { kind: "step_end"; step: Step; pick?: { name: string; hub?: string } | null; rule_notes?: Record<string, string> }
  | { kind: "nudge" }
  | { kind: "check"; check: Check; draft: string }
  | { kind: "done"; result: Result; sources: Source[] }
  | { kind: "error"; message: string }
);

export interface Beat {
  id: number;
  t: number; // seconds since the question came in, when this began
  kind: Kind;
  running: boolean;
  text: string; // what the model has written so far
  step?: Step;
  pick?: { name: string; hub?: string } | null;
  tool?: string;
  args?: Json;
  visits?: Visit[];
  prompt?: { messages: PromptMessage[]; tools: string[] };
  ruleNotes?: Record<string, string>;
  check?: Check;
  draft?: string;
  message?: string;
  blocked?: boolean; // the answer never passed the number check
  plain?: boolean; // the answer has no numbers
  refusal?: boolean; // the draft that was sent back said it cannot answer
}
export interface Run {
  question: string;
  model: string;
  beats: Beat[];
  result?: Result;
  sources: Source[];
  start?: Extract<Ev, { kind: "start" }>;
}

const REFUSES = /can['’]?t answer|cannot answer|không trả lời được|không thể trả lời/i;
export const newRun = (question = ""): Run => ({ question, model: "", beats: [], sources: [] });

export function reduce(run: Run, e: Ev): Run {
  const add = (beat: Partial<Beat> & { kind: Kind }): Run => ({
    ...run,
    beats: [...run.beats, { id: run.beats.length, t: e.t, running: false, text: "", ...beat }],
  });
  const patch = (change: Partial<Beat>): Run => ({
    ...run,
    beats: run.beats.map((b, i) => (i === run.beats.length - 1 ? { ...b, ...change } : b)),
  });
  const last = run.beats[run.beats.length - 1];
  switch (e.kind) {
    case "start":
      return { ...add({ kind: "question" }), question: e.question, model: e.model, start: e };
    case "step_start": {
      const kind = e.type === "tool" ? (e.tool === "run_playbook" ? "playbook" : "tool") : e.type === "model" ? "think" : e.type;
      return add({ kind, running: true, tool: e.tool, args: e.args, visits: e.visits });
    }
    case "prompt":
      return patch({ prompt: { messages: e.messages, tools: e.tools } });
    case "token":
      return patch({ text: last.text + e.text });
    case "step_end":
      return patch({ running: false, step: e.step, pick: e.pick, ruleNotes: e.rule_notes });
    case "nudge":
      return add({ kind: "nudge", refusal: REFUSES.test(written(last) || last.step?.content || "") });
    case "check":
      return add({ kind: "check", check: { ...e.check, checked: figures(e.draft).filter((f) => f.checked).length }, draft: e.draft });
    case "done":
      return { ...add({ kind: "answer", blocked: e.result.blocked, plain: !e.sources.length }), result: e.result, sources: e.sources };
    case "error": { // whatever was running did not finish
      const beats = run.beats.filter((b) => !b.running);
      return { ...run, beats: [...beats, { id: beats.length, t: e.t, kind: "error", running: false, text: "", message: e.message }] };
    }
  }
}

export const whoActs = (kind: Kind): Who =>
  kind === "question" ? "you" : ["find", "section", "think", "rewrite"].includes(kind) ? "model" : "code";

export const isBad = (b: Beat): boolean =>
  b.kind === "error" || b.kind === "nudge" || !!b.blocked || (b.kind === "check" && !b.check!.ok) || !!(b.step?.result && "error" in b.step.result);

/** A text cut at its numbers, as a reader sees them: "15:00", "2026-12-22", "6/2026", "18.9%" and "SP0116" are one thing each,
 * and the 7 in "District 7" is a name. Whole numbers up to 5 are not checked. */
export const figures = (text: string): { text: string; checked: boolean }[] =>
  text.split(/((?<!(?:District|Quận|Quan|Q)[ .]?)(?<![\d\p{L}])(?!Q[ .]?7\b)(?:(?:\d{1,2}\/){1,2}\d{4}(?!\d)|[A-Z]*\d+(?:[.,:-]\d+)*%?))/iu)
    .map((s, i) => ({ text: s, checked: i % 2 === 1 && !/^[A-Z]*[0-5]([:-][0-5])*$/i.test(s) }));

/** The numbers in the answer, cut the same way, each with where it was found. */
export function claims(run: Run): { text: string; at: number; source: Source }[] {
  const { answer } = run.result!;
  const out: { text: string; at: number; source: Source }[] = [];
  for (const source of run.sources) {
    const name = answer.slice(0, source.at).match(/\p{L}*$/u)![0]; // the SP of SP0116
    if (name && /^[0-5]$/.test(source.text)) continue; // rule C1
    const last = out[out.length - 1];
    const end = last ? last.at + last.text.length : -1;
    const stop = source.at + source.text.length;
    if (last && source.at === end + 1 && (/[:-]/.test(answer[end]) || /^(\d{1,2}\/){1,2}\d{4}(?!\d)/.test(answer.slice(last.at)))) last.text = answer.slice(last.at, stop);
    else out.push({ text: answer.slice(source.at - name.length, stop), at: source.at - name.length, source });
  }
  return out.map((c) => (answer[c.at + c.text.length] === "%" ? { ...c, text: `${c.text}%` } : c));
}

/** What the model wrote, without the private reasoning some models put before </think>. */
export const written = (b: Beat): string => b.text.split("</think>").pop()!.trim();

export const parseEvents = (ndjson: string): Ev[] => ndjson.split("\n").filter(Boolean).map((l) => JSON.parse(l));

/** Seconds from one stop on the floor to the next. A playbook that visits every hub goes faster. */
export const HOP = 0.95;
export const pace = (visits: Visit[] = []): number => (visits.length > 6 ? 0.5 : HOP);
/** Seconds a playbook's trip takes: to the shelf, to each lookup, and back to the shelf for its rules. */
export const tour = (visits: Visit[] = []): number => pace(visits) * (visits.length + 2);

/** How long to hold after an event, in ms, so a person can follow. The real times are shown on each step. */
export function hold(e: Ev): number {
  switch (e.kind) {
    case "start":
      return 1100;
    case "step_start":
      return e.visits ? 1000 * tour(e.visits) + 400 : e.type === "tool" ? 1200 : 700;
    case "step_end":
      return e.step.type === "tool" ? 1300 : 1000;
    case "nudge":
      return 1700;
    case "check":
      return e.check.ok ? 1900 : 2600;
    default:
      return 0;
  }
}
