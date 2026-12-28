/** Pieces of the real source shown on the Architecture page, found by their first line so they never go stale. `key`: the lines to look at. */
export interface Piece { file: string; from: string; to?: string; lines?: number; key: string[] }

export const CODE: Record<string, Piece> = {
  loop: { file: "hubops/agent.py", from: "    for _ in range(MAX_STEPS):", to: "    if answer is None:", key: ["msg = call_model(BASIC_TOOLS", "if not calls and not nudged:", "run(name, args)"] },
  model: { file: "hubops/agent.py", from: "def chat_ollama(", key: ["Swap this function", "\"temperature\": TEMPERATURE", "/api/chat"] },
  playbooks: { file: "knowledge/playbooks.json", from: "    \"name\": \"diagnose_hub\"", to: "    \"name\": \"monday_review\"", key: ["\"use_when\"", "\"task\""] },
  lookups: { file: "hubops/tools.py", from: "def run_tool(", key: ["if name not in TOOLS:", "if unknown:", "return TOOLS[name](db, **args)", "return {\"error\": str(e)}"] },
  handbook: { file: "hubops/tools.py", from: "def read_handbook(", key: ["\"text\": sections[section]"] },
  database: { file: "hubops/clean.py", from: "def connect(", key: ["mode=ro"] },
  record: { file: "hubops/agent.py", from: "    if save_trace:", to: "def choose(", key: ["f.write(json.dumps(res"] },
  sheet: { file: "data/raw/roster_sheet.csv", from: "date,hub,shipper,shift,note", lines: 14, key: [] },
  same: { file: "hubops/clean.py", from: "def hub_id(", to: "def reason_code(", key: ["named = {HUB_ALIASES[", "return f\"SP{int(m.group()):04d}\""] },
  marked: { file: "hubops/clean.py", from: "    kept = None", to: "    db.executemany(\"INSERT INTO scans", key: ["<= DEDUP_WINDOW_S", "s[8] = kept[0]", "s[9].append(\"D1\")"] },
  unknown: { file: "hubops/clean.py", from: "def odd(", to: "def build(", key: ["return not usual / 2 <= value <= usual * 2", "if rows >= 20 and today > 2 * share:"] },
  rules: { file: "hubops/clean.py", from: "RULES = {", to: "SCHEMA = ", key: [] },
  swap: { file: "hubops/clean.py", from: "def build(", key: ["log = load(db, raw)", "new.replace(db_path)"] },
  answerkey: { file: "tests/test_data_and_tools.py", from: "    def test_staffing_tomorrow(", to: "    def test_the_gap_to_the_target_is_said_in_words(", key: ["truth = KEY[", "h[\"confirmed_shippers\"], k["] },
  numbercheck: { file: "hubops/agent.py", from: "def number_check(", key: ["allowed = allowed_numbers(", "bad.append(tok)"] },
  score: { file: "eval/run_eval.py", from: "def score(", key: ["tool_ok = bool(called)", "if not any(found(v, answer)", "passed = "] },
  maths: { file: "hubops/tools.py", from: "            required = math.ceil(", to: "            if forecasts[h][\"flagged_by\"]:", key: ["required = math.ceil(", "\"short_by\""] },
  query: { file: "hubops/tools.py", from: "ST_ROSTER = ", to: "ROSTER_RANGE = ", key: ["SUM(fte) AS confirmed", "excluded_by IS NULL"] },
};

/** The piece and its first line number; null when the file no longer has it. */
export function cut(source: string, { from, to, lines }: Piece) {
  const all = source.split("\n");
  const start = all.findIndex((l) => l.startsWith(from));
  const next = all.findIndex((l, i) => i > start && (to ? l.startsWith(to) : /^[^\s)\]}]/.test(l)));
  if (start < 0 || (to && next < 0)) return null;
  const end = lines ? start + lines : next < 0 ? all.length : next; // the last function runs to the end of the file
  return { line: start + 1, code: all.slice(start, end).join("\n").trimEnd() };
}
