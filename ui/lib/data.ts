import type { Two } from "./copy.ts";

/** What hubops/raw.py prints for one page of a raw file. */
export interface Fix { rule: string; column: string | null; to: string | null }
export interface RawPage {
  files: { file: string; rows: number; problems: { rule: string; rows: number }[] }[];
  columns: string[];
  total: number;
  added: number; // rows of `total` that are missing from the file and shown as a reminder
  page_size: number;
  rows: { cells: string[]; fixes: Fix[]; left_out: boolean }[];
  unrecognised: { rule: string; source: string; field: string; value: string; rows: number }[]; // values no rule knows
  alerts: { kind: "scans" | "share" | "forecast"; subject: string; day: string; value: number; usual: number }[]; // far from an ordinary day
}

export const FILES: Record<string, { name: Two; from: Two; what: Two }> = {
  scans: {
    name: ["Delivery scans", "Lượt giao hàng"], from: ["From the shippers' phone app", "Từ app trên điện thoại shipper"],
    what: ["One row each time a shipper marks a parcel as delivered or failed. Four weeks of work at four hubs.", "Mỗi dòng là một lần shipper báo kiện hàng đã giao hoặc giao thất bại. Dữ liệu bốn tuần của bốn hub."],
  },
  roster_sheet: {
    name: ["Shift sheet", "Lịch làm việc"], from: ["Typed by hand by the hub leads", "Trưởng hub gõ tay"],
    what: ["Who works at which hub on which day. Everyone types it their own way: “full”, “FULL” and “cả ngày” all count as one full day.", "Ai làm ở hub nào, ngày nào. Mỗi người gõ một kiểu: “full”, “FULL” và “cả ngày” đều tính là một ngày công."],
  },
  shippers_hr: {
    name: ["Staff list", "Danh sách nhân sự"], from: ["From the HR system", "Từ hệ thống nhân sự"],
    what: ["Who is employed, at which hub, since when, and when they left.", "Ai đang làm, ở hub nào, vào làm ngày nào và nghỉ ngày nào."],
  },
  forecast: {
    name: ["Parcel forecast", "Dự báo số kiện"], from: ["From the planning team", "Từ bộ phận kế hoạch"],
    what: ["How many parcels each hub should expect on each of the next days.", "Mỗi hub dự kiến nhận bao nhiêu kiện trong những ngày tới."],
  },
  hubs: {
    name: ["Hub list", "Danh sách hub"], from: ["The company's own list", "Danh sách của công ty"],
    what: ["The four hubs and their codes.", "Bốn hub và mã của từng hub."],
  },
};

export const COLUMNS: Record<string, Two> = {
  scan_id: ["Scan", "Lượt quét"], parcel_id: ["Parcel", "Kiện hàng"], shipper_id: ["Shipper", "Shipper"], hub_id: ["Hub", "Hub"],
  scanned_at: ["When", "Lúc"], status: ["Result", "Kết quả"], reason_text: ["Why it failed", "Lý do thất bại"],
  date: ["Date", "Ngày"], hub: ["Hub", "Hub"], shipper: ["Shipper", "Shipper"], shift: ["Shift", "Ca làm"], note: ["Note", "Ghi chú"],
  full_name: ["Name", "Họ tên"], home_hub: ["Hub", "Hub"], start_date: ["Started", "Ngày vào làm"], end_date: ["Left", "Ngày nghỉ"], contract: ["Contract", "Hợp đồng"],
  forecast_date: ["Date", "Ngày"], forecast_parcels: ["Parcels expected", "Số kiện dự báo"], hub_name: ["Name", "Tên"],
};

/** The cleaning rules of hubops/clean.py in plain words. `row` is what the last column says when the whole row is affected. */
export const PROBLEMS: Record<string, { name: Two; what: Two; row?: Two }> = {
  T1: { name: ["Two ways to write a date", "Hai kiểu ghi ngày"], what: ["An old version of the app writes 23/11/2026, the new one 2026-11-23. The old one is read day first, so 05/12 is 5 December.", "App bản cũ ghi 23/11/2026, bản mới ghi 2026-11-23. Code đọc ngày trước tháng sau, nên 05/12 là ngày 5 tháng 12."] },
  S1: { name: ["Result written many ways", "Kết quả ghi nhiều kiểu"], what: ["“Delivered”, “delivered”, “Fail”: they all mean one of two things, so code writes them one way.", "“Delivered”, “delivered”, “Fail”: tất cả chỉ có hai nghĩa, nên code thống nhất lại một cách viết."] },
  S2: { name: ["Result not recognised", "Kết quả không nhận ra"], what: ["The result is neither delivered nor failed, for example “RETURNED”. It is not counted until someone decides what it means.", "Kết quả không phải đã giao cũng không phải thất bại, ví dụ “RETURNED”. Chưa tính cho tới khi có người quyết định nó nghĩa là gì."], row: ["Not counted: result not recognised", "Không tính: kết quả không nhận ra"] },
  D1: { name: ["Sent twice", "Gửi trùng"], what: ["When a phone loses signal, the app can send the same scan again. The first one counts. A copy within 5 minutes does not.", "Khi điện thoại mất sóng, app có thể gửi lại cùng một lượt quét. Lượt đầu được tính, bản gửi lại trong vòng 5 phút thì không."], row: ["Not counted: copy of", "Không tính: trùng với"] },
  R1: { name: ["Reason in free words", "Lý do gõ tự do"], what: ["Shippers type the reason in Vietnamese, with or without accents, or in English. Code sorts them into seven reasons by keyword.", "Shipper gõ lý do bằng tiếng Việt có dấu, không dấu, hoặc tiếng Anh. Code dựa vào từ khóa để xếp thành bảy lý do."] },
  R2: { name: ["No reason given", "Không ghi lý do"], what: ["The delivery failed but nobody wrote why. It is counted as “no reason recorded”. The agent never makes one up.", "Giao thất bại nhưng không ai ghi vì sao. Code tính là “không ghi lý do”, không tự đoán."] },
  R3: { name: ["Reason not recognised", "Lý do không nhận ra"], what: ["Text such as “khác” (other) or “...” says nothing useful. It stays visible as “unclassified”, so someone can look at it.", "Những chữ như “khác” hay “...” không cho biết gì. Code để riêng là “chưa phân loại” để có người xem lại."] },
  H1: { name: ["Hub written many ways", "Tên hub ghi nhiều kiểu"], what: ["“TD”, “thu duc” and “Thủ Đức” are the same hub, so each row gets the hub's code.", "“TD”, “thu duc” và “Thủ Đức” là cùng một hub, nên mỗi dòng được gắn đúng mã hub."] },
  I1: { name: ["Shipper code typed by hand", "Mã shipper gõ tay"], what: ["“sp-42”, “42” and “SP 0042” all become SP0042.", "“sp-42”, “42” và “SP 0042” đều thành SP0042."] },
  U1: { name: ["Listed twice", "Ghi hai lần"], what: ["The same shipper appears twice on one day. They are counted once.", "Cùng một shipper bị ghi hai lần trong một ngày. Chỉ tính một lần."], row: ["Not counted: already listed that day", "Không tính: ngày đó đã ghi rồi"] },
  C2: { name: ["Not on the staff list", "Không có trong nhân sự"], what: ["HR has nobody with this code, so the row is not counted and the hub lead has to check it.", "Bên nhân sự không có mã này, nên không tính, và trưởng hub cần kiểm tra lại."], row: ["Not counted: HR does not know this code", "Không tính: nhân sự không có mã này"] },
  C1: { name: ["Already left", "Đã nghỉ việc"], what: ["The sheet still lists someone HR says has left. On who is employed, HR is right.", "Lịch vẫn ghi người mà bên nhân sự báo đã nghỉ. Ai còn làm hay không thì tin bên nhân sự."], row: ["Not counted: HR says they have left", "Không tính: nhân sự báo đã nghỉ"] },
  M1: { name: ["Shift left empty", "Chưa điền ca"], what: ["Nobody filled in the shift. The shipper is not counted as working until the hub lead does.", "Chưa ai điền ca làm. Shipper này chưa được tính là đi làm cho tới khi trưởng hub điền."], row: ["Not counted yet: waiting for the hub lead", "Chưa tính: chờ trưởng hub điền"] },
  P1: { name: ["Names taken out", "Bỏ họ tên"], what: ["No question needs a person's name, so names stop here and never reach the AI. The names in this demo are invented.", "Không câu hỏi nào cần tên người, nên họ tên dừng lại ở đây, không tới mô hình AI. Tên trong bản demo này là tên bịa."] },
  M3: { name: ["No start date", "Thiếu ngày vào làm"], what: ["Without it nobody can tell whether this person left within 30 days, so they are left out of that figure.", "Thiếu ngày này thì không biết họ có nghỉ trong 30 ngày đầu hay không, nên không đưa vào con số đó."], row: ["Not used for “quit within 30 days”", "Không dùng khi tính “nghỉ trong 30 ngày”"] },
  N1: { name: ["Number saved as text", "Số bị lưu thành chữ"], what: ["The export wrote “883.0”. Code reads it as 883.", "File xuất ra ghi “883.0”. Code đọc là 883."] },
  N2: { name: ["Unusual forecast", "Dự báo bất thường"], what: ["Less than half or more than twice what this hub handles on a usual day. It is still used, because a sale can do that, but the AI is told it needs checking.", "Ít hơn một nửa hoặc nhiều hơn gấp đôi ngày bình thường của hub. Số này vẫn được dùng, vì ngày khuyến mãi có thể như vậy, nhưng AI được báo là cần kiểm tra lại."], row: ["Used, but check it. A usual day is", "Vẫn dùng, nhưng cần kiểm tra. Ngày thường là"] },
  M2: { name: ["Row missing", "Thiếu hẳn một dòng"], what: ["There is no forecast for this hub on this day. The agent says it does not know how many shippers are needed. It never fills in a number.", "Hub này không có dự báo cho ngày đó. Agent nói là chưa biết cần bao nhiêu shipper, không tự điền số."], row: ["This row is not in the file", "Dòng này không có trong file"] },
};

/** What happens to a value no rule knows, until a person decides what it means. */
export const FOR_NOW: Record<string, Two> = {
  S2: ["Not counted", "Chưa tính"],
  R3: ["Counted as “unclassified”", "Tính là “chưa phân loại”"],
  H1: ["Row not counted", "Không tính dòng này"],
  C2: ["Row not counted, not on the staff list", "Không tính dòng này, vì không có trong nhân sự"],
  M1: ["Not counted as working yet", "Chưa tính là đi làm"],
};
