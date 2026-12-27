import type { Lang } from "./copy.ts";

/** The questions to start from: what a hub manager asks on a Monday, then the hard cases.
 *  `id` is also the recorded run in public/runs/, played when no model server is running. */
export interface Sample { id: string; q: Record<Lang, string>; shows: Record<Lang, string> }
export interface SampleGroup { title: Record<Lang, string>; samples: Sample[] }

export const SAMPLES: SampleGroup[] = [
  {
    title: { en: "The three Monday questions", vi: "Ba câu hỏi sáng thứ Hai" },
    samples: [
      {
        id: "failed",
        q: {
          en: "What was our failed-delivery rate last week, and which hub was worst?",
          vi: "Tuần trước tỷ lệ giao thất bại là bao nhiêu, hub nào tệ nhất?",
        },
        shows: { en: "The result for each hub, with the reasons", vi: "Kết quả từng hub, kèm lý do" },
      },
      {
        id: "staffing",
        q: { en: "Which hubs are short of shippers tomorrow?", vi: "Ngày mai hub nào thiếu shipper?" },
        shows: { en: "The staff system and the hand-typed roster disagree here", vi: "Hệ thống nhân sự và lịch làm việc gõ tay không khớp nhau" },
      },
      {
        id: "attrition",
        q: {
          en: "Is early attrition among new shippers rising?",
          vi: "Tỷ lệ shipper mới nghỉ trong 30 ngày đầu có đang tăng không?",
        },
        shows: { en: "Compares the new shippers of each month", vi: "So sánh shipper mới của từng tháng" },
      },
    ],
  },
  {
    title: { en: "Why, and what first?", vi: "Vì sao, và làm gì trước?" },
    samples: [
      {
        id: "why",
        q: {
          en: "Why did Thu Duc's failed-delivery rate go up last week?",
          vi: "Vì sao tỷ lệ giao hàng thất bại ở Thủ Đức tăng trong tuần trước?",
        },
        shows: { en: "Follows the expert playbook for one hub", vi: "Làm theo quy trình chuyên gia cho một hub" },
      },
      {
        id: "first",
        q: {
          en: "Which hub needs my attention first this week, and what should I do there?",
          vi: "Tuần này tôi nên ưu tiên xử lý hub nào trước?",
        },
        shows: { en: "Follows the expert playbook to compare all hubs", vi: "Làm theo quy trình chuyên gia để so sánh tất cả hub" },
      },
      {
        id: "rules",
        q: {
          en: "Thu Duc is short of shippers tomorrow. What do our rules say the hub must do?",
          vi: "Ngày mai Thủ Đức thiếu shipper. Quy định nói hub phải làm gì?",
        },
        shows: { en: "Reads the company handbook", vi: "Đọc sổ tay công ty" },
      },
    ],
  },
  {
    title: { en: "When the data or the AI gets it wrong", vi: "Khi dữ liệu hoặc AI sai" },
    samples: [
      {
        id: "missing",
        q: {
          en: "What is the staffing situation at Binh Thanh tomorrow?",
          vi: "Tình hình nhân sự ở Bình Thạnh ngày mai thế nào?",
        },
        shows: { en: "The parcel forecast is missing, and the agent says so", vi: "Thiếu dự báo số kiện, và agent nói rõ điều đó" },
      },
      {
        id: "future",
        q: {
          en: "What will our failed-delivery rate be next month?",
          vi: "Tháng sau tỷ lệ giao thất bại sẽ là bao nhiêu?",
        },
        shows: { en: "There is no data for this, so the agent does not guess", vi: "Không có dữ liệu cho việc này nên agent không đoán" },
      },
      {
        id: "memory",
        q: {
          en: "By our standard, how many parcels should one shipper handle per day?",
          vi: "Theo tiêu chuẩn, một shipper giao bao nhiêu kiện mỗi ngày?",
        },
        shows: { en: "The AI guesses first and is sent to the handbook", vi: "AI đoán trước, rồi bị trả lại để đọc sổ tay" },
      },
      {
        id: "caught",
        q: { en: "How many shippers are working tomorrow in total?", vi: "Ngày mai cả bốn hub có tổng cộng bao nhiêu shipper đi làm?" },
        shows: { en: "The AI adds up wrong, and the number is stopped", vi: "AI cộng sai, và con số bị chặn lại" },
      },
    ],
  },
];

/** The demo shows the needs of the first tab in order: one question for each of the first three. The fourth, no change to their systems, shows in how all of them run. */
export const GUIDE: { id: string; next: Record<Lang, string> }[] = [
  { id: "staffing", next: { en: "Start: who is short tomorrow?", vi: "Bắt đầu: mai hub nào thiếu?" } },
  { id: "why", next: { en: "Next: why did it happen?", vi: "Tiếp: vì sao lại vậy?" } },
  { id: "caught", next: { en: "Next: never a made-up number", vi: "Tiếp: không có số bịa" } },
];
export const sampleOf = (id: string) => SAMPLES.flatMap((g) => g.samples).find((s) => s.id === id)!;
/** Which need a question shows, or -1. */
export const needOf = (question?: string) => GUIDE.findIndex((g) => Object.values(sampleOf(g.id).q).includes(question ?? ""));
