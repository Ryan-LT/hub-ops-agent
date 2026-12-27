import { type Beat, type Json, type Kind, type Result, type Run, type Source, whoActs, written } from "./run.ts";

export type Lang = "en" | "vi";
export type Two = [en: string, vi: string];
export const pick = (lang: Lang, two: Two) => two[lang === "vi" ? 1 : 0];

/** The demo data has a fixed "today", TODAY in hubops/tools.py. */
const UI = {
  today: ["Demo data: “today” is Monday, 21 December 2026.", "Dữ liệu demo: “hôm nay” là thứ Hai, 21/12/2026."],
  story: ["The story", "Câu chuyện"],
  problem: ["The problem", "Vấn đề"],
  overview: ["The solution", "Giải pháp"],
  value: ["The value", "Giá trị"],
  pages: ["Technical pages", "Trang kỹ thuật"],
  how: ["How it works", "Cách hoạt động"],
  architecture: ["Architecture", "Kiến trúc"],
  golden: ["Golden dataset", "Golden dataset"],
  data: ["Raw data", "Dữ liệu thô"],
  detail: ["Level of detail", "Mức chi tiết"],
  simple: ["Simple view", "Xem đơn giản"],
  technical: ["Technical view", "Xem kỹ thuật"],
  language: ["Language", "Ngôn ngữ"],
  model: ["Model", "Mô hình"],
  playbooks: ["Playbooks", "Quy trình"],
  offline: ["The AI model is not running on this computer. Sample questions will play an earlier recording.", "Mô hình AI chưa chạy trên máy này. Câu hỏi mẫu sẽ phát lại lượt đã ghi trước đó."],
  placeholder: ["Ask a question", "Đặt câu hỏi"],
  send: ["Ask", "Hỏi"],
  stop: ["Stop", "Dừng"],
  stopped: ["You stopped this one.", "Bạn đã dừng câu này."],
  samples: ["Sample questions", "Câu hỏi mẫu"],
  newChat: ["New chat", "Chat mới"],
  recorded: ["Recorded earlier, not live", "Ghi từ trước, không phải chạy trực tiếp"],
  replay: ["Replay", "Xem lại"],
  close: ["Close", "Đóng"],
  steps: ["Steps", "Các bước"],
  step: ["Step", "Bước"],
  stepBack: ["Previous step", "Bước trước"],
  stepOn: ["Next step", "Bước tiếp"],
  play: ["Play the steps", "Chạy lại từng bước"],
  pause: ["Pause", "Tạm dừng"],
  view: ["View", "Góc nhìn"],
  dragHint: ["Drag to turn, right-drag to move, scroll to zoom", "Kéo để xoay, kéo chuột phải để di chuyển, cuộn để phóng to"],
  dragMoves: ["Drag to move instead of turn", "Kéo để di chuyển thay vì xoay"],
  zoomIn: ["Closer", "Phóng to"],
  zoomOut: ["Further away", "Thu nhỏ"],
  resetView: ["Back to the usual view", "Về góc nhìn ban đầu"],
  sceneOnly: ["Show only the scene", "Chỉ xem cảnh 3D"],
  sceneAndSteps: ["Show the steps again", "Hiện lại các bước"],
  right: ["This answer is right", "Câu trả lời này đúng"],
  wrong: ["This answer is wrong", "Câu trả lời này sai"],
  marked: ["Saved for review.", "Đã lưu để xem lại."],
  notMarked: ["Not saved. Try again.", "Chưa lưu được. Thử lại nhé."],
  idleTitle: ["See how the agent finds an answer", "Xem agent tìm câu trả lời thế nào"],
  idleWhat: ["Pick a question from the list. It travels like a parcel, and each stop is something the agent really does.", "Chọn một câu hỏi trong danh sách. Câu hỏi đi như một kiện hàng, mỗi trạm dừng là một việc agent thật sự làm."],
  foundIn: ["Comes from", "Lấy từ"],
  inQuestion: ["your question", "câu hỏi của bạn"],
  inRules: ["today's date, given to the AI with every question", "ngày hôm nay, luôn gửi kèm câu hỏi cho AI"],
  earlier: ["an earlier answer in this chat", "câu trả lời trước trong chat này"],
  small: ["Not checked: whole numbers up to 5 are usually just counting", "Không kiểm tra: số nguyên từ 5 trở xuống thường chỉ là số đếm"],
  noSource: ["Not in the data", "Không có trong dữ liệu"],
  target: ["Red: above the target of", "Màu đỏ: vượt mục tiêu"],
  change: ["(dashed line). +/−: points since the period before.", "(vạch đứt). +/−: điểm % so với kỳ trước."],
  halfShift: ["Dashed line: shippers needed. A half shift counts as 0.5.", "Vạch đứt: số shipper cần có. Ca nửa ngày tính là 0.5."],
  byHub: ["Share of deliveries that failed", "Tỷ lệ giao thất bại"],
  reasons: ["Why they failed", "Vì sao giao thất bại"],
  reasonShare: ["Most common reasons, out of all failed deliveries.", "Các lý do thường gặp nhất, tính trên tổng số lượt thất bại."],
  confirmed: ["Shippers working / shippers needed", "Shipper đi làm / shipper cần có"],
  cohorts: ["Quit within 30 days, by month hired", "Nghỉ trong 30 ngày đầu, theo tháng vào làm"],
  recentHubs: ["Quit within 30 days, by hub", "Nghỉ trong 30 ngày đầu, theo hub"],
  incomplete: ["Striped: not final, some have not reached day 30.", "Sọc: chưa chốt, có người chưa làm đủ 30 ngày."],
  hired: ["Hired", "Vào làm"],
  highest: ["Red: the highest.", "Màu đỏ: cao nhất."],
  thisPeriod: ["This period", "Kỳ này"],
  before: ["Period before", "Kỳ trước"],
  noForecast: ["Need unknown: no parcel forecast", "Chưa rõ cần bao nhiêu: thiếu dự báo"],
  noRoster: ["Unknown: no roster for this hub", "Chưa rõ: hub chưa gửi lịch làm việc"],
  nextStep: ["What to do", "Việc cần làm"],
  sentBack: ["The lookup did not work. The AI was told:", "Không tra được. AI được báo:"],
  nineRules: ["Nine rules applied", "Áp dụng chín quy tắc"],
  nothingFlagged: ["No problems found", "Không phát hiện vấn đề nào"],
  draft: ["Draft, numbers not checked yet", "Bản nháp, chưa kiểm tra số"],
  nudge: ["Written from memory, not sent", "Viết theo trí nhớ, không được gửi"],
  refusedEarly: ["Written before looking, not sent yet", "Viết khi chưa tra, chưa được gửi"],
  blocked: ["I can't give you a checked answer. My draft had a number that is not in the data: ", "Tôi chưa đưa ra được câu trả lời đã kiểm tra. Bản nháp có con số không có trong dữ liệu: "],
  // what the panel under the step names is showing
  chosen: ["Chosen", "AI chọn"],
  notChosen: ["Not chosen", "Không chọn"],
  library: ["The AI can use one of these two playbooks, or neither", "AI có thể dùng một trong hai quy trình này, hoặc không dùng cái nào"],
  sections: ["The five sections of the company handbook", "Năm mục trong sổ tay công ty"],
  sentAlong: ["Sent to the AI with it: today's date and these five rules", "Gửi kèm cho AI: ngày hôm nay và năm quy tắc này"],
  request: ["What the AI asked code to look up", "AI nhờ code tra mục này"],
  order: ["What code does, in this order", "Những việc code làm, theo thứ tự"],
  green: ["Green: found in the data.", "Màu xanh: có trong dữ liệu."],
  noNumbers: ["No number in it needs a source.", "Không có con số nào cần tìm nguồn."],
  red: ["Red: not found.", "Màu đỏ: không có."],
  basedOn: ["What this answer is based on", "Câu trả lời này dựa trên"],
  lookedUp: ["What the agent had looked up", "Những gì agent đã tra được"],
  noEvidence: ["Nothing was looked up for this answer, so there is no data to show.", "Câu này trả lời mà không tra dữ liệu, nên không có số liệu để hiển thị."],
  priority: ["Priority score: all problems added up. A hub that must act today comes first", "Điểm ưu tiên: cộng mọi vấn đề tìm thấy. Hub phải làm ngay hôm nay xếp trước"],
  more: ["more", "vấn đề nữa"],
  firstHub: ["comes first", "cần lo trước"],
  // the demo, led by what the first tab says is needed
  asked: ["What you asked for", "Điều bạn cần"],
  shownOf: ["shown", "đã xem"],
  picks: ["AI picks one, or none", "AI chọn một, hoặc không"],
  worth: ["Next: what is this worth to you?", "Tiếp: điều này đáng giá bao nhiêu?"],
  youSaid: ["You said:", "Bạn nói:"],
  filesSay: ["The files say:", "Theo file:"],
  requestTitle: ["The request is ready. You decide.", "Yêu cầu đã soạn xong. Bạn quyết định."],
  requestWhat: ["Code filled it in with the numbers it looked up for this answer. The AI wrote none of it.", "Code điền sẵn bằng các con số đã tra cho câu trả lời này. AI không viết chữ nào."],
} satisfies Record<string, Two>;
export const ui = (lang: Lang) => (key: keyof typeof UI) => pick(lang, UI[key]);

const TOOLS: Record<string, Two> = {
  failed_deliveries: ["Failed deliveries", "Giao thất bại"],
  staffing_gap: ["Shippers per hub", "Số shipper mỗi hub"],
  early_attrition: ["New shippers quitting", "Shipper mới nghỉ"],
  read_handbook: ["Handbook", "Sổ tay công ty"],
  run_playbook: ["Expert playbook", "Quy trình chuyên gia"],
};
export const toolName = (tool: string, lang: Lang) => (TOOLS[tool] ? pick(lang, TOOLS[tool]) : tool);

export const HUBS: Record<string, Two> = {
  "HUB-Q7": ["District 7", "Quận 7"], "HUB-TD": ["Thu Duc", "Thủ Đức"], "HUB-BT": ["Binh Thanh", "Bình Thạnh"], "HUB-GV": ["Go Vap", "Gò Vấp"],
};
const VALUES: Record<string, Two> = {
  ...HUBS, ...Object.fromEntries(Object.values(HUBS).map((h) => [h[0], h])), // the AI may write a hub either way
  last_week: ["last week", "tuần trước"],
  week_before_last: ["the week before last", "tuần trước nữa"],
  this_week: ["this week", "tuần này"],
  yesterday: ["yesterday", "hôm qua"],
  last_4_weeks: ["the last 4 weeks", "4 tuần qua"],
  today: ["today", "hôm nay"],
  tomorrow: ["tomorrow", "ngày mai"],
  all: ["all hubs", "tất cả hub"],
  // playbooks and handbook sections
  diagnose_hub: ["Find the cause at one hub", "Tìm nguyên nhân ở một hub"],
  monday_review: ["Compare all hubs", "So sánh tất cả hub"],
  failed_deliveries: ["what counts as a failed delivery", "thế nào là giao thất bại"],
  staffing: ["parcels per shipper and shippers needed", "số kiện mỗi shipper và số shipper cần có"],
  escalation: ["what to do when a hub is short", "việc phải làm khi hub thiếu người"],
  reason_codes: ["what each failure reason means", "ý nghĩa từng lý do giao thất bại"],
  onboarding: ["training new shippers", "kèm shipper mới"],
  // labels in the results
  "act today": ["Act today", "Làm hôm nay"],
  "this week": ["This week", "Trong tuần"],
  watch: ["Keep an eye on", "Theo dõi"],
  short: ["Short", "Thiếu"],
  tight: ["Just enough", "Vừa đủ"],
  ok: ["Enough", "Đủ"],
  "customer unreachable": ["customer unreachable", "không gọi được khách"],
  "customer asked to reschedule": ["customer asked to reschedule", "khách hẹn lại"],
  "wrong address": ["wrong address", "sai địa chỉ"],
  "customer refused": ["customer refused", "khách từ chối nhận"],
  "no cash for COD": ["no cash for COD", "khách chưa có tiền trả"],
  "shipper ran out of time": ["shipper ran out of time", "shipper không kịp giờ"],
  weather: ["weather", "thời tiết"],
  "no reason recorded": ["no reason recorded", "không ghi lý do"],
  unclassified: ["reason not recognised", "lý do chưa phân loại"],
};
export const word = (value: unknown, lang: Lang) => {
  const v = String(value).replace(/ \(HUB-..\)$/, "");
  if (/^\d{4}-\d{2}$/.test(v)) return lang === "vi" ? `Tháng ${+v.slice(5)}/${v.slice(0, 4)}` : new Date(`${v}-15`).toLocaleDateString("en", { month: "short", year: "numeric" });
  return VALUES[v] ? pick(lang, VALUES[v]) : v;
};
/** What Python says in English when there is nothing to show or something broke. Anything not listed is shown as it is. */
export const MESSAGES: [english: RegExp, vi: string][] = [
  [/^No delivery scans in this period\. Scan data covers (\S+) to (\S+)\.$/, "Không có lượt giao nào trong khoảng này. Dữ liệu có từ $1 đến $2."],
  [/^No roster for this date\. Rosters exist for (\S+) to (\S+)\.$/, "Chưa có lịch làm việc cho ngày này. Lịch có từ $1 đến $2."],
  [/^No trend yet: .*$/, "Chưa thấy được xu hướng: cần ít nhất hai tháng tuyển mà mọi người đều đã qua 30 ngày."],
  [/^No model server at (\S+) .*$/, "Không kết nối được mô hình AI ở $1. Hãy chạy: ollama serve"],
  [/^The model server does not have (\S+)\. Run: .*$/, "Máy này chưa cài mô hình $1. Hãy chạy: ollama pull $1"],
  [/^The model server failed \((\d+)\)\. .*$/, "Máy chủ mô hình bị lỗi ($1). Hãy khởi động lại: ollama serve"],
  [/^The web page lost its server\. .*$/, "Trang web mất kết nối với máy chủ của nó. Hãy khởi động lại: npm run dev"],
  [/^The answer was cut off before the end\..*$/, "Câu trả lời bị ngắt giữa chừng. Hãy hỏi lại."],
  [/^The run stopped: /, "Lượt chạy bị dừng: "],
  [/^The agent stopped: /, "Agent bị dừng: "],
  [/^Python did not start: /, "Python không chạy được: "],
  [/^(\S+) has changed but could not be read, .*: (python3 .*)$/, "$1 đã thay đổi nhưng không đọc được, nên agent vẫn dùng dữ liệu tốt gần nhất. Xem dòng nào sai: $2"],
];
export const message = (text: string, lang: Lang) => (lang === "vi" ? MESSAGES.reduce((s, [english, vi]) => s.replace(english, vi), text) : text);
/** The kind of question each playbook is for. */
export const PLAYBOOK_FOR: Record<string, Two> = {
  diagnose_hub: ["For questions like “Why did Thu Duc get worse?”", "Cho câu hỏi như “Vì sao Thủ Đức tệ đi?”"],
  monday_review: ["For questions like “Which hub needs me first?”", "Cho câu hỏi như “Nên lo hub nào trước?”"],
};
/** A tool's arguments in plain words: "last week, Thu Duc". */
export const argWords = (args: Json | undefined, lang: Lang) => Object.values(args ?? {}).map((v) => word(v, lang)).join(", ");

const FAILED: Two = ["share of deliveries that failed", "tỷ lệ giao thất bại"];
const FAILED_BEFORE: Two = ["share that failed the period before", "tỷ lệ giao thất bại kỳ trước"];
const CHANGE: Two = ["change from the period before, in percentage points", "thay đổi so với kỳ trước, tính bằng điểm phần trăm"];
const TREND: Two = ["change from the first month to the last complete one, in percentage points", "thay đổi từ tháng đầu đến tháng gần nhất đã đủ số liệu, tính bằng điểm phần trăm"];
const TARGET: Two = ["target", "mục tiêu"];
const OVER: Two = ["percentage points above the target", "số điểm phần trăm vượt mục tiêu"];
const QUIT: Two = ["new shippers who quit within 30 days", "tỷ lệ shipper mới nghỉ trong 30 ngày"];
const NOTE: Two = ["note that comes with the data", "ghi chú đi kèm dữ liệu"];
export const FIELDS: Record<string, Two> = {
  headline: ["the failed-delivery rate last week", "tỷ lệ giao thất bại tuần trước"],
  failed_rate_pct: FAILED, rate: FAILED, previous_failed_rate_pct: FAILED_BEFORE, rate_prev: FAILED_BEFORE,
  change_pct_points: CHANGE, rate_change: CHANGE, target_pct: TARGET, target: TARGET, above_target_by: OVER, vs_target_pct_points: OVER,
  share_of_failed_pct: ["share of all failed deliveries", "tỷ trọng trong số giao thất bại"],
  time_share: ["failures because the shipper ran out of time", "tỷ trọng giao thất bại vì shipper không kịp giờ"],
  time_share_prev: ["failures because the shipper ran out of time, period before", "tỷ trọng giao thất bại vì shipper không kịp giờ, kỳ trước"],
  short_by: ["shippers missing", "số shipper còn thiếu"],
  below_target_by: ["shippers missing to have a safe reserve", "số shipper còn thiếu để có dự phòng"],
  target_with_buffer: ["shippers needed, with a reserve", "số shipper cần, tính cả dự phòng"],
  required_shippers: ["shippers needed", "số shipper cần có"], required: ["shippers needed", "số shipper cần có"],
  confirmed_shippers: ["shippers working", "số shipper đi làm"], confirmed: ["shippers working", "số shipper đi làm"],
  forecast_parcels: ["parcels expected", "số kiện dự báo"], forecast_missing: ["days with no parcel forecast", "ngày không có dự báo số kiện"],
  rate_pct: QUIT, attrition_rate: QUIT, attrition_company: ["new shippers who quit within 30 days, all hubs", "tỷ lệ shipper mới nghỉ trong 30 ngày, tất cả hub"],
  hires: ["new shippers hired", "số shipper mới tuyển"], not_measurable_yet: ["shippers hired too recently to measure", "shipper mới vào, chưa đủ 30 ngày để đo"],
  month: ["month", "tháng"], date: ["date", "ngày"], period: ["dates covered", "khoảng ngày"],
  finding: ["what the playbook found", "điều quy trình tìm ra"], next_step: ["what to do", "việc cần làm"],
  data_notes: NOTE, note: NOTE, definition: ["how it is counted", "cách tính"], trend_basis: ["how the trend is read", "cách xác định xu hướng"],
  text: ["text", "nội dung"],
};

/** The playbook's findings come in English from knowledge/rules.json; {0} is the first number in that sentence. */
const FINDINGS_VI: Record<string, [finding: string, nextStep: string]> = {
  understaffed_routes: ["Nguyên nhân nhiều khả năng là thiếu người giao, không phải do khách hàng: lý do 'shipper không kịp giờ' tăng từ {0}% lên {1}% số giao thất bại, và ngày mai hub cũng thiếu {2} shipper.", "Bổ sung người trước, theo mục thiếu shipper bên dưới. Gọi điện cho khách sẽ không làm tỷ lệ này giảm."],
  short_tomorrow: ["Ngày mai thiếu {0} shipper: có {1}, cần {2}.", "Xin shipper bán thời gian từ nguồn chung của thành phố trước 15:00 hôm nay. Nếu vẫn thiếu, thống nhất với quản lý khu vực trước 18:00 xem tuyến nào dời sang hôm sau."],
  above_target: ["Tuần trước {0}% lượt giao thất bại, cao hơn mục tiêu {2}% là {1} điểm phần trăm.", "Xem lý do nào tăng rồi mới xử lý: cách sửa khi tuyến quá tải khác cách sửa khi không gọi được khách."],
  routes_overloaded: ["Lý do 'shipper không kịp giờ' tăng từ {0}% lên {1}% số giao thất bại: các tuyến có vẻ quá tải.", "Kiểm tra số shipper của hub trước tiên: thiếu người so với lượng hàng thường lộ ra ở lý do này."],
  no_forecast: ["Ngày mai không có dự báo số kiện, nên chưa biết hub cần bao nhiêu shipper.", "Hỏi bộ phận kế hoạch lấy dự báo trước 15:00, hạn chót để xin thêm shipper."],
  new_shippers_leaving: ["{0}% shipper mới gần đây của hub nghỉ trong vòng {1} ngày, so với {2}% tính chung tất cả hub.", "Kiểm tra buổi hỏi thăm ngày thứ 7 và ngày thứ 21 có diễn ra không, và hỏi người nghỉ vì sao: dữ liệu không ghi lý do."],
  rising: ["Tỷ lệ tăng {0} điểm phần trăm so với tuần trước đó ({1}%).", "So lý do giao thất bại của hai tuần để xem điều gì đã thay đổi."],
  tight_tomorrow: ["Ngày mai đủ người, nhưng còn thiếu {0} so với mức có dự phòng ({1}).", "Điền các dòng còn trống trong lịch làm việc, hoặc sắp sẵn một shipper dự phòng."],
  reasons_missing: ["{0}% lượt giao thất bại không ghi lý do, vượt mức cho phép {1}%.", "Hướng dẫn lại shipper của hub cách ghi lý do giao thất bại."],
};
export function findingWords(f: { rule: string; finding: string; next_step: string }, lang: Lang): [finding: string, nextStep: string] {
  const vi = lang === "vi" && FINDINGS_VI[f.rule];
  if (!vi) return [f.finding, f.next_step];
  const numbers = f.finding.match(/\d+(?:\.\d+)?/g) ?? [];
  return [vi[0].replace(/\{(\d)\}/g, (_, i) => numbers[i] ?? "?"), vi[1]];
}

/** "Shippers per hub: Thu Duc, shippers missing", from a source like {call: 0, path: "hubs[1].short_by"}. */
export function sourceWords(source: Source, result: Result, lang: Lang): string {
  const t = ui(lang);
  if (source.call === "question") return t("inQuestion");
  if (source.call === "instructions") return t("inRules");
  if (source.call === null) return Number(source.text.replace(",", ".")) <= 5 ? t("small") : t("noSource");
  const call = result.tool_calls[source.call];
  if (!call) return t("earlier");
  let at: unknown = call.result;
  let owner = "";
  const parts = source.path!.split(/[.[\]]+/).filter(Boolean);
  for (const part of parts) {
    at = (at as Record<string, unknown>)?.[part];
    const o = at as Json | undefined;
    if (o && typeof o === "object" && !Array.isArray(o)) owner = word(o.hub ?? o.month ?? o.reason ?? owner, lang);
  }
  const field = [...parts].reverse().find((p) => !/^\d+$/.test(p))!;
  const words = call.tool === "early_attrition" && field === "change_pct_points" ? TREND : FIELDS[field];
  const label = words ? pick(lang, words) : field.replaceAll("_", " ");
  return `${toolName(call.tool, lang)}: ${owner ? owner + ", " : ""}${label}`;
}

// ---- stations on the floor -------------------------------------------------
export type Place = "in" | "book" | "model" | "post" | "gate" | "out" | "data" | "failed_deliveries" | "staffing_gap" | "early_attrition" | "read_handbook";
const PLACES: Record<Place, Two> = {
  in: ["Question", "Câu hỏi"],
  book: ["Expert playbooks", "Quy trình chuyên gia"],
  model: ["AI model", "Mô hình AI"],
  post: ["Looked up?", "Đã tra chưa?"],
  gate: ["Number check", "Kiểm tra số"],
  out: ["Answer", "Câu trả lời"],
  data: ["Cleaned data", "Dữ liệu đã làm sạch"],
  failed_deliveries: TOOLS.failed_deliveries,
  staffing_gap: TOOLS.staffing_gap,
  early_attrition: TOOLS.early_attrition,
  read_handbook: TOOLS.read_handbook,
};
export const placeName = (p: Place, lang: Lang) => pick(lang, PLACES[p]);

const WHY: Record<Kind, Two> = {
  question: [
    "Every question gets the same rules and the same date. The answer does not depend on who asks.",
    "Câu hỏi nào cũng đi kèm cùng một bộ quy tắc và cùng một ngày. Câu trả lời không phụ thuộc vào người hỏi.",
  ],
  find: [
    "For harder questions, written steps give steadier answers than steps the AI makes up. Choosing a playbook is a separate step because, mixed in with the other lookups, playbooks confused the AI on simple questions.",
    "Với câu hỏi khó, các bước viết sẵn cho kết quả ổn định hơn các bước AI tự nghĩ ra. Việc chọn quy trình được tách riêng, vì khi để chung với các mục tra khác, AI hay nhầm ở những câu đơn giản.",
  ],
  section: [
    "Reminding the AI to look things up was not enough: in testing it often repeated its guess. Matching a question to a short list is something it does well, so it does that, and code opens the page.",
    "Chỉ nhắc AI đi tra thì chưa đủ: khi thử, nó hay lặp lại số đã đoán. Nhưng nó làm tốt việc chọn một mục trong danh sách ngắn, nên nó chỉ chọn mục, còn code mở trang đó ra.",
  ],
  think: [
    "The AI is good at understanding questions and writing answers, but often wrong at arithmetic. So it only chooses what to look up, and code does the calculating.",
    "AI giỏi hiểu câu hỏi và viết câu trả lời, nhưng tính toán hay sai. Vì vậy nó chỉ chọn mục cần tra, còn phép tính do code làm.",
  ],
  tool: [
    "Every lookup is written in advance, can only read, and was tested against known answers. The AI cannot write its own query or change any data.",
    "Mỗi mục tra được viết sẵn, chỉ đọc, và đã kiểm với đáp án biết trước. AI không tự viết truy vấn và không sửa được dữ liệu.",
  ],
  playbook: [
    "The checks are written down and run by code, so the same data always gives the same findings. In testing, six questions like this were asked ten times each: all 60 answers passed with playbooks, and none without.",
    "Các bước kiểm tra được viết sẵn và do code chạy, nên cùng dữ liệu thì luôn ra cùng kết luận. Khi thử, sáu câu hỏi loại này được hỏi mười lần mỗi câu: có quy trình thì cả 60 câu trả lời đều đạt, không có thì không câu nào đạt.",
  ],
  nudge: [
    "Until something is looked up, an answer has no data behind it, even when it sounds right.",
    "Chưa tra gì thì câu trả lời chưa có dữ liệu nào làm chỗ dựa, dù nghe có vẻ đúng.",
  ],
  check: [
    "This is the last check before the answer reaches you. It proves that each number exists in the data. It cannot prove that the sentence around the number is right.",
    "Đây là lần kiểm tra cuối trước khi câu trả lời tới bạn. Nó chứng minh con số có trong dữ liệu, nhưng không chứng minh được câu văn quanh con số là đúng.",
  ],
  rewrite: [
    "The AI gets one more try. If a number still has no source, you get no answer rather than a wrong one.",
    "AI được sửa một lần. Nếu vẫn còn số không rõ nguồn, bạn sẽ không nhận được câu trả lời, thay vì nhận câu trả lời sai.",
  ],
  answer: [
    "Every step is saved, so any answer can be opened and checked later. If you mark it wrong, it is saved for review and can become a new test question.",
    "Mọi bước đều được lưu, nên câu trả lời nào cũng mở lại kiểm tra được. Nếu bạn đánh dấu sai, câu đó được lưu để xem lại, và có thể thành câu hỏi kiểm tra mới.",
  ],
  error: [
    "When something breaks, the agent says so instead of giving half an answer.",
    "Khi có lỗi, agent nói rõ là lỗi, không đưa ra câu trả lời dở dang.",
  ],
};
export const why = (kind: Kind, lang: Lang) => pick(lang, WHY[kind]);

const STATIONS: Record<Place, { kind: Kind; what: Two }> = {
  in: { kind: "question", what: ["Your question starts here. Today's date and the agent's five rules go with it.", "Câu hỏi của bạn bắt đầu từ đây, đi kèm ngày hôm nay và năm quy tắc agent phải theo."] },
  book: { kind: "playbook", what: ["Two checklists written in advance, the way an experienced manager would work: one finds what is wrong at a hub, the other ranks all four hubs. The AI picks one, or none, and code follows it.", "Hai checklist viết sẵn, theo cách một quản lý nhiều kinh nghiệm sẽ làm: một cái tìm vấn đề ở một hub, một cái xếp hạng cả bốn hub. AI chọn một cái, hoặc không chọn, rồi code làm theo."] },
  model: { kind: "think", what: ["It reads your question, chooses what to look up and writes the answer. It runs on this computer.", "Mô hình đọc câu hỏi, chọn mục cần tra và viết câu trả lời. Nó chạy ngay trên máy này."] },
  post: { kind: "nudge", what: ["Code checks that something was looked up. A draft written before looking goes back to the AI, once.", "Code kiểm tra xem đã tra dữ liệu chưa. Bản nháp viết khi chưa tra gì bị trả lại cho AI, một lần."] },
  gate: { kind: "check", what: ["Each number in the draft is compared with the data. If one has no source, the draft is stopped here.", "Từng con số trong bản nháp được so với dữ liệu. Có số nào không rõ nguồn thì bản nháp bị chặn ở đây."] },
  out: { kind: "answer", what: ["The checked answer goes to you. Click a number in it to see where it came from.", "Câu trả lời đã kiểm tra được gửi cho bạn. Bấm vào một con số để xem nó lấy từ đâu."] },
  data: { kind: "tool", what: ["The company's files after cleaning: duplicates removed, dates and hub names made consistent. Missing data is marked as missing.", "Dữ liệu của công ty sau khi làm sạch: bỏ dòng trùng, thống nhất ngày và tên hub. Chỗ nào thiếu thì ghi rõ là thiếu."] },
  failed_deliveries: { kind: "tool", what: ["What share of deliveries failed at each hub, whether it is rising, and why they failed.", "Mỗi hub giao thất bại bao nhiêu phần trăm, đang tăng hay giảm, và vì sao."] },
  staffing_gap: { kind: "tool", what: ["How many shippers each hub has working on a given day, and how many it needs to deliver every parcel.", "Mỗi hub có bao nhiêu shipper đi làm trong ngày, và cần bao nhiêu người để giao hết hàng."] },
  early_attrition: { kind: "tool", what: ["How many new shippers quit within their first 30 days, by month and by hub.", "Bao nhiêu shipper mới nghỉ trong 30 ngày đầu, xem theo tháng và theo hub."] },
  read_handbook: { kind: "tool", what: ["The company's written rules, such as what a hub must do when it is short of shippers.", "Quy định của công ty, ví dụ hub phải làm gì khi thiếu shipper."] },
};
export const station = (p: Place, lang: Lang) => ({ kind: STATIONS[p].kind, title: placeName(p, lang), what: pick(lang, STATIONS[p].what) });

// ---- what happened at one step, in plain words ------------------------------
export function describe(b: Beat, lang: Lang): { short: string; title: string; what: string } {
  const s = (short: Two, title: Two, what: Two) => ({ short: pick(lang, short), title: pick(lang, title), what: pick(lang, what) });
  const tool = (b.tool && toolName(b.tool, lang)) || "";
  const args = argWords(b.args, lang);
  switch (b.kind) {
    case "question":
      return s(["Question", "Câu hỏi"], ["Your question comes in", "Nhận câu hỏi của bạn"],
        ["Code adds today's date and the five rules the AI must follow when it answers.", "Code thêm ngày hôm nay và năm quy tắc AI phải theo khi trả lời."]);
    case "find": {
      if (b.running) return s(["Playbook?", "Cần quy trình?"], ["Does this need an expert playbook?", "Câu này có cần quy trình chuyên gia không?"],
        ["A playbook is a checklist written in advance for harder questions.", "Quy trình là danh sách kiểm tra viết sẵn cho câu hỏi khó."]);
      if (!b.pick) return s(["No playbook", "Không cần quy trình"], ["No playbook needed", "Không cần quy trình"],
        ["A playbook is a checklist for harder questions. Here the AI chooses what to look up itself.", "Quy trình là danh sách kiểm tra cho câu hỏi khó. Với câu này, AI tự chọn mục cần tra."]);
      return s(["Playbook chosen", "Chọn quy trình"], ["The AI chose a playbook", "AI đã chọn một quy trình"],
        ["A playbook is a checklist written in advance. So far the AI has only read the question, not the data.", "Quy trình là danh sách kiểm tra viết sẵn. Tới đây AI mới chỉ đọc câu hỏi, chưa thấy dữ liệu nào."]);
    }
    case "section":
      if (b.running) return s(["In the handbook?", "Có trong sổ tay?"], ["Is the answer in the company handbook?", "Câu trả lời có trong sổ tay công ty không?"],
        ["The AI matches your question to one section of the handbook, or to none.", "AI xem câu hỏi của bạn thuộc mục nào trong sổ tay, hoặc không thuộc mục nào."]);
      if (!b.pick) return s(["Not in handbook", "Sổ tay không có"], ["The handbook does not cover this", "Sổ tay không nói về việc này"],
        ["The AI gets one reminder to use a lookup, or to say it can't answer.", "AI được nhắc một lần: tra dữ liệu, hoặc nói là không trả lời được."]);
      return s(["In the handbook", "Có trong sổ tay"], ["The handbook covers this", "Sổ tay có nói về việc này"],
        ["The AI found the section that fits. Code opens it, so the answer comes from the text and not from memory.", "AI đã tìm ra mục phù hợp. Code mở mục đó, để câu trả lời dựa trên văn bản chứ không theo trí nhớ."]);
    case "think": {
      const calls = b.step?.tool_calls;
      if (b.running && !b.text) return s(["Thinking", "Suy nghĩ"], ["The AI is thinking", "AI đang suy nghĩ"],
        ["It is deciding whether to look something up or write the answer.", "Nó đang quyết định: tra thêm dữ liệu, hay viết câu trả lời."]);
      if (calls?.length) {
        const names = calls.map((c) => toolName(c.name, lang)).join(" + ");
        return s(calls.every((c) => c.name === "read_handbook") ? ["Asks for handbook", "Cần mở sổ tay"] : ["Asks for data", "Cần dữ liệu"], [`The AI asks for: ${names}`, `AI cần tra: ${names}`],
          ["The AI can only ask. Code does the lookup and the calculating.", "AI chỉ được yêu cầu, còn việc tra và tính là do code làm."]);
      }
      return s(["Writes a draft", "Viết nháp"], [b.running ? "The AI is writing a draft" : "The draft is ready", b.running ? "AI đang viết bản nháp" : "Đã có bản nháp"],
        ["Code checks it before it reaches the chat.", "Code kiểm tra bản nháp trước khi gửi vào khung chat."]);
    }
    case "tool": {
      const error = b.step?.result && "error" in b.step.result;
      if (error) return s([`${tool}: error`, `${tool}: lỗi`], ["The lookup did not work", "Không tra được"],
        ["The AI is told why, so it can correct its request.", "AI được báo lý do để sửa lại yêu cầu."]);
      const rows = b.step?.trace?.rows?.toLocaleString("en");
      const about: Two = args ? [`About: ${args}. `, `Về: ${args}. `] : ["", ""];
      const how: Two = b.running ? (b.tool === "read_handbook" ? ["Code is opening the handbook while the AI waits.", "Code đang mở sổ tay, AI chờ kết quả."] : ["Code is reading the data while the AI waits.", "Code đang đọc dữ liệu, AI chờ kết quả."])
        : b.tool === "read_handbook" ? ["This is the handbook's own text, word for word.", "Đây là nguyên văn trong sổ tay."]
        : rows ? [`Calculated by code from ${rows} rows of cleaned data.`, `Code tính từ ${rows} dòng dữ liệu đã làm sạch.`] : ["", ""];
      const book = b.tool === "read_handbook";
      return s(book ? ["Code opens it", "Code mở sổ tay"] : ["Code looks it up", "Code tra dữ liệu"],
        b.running ? [`Looking up: ${tool}`, `Đang tra: ${tool}`] : book ? ["What the handbook says", "Sổ tay viết như sau"] : [`What code found: ${tool}`, `Code tra được: ${tool}`],
        [about[0] + how[0], about[1] + how[1]]);
    }
    case "playbook": {
      const visits = b.visits ?? [], n = visits.length;
      const hubs = new Set(visits.flatMap((v) => v.hub ?? [])).size;
      return s(["Runs playbook", "Chạy quy trình"], [b.running ? "Following the expert playbook" : "What the playbook found", b.running ? "Đang làm theo quy trình chuyên gia" : "Kết quả của quy trình chuyên gia"],
        hubs > 1 ? [`Code repeats the same checks for each of the ${hubs} hubs, ${n} lookups in all, then applies nine written rules.`, `Code kiểm tra lần lượt ${hubs} hub, tổng cộng ${n} lần tra, rồi áp dụng chín quy tắc viết sẵn.`]
          : [`Code makes ${n} lookups in a fixed order, then applies nine written rules to spot the problems.`, `Code tra ${n} lần theo thứ tự cố định, rồi dùng chín quy tắc viết sẵn để chỉ ra vấn đề.`]);
    }
    case "nudge":
      return s(["Sent back", "Trả lại"], ["Sent back: nothing was looked up", "Trả lại: chưa tra dữ liệu"],
        b.refusal ? ["The AI said it can't answer before looking. Code makes it look first.", "AI nói là không trả lời được khi chưa tra gì. Code bắt nó tìm trước đã."]
          : ["The AI answered from memory. Its answer is set aside until it has looked for the facts.", "AI trả lời theo trí nhớ. Câu trả lời đó bị gác lại cho tới khi nó đi tìm dữ liệu."]);
    case "check": {
      const c = b.check!;
      if (!c.ok) return s([`Stopped: ${c.ungrounded.join(", ")}`, `Chặn: ${c.ungrounded.join(", ")}`],
        [`Stopped: ${c.ungrounded.join(", ")} is not in the data`, `Chặn lại: ${c.ungrounded.join(", ")} không có trong dữ liệu`],
        ["Nothing the agent looked up contains this number, so the draft is not sent.", "Không có kết quả tra nào chứa con số này, nên bản nháp không được gửi đi."]);
      if (!c.checked) return s(["No numbers", "Không có số"], ["No numbers to check", "Không có số cần kiểm tra"],
        ["The draft has no numbers that need a source, so it can go on.", "Bản nháp không có con số nào cần tìm nguồn nên được đi tiếp."]);
      return s(["Numbers checked", "Đã kiểm tra số"], [c.checked === 1 ? "1 number checked, source found" : `${c.checked} numbers checked, all have a source`, `Đã kiểm tra ${c.checked} con số, đều có nguồn`],
        ["The draft can go to the chat.", "Bản nháp được gửi vào khung chat."]);
    }
    case "rewrite":
      return s(["Rewrites", "Viết lại"], [b.running ? "The AI is rewriting the draft" : "The draft was rewritten", b.running ? "AI đang viết lại bản nháp" : "Đã viết lại bản nháp"],
        ["It is told which numbers have no source. It gets one try.", "AI được báo số nào không rõ nguồn. Nó chỉ được sửa một lần."]);
    case "answer":
      if (b.blocked) return s(["Not sent", "Không gửi"], ["The answer was not sent", "Câu trả lời không được gửi"],
        ["The rewrite still had a number with no source. No answer is better than a wrong one.", "Bản viết lại vẫn có số không rõ nguồn. Không trả lời còn hơn trả lời sai."]);
      if (b.plain) return s(["Answer", "Trả lời"], ["Here is your answer", "Đã có câu trả lời"],
        ["It is in the chat. It has no numbers that need a source.", "Câu trả lời nằm trong khung chat, không có con số nào cần tìm nguồn."]);
      return s(["Answer", "Trả lời"], ["Here is your answer", "Đã có câu trả lời"],
        ["It is in the chat. Click any number in it to see where it came from.", "Câu trả lời nằm trong khung chat. Bấm vào một con số để xem nó lấy từ đâu."]);
    case "error":
      return s(["Stopped", "Đã dừng"], ["The agent stopped", "Agent đã dừng"], [b.message ?? "", message(b.message ?? "", "vi")]);
  }
}

export const beatWho = (b: Beat) => whoActs(b.kind);
/** Who is at work in this step, and for the AI which call it is: "AI, call 3". */
export function actor(run: Run, i: number, lang: Lang): string {
  const b = run.beats[i], sofar = run.beats.slice(0, i + 1);
  const calls = sofar.filter((x) => beatWho(x) === "model").length;
  switch (b.kind) {
    case "question": return pick(lang, ["You", "Bạn"]);
    case "find": case "section": case "think": case "rewrite": return pick(lang, [`AI, call ${calls}`, `AI, lần gọi ${calls}`]);
    case "playbook": return pick(lang, ["Code, no AI", "Code, không dùng AI"]);
    case "tool": return b.tool === "read_handbook" ? pick(lang, ["Code, opening the handbook", "Code mở sổ tay"]) : pick(lang, ["Code, reading the cleaned data", "Code đọc dữ liệu đã làm sạch"]);
    case "nudge": case "check": return pick(lang, ["Code, checking the draft", "Code kiểm tra bản nháp"]);
    case "answer": return pick(lang, [`Done, the AI was called ${calls} times`, `Xong, AI được gọi ${calls} lần`]);
    case "error": return pick(lang, ["Stopped", "Đã dừng"]);
  }
}
export const draftText = (b: Beat) => written(b) || b.step?.content || "";
export const seconds = (s: number) => (s < 0.1 ? `${Math.max(1, Math.round(s * 1000))} ms` : `${s.toFixed(1)} s`);
