"use client";

import { useEffect, useState } from "react";
import { type Lang, message, pick, type Two } from "@/lib/copy";
import { COLUMNS, FILES, type Fix, FOR_NOW, PROBLEMS, type RawPage } from "@/lib/data";
import { LOST } from "@/lib/useAgent";
import Stack from "./Stack";

const n = (x: number) => x.toLocaleString("en");
const ITEM = "shrink-0 rounded-2xl px-4 py-3 text-left transition-colors";
const ON = "bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.07)]";

/** The company's files as they arrive, with every problem marked and what code does about it. */
export default function Data({ lang }: { lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const [at, setAt] = useState({ file: "scans", rule: "all", page: 0 });
  const [data, setData] = useState<{ at: typeof at; page: RawPage } | null>(null);
  const [error, setError] = useState("");
  const [review, setReview] = useState(false); // the list for a person, instead of a file
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/data?file=${at.file}&rule=${at.rule}&page=${at.page}`, { signal: stop.signal })
      .catch(() => { throw new Error(LOST); })
      .then(async (r) => { if (!r.ok) throw new Error(await r.text()); return r.json(); })
      .then((page) => { setData({ at, page }); setError(""); })
      .catch((e) => { if (!stop.signal.aborted) setError(e.message); });
    return () => stop.abort();
  }, [at]);

  if (!data) return <p role="status" className="m-auto text-soft">{message(error, lang) || say("Opening the files", "Đang mở các file")}</p>;
  const { page } = data;
  const here = page.files.find((f) => f.file === at.file)!;
  const first = data.at.page * page.page_size;
  const waiting = data.at !== at;
  const stack = page.columns.length > 6; // a wide file: the new value goes under the old one, so every column stays in view

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-[100rem] flex-1 flex-col gap-4 p-4 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:px-6 lg:py-5">
      <nav aria-label={say("Files", "Các file")} className="-m-3 flex gap-2 overflow-x-auto p-3 lg:flex-col lg:overflow-y-auto">
        {page.files.map((f) => (
          <button key={f.file} type="button" aria-current={!review && f.file === at.file ? "true" : undefined} onClick={() => { setReview(false); setAt({ file: f.file, rule: "all", page: 0 }); }}
            className={`${ITEM} ${!review && f.file === at.file ? ON : "hover:bg-ink/5"}`}>
            <span className="block font-semibold">{pick(lang, FILES[f.file].name)}</span>
            <span className="block text-[13px] text-soft">{pick(lang, FILES[f.file].from)}</span>
            <span className="mt-1 block text-[13px] text-soft tabular-nums">{n(f.rows)} {say("rows", "dòng")}</span>
          </button>
        ))}
        <button type="button" aria-current={review ? "true" : undefined} onClick={() => setReview(true)} className={`${ITEM} ${review ? ON : "hover:bg-ink/5"}`}>
          <span className="block font-semibold">{say("For a person to check", "Cần người xem lại")}</span>
          <span className="block text-[13px] text-soft tabular-nums">{say(`${page.unrecognised.length} unknown values, ${page.alerts.length} unusual numbers`, `${page.unrecognised.length} giá trị lạ, ${page.alerts.length} con số bất thường`)}</span>
        </button>
        <p className="hidden px-4 pt-2 text-[13px] text-pretty text-soft lg:block">{say("All of this data is invented for the demo. No real company or person is in it.", "Toàn bộ dữ liệu này là dữ liệu giả cho bản demo, không có công ty hay người thật nào.")}</p>
      </nav>

      {review ? <Review page={page} lang={lang} /> : <section aria-busy={waiting} className="flex min-h-[28rem] min-w-0 flex-col overflow-hidden rounded-2xl bg-panel shadow-[0_2px_16px_rgba(0,0,0,0.07)] lg:min-h-0">
        <div className="shrink-0 px-6 pt-5 pb-4">
          <Stack at={page.files.indexOf(here)} items={page.files.map((f) => (
          <div key={f.file}>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-[1.4rem] font-semibold">{pick(lang, FILES[f.file].name)}</h2>
            <code className="font-mono text-[13px] text-soft">data/raw/{f.file}.csv</code>
          </div>
          <p className="text-soft">{pick(lang, FILES[f.file].what)}</p>
          {f.problems.length > 0 && (
            <div role="group" aria-label={say("Show only rows with this problem", "Chỉ xem các dòng có vấn đề này")} className="mt-3 flex flex-wrap gap-2">
              {[{ rule: "all", rows: f.rows }, ...f.problems].map((p) => (
                <button key={p.rule} type="button" aria-pressed={at.rule === p.rule} onClick={() => setAt({ ...at, rule: p.rule, page: 0 })}
                  className={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors ${at.rule === p.rule ? "bg-ink text-white" : "bg-wash hover:bg-ink/10"}`}>
                  {p.rule === "all" ? say("All rows", "Tất cả") : pick(lang, PROBLEMS[p.rule].name)} <span className={`tabular-nums ${at.rule === p.rule ? "text-white/70" : "text-soft"}`}>{n(p.rows)}</span>
                </button>
              ))}
            </div>
          )}
          </div>
          ))} />
          <p className="min-h-[4.5rem] max-w-[92ch] pt-3 lg:min-h-[3.25rem] text-sm" aria-live="polite">
            {at.rule !== "all" ? pick(lang, PROBLEMS[at.rule].what) : here.problems.length === 0 ? say("Nothing to fix in this file.", "File này không có gì phải sửa.") : <>
              <mark className="rounded bg-tight-wash px-1.5 py-0.5 text-tight">{say("as it arrived", "dữ liệu gốc")}</mark> <span className="text-soft">→</span> <span className="font-medium text-code">{say("what the agent uses", "giá trị agent dùng")}</span>
              <span className="text-soft">. {say("Rows in red are not counted. No row is deleted.", "Dòng màu đỏ là dòng không được tính. Không dòng nào bị xóa.")}</span>
            </>}
          </p>
        </div>

        {error ? <p role="alert" className="px-6 text-stop">{message(error, lang)}</p> : (
          <div key={`${data.at.file}-${data.at.rule}-${data.at.page}`} tabIndex={0} className={`min-h-0 flex-1 overflow-auto border-t border-line transition-opacity ${waiting ? "opacity-50" : ""}`}>
            <table className={`w-full border-separate border-spacing-0 text-left whitespace-nowrap ${stack ? "text-[13px] [&_td]:px-2.5 [&_th]:px-2.5" : "text-sm"}`}>
              <thead>
                <tr>
                  {page.columns.map((c) => (
                    <th key={c} scope="col" className="sticky top-0 z-10 border-b border-line bg-panel px-3 py-2 font-semibold first:!pl-6">
                      {COLUMNS[c] ? pick(lang, COLUMNS[c]) : c}<span className="block font-mono text-[11px] font-normal text-soft">{c}</span>
                    </th>
                  ))}
                  <th className="sticky top-0 z-10 w-full border-b border-line bg-panel px-3 pr-6"><span className="sr-only">{say("What code does with the row", "Code xử lý dòng này thế nào")}</span></th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((r, i) => {
                  const whole = r.fixes.find((f) => PROBLEMS[f.rule].row);
                  const missing = whole?.rule === "M2";
                  return (
                    <tr key={i} className={`align-top ${r.left_out || missing ? "bg-stop-wash/60" : "odd:bg-wash/60"}`}>
                      {r.cells.map((value, c) => {
                        const fix = r.fixes.find((f) => f.column === page.columns[c]);
                        return <td key={c} className={`px-3 py-1.5 tabular-nums first:!pl-6 ${r.left_out ? "text-soft" : ""}`}>{fix ? <Fixed value={value} fix={fix} lang={lang} stack={stack} /> : missing ? <span className="text-soft">{value}</span> : value}</td>;
                      })}
                      <td className={`min-w-44 px-3 py-1.5 pr-6 whitespace-normal ${r.left_out || missing ? "font-medium text-stop" : "text-soft"}`}>{whole && <>{pick(lang, PROBLEMS[whole.rule].row!)} {whole.to}</>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 border-t border-line px-6 py-2.5 text-[13px] text-soft">
          <p className="tabular-nums">{error ? "" : say(`Rows ${n(first + 1)} to ${n(first + page.rows.length)} of ${n(page.total)}`, `Dòng ${n(first + 1)} đến ${n(first + page.rows.length)} trong ${n(page.total)}`)}
            {!error && page.added > 0 && say(`, ${page.added} of them missing from the file`, `, trong đó ${page.added} dòng không có trong file`)}</p>
          <div className="flex gap-2">
            <Turn off={at.page === 0} onClick={() => setAt({ ...at, page: at.page - 1 })}>{say("Previous", "Trước")}</Turn>
            <Turn off={(at.page + 1) * page.page_size >= page.total} onClick={() => setAt({ ...at, page: at.page + 1 })}>{say("Next", "Sau")}</Turn>
          </div>
        </div>
      </section>}
    </div>
  );
}

/** How the rules grow: what they do not know yet, and what is far from an ordinary day. */
function Review({ page, lang }: { page: RawPage; lang: Lang }) {
  const say = (...two: Two) => pick(lang, two);
  const about = (a: RawPage["alerts"][number]): string => ({
    scans: say(`${a.subject}: ${n(a.value)} scans, usually about ${n(a.usual)}. Some may be missing or sent twice.`, `${a.subject}: ${n(a.value)} lượt giao, ngày thường khoảng ${n(a.usual)}. Có thể bị thiếu hoặc gửi trùng.`),
    forecast: say(`${a.subject}: ${n(a.value)} parcels forecast, usually about ${n(a.usual)}.`, `${a.subject}: dự báo ${n(a.value)} kiện, ngày thường khoảng ${n(a.usual)}.`),
    share: say(`“${pick(lang, PROBLEMS[a.subject]?.name ?? [a.subject, a.subject])}” in ${a.value}% of the rows, usually ${a.usual}%. The app or the export may have changed.`, `“${pick(lang, PROBLEMS[a.subject]?.name ?? [a.subject, a.subject])}” chiếm ${a.value}% số dòng, ngày thường ${a.usual}%. App hoặc file xuất ra có thể đã thay đổi.`),
  })[a.kind];
  return (
    <section className="min-h-0 min-w-0 overflow-auto rounded-2xl bg-panel px-6 py-5 shadow-[0_2px_16px_rgba(0,0,0,0.07)]">
      <h2 className="text-[1.4rem] font-semibold">{say("Unknown values", "Giá trị lạ")}</h2>
      <p className="max-w-[92ch] text-soft">{say("No rule knows what these mean, and the code never guesses. Someone decides, adds the word to the rules with a test, and the files are cleaned again from the start.", "Chưa có quy tắc nào hiểu các giá trị này, và code không tự đoán. Có người quyết định nghĩa của nó, thêm vào quy tắc kèm một bài kiểm tra, rồi làm sạch lại từ file gốc.")}</p>
      {page.unrecognised.length > 0 && (
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[34rem] border-separate border-spacing-0 text-left text-sm">
          <thead><tr>{[say("Value", "Giá trị"), say("Rows", "Số dòng"), say("Where", "Ở đâu"), say("Until then", "Trong lúc chờ")].map((h) => <th key={h} scope="col" className="border-b border-line py-2 pr-6 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {page.unrecognised.map((u) => (
              <tr key={`${u.source}-${u.field}-${u.value}`}>
                <td className="border-b border-line/60 py-2 pr-6"><mark className="rounded bg-tight-wash px-1.5 py-0.5 whitespace-pre text-tight">{u.value}</mark></td>
                <td className="border-b border-line/60 py-2 pr-6 tabular-nums">{n(u.rows)}</td>
                <td className="border-b border-line/60 py-2 pr-6">{pick(lang, FILES[u.source].name)}, {pick(lang, COLUMNS[u.field]).toLowerCase()}</td>
                <td className="border-b border-line/60 py-2 text-soft">{pick(lang, FOR_NOW[u.rule])}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <h2 className="mt-8 text-[1.4rem] font-semibold">{say("Unusual numbers", "Con số bất thường")}</h2>
      <p className="max-w-[92ch] text-soft">{say("Each time the files are cleaned, code compares every forecast, the newest day of scans and how often each problem appears with an ordinary day. For forecasts and scans, less than half or more than twice is worth a look. For problems, only more than twice.", "Mỗi lần làm sạch, code so từng dự báo, ngày giao hàng mới nhất và tần suất của từng vấn đề với một ngày bình thường. Với dự báo và lượt giao, ít hơn một nửa hoặc nhiều hơn gấp đôi thì cần xem lại. Với các vấn đề thì chỉ khi hơn gấp đôi.")}</p>
      {page.alerts.length ? (
        <ul className="mt-3 space-y-2 text-sm">{page.alerts.map((a) => <li key={`${a.kind}-${a.subject}-${a.day}`} className="rounded-xl bg-tight-wash px-4 py-2.5"><span className="font-medium tabular-nums">{a.day}</span> · {about(a)}</li>)}</ul>
      ) : <p className="mt-3 inline-block rounded-xl bg-code-wash px-4 py-2.5 text-sm">{say("Nothing unusual in these files.", "Không có gì bất thường trong các file này.")}</p>}
    </section>
  );
}

/** A messy value and what it becomes. Spaces are kept, because stray spaces are one of the problems. */
function Fixed({ value, fix, lang, stack }: { value: string; fix: Fix; lang: Lang; stack: boolean }) {
  const gone = fix.rule === "P1";
  return (
    <>
      <mark className={`rounded bg-tight-wash px-1.5 py-0.5 whitespace-pre text-tight ${gone ? "line-through" : ""}`}>{value || pick(lang, ["empty", "trống"])}</mark>
      {(fix.to || gone) && <span className={stack ? "block" : ""}><span className="mx-1.5 text-soft">→</span><span className="font-medium text-code">{gone ? pick(lang, ["removed", "bỏ"]) : fix.to}</span></span>}
    </>
  );
}

const Turn = ({ off, onClick, children }: { off: boolean; onClick: () => void; children: string }) => (
  <button type="button" disabled={off} onClick={onClick} className="rounded-lg bg-wash px-3 py-1 font-medium text-ink hover:bg-ink/10 disabled:cursor-default disabled:opacity-40">{children}</button>
);
