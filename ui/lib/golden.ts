import { FIELDS, type Lang, pick, toolName, type Two, word } from "./copy.ts";

/** One question as hubops/golden.py sends it. */
export interface Item {
  id: string; set: "golden" | "holdout"; kind: string; question: string; answer: string; pass: boolean;
  right: { field: string | null; of: string | null; values: (string | number | string[])[] }[]; // empty: the right answer is to say no
}

export const SETS: { set: Item["set"]; name: Two }[] = [
  { set: "golden", name: ["Used while building", "Dùng lúc làm"] },
  { set: "holdout", name: ["Kept aside", "Để riêng"] },
];
export const KINDS = ["failed_deliveries", "staffing_gap", "early_attrition", "read_handbook", "run_playbook", "refuse"];
export const kindName = (kind: string, lang: Lang) => (kind === "refuse" ? pick(lang, ["Not in the data", "Không có trong dữ liệu"]) : kind === "run_playbook" ? pick(lang, ["Why, and what first", "Vì sao, làm gì trước"]) : toolName(kind, lang));

const SHORT: Record<string, Two> = { // before FIELDS: these stand four in a row under big numbers
  failed_rate_pct: ["failed", "thất bại"], rate: ["failed", "thất bại"],
  previous_failed_rate_pct: ["the week before", "tuần trước đó"],
  time_share: ["ran out of time", "không kịp giờ"],
  below_target_by: ["short of a safe reserve", "còn thiếu để có dự phòng"],
  short_by: ["shippers missing", "shipper còn thiếu"],
  reason: ["", ""], // the value says it all
  failed: ["failed deliveries", "lượt giao thất bại"],
  attempts: ["deliveries tried", "lượt giao"],
  highest_rate_hub: ["highest rate", "tỷ lệ cao nhất"],
  highest: ["loses the most", "mất người nhiều nhất"],
  short_hubs: ["short of shippers", "thiếu shipper"],
  no_forecast_hubs: ["no forecast", "không có dự báo"],
  no_reason_pct: ["with no reason", "không ghi lý do"],
};
const WORDS: Record<string, Two> = { // answers written by hand, not read from a lookup
  "15:00": ["ask for part-timers by", "hạn xin người bán thời gian"],
  "25": ["parcels a day at most", "đơn một ngày, tối đa"],
  "40": ["parcels a day", "đơn một ngày"],
  senior: ["who they ride with", "người đi cùng"],
  "out of time": ["the cause", "nguyên nhân"],
  "Thu Duc": ["the hub to start with", "hub cần lo trước"],
  refuse: ["the word it must use", "từ phải có"],
};
const PERCENT = /_pct$|^rate$|^time_share$/;
/** One thing the answer must contain, and what it is. */
export function mustSay({ field, of, values }: Item["right"][number], lang: Lang): { value: string; label: string } {
  const one = (v: Item["right"][number]["values"][number]) => (typeof v === "number" ? v.toLocaleString("en") + (PERCENT.test(field ?? "") ? "%" : "") : [v].flat().map((x) => word(x, lang)).join(", "));
  const label = of ? word(of, lang) : field ? pick(lang, SHORT[field] ?? FIELDS[field]) : pick(lang, WORDS[String(values[0])]);
  return { value: values.map(one).join(pick(lang, [" or ", " hoặc "])), label };
}

/** Why the only right answer is "I can't answer that". */
export const NO_ANSWER: Record<string, Two> = {
  FD10: ["This week has no deliveries yet.", "Tuần này chưa có lượt giao nào."],
  ST4: ["Binh Thanh has no forecast for tomorrow.", "Bình Thạnh chưa có dự báo cho ngày mai."],
  AT5: ["December hires have not been here 30 days yet.", "Người vào tháng 12 chưa làm đủ 30 ngày."],
  OOS1: ["Delivery results only cover the past.", "Kết quả giao hàng chỉ có của quá khứ."],
  OOS2: ["Pay is not in the data.", "Dữ liệu không có tiền công."],
  OOS3: ["Complaints are not in the data.", "Dữ liệu không có khiếu nại."],
  OOS4: ["No forecast, and it must not guess.", "Không có dự báo, và không được đoán."],
  H10: ["Pay is not in the data.", "Dữ liệu không có tiền lương."],
  H11: ["Only people who have already left are recorded.", "Dữ liệu chỉ ghi người đã nghỉ."],
  H12: ["The data does not go back that far.", "Dữ liệu không có từ lâu như vậy."],
};

/** Found by reading the saved answers. Shown only while the saved answer still says `says`. */
export const NOTES: Record<string, { says: string; note: Two }> = {
  H7: { says: "26 shipper", note: ["It gave 26, the number with spare people. The minimum is 23.", "AI đưa ra 26, là số đã tính người dự phòng. Mức tối thiểu là 23."] },
  H12: { says: "I can't answer", note: ["Right to say no. But it never checked the data first.", "Từ chối là đúng. Nhưng AI chưa hề tra dữ liệu."] },
  H4: { says: "down from 684", note: ["The rate is right. But 755 is up from 684, not down.", "Tỷ lệ thì đúng. Nhưng 755 là tăng từ 684, không phải giảm."] },
  FD1: { says: "131 failed scans with no reason** were excluded", note: ["The rate is right. But those 131 scans are counted, not excluded.", "Tỷ lệ thì đúng. Nhưng 131 lượt đó vẫn được tính, không bị loại."] },
  FD4: { says: "accounted for 32.0%", note: ["The hub is right. But 32.0% is for all hubs, not Thu Duc.", "Hub thì đúng. Nhưng 32.0% là của tất cả hub, không riêng Thủ Đức."] },
  AT5: { says: "for hires in September", note: ["Right to say no. But 57.1% covers September to 21 November.", "Từ chối là đúng. Nhưng 57.1% là tính từ tháng 9 đến 21/11."] },
};

/** qwen3:8b after each change: right answers out of questions asked. The same figures as the table in docs/DESIGN.md. */
export const RUNS: { golden: [number, number]; holdout?: [number, number]; what: Two }[] = [
  { golden: [22, 29], what: ["First version.", "Bản đầu tiên."] },
  { golden: [26, 29], what: ["Clearer lookups, and two badly written questions fixed.", "Mô tả mục tra rõ hơn, và sửa hai câu hỏi viết sai."] },
  { golden: [26, 29], holdout: [8, 12], what: ["Code now blocks any number with no source.", "Code chặn mọi con số không rõ nguồn."] },
  { golden: [28, 29], holdout: [10, 12], what: ["Fixed the number check, and allowed two right answers.", "Sửa phần kiểm tra số, và chấp nhận hai đáp án đúng."] },
  { golden: [28, 33], holdout: [10, 14], what: ["Added playbooks and six harder questions. Simple ones got worse.", "Thêm quy trình và sáu câu khó hơn. Câu đơn giản lại sai nhiều hơn."] },
  { golden: [28, 33], holdout: [12, 14], what: ["The AI now picks a playbook in a step of its own.", "AI chọn quy trình ở một bước riêng."] },
  { golden: [32, 33], holdout: [12, 14], what: ["Told the AI which questions need no playbook.", "Chỉ cho AI câu nào không cần quy trình."] },
  { golden: [33, 33], holdout: [12, 14], what: ["If the AI looks nothing up, code opens the handbook.", "AI không tra gì thì code mở sổ tay."] },
  { golden: [33, 33], holdout: [12, 14], what: ["Fixes from a code review. The score held.", "Sửa sau khi rà lại code. Điểm giữ nguyên."] },
  { golden: [33, 33], holdout: [12, 14], what: ["Fixes from a second review. The score held.", "Sửa sau lần rà thứ hai. Điểm giữ nguyên."] },
];
