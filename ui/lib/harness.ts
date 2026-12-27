import type { Two } from "./copy.ts";
import type { Beat } from "./run.ts";

/** The agent's route in seven plain steps. `row` 1 is the AI's lane, 2 is the code's. `example` finds a real step in a recorded run. */
export interface Part { who: "model" | "code"; name: Two; short: Two; what: Two; why: Two; example: { run: string; label: Two; find: (b: Beat) => boolean } }

export const PARTS: Part[] = [
  {
    who: "code", name: ["Get ready", "Chuẩn bị"], short: ["Add today's date and the rules", "Thêm ngày hôm nay và các quy tắc"],
    what: ["Before the AI answers, code adds today's date and the rules it must follow.", "Trước khi AI trả lời, code thêm ngày hôm nay và các quy tắc phải theo."],
    why: ["On its own, the AI does not know what day it is or how this company works.", "Nếu không được cho biết, AI không rõ hôm nay là ngày nào và công ty làm việc ra sao."],
    example: { run: "staffing", label: ["The five rules, in short", "Năm quy tắc, nói ngắn gọn"], find: (b) => b.kind === "question" },
  },
  {
    who: "model", name: ["Pick a playbook", "Chọn quy trình"], short: ["Hard question? Follow written steps", "Câu khó thì theo các bước viết sẵn"],
    what: ["A playbook is a list of checks written in advance. There are two: one finds the cause at one hub, the other compares all hubs. The AI picks one for a hard question and none for a simple one. Code then runs the checks.", "Quy trình là danh sách các bước kiểm tra viết sẵn. Có hai quy trình: một cái tìm nguyên nhân ở một hub, một cái so sánh tất cả hub. Câu khó thì AI chọn một quy trình, câu đơn giản thì không cần. Sau đó code làm theo các bước này."],
    why: ["In testing, six hard questions were asked ten times each. With playbooks all 60 answers passed, without them none did.", "Khi thử, sáu câu hỏi khó được hỏi mười lần mỗi câu: có quy trình thì cả 60 câu trả lời đều đạt, không có thì không câu nào đạt."],
    example: { run: "first", label: ["Asked “Which hub needs my attention first?”, the AI picked", "Với câu “Nên ưu tiên hub nào trước?”, AI đã chọn"], find: (b) => b.kind === "find" },
  },
  {
    who: "model", name: ["Ask for data", "Yêu cầu dữ liệu"], short: ["Name what to look up", "Nói rõ cần tra mục nào"],
    what: ["The AI cannot open the files. It can only ask for one of four things: failed deliveries, shippers per hub, new shippers quitting, or a page of the company handbook.", "AI không mở được file dữ liệu. Nó chỉ được yêu cầu một trong bốn mục: giao thất bại, số shipper mỗi hub, shipper mới nghỉ, hoặc một trang trong sổ tay công ty."],
    why: ["So it cannot change any data, and it never sees the shippers' names.", "Nhờ vậy AI không sửa được dữ liệu và không thấy tên shipper."],
    example: { run: "staffing", label: ["Asked “Which hubs are short tomorrow?”, the AI requested", "Với câu “Ngày mai hub nào thiếu shipper?”, AI yêu cầu"], find: (b) => b.kind === "think" },
  },
  {
    who: "code", name: ["Fetch and calculate", "Lấy số và tính"], short: ["Read the data, do the maths", "Đọc dữ liệu và làm phép tính"],
    what: ["Code checks the request, reads the cleaned data and does the maths. If the request makes no sense, the AI is told why and can ask again.", "Code kiểm tra yêu cầu, đọc dữ liệu đã làm sạch rồi tính. Nếu yêu cầu không hợp lệ, AI được báo lý do để yêu cầu lại."],
    why: ["AI is often wrong at arithmetic. Code gives the same result every time, and its results were tested against known answers.", "AI hay tính sai. Code thì lần nào cũng ra cùng kết quả, và đã được so với đáp án biết trước."],
    example: { run: "staffing", label: ["What code gave back", "Kết quả code trả về"], find: (b) => b.kind === "tool" },
  },
  {
    who: "model", name: ["Write the answer", "Viết câu trả lời"], short: ["Turn the numbers into words", "Diễn giải con số thành lời"],
    what: ["The AI writes a short answer from what came back, in the language you asked in. If something is still missing, it can ask for more: up to six rounds, the answer included.", "AI viết câu trả lời ngắn từ kết quả nhận được, bằng ngôn ngữ bạn dùng để hỏi. Nếu còn thiếu dữ liệu, AI được yêu cầu thêm: tối đa sáu vòng, tính cả vòng viết câu trả lời."],
    why: ["This is what AI does well: understanding a question and explaining the result clearly.", "Đây là việc AI làm tốt: hiểu câu hỏi và giải thích kết quả cho dễ hiểu."],
    example: { run: "staffing", label: ["What the AI wrote", "AI đã viết"], find: (b) => b.kind === "think" && !b.step?.tool_calls?.length },
  },
  {
    who: "code", name: ["Check the numbers", "Kiểm tra con số"], short: ["Is each one in the data?", "Số nào cũng có trong dữ liệu?"],
    what: ["Code looks for each number in the data it fetched. If one is not there, the AI must rewrite the answer once. If it is still not there, you get no answer and are told why. Whole numbers up to 5, as in “2 hubs”, are not checked, because they are usually just counting. Numbers written as words are not checked either.", "Code tìm từng con số trong dữ liệu đã lấy. Nếu có số không tìm thấy, AI phải viết lại một lần. Nếu vẫn không thấy, bạn không nhận câu trả lời đó và được báo lý do. Số nguyên từ 5 trở xuống, như “2 hub”, thì không kiểm tra, vì thường chỉ là số đếm. Số viết bằng chữ cũng vậy."],
    why: ["No answer is better than a wrong number. This step checks the numbers, not the words around them. That is why the agent is also tested on 47 questions with known answers.", "Không trả lời còn hơn đưa số sai. Bước này chỉ kiểm tra con số, không kiểm tra câu văn. Vì vậy agent còn được thử với 47 câu hỏi đã biết đáp án."],
    example: { run: "staffing", label: ["Green: found in the data", "Màu xanh: có trong dữ liệu"], find: (b) => b.kind === "check" },
  },
  {
    who: "code", name: ["Send and save", "Gửi và lưu lại"], short: ["Each number shows its source", "Số nào cũng xem được nguồn"],
    what: ["You get the answer and can click any number to see where it came from. Every step is saved, so anyone can open it later and check.", "Bạn nhận câu trả lời, và bấm vào con số nào cũng xem được nó lấy từ đâu. Mọi bước đều được lưu để sau này mở ra kiểm tra."],
    why: ["If you mark an answer wrong, it is saved for review and can become a new test question.", "Nếu bạn đánh dấu một câu trả lời là sai, câu đó được lưu để xem lại, và có thể thành câu hỏi kiểm tra mới."],
    example: { run: "staffing", label: ["What you see in the chat", "Bạn thấy trong khung chat"], find: (b) => b.kind === "answer" },
  },
];

export const FIVE_RULES: Two[] = [
  ["Look it up first. Never answer from memory.", "Tra dữ liệu trước, không trả lời theo trí nhớ."],
  ["Use only numbers that were looked up. Never calculate.", "Chỉ dùng con số đã tra được, không tự tính."],
  ["If the data cannot answer, say so.", "Dữ liệu không trả lời được thì nói rõ."],
  ["Mention missing data when it matters.", "Dữ liệu thiếu mà ảnh hưởng tới câu trả lời thì phải nêu ra."],
  ["Answer first, then a few short points.", "Trả lời thẳng trước, rồi thêm vài ý ngắn."],
];

/** Real mistakes from the recorded runs; `sample` replays each one. The numbers differ because each language is its own run. */
export const SAVES: { sample: string; name: Two; what: Two }[] = [
  {
    sample: "memory", name: ["The AI guesses", "AI đoán"],
    what: ["Asked how many parcels a shipper should handle a day, it answered 150 without looking anything up. Code sent the answer back, the AI picked the handbook section, and code opened it. The right number is 40.", "Được hỏi một shipper nên giao bao nhiêu kiện mỗi ngày, nó trả lời 15 mà chưa tra gì. Code trả lại, AI chọn mục trong sổ tay, và code mở mục đó. Con số đúng là 40."],
  },
  {
    sample: "caught", name: ["The AI adds up wrong", "AI cộng sai"],
    what: ["Asked how many shippers work tomorrow, it added them up itself and got 58.5. The right sum is 90. Its number is not in the data, so the answer was not sent.", "Được hỏi ngày mai có bao nhiêu shipper đi làm, nó tự cộng và ra 85. Đúng ra là 90. Con số của nó không có trong dữ liệu nên câu trả lời không được gửi."],
  },
  {
    sample: "missing", name: ["The data is missing", "Dữ liệu bị thiếu"],
    what: ["Binh Thanh has no parcel forecast for tomorrow. Code marks it as missing, so the AI says it does not know instead of making up a number.", "Bình Thạnh không có dự báo số kiện cho ngày mai. Code ghi rõ là thiếu, nên AI nói là chưa biết thay vì bịa ra một con số."],
  },
];
