import type { Two } from "./copy.ts";

/** The four drawings of the Architecture page. Positions are in columns and rows; `code` names a piece in code.ts. */
export type Who = "model" | "code" | "data";
export type Cell = Two | { count: string }; // count: rows a cleaning rule touched, read from the data
export interface Part {
  who: Who; name: Two; file?: string; what: Two; why?: Two; limit?: Two; code?: string;
  list?: { name: Two; items: Two[] }[];
  table?: { head: Two[]; rows: Cell[][] };
}
export interface Box { part: string; at: [column: number, row: number]; sub: Two; name?: Two }
export interface Link { points: [column: number, row: number][]; label?: Two; labelAt?: [column: number, row: number]; both?: boolean }
export interface Board {
  id: "build" | "data" | "checks" | "numbers";
  tab: Two; title: Two; intro: Two; limit: Two; columns: number; rows: number;
  zones?: { from: [number, number]; to: [number, number]; name: Two }[];
  boxes: Box[]; links: Link[]; parts: Record<string, Part>;
}

const build: Board = {
  id: "build", tab: ["The architecture", "Kiến trúc"], columns: 5, rows: 3,
  title: ["The AI never touches the database. Code always sits in between.", "AI không chạm vào database. Ở giữa luôn có code."],
  intro: ["The AI reads the question and writes the answer. Ordinary code finds the data, does the maths and checks the result. It all runs on one computer.", "AI đọc câu hỏi và viết câu trả lời. Việc tra dữ liệu, tính toán và kiểm tra là do code viết sẵn làm. Tất cả chạy trên một máy tính."],
  limit: ["The limit", "Giới hạn"],
  zones: [
    { from: [1, 1], to: [5, 2], name: ["Each time someone asks: about 5 to 15 seconds", "Mỗi lần có người hỏi: khoảng 5 đến 15 giây"] },
    { from: [1, 3], to: [3, 3], name: ["When a file has changed: about 1 second", "Khi có file thay đổi: khoảng 1 giây"] },
  ],
  boxes: [
    { part: "screen", at: [1, 1], sub: ["Ask and read", "Hỏi và đọc"] },
    { part: "agent", at: [3, 1], sub: ["Runs every step", "Điều khiển từng bước"] },
    { part: "model", at: [5, 1], sub: ["Understands and writes", "Hiểu câu hỏi, viết câu trả lời"] },
    { part: "record", at: [1, 2], sub: ["Every step, kept", "Giữ lại mọi bước"] },
    { part: "lookups", at: [3, 2], sub: ["The only way to the data", "Đường duy nhất tới dữ liệu"] },
    { part: "playbooks", at: [5, 2], sub: ["Checklists for hard questions", "Checklist cho câu hỏi khó"] },
    { part: "files", at: [1, 3], sub: ["As exported, never changed", "Giữ nguyên như lúc xuất ra"] },
    { part: "cleaning", at: [2, 3], sub: ["18 rules", "18 quy tắc"] },
    { part: "database", at: [3, 3], sub: ["The agent can only read it", "Agent chỉ được đọc"] },
    { part: "handbook", at: [2, 2], sub: ["The company's rules", "Quy định của công ty"] },
  ],
  links: [
    { points: [[1.41, 0.92], [2.55, 0.92]], label: ["question", "câu hỏi"], labelAt: [2, 0.77] },
    { points: [[2.59, 1.08], [1.45, 1.08]], label: ["checked answer", "câu trả lời đã kiểm tra"], labelAt: [2, 1.23] },
    { points: [[3.41, 0.92], [4.55, 0.92]], label: ["question, then the numbers", "câu hỏi, rồi các con số"], labelAt: [4, 0.77] },
    { points: [[4.59, 1.08], [3.45, 1.08]], label: ["what to use, then a draft", "cần dùng gì, rồi bản nháp"], labelAt: [4, 1.23] },
    { points: [[3, 1.34], [3, 1.66]], both: true },
    { points: [[2.75, 1.288], [2.75, 1.5], [1, 1.5], [1, 1.67]] },
    { points: [[3.25, 1.34], [3.25, 1.5], [5, 1.5], [5, 1.67]], both: true, label: ["only if the AI picks one", "chỉ khi AI chọn"], labelAt: [4, 1.62] },
    { points: [[4.59, 2], [3.45, 2]], label: ["runs several lookups", "tra nhiều mục liền nhau"], labelAt: [4, 1.86] },
    { points: [[3, 2.34], [3, 2.66]], both: true },
    { points: [[2.59, 2], [2.45, 2]] },
    { points: [[1.41, 3], [1.55, 3]] },
    { points: [[2.41, 3], [2.55, 3]] },
  ],
  parts: {
    screen: {
      who: "code", name: ["Web page", "Trang web"], file: "ui/, ask.py",
      what: ["Where a manager types a question and reads the answer. It can also mark an answer wrong and draft a request, but it sends nothing. The same agent also runs from the command line.", "Nơi quản lý gõ câu hỏi và đọc câu trả lời. Trang này còn cho đánh dấu câu sai và soạn yêu cầu, nhưng không gửi gì đi. Cùng agent đó cũng chạy được từ dòng lệnh."],
      why: ["There is one agent behind both, so what you see here is what the tests check.", "Cả hai dùng chung một agent, nên thứ bạn đang xem cũng chính là thứ đã được kiểm tra."],
      limit: ["It has no sign-in yet. A pilot would put it inside the chat tool the hubs already use, such as Zalo or Teams, with company sign-in.", "Chưa có đăng nhập. Khi chạy thử thật, nên đưa vào app chat mà các hub đang dùng, như Zalo hoặc Teams, kèm đăng nhập của công ty."],
    },
    agent: {
      who: "code", name: ["Agent", "Agent"], file: "hubops/agent.py", code: "loop",
      what: ["A loop in ordinary Python, under 150 lines. It gives the AI the question, runs the lookup the AI asks for, hands back the numbers, and checks the answer. Six rounds at most, the answer included.", "Một chương trình Python ngắn, chưa tới 150 dòng. Nó đưa câu hỏi cho AI, tra đúng mục AI yêu cầu, trả lại con số, rồi kiểm tra câu trả lời. Tối đa sáu vòng, tính cả vòng viết câu trả lời."],
      why: ["I wrote it without an agent framework, so every step can be drawn, tested and read. Nothing is hidden in a library.", "Tôi tự viết, không dùng framework cho agent, nên bước nào cũng vẽ ra được, kiểm tra được và đọc được. Không có gì ẩn trong thư viện."],
      limit: ["If it grew into many agents working together, a framework would start to save time.", "Nếu sau này có nhiều agent làm việc cùng nhau thì dùng framework sẽ đỡ tốn công hơn."],
    },
    model: {
      who: "model", name: ["AI model", "Mô hình AI"], file: "Qwen3 8B, Ollama", code: "model",
      what: ["An open model with 8 billion parameters, running on this laptop. It decides what to look up, then writes the answer in the language of the question.", "Mô hình mở có 8 tỷ tham số, chạy ngay trên laptop này. Nó quyết định cần tra gì, rồi viết câu trả lời bằng ngôn ngữ của câu hỏi."],
      why: ["Company data stays on the company's machines, and there is no fee per question. Changing to another model means changing one function.", "Dữ liệu công ty ở lại trên máy công ty, và không tốn phí cho từng câu hỏi. Muốn đổi mô hình khác thì chỉ sửa một hàm."],
      limit: ["A small model makes mistakes, so code has to catch them. A bigger one, with 27 billion parameters, got 45 of the 47 test questions right, the same as this one, and took almost three times as long.", "Mô hình nhỏ hay sai, nên code phải bắt lỗi. Tôi thử bản lớn hơn, 27 tỷ tham số: cũng đúng 45 trên 47 câu kiểm tra như bản này, mà chậm hơn gần 3 lần."],
    },
    record: {
      who: "data", name: ["Saved record", "Nhật ký"], file: "traces/", code: "record",
      what: ["For every question: what the AI asked for, the query, the numbers, the check, and how long each step took.", "Với mỗi câu hỏi: AI đã yêu cầu gì, câu truy vấn, các con số, kết quả kiểm tra, và mỗi bước mất bao lâu."],
      why: ["When someone says an answer is wrong, you can open it and see which step went wrong.", "Khi có người báo câu trả lời sai, mở ra là thấy sai ở bước nào."],
      limit: ["It is a file on this computer. With many hubs it should go to a monitoring tool.", "Hiện là một file trên máy này. Khi có nhiều hub thì nên đưa vào công cụ giám sát."],
    },
    lookups: {
      who: "code", name: ["Four lookups", "Bốn mục tra cứu"], file: "hubops/tools.py", code: "lookups",
      what: ["Failed deliveries, shippers per hub, new shippers quitting, and the handbook. The first three are fixed database queries plus the maths; the last opens one section. The AI picks one and fills in the details.", "Giao thất bại, số shipper mỗi hub, shipper mới nghỉ, và sổ tay. Ba mục đầu là truy vấn cố định kèm phép tính, mục cuối mở một phần sổ tay. AI chọn mục rồi điền thông tin cần tra."],
      why: ["If the AI wrote its own queries, a wrong one would still return a number that looks right. Fixed ones can be tested against known answers.", "Nếu để AI tự viết truy vấn, câu viết sai vẫn trả về một con số trông như đúng. Truy vấn cố định thì so được với đáp án biết trước."],
      limit: ["A new kind of question needs a new lookup. Until then the agent says it cannot answer.", "Câu hỏi kiểu mới thì phải viết thêm mục tra cứu. Trước lúc đó, agent nói là không trả lời được."],
    },
    playbooks: {
      who: "code", name: ["Expert playbooks", "Quy trình chuyên gia"], file: "knowledge/, hubops/playbooks.py", code: "playbooks",
      what: ["Two checklists written in advance, the way an experienced manager would work. The AI only chooses one, or none. Code follows it.", "Hai checklist viết sẵn, theo cách một quản lý nhiều kinh nghiệm sẽ làm. AI chỉ chọn một cái, hoặc không chọn. Code làm theo."],
      list: [
        { name: ["What is wrong at this hub?", "Hub này gặp vấn đề gì?"], items: [["Last week's failed deliveries", "Giao thất bại tuần trước"], ["The week before, to see what changed", "Tuần trước nữa, để xem có gì thay đổi"], ["Tomorrow's shippers", "Số shipper ngày mai"], ["New shippers quitting", "Shipper mới nghỉ việc"]] },
        { name: ["Which hub needs help first?", "Hub nào cần lo trước?"], items: [["The checklist above, for all four hubs", "Làm checklist trên cho cả bốn hub"], ["Sorted by how urgent it is", "Xếp theo mức độ gấp"]] },
      ],
      why: ["Six hard questions were asked ten times each. With playbooks all 60 answers passed, without them none did. Nine written rules also turn the numbers into next steps.", "Sáu câu hỏi khó, mỗi câu hỏi mười lần: có quy trình thì cả 60 câu trả lời đều đạt, không có thì không câu nào đạt. Ngoài ra có chín quy tắc viết sẵn, đổi con số thành việc cần làm."],
      limit: ["They only cover what someone wrote down. For anything else the AI uses the four lookups itself.", "Chỉ xử lý được những gì đã viết sẵn. Ngoài ra thì AI tự dùng bốn mục tra cứu."],
    },
    files: {
      who: "data", name: ["Five files", "Năm file"], file: "data/raw/", code: "sheet",
      what: ["Delivery scans, a shift sheet typed by hand, the HR staff list, the parcel forecast and the hub list. The data is invented, with the kinds of mistakes real files have.", "Lượt giao hàng, lịch làm việc gõ tay, danh sách nhân sự, dự báo số kiện và danh sách hub. Dữ liệu là giả, có những kiểu lỗi mà file thật hay gặp."],
      why: ["I made correct data first and then added the mistakes, so the right answers are known and the cleaning can be tested.", "Tôi tạo dữ liệu đúng trước rồi mới thêm lỗi vào, nên biết sẵn đáp án đúng để kiểm tra phần làm sạch."],
      limit: ["Real files will have problems I have not thought of. The first week of a pilot is for finding them.", "File thật sẽ có những lỗi tôi chưa nghĩ tới. Tuần đầu chạy thử là để tìm ra chúng."],
    },
    cleaning: {
      who: "code", name: ["Cleaning", "Làm sạch"], file: "hubops/clean.py", code: "rules",
      what: ["Reads the files from the start each time, applies 18 rules, and counts every change. The next drawing shows how.", "Mỗi lần đều đọc lại file từ đầu, áp dụng 18 quy tắc, và đếm mọi thay đổi. Sơ đồ tiếp theo cho thấy cách làm."],
      why: ["No AI here. The same files always give the same result, and each change is counted under the rule that made it.", "Bước này không dùng AI. Cùng một file thì luôn ra cùng kết quả, và mỗi thay đổi đều được đếm theo quy tắc đã sửa nó."],
      limit: ["A new kind of mistake needs a new rule. Unknown words are listed for a person, but a wrong number that looks ordinary passes.", "Kiểu lỗi mới thì cần thêm quy tắc mới. Từ lạ được liệt kê để có người xem, còn số sai mà trông bình thường thì sẽ lọt qua."],
    },
    database: {
      who: "data", name: ["Clean database", "Dữ liệu sạch"], file: "build/hubops.db", code: "database",
      what: ["One SQLite file. It keeps every row, including the marked ones. The agent opens it as read-only, so any attempt to change it is refused.", "Một file SQLite. Nó giữ mọi dòng, kể cả dòng bị đánh dấu. Agent mở ở chế độ chỉ đọc, nên mọi lệnh sửa đều bị từ chối."],
      why: ["SQLite comes with Python, so the database needs no install.", "SQLite có sẵn trong Python, nên database không cần cài gì."],
      limit: ["At company size, the same queries would run on the company's own data warehouse.", "Ở quy mô cả công ty, các truy vấn này sẽ chạy trên kho dữ liệu riêng của công ty."],
    },
    handbook: {
      who: "data", name: ["Handbook", "Sổ tay công ty"], file: "data/docs/", code: "handbook",
      what: ["The written rules: 40 parcels per shipper per day, 10% spare, who to call and by when. The AI picks a section from a list and code opens it.", "Quy định viết sẵn: 40 kiện mỗi shipper mỗi ngày, dư 10%, gọi cho ai và trước mấy giờ. AI chọn một mục trong danh sách, code mở mục đó."],
      why: ["It has five sections, so a list is enough. The AI gets the exact text, not something it remembers.", "Sổ tay chỉ có năm mục nên chọn từ danh sách là đủ. AI nhận đúng nguyên văn, không phải thứ nó nhớ."],
      limit: ["With hundreds of pages, it would need a search step first.", "Nếu dài hàng trăm trang thì cần thêm bước tìm kiếm trước."],
    },
  },
};

const data: Board = {
  id: "data", tab: ["The data", "Dữ liệu"], columns: 5, rows: 1,
  title: ["Bad rows are marked, not deleted. Missing values are never guessed.", "Dòng lỗi được đánh dấu, không xóa. Giá trị thiếu thì không đoán."],
  intro: ["Five files that disagree in places become one database. All of this is ordinary code with fixed rules. No AI takes part.", "Năm file có chỗ mâu thuẫn nhau được gộp thành một database. Tất cả là code với quy tắc cố định, không có AI tham gia."],
  limit: ["What it cannot do", "Điều chưa làm được"],
  boxes: [
    { part: "files", at: [1, 1], sub: ["Five sources that disagree in places", "Năm nguồn, có chỗ mâu thuẫn"] },
    { part: "same", at: [2, 1], sub: ["TD, thu duc and Thủ Đức are one hub", "TD, thu duc, Thủ Đức là một hub"] },
    { part: "marked", at: [3, 1], sub: ["Copies, people who left, blanks", "Dòng trùng, người đã nghỉ, ô trống"] },
    { part: "unknown", at: [4, 1], sub: ["A person decides, code never guesses", "Người quyết định, code không đoán"] },
    { part: "swap", at: [5, 1], sub: ["Only if every file was read", "Chỉ khi đọc được hết các file"] },
  ],
  links: [1, 2, 3, 4].map((c) => ({ points: [[c + 0.41, 1], [c + 0.55, 1]] as [number, number][] })),
  parts: {
    files: {
      who: "code", name: ["Read the files", "Đọc file"], file: "data/raw/", code: "sheet",
      what: ["When two files disagree, code follows the one that is trusted for that kind of fact.", "Khi hai file nói khác nhau, code theo file được chọn làm chuẩn cho loại thông tin đó."],
      why: ["Each file is good at one thing. The staff list knows who has left. The shift sheet knows who works tomorrow.", "Mỗi file đáng tin ở một mặt. Danh sách nhân sự biết ai đã nghỉ. Lịch làm việc biết ngày mai ai đi làm."],
      limit: ["Code cannot know which file is right. I chose, and in a pilot the hub managers confirm it.", "Code không tự biết file nào đúng. Tôi đã chọn, và khi chạy thử thật thì quản lý hub phải xác nhận lại."],
      table: {
        head: [["Question", "Câu hỏi"], ["File to trust", "Tin file nào"], ["Example from the files", "Ví dụ trong file"]],
        rows: [
          [["Does this person still work here?", "Người này còn làm không?"], ["Staff list, from HR", "Danh sách nhân sự"], ["SP0116 is on tomorrow's shift sheet, but HR says they left. Not counted.", "SP0116 có trong lịch ngày mai, nhưng nhân sự báo đã nghỉ. Không tính."]],
          [["Who works tomorrow, and how long?", "Ngày mai ai làm, làm bao lâu?"], ["Shift sheet, from the hub leads", "Lịch làm việc của trưởng hub"], ["“full” is one day, “AM” is half a day.", "“full” là một ngày công, “AM” là nửa ngày."]],
          [["How many parcels are coming?", "Sắp tới có bao nhiêu kiện?"], ["Parcel forecast, from planning", "Dự báo của bộ phận kế hoạch"], ["Thu Duc: 885 parcels on 22 December.", "Thủ Đức: 885 kiện ngày 22/12."]],
          [["Was the parcel delivered?", "Kiện hàng đã giao chưa?"], ["Delivery scans, from the phone app", "Lượt giao hàng từ app"], ["87,207 scans in four weeks, copies included.", "87,207 dòng trong bốn tuần, tính cả dòng trùng."]],
        ],
      },
    },
    same: {
      who: "code", name: ["Write it one way", "Thống nhất cách viết"], file: "hubops/clean.py", code: "same",
      what: ["People write the same thing in many ways. Code turns each one into a single form. The original files are never changed.", "Cùng một thứ nhưng mỗi người viết một kiểu. Code đưa về một cách viết duy nhất. File gốc không bao giờ bị sửa."],
      why: ["Without this, “TD” and “Thủ Đức” would count as two hubs and both totals would be wrong.", "Nếu bỏ qua bước này, “TD” và “Thủ Đức” sẽ thành hai hub và cả hai con số đều sai."],
      limit: ["It only knows the spellings on its list. A new one goes to a person.", "Code chỉ biết những cách viết có trong danh sách. Cách viết mới thì chuyển cho người xem."],
      table: {
        head: [["What", "Mục"], ["In the file", "Trong file"], ["Becomes", "Đổi thành"], ["Rows", "Số dòng"]],
        rows: [
          [["Hub", "Hub"], ["go vap · GV · Gò Vấp", "go vap · GV · Gò Vấp"], ["HUB-GV", "HUB-GV"], { count: "H1" }],
          [["Shipper", "Shipper"], ["sp-57 · 158 · SP 0079", "sp-57 · 158 · SP 0079"], ["SP0057 · SP0158 · SP0079", "SP0057 · SP0158 · SP0079"], { count: "I1" }],
          [["Date", "Ngày"], ["23/11/2026 08:01", "23/11/2026 08:01"], ["2026-11-23 08:01", "2026-11-23 08:01"], { count: "T1" }],
          [["Result", "Kết quả"], ["failed · Fail · delivered", "failed · Fail · delivered"], ["FAILED or DELIVERED", "FAILED hoặc DELIVERED"], { count: "S1" }],
          [["Why it failed", "Lý do thất bại"], ["Khách hẹn giao lại · refused", "Khách hẹn giao lại · refused"], ["One of seven reasons", "Một trong bảy lý do"], { count: "R1" }],
        ],
      },
    },
    marked: {
      who: "code", name: ["Mark bad rows", "Đánh dấu dòng lỗi"], file: "hubops/clean.py", code: "marked",
      what: ["A row that should not count stays in the database with the name of the rule that caught it. A blank stays blank and adds nothing.", "Dòng không nên tính vẫn nằm trong database, kèm tên quy tắc đã bắt nó. Ô trống thì để trống và không cộng gì."],
      why: ["Anyone can ask “why was this row left out?” and get an answer. And a guess that looks like data is worse than a gap you can see.", "Ai cũng có thể hỏi “sao dòng này không được tính?” và có câu trả lời. Số đoán mà trông như số thật còn tệ hơn một chỗ trống thấy rõ."],
      limit: ["A copy sent more than 5 minutes later looks like a real second attempt, so it is counted.", "Bản gửi lại sau hơn 5 phút trông giống một lần giao lại thật, nên vẫn được tính."],
      table: {
        head: [["Problem", "Vấn đề"], ["What happens", "Xử lý"], ["Rows", "Số dòng"]],
        rows: [
          [["The app sent the same scan twice within 5 minutes", "App gửi cùng một lượt quét hai lần trong 5 phút"], ["The first one counts", "Chỉ tính lần đầu"], { count: "D1" }],
          [["On the shift sheet, but HR says they left", "Có trong lịch, nhưng nhân sự báo đã nghỉ"], ["Not counted", "Không tính"], { count: "C1" }],
          [["Shipper code that HR does not have", "Mã shipper mà nhân sự không có"], ["Not counted, the hub lead checks", "Không tính, trưởng hub kiểm tra"], { count: "C2" }],
          [["Same shipper listed twice on one day", "Một shipper bị ghi hai lần trong ngày"], ["Counted once", "Tính một lần"], { count: "U1" }],
          [["Nobody filled in the shift", "Chưa ai điền ca làm"], ["Not counted as working yet, and the AI is told", "Chưa tính là đi làm, và AI được báo"], { count: "M1" }],
          [["No forecast for a hub", "Một hub không có dự báo"], ["The agent says it does not know how many are needed", "Agent nói là chưa biết cần bao nhiêu người"], { count: "M2" }],
        ],
      },
    },
    unknown: {
      who: "code", name: ["List what is new", "Báo chỗ lạ"], file: "hubops/clean.py", code: "unknown",
      what: ["Fixed rules cannot know tomorrow's typo. So code says what it does not recognise, and a person decides what it means.", "Quy tắc cố định không thể biết trước lỗi gõ của ngày mai. Vì vậy code báo ra những gì nó không nhận ra, và con người quyết định nghĩa của nó."],
      why: ["The person adds the word to the list, with a test. Then all files are cleaned again from the start, so past numbers are corrected too.", "Người đó thêm từ mới vào danh sách, kèm một bài kiểm tra. Sau đó mọi file được làm sạch lại từ đầu, nên số liệu cũ cũng được sửa theo."],
      limit: ["A wrong number that looks ordinary passes. Someone who knows the hub has to notice it.", "Con số sai mà trông vẫn bình thường thì sẽ lọt qua. Phải có người hiểu hub đó mới nhận ra."],
      table: {
        head: [["Something new", "Cái mới"], ["Example", "Ví dụ"], ["What code does", "Code làm gì"]],
        rows: [
          [["An unknown word", "Một từ lạ"], ["Hub “Tan Binh”, shift “ca tối”", "Hub “Tan Binh”, ca “ca tối”"], ["Lists it with the number of rows. Not counted until someone decides.", "Liệt kê kèm số dòng. Chưa tính cho tới khi có người quyết định."]],
          [["An unlikely number", "Một con số khó tin"], ["A forecast of 8,850 when a usual day is 623", "Dự báo 8,850 khi ngày thường là 623"], ["Uses it, because a sale can do that, and tells the AI it needs checking.", "Vẫn dùng, vì ngày khuyến mãi có thể như vậy, và báo cho AI là cần kiểm tra lại."]],
          [["A file it cannot read", "File không đọc được"], ["A renamed column, a new date format", "Cột bị đổi tên, kiểu ngày mới"], ["Stops, says why, and keeps yesterday's database.", "Dừng lại, nói lý do, và giữ database cũ."]],
        ],
      },
    },
    swap: {
      who: "code", name: ["Save it", "Lưu lại"], file: "build/hubops.db", code: "swap",
      what: ["The new database is built in a separate file. It takes the place of the old one only when everything has been read.", "Database mới được tạo trong một file riêng. Chỉ khi đọc xong hết, nó mới thay chỗ file cũ."],
      why: ["Without this, one broken file in the morning would leave the agent with no data at all.", "Nếu không làm vậy, chỉ cần một file hỏng buổi sáng là agent không còn dữ liệu nào."],
      limit: ["The agent does not say yet that its data is from yesterday. That would be the next thing to add.", "Agent chưa báo cho người dùng biết là đang dùng dữ liệu của hôm trước. Đó là việc nên làm tiếp."],
      table: {
        head: [["The files today", "File hôm nay"], ["The database", "Database"], ["What people see", "Người dùng thấy gì"]],
        rows: [
          [["All readable", "Đọc được hết"], ["Replaced in one step", "Thay trong một bước"], ["Today's numbers", "Số liệu hôm nay"]],
          [["One is broken", "Có một file hỏng"], ["Not touched", "Giữ nguyên"], ["Yesterday's numbers, while someone fixes the file", "Số liệu hôm trước, trong lúc có người sửa file"]],
        ],
      },
    },
  },
};

const checks: Board = {
  id: "checks", tab: ["Checking the answers", "Kiểm tra câu trả lời"], columns: 4, rows: 3,
  title: ["Three separate checks: the sums, each answer, and the whole agent.", "Ba lớp kiểm tra riêng: phép tính, từng câu trả lời, và cả agent."],
  intro: ["Each one catches what the one before it cannot see. None of them asks another AI for its opinion.", "Mỗi lớp bắt được thứ mà lớp trước không thấy. Không lớp nào nhờ một AI khác chấm điểm."],
  limit: ["What it cannot catch", "Điều không bắt được"],
  zones: [
    { from: [1, 1], to: [4, 1], name: ["1. Are the sums right? Checked by tests", "1. Phép tính có đúng không? Có bài kiểm tra tự động"] },
    { from: [1, 2], to: [4, 2], name: ["2. Can this answer be sent? Checked on every question", "2. Câu trả lời này gửi được chưa? Kiểm tra ở mọi câu hỏi"] },
    { from: [1, 3], to: [4, 3], name: ["3. Does the whole agent work? Asked again after a change", "3. Cả agent có chạy tốt không? Hỏi lại sau khi sửa"] },
  ],
  boxes: [
    { part: "sums", at: [1, 1], name: ["Correct data", "Dữ liệu đúng"], sub: ["Made first, answers known", "Tạo trước, biết sẵn đáp án"] },
    { part: "sums", at: [2, 1], name: ["Add mistakes", "Thêm lỗi vào"], sub: ["Like the ones in real files", "Giống lỗi trong file thật"] },
    { part: "sums", at: [3, 1], name: ["Clean and calculate", "Làm sạch rồi tính"], sub: ["With the agent's own code", "Bằng chính code của agent"] },
    { part: "sums", at: [4, 1], name: ["Same answer?", "Có ra cùng đáp án?"], sub: ["If not, the test fails", "Khác là không đạt"] },
    { part: "answer", at: [1, 2], name: ["Is the request valid?", "Yêu cầu có hợp lệ?"], sub: ["If not: told why, asks again", "Không: báo lý do, yêu cầu lại"] },
    { part: "answer", at: [2, 2], name: ["Did it look anything up?", "Đã tra dữ liệu chưa?"], sub: ["If not: sent back once", "Chưa: trả lại một lần"] },
    { part: "answer", at: [3, 2], name: ["Is each number in the data?", "Số nào cũng có trong dữ liệu?"], sub: ["If not: rewrite once, then block", "Không: viết lại một lần, rồi chặn"] },
    { part: "answer", at: [4, 2], name: ["Send it", "Gửi đi"], sub: ["Each number shows its source", "Số nào cũng xem được nguồn"] },
    { part: "whole", at: [1, 3], name: ["47 questions", "47 câu hỏi"], sub: ["The right answers are known", "Đã biết đáp án đúng"] },
    { part: "whole", at: [2, 3], name: ["Ask the agent", "Hỏi agent"], sub: ["In English and Vietnamese", "Bằng tiếng Anh và tiếng Việt"] },
    { part: "whole", at: [3, 3], name: ["Compare", "So sánh"], sub: ["Right lookup, right numbers, refuses when it should", "Đúng mục tra, đúng số, từ chối đúng lúc"] },
    { part: "whole", at: [4, 3], name: ["Read each failure", "Đọc từng câu sai"], sub: ["I read it, fix it, then ask again", "Tôi đọc, sửa, rồi hỏi lại"] },
  ],
  links: [1, 2, 3].flatMap((r) => [1, 2, 3].map((c) => ({ points: [[c + 0.41, r], [c + 0.55, r]] as [number, number][] }))),
  parts: {
    sums: {
      who: "code", name: ["Are the sums right?", "Phép tính có đúng không?"], file: "tests/", code: "answerkey",
      what: ["The answers are worked out twice, by two separate programs: once from the correct data, once by the agent's code from the damaged files. The two must match.", "Đáp án được tính hai lần bằng hai chương trình riêng: một lần từ dữ liệu đúng, một lần bằng code của agent từ các file có lỗi. Hai kết quả phải khớp."],
      why: ["If one program made both, the same mistake could hide in both.", "Nếu cùng một chương trình tính cả hai thì một lỗi có thể nằm ở cả hai mà không ai thấy."],
      limit: ["Both programs use the same staffing formula, so a wrong formula would pass. It also does not check what the AI writes.", "Hai chương trình dùng chung công thức tính số shipper, nên công thức sai thì vẫn lọt. Lớp này cũng không kiểm câu chữ AI viết ra."],
    },
    answer: {
      who: "code", name: ["Can this answer be sent?", "Câu trả lời này gửi được chưa?"], file: "hubops/agent.py", code: "numbercheck",
      what: ["Code checks every answer before it reaches the chat. If a number cannot be found in the data after one rewrite, the answer is not sent and the person is told why.", "Code kiểm tra mọi câu trả lời trước khi gửi vào khung chat. Nếu viết lại một lần mà vẫn có số không tìm thấy trong dữ liệu, câu trả lời không được gửi và người hỏi được báo lý do."],
      why: ["No answer is better than a wrong number. It takes almost no time, because it is code and not another AI.", "Không trả lời còn hơn đưa số sai. Bước này gần như không tốn thời gian, vì là code chứ không phải một AI khác."],
      limit: ["A real number in the wrong place. Asked for a daily average, the AI once gave 2,924, the total for the week. The third check finds some of these; the rest I found by reading the answers. Whole numbers up to 5 are skipped too, because they are usually just counting (“2 hubs”).", "Số có thật nhưng dùng sai chỗ. Có lần được hỏi trung bình mỗi ngày, AI đưa ra 2,924, là tổng của cả tuần. Lớp thứ ba tìm được một phần; phần còn lại tôi phải đọc từng câu mới thấy. Số nguyên từ 5 trở xuống cũng được bỏ qua, vì thường chỉ là số đếm (“2 hub”)."],
    },
    whole: {
      who: "code", name: ["Does the whole agent work?", "Cả agent có chạy tốt không?"], file: "eval/", code: "score",
      what: ["The agent answers 47 questions and code compares the results with the right answers. I used 33 while building and kept 14 aside. Those 14 give the fairer score, but they are no longer fully fresh. At first there were fewer: 29 and 12.", "Agent trả lời 47 câu hỏi và code so với đáp án đúng. Tôi dùng 33 câu trong lúc làm, để riêng 14 câu. Điểm của 14 câu này công bằng hơn, dù không còn hoàn toàn khách quan. Lúc đầu có ít câu hơn: 29 và 12."],
      table: {
        head: [["Questions", "Câu hỏi"], ["First score", "Điểm đầu tiên"], ["Now", "Hiện tại"]],
        rows: [
          [["Used while building", "Dùng lúc làm"], ["22 of 29", "22/29"], ["33 of 33", "33/33"]],
          [["Kept aside", "Để riêng"], ["8 of 12", "8/12"], ["12 of 14", "12/14"]],
        ],
      },
      why: ["After I change the instructions or the model, I ask all of them again. That is how I know a fix did not break something else.", "Khi sửa chỉ dẫn hoặc đổi mô hình, tôi hỏi lại toàn bộ. Nhờ vậy mới biết sửa chỗ này có làm hỏng chỗ khác không."],
      limit: ["47 questions written by one person is a small set. In a pilot, the hub managers write their own.", "47 câu do một người viết là còn ít. Khi chạy thử thật, chính quản lý hub sẽ viết câu hỏi của họ."],
    },
  },
};

const numbers: Board = {
  id: "numbers", tab: ["Where the numbers come from", "Con số lấy từ đâu"], columns: 5, rows: 1,
  title: ["Follow one number back to the lines in the original files.", "Lần ngược một con số về từng dòng trong file gốc."],
  intro: ["One example: the agent says Thu Duc is 7 shippers short tomorrow. Follow the boxes from left to right to see where the 7 comes from.", "Một ví dụ: agent nói ngày mai Thủ Đức thiếu 7 shipper. Đi từ trái sang phải để thấy số 7 được tính ra từ đâu."],
  limit: ["Keep in mind", "Cần lưu ý"],
  boxes: [
    { part: "said", at: [1, 1], sub: ["“Short by 7 shippers”", "“Thiếu 7 shipper”"] },
    { part: "asked", at: [2, 1], sub: ["Shippers per hub, tomorrow", "Số shipper mỗi hub, ngày mai"] },
    { part: "sum", at: [3, 1], sub: ["23 needed, 16.5 working", "Cần 23, có 16.5"] },
    { part: "query", at: [4, 1], sub: ["Adds up tomorrow's shifts", "Cộng các ca làm ngày mai"] },
    { part: "lines", at: [5, 1], sub: ["22 lines, 19 of them counted", "22 dòng, trong đó 19 dòng được tính"] },
  ],
  links: [1, 2, 3, 4].map((c) => ({ points: [[c + 0.41, 1], [c + 0.55, 1]] as [number, number][] })),
  parts: {
    said: {
      who: "model", name: ["The answer", "Câu trả lời"], code: "numbercheck",
      what: ["The AI wrote the sentence. It copied the 7 from what code gave it. Code then looked for the 7 in that data and found it.", "AI viết câu này và lấy số 7 từ kết quả code đưa. Sau đó code kiểm tra lại: số 7 đúng là có trong dữ liệu."],
      why: ["In the chat, you can click any number to see this for yourself.", "Trong khung chat, bạn bấm vào con số nào cũng tự xem được điều này."],
    },
    asked: {
      who: "model", name: ["What the AI asked for", "AI đã yêu cầu gì"], code: "lookups",
      what: ["One lookup, for one day. That is all the AI decided. It never saw the lines in the files.", "Một mục tra cứu, cho một ngày. AI chỉ quyết định đến đó. Nó không thấy các dòng trong file."],
      why: ["“Tomorrow” is turned into a date by code, so the AI does not have to work it out.", "Code đổi “ngày mai” thành ngày cụ thể, nên AI không phải tự tính ngày."],
    },
    sum: {
      who: "code", name: ["The sum", "Phép tính"], file: "hubops/tools.py", code: "maths",
      what: ["Four short steps, all done by code. The 40 is the handbook's figure, kept in the code. A test checks that they match.", "Bốn bước ngắn, đều do code làm. Số 40 là số trong sổ tay, được ghi sẵn trong code. Có bài kiểm tra để hai chỗ luôn khớp."],
      limit: ["40 parcels per shipper is my assumption. It is the first number to confirm with a real company.", "40 kiện mỗi shipper là giả định của tôi. Đây là con số đầu tiên cần xác nhận với công ty thật."],
    },
    query: {
      who: "code", name: ["The query", "Câu truy vấn"], file: "hubops/tools.py", code: "query",
      what: ["It adds up the working days on tomorrow's shift sheet and skips the lines that cleaning left out. A blank shift adds nothing.", "Nó cộng số ngày công trong lịch ngày mai và bỏ qua những dòng bị loại ở bước làm sạch. Ca để trống thì không cộng gì."],
      why: ["The query is fixed. The AI can fill in the hub and the date, and cannot change anything else.", "Câu truy vấn là cố định. AI chỉ điền được hub và ngày, không đổi được gì khác."],
    },
    lines: {
      who: "data", name: ["The lines in the files", "Các dòng trong file"], file: "data/raw/",
      what: ["These are the lines as someone typed them, with their line numbers. Open the file and you will find them there.", "Đây là các dòng đúng như lúc được gõ, kèm số dòng. Mở file ra là thấy."],
      why: ["Three lines are not counted, and each says why.", "Có ba dòng không được tính, và dòng nào cũng ghi lý do."],
    },
  },
};

export const BOARDS: Board[] = [build, data, checks, numbers];

/** What hubops/trail.py prints: one number of the demo with everything behind it. */
export interface Trail {
  hub: { confirmed_shippers: number; forecast_parcels: number; required_shippers: number; short_by: number };
  per_shipper: number; exact_need: number; exact_gap: number;
  sql: string; params: { day: string };
  forecast: { line: number; text: string };
  rows: { line: number; text: string; days: number | null; rule: string | null }[];
}
