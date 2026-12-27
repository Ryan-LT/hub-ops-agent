import { type Lang, pick, type Two } from "./copy.ts";
import type { Beat, Json, Run } from "./run.ts";

/** The parts of the agent, as the technical view draws them. */
export type Part = "chat" | "harness" | "model" | "cache" | "permission" | "rag" | "data" | "check" | "trace";

const PARTS: Record<Part, { name: Two; idle: Two; how: Two; code: string }> = {
  chat: {
    name: ["Chat", "Chat"], idle: ["Your question", "Câu hỏi của bạn"], code: "ui/app/api/ask/route.ts, hubops/live.py",
    how: ["The page sends your question to the agent. For a follow-up, the last three questions and answers go with it, but not the data behind them.",
      "Trang web gửi câu hỏi cho agent. Khi bạn hỏi tiếp, ba cặp hỏi đáp gần nhất được gửi kèm, nhưng không gửi lại dữ liệu phía sau."],
  },
  harness: {
    name: ["Harness", "Harness"], idle: ["Runs every step", "Điều khiển các bước"], code: "hubops/agent.py  ask()",
    how: ["The harness is the program around the model, written in plain Python with no framework. It prepares what the model reads, runs the tools the model asks for, and decides when to stop.",
      "Harness là chương trình bao quanh mô hình, viết bằng Python thuần, không dùng framework. Nó chuẩn bị nội dung cho mô hình đọc, chạy công cụ mô hình yêu cầu, và quyết định khi nào dừng."],
  },
  model: {
    name: ["Model", "Mô hình"], idle: ["Chooses tools, writes", "Chọn công cụ, viết"], code: "hubops/agent.py  chat_ollama()",
    how: ["An open-weight model running on this computer. It chooses tools and writes the answer. It has no direct access to the data.",
      "Mô hình mở, chạy ngay trên máy này. Nó chọn công cụ và viết câu trả lời, không truy cập trực tiếp vào dữ liệu."],
  },
  cache: {
    name: ["Cache", "Cache"], idle: ["Reads things once", "Chỉ đọc một lần"], code: "Ollama, read by hubops/agent.py  usage()",
    how: ["Every turn of the agent loop starts with the same instructions and tool list. The model server remembers that part, so it only reads what is new. Answers are never cached: each question reads the data again.",
      "Vòng nào của agent loop cũng mở đầu bằng cùng một phần chỉ dẫn và danh sách công cụ. Máy chủ mô hình nhớ sẵn phần đó nên chỉ đọc phần mới. Câu trả lời thì không được cache: câu hỏi nào cũng đọc lại dữ liệu."],
  },
  permission: {
    name: ["Permission", "Kiểm quyền"], idle: ["Read-only", "Chỉ đọc"], code: "hubops/tools.py  run_tool()\nhubops/clean.py  connect()",
    how: ["The model can only ask for a tool. Code checks each request before it runs.",
      "Mô hình chỉ được yêu cầu dùng công cụ. Code kiểm tra từng yêu cầu rồi mới chạy."],
  },
  rag: {
    name: ["Documents", "Tài liệu"], idle: ["Playbooks, handbook", "Quy trình, sổ tay"], code: "hubops/agent.py  find_playbook(), find_section()\nhubops/playbooks.py  run_playbook()\nhubops/tools.py  read_handbook()",
    how: ["The model chooses by name. For the handbook, code gives it the full section. For a playbook, code runs the steps and gives it the findings. There is no vector search: with only seven choices, the whole list fits in the prompt. A larger library would need a search index here.",
      "Mô hình chọn theo tên. Với sổ tay, code đưa nguyên văn mục đó. Với quy trình, code chạy các bước rồi đưa kết quả. Không dùng tìm kiếm vector: chỉ có bảy lựa chọn nên liệt kê hết được trong prompt. Nếu tài liệu nhiều lên, chỗ này sẽ cần chỉ mục tìm kiếm."],
  },
  data: {
    name: ["Data tools", "Công cụ dữ liệu"], idle: ["SQL written in advance", "SQL viết sẵn"], code: "hubops/tools.py\nhubops/clean.py",
    how: ["Each tool runs SQL written in advance on the cleaned tables. The numbers are already calculated and rounded when the model gets them.",
      "Mỗi công cụ chạy câu SQL viết sẵn trên bảng đã làm sạch. Khi tới mô hình, các con số đã được tính và làm tròn."],
  },
  check: {
    name: ["Number check", "Kiểm tra số"], idle: ["Checks every number", "Kiểm từng con số"], code: "hubops/agent.py  number_check()",
    how: ["Every number in the draft must appear in a tool result, the question or today's date. If one does not, the model gets one rewrite; if it is still wrong, the answer is not sent. When nothing was looked up, a number copied from the question does not count either. Whole numbers up to 5, numbers written as words and the wording are not checked.",
      "Mọi con số trong bản nháp phải có trong kết quả công cụ, câu hỏi hoặc ngày hôm nay. Nếu không, mô hình được viết lại một lần; vẫn sai thì câu trả lời không được gửi. Khi chưa tra gì cả thì số chép lại từ câu hỏi cũng không được tính. Số nguyên từ 5 trở xuống, số viết bằng chữ và câu chữ không được kiểm."],
  },
  trace: {
    name: ["Answer", "Trả lời"], idle: ["Every step saved", "Lưu mọi bước"], code: "hubops/agent.py  ask(), record_feedback()",
    how: ["Each question is saved as one line of JSON, with every model call, tool call and SQL query, and the final number check. An answer marked wrong is saved for review and can become a new test question.",
      "Mỗi câu hỏi được lưu thành một dòng JSON, gồm từng lần gọi mô hình, gọi công cụ, câu SQL và lần kiểm tra số cuối cùng. Câu bị đánh dấu sai được lưu để xem lại, và có thể thành câu hỏi kiểm tra mới."],
  },
};
export const part = (p: Part, lang: Lang) => ({ name: pick(lang, PARTS[p].name), idle: pick(lang, PARTS[p].idle), how: pick(lang, PARTS[p].how), code: PARTS[p].code });

/** What the model can retrieve. lib/run.test.mts compares this list with the files. */
export const LIBRARY = [
  { file: "knowledge/playbooks.json", items: ["diagnose_hub", "monday_review"] },
  { file: "data/docs/hub_ops_handbook.md", items: ["staffing", "escalation", "failed_deliveries", "reason_codes", "onboarding"] },
];

/** The parts a step uses. The first is the one to open. */
export function partsOf(b: Beat): Part[] {
  const source: Part = b.tool === "read_handbook" ? "rag" : "data";
  switch (b.kind) {
    case "question": return ["harness", "chat"];
    case "find": case "section": return ["model", "rag", "cache"]; // a model call: it picks from the list, code opens the section or runs the playbook
    case "think": case "rewrite": return ["model", "cache"];
    case "tool": return b.running || b.step?.trace?.refused ? ["permission"] : [source, "permission"];
    case "playbook": return b.running ? ["permission", "rag"] : ["data", "rag", "permission"];
    case "nudge": case "error": return ["harness"];
    case "check": return ["check"];
    case "answer": return ["trace", "chat"];
  }
}

/** The step to show for a part: the one in focus if it uses the part, else the latest that does. */
export const beatFor = (p: Part, run: Run, focus: number): Beat | undefined =>
  run.beats[focus] && partsOf(run.beats[focus]).includes(p) ? run.beats[focus] : run.beats.findLast((b) => partsOf(b).includes(p));

export const callText = (name: string, args: Json = {}) => `${name}(${Object.entries(args).map(([k, v]) => `${k}: ${v}`).join(", ")})`;
export const tables = (sql: string[] = []) => [...new Set(sql.flatMap((q) => [...q.matchAll(/\bFROM (\w+)/g)].map((m) => m[1])))];
/** Which turn of the loop a step belongs to; 0 before the loop starts. */
export const turnOf = (run: Run, i: number) => run.beats.slice(0, i + 1).filter((b) => b.kind === "think").length;
export const modelCalls = (run: Run) => run.beats.filter((b) => b.step?.prompt_tokens);
export const picked = (run: Run) => run.beats.flatMap((b) => (b.kind === "find" && b.pick ? [b.pick.name] : b.tool === "read_handbook" && !b.step?.trace?.refused ? [String(b.args?.section)] : []));

/** One line of the loop: who acted, and exactly what they did. */
export function loopRow(run: Run, i: number, lang: Lang): { label: string; detail: string; calls?: string[] } {
  const b = run.beats[i];
  const say = (en: string, vi: string) => pick(lang, [en, vi]);
  switch (b.kind) {
    case "question": return { label: "Harness", detail: say("adds the instructions and today's date", "thêm phần chỉ dẫn và ngày hôm nay") };
    case "find": return { label: say("Pick a playbook: model", "Chọn quy trình: mô hình"), detail: b.running ? say("is there a playbook for this?", "có quy trình cho câu này không?") : b.pick ? callText(b.pick.name, b.pick.hub ? { hub: b.pick.hub } : {}) : say("no playbook needed", "không cần quy trình") };
    case "section": return { label: say("Pick a handbook section: model", "Chọn mục sổ tay: mô hình"), detail: b.running ? say("is it in the handbook?", "có trong sổ tay không?") : b.pick ? say(`handbook section: ${b.pick.name}`, `mục trong sổ tay: ${b.pick.name}`) : say("not in the handbook", "sổ tay không có") };
    case "playbook": {
      const calls = (Array.isArray(b.step?.trace?.params) ? b.step!.trace!.params : []) as Json[];
      return { label: "run_playbook", detail: b.running ? say("code follows the playbook", "code làm theo quy trình") : say(`${calls.length} tool calls, in a fixed order`, `${calls.length} lệnh gọi công cụ, theo thứ tự cố định`), calls: calls.map(({ tool, ...args }) => callText(String(tool), args)) };
    }
    case "think": {
      const turn = say(`Turn ${turnOf(run, i)}: model`, `Vòng ${turnOf(run, i)}: mô hình`);
      if (b.step?.tool_calls) return { label: turn, detail: say("asks for ", "yêu cầu dùng ") + b.step.tool_calls.map((c) => c.name).join(" + ") };
      return { label: turn, detail: b.running ? (b.text ? say("writing", "đang viết") : say("reading", "đang đọc")) : say("writes a draft", "viết bản nháp") };
    }
    case "tool": {
      const tr = b.step?.trace;
      const from = tr?.source?.split("/").pop() ?? tables(tr?.sql).join(", ");
      return { label: callText(b.tool!, b.args).replace("(", "(\u200b"), detail: b.running ? say("checking the request", "đang kiểm yêu cầu") : tr?.refused ? String(b.step!.result!.error) : tr?.rows ? `${from}, ${tr.rows.toLocaleString("en")} ${say("rows", "dòng")}` : from };
    }
    case "nudge": return { label: "Harness", detail: say("no tool used yet: sets the answer aside", "chưa dùng công cụ nào: gác câu trả lời lại") };
    case "check": return { label: say("Number check", "Kiểm tra số"), detail: b.check!.ok ? (!b.check!.checked ? say("no numbers in the draft", "bản nháp không có con số") : say(`${b.check!.checked} of ${b.check!.checked} have a source`, `${b.check!.checked}/${b.check!.checked} số có nguồn`)) : say(`no source for ${b.check!.ungrounded.join(", ")}`, `không rõ nguồn: ${b.check!.ungrounded.join(", ")}`) };
    case "rewrite": return { label: say("Rewrite: model", "Viết lại: mô hình"), detail: say("is told which numbers have no source", "được báo số nào không rõ nguồn") };
    case "answer": return { label: say("Answer", "Trả lời"), detail: b.blocked ? say("not sent", "không gửi") : say("sent to the chat, every step saved", "đã gửi vào chat, đã lưu mọi bước") };
    case "error": return { label: say("Stopped", "Dừng"), detail: b.message ?? "" };
  }
}
