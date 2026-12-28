import type { Two } from "./copy";

/** The first tab, told from the start: what the company does, what goes wrong, why, a hub to judge, what is needed, and whether the room knows this problem. The numbers are the demo data's; run.test.mts checks them. */
export const PARTS: { id: "company" | "cost" | "cycle" | "call" | "need" | "you"; tab: Two; title: Two; intro: Two; note?: Two }[] = [
  {
    id: "company", tab: ["The company", "Công ty"],
    title: ["This company brings online orders to people’s homes.", "Công ty này giao hàng mua online đến tận nhà."],
    intro: ["It has about 40 hubs in Ho Chi Minh City, each with its own manager. This demo covers four: District 7, Thu Duc, Binh Thanh and Go Vap.", "Công ty có khoảng 40 hub ở TP.HCM, mỗi hub có một người quản lý. Bản demo này lấy bốn hub: Quận 7, Thủ Đức, Bình Thạnh và Gò Vấp."],
  },
  {
    id: "cost", tab: ["The problem", "Vấn đề"],
    title: ["1 in 8 deliveries fails.", "Cứ 8 lần giao thì 1 lần thất bại."],
    intro: ["The shipper goes out with the parcel, but it does not reach the customer.", "Shipper chở hàng đi, nhưng hàng không đến được tay khách."],
  },
  {
    id: "cycle", tab: ["Why it repeats", "Vì sao cứ lặp lại"],
    title: ["Too few shippers leads to even fewer.", "Đã thiếu shipper thì lại càng thiếu thêm."],
    intro: ["Look at one hub: Thu Duc, where deliveries fail most often. Follow the arrows.", "Hãy nhìn một hub: Thủ Đức, nơi giao thất bại nhiều nhất. Đi theo mũi tên."],
    note: ["The four numbers come from the data, the first three from last week. The arrows are my reading, not proven yet.", "Bốn con số lấy từ dữ liệu, ba số đầu là của tuần trước. Các mũi tên là nhận định của tôi, chưa được chứng minh."],
  },
  {
    id: "call", tab: ["Your call", "Bạn quyết"],
    title: ["Is this hub ready for tomorrow?", "Ngày mai hub này đủ người chưa?"],
    intro: ["The manager can call in part-time shippers until 15:00 today. Tomorrow morning is too late.", "Trước 15:00 hôm nay, quản lý còn gọi thêm được shipper bán thời gian. Để tới sáng mai là quá trễ."],
    note: ["The sheet is shown exactly as it was typed. “Cả ngày” means all day, “chieu” means afternoon.", "Lịch được để nguyên như lúc gõ tay. “chieu” là buổi chiều, “morning” là buổi sáng."],
  },
  {
    id: "need", tab: ["What is needed", "Cần gì"],
    title: ["The business is not asking for AI. It needs four things.", "Doanh nghiệp không cần “có AI”. Họ cần bốn điều này."],
    intro: ["This demo is an AI assistant, called an agent, built to do exactly these.", "Bản demo này là một trợ lý AI, gọi là agent, làm ra để lo đúng bốn điều đó."],
  },
  {
    id: "you", tab: ["Is this you?", "Có giống bạn?"],
    title: ["Is this your morning too?", "Buổi sáng của bạn có giống vậy không?"],
    intro: ["Three questions before I show you anything.", "Ba câu hỏi trước khi xem demo."],
    note: ["These numbers are my estimates.", "Các con số này là ước lượng của tôi."],
  },
];

/** Under the journey drawing, one line for each of its four stops, and the click it comes with: what belongs to the company comes at once. */
export const STOPS: { name: Two; what: Two; click: number }[] = [
  { name: ["Online shop", "Shop online"], what: ["A customer places an order.", "Khách đặt mua hàng."], click: 0 },
  { name: ["Hub", "Hub"], what: ["A small warehouse for one part of the city.", "Kho nhỏ, lo một khu vực trong thành phố."], click: 1 },
  { name: ["Shipper", "Shipper"], what: ["Brings about 40 parcels a day to people’s doors.", "Người chạy xe đi giao, khoảng 40 kiện mỗi ngày."], click: 1 },
  { name: ["Customer", "Khách hàng"], what: ["Gets the parcel at home.", "Nhận hàng tại nhà."], click: 2 },
];
export const JOB: { who: Two; asks: Two } = {
  who: ["The real question:", "Câu hỏi thật sự là:"],
  asks: ["“Do I have enough shippers for tomorrow’s parcels?”", "“Ngày mai có đủ shipper để giao hết hàng không?”"],
};

/** Out of 100 deliveries last week, at all four hubs. */
export const FAILED = 12;
export const COSTS: { picture: "trip" | "fine" | "more"; name: Two; what: Two }[] = [
  { picture: "trip", name: ["Another trip", "Thêm một chuyến"], what: ["Deliver it again, or send it back.", "Chở đi giao lại, hoặc trả hàng."] },
  { picture: "fine", name: ["A penalty", "Bị phạt"], what: ["The online marketplace charges for late parcels.", "Sàn thương mại điện tử phạt khi giao trễ."] },
  { picture: "more", name: ["More work tomorrow", "Ngày mai thêm việc"], what: ["It joins the next day’s parcels.", "Dồn vào số kiện của ngày hôm sau."] },
];
export const WEEK: Two = ["Last week: 2,924 failed deliveries at the four hubs.", "Tuần trước: 2,924 lần giao thất bại ở cả bốn hub."];

export const CYCLE: { picture: "short" | "loaded" | "late" | "leave"; name: Two; figure: Two; what: Two }[] = [
  { picture: "short", name: ["Too few shippers", "Thiếu shipper"], figure: ["16 a day", "16 người/ngày"], what: ["18 needed on average", "trung bình cần 18 người"] },
  { picture: "loaded", name: ["Too many parcels each", "Mỗi người ôm quá nhiều"], figure: ["44 each", "44 kiện/người"], what: ["a normal day is 40", "ngày thường là 40"] },
  { picture: "late", name: ["They run out of time", "Giao không kịp giờ"], figure: ["19 in 100 fail", "19/100 lần"], what: ["the week before: 15", "thất bại, tuần trước nữa là 15"] },
  { picture: "leave", name: ["New shippers quit", "Người mới bỏ việc"], figure: ["8 of 14 left", "8/14 người"], what: ["in their first 30 days", "nghỉ trong 30 ngày đầu"] },
];

/** Tomorrow's lines for Thu Duc in the shift sheet, in the order they were typed: hub, shipper, shift. */
export const SHEET: [hub: string, shipper: string, shift: string][] = [
  ["HUB-TD", "sp-57", "PM"], ["HUB-TD", "SP0080", "full"], ["thu duc", "SP0062", "cả ngày"], ["thu duc", "SP0063", "cả ngày"], ["TD", "SP0082", "FULL"], ["HUB-TD", "sp-44", "full"],
  ["TD", "SP0055", "Full day"], ["HUB-TD", "SP0059", "cả ngày"], ["Thủ Đức", "SP0078", "AM"], ["TD", "SP0082", "FULL"], ["HUB-TD", "SP0045", "FULL"],
  ["Thủ Đức", "SP0072", "chieu"], ["thu duc", "SP0221", "full"], ["Thủ Đức", "sp-47", "chieu"], ["Thủ Đức", "77", "morning"], ["thu duc", "SP0042", ""], ["thu duc", "81", "FULL"],
  ["TD", "SP0068", "cả ngày"], ["HUB-TD", "SP0061", "Full day"], ["HUB-TD", "SP0053", "full"], ["HUB-TD", "SP 0079", "cả ngày"], ["HUB-TD", "SP0051", "full"],
];
/** What the room can answer before the agent does. */
export const GUESSES: Two[] = [["Ready", "Đủ người"], ["1 short", "Thiếu 1"], ["More than 1 short", "Thiếu nhiều hơn 1"]];

/** The three numbers the money at the end depends on most. */
export const ASKS: { key: "hubs" | "minutes" | "cost"; ask: Two; unit: Two; what: Two }[] = [
  { key: "hubs", ask: ["How many hubs do you run?", "Bạn có bao nhiêu hub?"], unit: ["hubs", "hub"], what: ["Four of them are in this demo.", "Bốn hub trong số đó có trong bản demo."] },
  { key: "minutes", ask: ["How long does a manager check files each morning?", "Mỗi sáng quản lý mất bao lâu để dò file?"], unit: ["minutes", "phút"], what: ["Shift sheet, staff list and forecast, compared by hand.", "So tay lịch làm việc, danh sách nhân sự và dự báo số kiện."] },
  { key: "cost", ask: ["What does one failed delivery cost you?", "Một lần giao thất bại tốn của bạn bao nhiêu?"], unit: ["each", "mỗi lần"], what: ["Another trip, a call to the customer, a possible penalty.", "Thêm một chuyến, gọi lại cho khách, có thể bị phạt."] },
];

/** `icon`: the path of a 24 × 24 line drawing, for the small list beside the chat. */
export const NEEDS: { picture: "warn" | "why" | "source" | "local"; icon: string; ask: Two; short?: Two; so: Two }[] = [
  { picture: "warn", icon: "M12 7v5l3.5 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", ask: ["Warn me while I can still fix it.", "Báo cho tôi khi còn kịp xử lý."], so: ["Answers in seconds, from the latest files.", "Trả lời trong vài giây, từ các file mới nhất."] },
  { picture: "why", icon: "M16 16l5 5M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", ask: ["Tell me why, and what to do first.", "Cho tôi biết vì sao, và làm gì trước."], so: ["Checks the causes the way an experienced manager would.", "Xét từng nguyên nhân như một quản lý lâu năm."] },
  { picture: "source", icon: "M4 12.5l5 5L20 6.5", ask: ["Never give me a made-up number.", "Đừng bao giờ đưa con số bịa."], so: ["Shows where each number comes from, or says there is no data.", "Cho xem nguồn từng con số, hoặc nói rõ là không có dữ liệu."] },
  { picture: "local", icon: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z", ask: ["Do not change our systems or send our data away.", "Đừng bắt đổi hệ thống, đừng gửi dữ liệu ra ngoài."], short: ["Do not change our systems", "Đừng bắt đổi hệ thống"], so: ["Reads the files you already have. The AI runs on your own computer.", "Đọc các file đang có. AI chạy ngay trên máy của công ty."] },
];
