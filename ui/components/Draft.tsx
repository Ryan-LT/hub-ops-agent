"use client";

import { useEffect, useRef, useState } from "react";
import { type Lang, pick, type Two, ui } from "@/lib/copy";
import type { Request } from "@/lib/request";

const DUE: Two = ["Requested before today’s 15:00 deadline.", "Gửi trước hạn 15:00 hôm nay."]; // the handbook sets a time for asking, not for the pool to answer
const BUTTON = "min-w-20 rounded-lg px-4 py-2 sm:min-w-24 sm:px-5 font-medium disabled:cursor-default disabled:opacity-50";

export interface Drafting { approved: boolean; text?: string } // no text: as code wrote it

/** The request a hub manager can approve. Code fills a fixed text with the numbers of the lookup; the model writes none of it. */
export default function Draft({ request: r, lang, state, onChange, onClose }: { request: Request; lang: Lang; state: Drafting; onChange: (d: Drafting) => void; onClose: () => void }) {
  const say = (...two: Two) => pick(lang, two);
  const [editing, setEditing] = useState(false);
  const root = useRef<HTMLDivElement>(null), opener = useRef<Element | null>(null);
  useEffect(() => { opener.current ??= document.activeElement; root.current?.focus({ preventScroll: true }); }, []); // the keyboard goes in with the draft, and back on Close
  const hub = pick(lang, r.hub), weekday = r.day.toLocaleDateString(lang, { weekday: "long" });
  const day = say(`${weekday} ${r.day.getDate()} ${r.day.toLocaleDateString("en", { month: "long" })}`, `${weekday.replace("Thứ", "thứ")} ${r.day.getDate()}/${r.day.getMonth() + 1}`);
  const text = state.text ?? [
    say(`${hub} needs ${r.short} part-time shippers tomorrow, ${day}.`, `${hub} cần ${r.short} shipper bán thời gian cho ngày mai, ${day}.`),
    say(`We expect ${r.parcels} parcels. At ${r.each} each that takes ${r.needed} shippers, and ${r.working} are working (a half shift counts as half).`, `Dự báo có ${r.parcels} kiện. Mỗi người ${r.each} kiện thì cần ${r.needed} shipper, hiện có ${r.working} (ca nửa ngày tính là 0.5).`),
    pick(lang, DUE),
  ].join("\n");
  const from: [string, string][] = [
    [say(`${r.short} short`, `Thiếu ${r.short}`), say(`${r.needed} needed minus ${r.working} working, rounded up`, `cần ${r.needed} trừ ${r.working} đi làm, làm tròn lên`)],
    [say(`${r.parcels} parcels`, `${r.parcels} kiện`), say("parcel forecast", "dự báo số kiện")],
    [say(`${r.working} working`, `${r.working} đi làm`), say("shift sheet, checked against the staff list", "lịch làm việc, đối chiếu danh sách nhân sự")],
    [say("Before 15:00, city pool", "Trước 15:00, nguồn chung của thành phố"), say("company handbook, when a hub is short", "sổ tay công ty, mục hub thiếu người")],
  ];
  const sized = "h-full min-h-32 w-full rounded-xl border px-5 py-2.5 leading-normal tall:py-3.5 tall:text-base tall:leading-relaxed";
  return (
    <div ref={root} tabIndex={-1} className="flex min-h-0 flex-1 flex-col px-7 pt-3 pb-3 outline-none tall:py-4">
      <div className="-m-1 grid min-h-0 flex-1 gap-x-8 gap-y-4 overflow-y-auto p-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-lg font-semibold">{say("Request to the city pool", "Yêu cầu gửi nguồn chung của thành phố")}</h3>
            <span role="status" className={`rounded-full px-2.5 py-0.5 text-[13px] font-medium ${state.approved ? "bg-code-wash text-code" : "bg-tight-wash text-tight"}`}>{state.approved ? say("Approved", "Đã duyệt") : say("Draft, not sent", "Bản nháp, chưa gửi")}</span>
          </div>
          <div className="mt-2 min-h-0 grow">
            {editing ? <textarea autoFocus aria-label={say("The request", "Nội dung yêu cầu")} value={text} onChange={(e) => onChange({ ...state, text: e.target.value })} className={`${sized} block resize-none border-model bg-panel`} />
              : <div className={`${sized} border-line`}>{text.split("\n").map((line, i) => <p key={i} className={i ? "" : "font-semibold"}>{line}</p>)}</div>}
          </div>
        </div>
        <div className="flex flex-col">
          <h3 className="text-[13px] font-semibold text-soft">{say("Where each part comes from", "Từng phần lấy từ đâu")}</h3>
          <dl className="flex grow flex-col divide-y divide-line">{from.map(([k, v]) => <div key={k} className="flex grow flex-col justify-center py-0.5"><dt className="leading-snug font-semibold">{k}</dt><dd className="text-[13px] leading-snug text-soft">{v}</dd></div>)}</dl>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" disabled={state.approved || !text.trim()} onClick={() => { setEditing(false); onChange({ ...state, approved: true }); root.current?.focus({ preventScroll: true }); }} className={`${BUTTON} bg-model text-white enabled:hover:bg-model/85`}>{say("Approve", "Duyệt")}</button>
        <button type="button" disabled={state.approved} onClick={() => setEditing(!editing)} className={`${BUTTON} bg-ink/[0.07] enabled:hover:bg-ink/10`}>{editing ? say("Done", "Xong") : say("Edit", "Sửa")}</button>
        <button type="button" onClick={() => { onClose(); (opener.current as HTMLElement | null)?.focus({ preventScroll: true }); }} className={`${BUTTON} bg-ink/[0.07] hover:bg-ink/10`}>{ui(lang)("close")}</button>
        <p className="min-w-0 text-[13px] text-soft">{say("Nothing goes out until the manager approves. In this demo nothing is sent at all.", "Quản lý chưa duyệt thì không gửi gì. Trong bản demo này thì không gửi đi đâu cả.")}</p>
      </div>
    </div>
  );
}
