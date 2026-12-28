"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { type Lang, pick, type Two } from "@/lib/copy";
import { business, DAYS, type Deal, HOUR, MINE, MOST, PILOT, RUN, SEEN, SHIPPER, usd } from "@/lib/value";
import { Ask, type AskName } from "./Pictures";
import Frame, { after, Est, nextUp, type Place, Roll, useShow } from "./Frame";

const count = (x: number) => Math.round(x).toLocaleString("en");
const brief = (x: number) => (Math.abs(x) < 1e6 ? usd(Math.round(x / 100) * 100) : `${x < 0 ? "−" : ""}$${Math.abs(x / 1e6).toFixed(1)}M`); // it has to fit in a chart
interface Props { lang: Lang; deal: Deal; onDeal: (d: Deal) => void }
type View = Props & { b: ReturnType<typeof business> };

/** The third tab, for whoever pays: what the problem costs, what the agent takes off that, when the money is back, and how small the first step is. One card at a time. */
export default function Value({ place, ...props }: Props & { place: Place }) {
  const { deal } = props, b = business(deal);
  const about = usd(Number(b.total.toPrecision(3)));
  const all = deal.hubs === SEEN.hubs;
  const parts: { tab: Two; title: Two; intro: Two; note: Two }[] = [
    {
      tab: ["What it costs today", "Đang tốn bao nhiêu"],
      title: [`This problem costs about ${about} every month.`, `Vấn đề này tốn khoảng ${about} mỗi tháng.`],
      intro: all ? ["Counted from four weeks of deliveries at the four hubs.", "Đếm từ bốn tuần giao hàng ở bốn hub."] : [`Counted from four weeks of deliveries at the four hubs, then scaled to all ${deal.hubs}.`, `Đếm từ bốn tuần giao hàng ở bốn hub, rồi tính lên cho cả ${deal.hubs} hub.`],
      note: ["Dashed boxes are my estimates. The counts come from the demo data.", "Ô viền đứt là ước lượng của tôi. Số lượng thì đếm từ dữ liệu demo."],
    },
    {
      tab: ["What the agent changes", "Agent thay đổi gì"],
      title: b.gain.checking ? ["The agent saves you money in two places.", "Agent giúp bạn tiết kiệm ở hai chỗ."] : ["The agent saves you money in one place.", "Agent giúp bạn tiết kiệm ở một chỗ."],
      intro: ["It does not fix everything. This is what changes, and what each change is worth in a month.", "Agent không sửa được mọi thứ. Đây là những gì thay đổi, và mỗi thay đổi đáng bao nhiêu tiền một tháng."],
      note: [`Dashed boxes are my estimates: the pilot measures them.${all ? "" : ` ${count(b.late)} is ${count(SEEN.late)} failures at the four hubs in four weeks, scaled to ${deal.hubs} hubs.`} Extra shippers are taken to cost the same per parcel as your own. Amounts are rounded.`, `Ô viền đứt là ước lượng của tôi: đợt chạy thử sẽ đo lại.${all ? "" : ` ${count(b.late)} là ${count(SEEN.late)} lượt thất bại ở bốn hub trong bốn tuần, tính lên cho ${deal.hubs} hub.`} Coi như shipper gọi thêm tốn bằng shipper chính thức trên mỗi kiện. Số tiền đã làm tròn.`],
    },
    {
      tab: ["What you get back", "Bạn nhận lại gì"],
      title: b.paidBack ? [`It pays for itself in month ${b.paidBack}. Then it keeps paying.`, `Hoàn vốn ở tháng thứ ${b.paidBack}. Sau đó tháng nào cũng có lời.`] : ["With these numbers it is not paid back in three years.", "Với các con số này thì ba năm vẫn chưa hoàn vốn."],
      intro: b.paidBack ? ["First you pay. Then the savings catch up.", "Trước tiên là trả tiền. Sau đó tiền tiết kiệm bù lại dần."] : ["The savings do not catch up with what you pay.", "Tiền tiết kiệm không bù kịp số tiền phải trả."],
      note: [`On the safe side: the pilot counts as saving nothing, and the two months of roll-out as half. The price and the running cost are my estimates.`, `Tính dè dặt: đợt chạy thử coi như chưa tiết kiệm gì, hai tháng triển khai chỉ tính một nửa. Giá và phí vận hành là ước lượng của tôi.`],
    },
    {
      tab: ["How to start", "Bắt đầu thế nào"],
      title: [`Start small: 3 hubs, 6 weeks, ${usd(PILOT)}.`, `Bắt đầu nhỏ: 3 hub, 6 tuần, ${usd(PILOT)}.`],
      intro: ["You decide on the rest only after you have seen it work in your own hubs.", "Thấy nó chạy được ở hub của mình rồi, bạn mới quyết định phần còn lại."],
      note: ["Prices and targets are my proposal. We set the final ones together.", "Giá và mục tiêu là đề xuất của tôi. Con số cuối cùng hai bên cùng chốt."],
    },
  ];
  const next = parts[place.at + 1];
  const Part = [Costs, Changes, Back, Start][place.at];
  return (
    <Frame label={["The value", "Giá trị"]} parts={parts} place={place} lang={props.lang} main={!next} next={next ? nextUp(next.tab) : ["Technical questions? See how it works", "Câu hỏi kỹ thuật? Xem cách hoạt động"]}>
      <Part {...props} b={b} />
    </Frame>
  );
}

const Num = ({ children }: { children: ReactNode }) => <span className="go-pop grid size-9 shrink-0 place-items-center rounded-full bg-ink fs-13 font-bold text-panel">{children}</span>;
const Bar = ({ parts, wait = 0 }: { parts: [size: number, color: string][]; wait?: number }) => ( // sizes in percent of the longest bar on the slide; with a second part, that part is what goes off a full bar
  <span aria-hidden className="flex h-8 gap-0.5 overflow-hidden">{parts.map(([size, color], i) => size > 0 && <span key={color} className={`min-w-1 rounded-[calc(var(--u)*.2)] ${color} ${i ? "" : parts.length > 1 ? "go-shrink shrink-0" : "go-grow"}`} style={{ width: `${size}%`, ...after(wait) }} />)}</span>
);

// ---- 1. what it costs today -----------------------------------------------------
const UNSEEN: { icon: string; what: Two }[] = [
  { icon: "M12 20.500s-8-4.700-8-10.500a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 10c0 5.800-8 10.500-8 10.500z", what: ["Customers who wait twice may shop elsewhere.", "Khách phải chờ hai lần có thể mua chỗ khác."] },
  { icon: "M4 9h16l-1.500-5h-13zM5.500 9v11h13V9M10 20v-6h4v6", what: ["Marketplaces may choose a more reliable carrier.", "Sàn có thể chọn hãng giao hàng ổn định hơn."] },
];
function Costs({ lang, deal, b }: View) {
  const show = useShow();
  const say = (...two: Two) => pick(lang, two);
  const year = b.total * 12, million = usd(Math.round(year / 1e4) / 100);
  const a = year >= 1e6 ? say(`${million} million`, `${million} triệu`) : usd(year);
  const rows: { picture: AskName; name: string; money: number; sum: ReactNode; why: ReactNode }[] = [
    { picture: "cost", name: say("Failed deliveries", "Giao thất bại"), money: b.pay.failed, sum: <>{say(`${count(b.failed)} failures`, `${count(b.failed)} lượt`)} × <Est on={deal.cost === MINE.cost}>{usd(deal.cost)}</Est></>, why: say("Another trip, a call to the customer, a possible penalty", "Thêm một chuyến, gọi lại cho khách, có thể bị phạt") },
    { picture: "minutes", name: say("Managers checking files by hand", "Quản lý dò file bằng tay"), money: b.pay.checking, sum: <>{say(`${count(b.hours)} hours`, `${count(b.hours)} giờ`)} × <Est>{usd(HOUR)}</Est></>, why: <>{say(`${deal.hubs} hubs, 28 mornings, `, `${deal.hubs} hub, 28 buổi sáng, `)}<Est on={deal.minutes === MINE.minutes}>{say(`${deal.minutes} minutes`, `${deal.minutes} phút`)}</Est></> },
    { picture: "leave", name: say("Replacing new shippers who quit", "Tuyển lại khi shipper mới nghỉ"), money: b.pay.quitting, sum: <>{say(`${count(b.quit)} people`, `${count(b.quit)} người`)} × <Est>{usd(SHIPPER)}</Est></>, why: say("Those who leave in their first 30 days", "Những người nghỉ trong 30 ngày đầu") },
  ];
  return (
    <>
      <div className="grid shrink-0 items-end gap-x-16 gap-y-8 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div>
          <h3 className="fs-17 text-soft">{say("Lost every month", "Mỗi tháng đang mất")}</h3>
          <p className="num mt-3 fs-70 text-stop lg:fs-90"><Roll wait={250} time={1400}>{usd(b.total)}</Roll></p>
        </div>
        {/* month after month it adds up */}
        <div className="flex items-end gap-6">
          <div aria-hidden className="flex h-28 grow items-end gap-[3%]">{Array.from({ length: 12 }, (_, i) => <span key={i} className="go-lift flex-1 rounded-t-[calc(var(--u)*.2)] bg-stop" style={{ height: `${(100 * (i + 1)) / 12}%`, opacity: 0.25 + (0.75 * i) / 11, ...after(700 + i * 90) }} />)}</div>
          <p style={after(1700)} className="go-rise shrink-0 pb-0.5"><span className="num block fs-30">{a}</span><span className="mt-1.5 block fs-15 text-soft">{say("a year, if nothing changes.", "một năm, nếu không thay đổi gì.")}</span></p>
        </div>
      </div>
      <ul className="mt-6 grid min-h-0 grow gap-x-12 gap-y-10 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)_auto_auto] lg:gap-y-0">
        {rows.map((r, i) => (
          <li key={r.name} className={`min-w-0 lg:row-span-3 lg:grid lg:grid-rows-subgrid ${show(i + 1)}`}>
            <div className="go-rise relative h-44 rounded-[calc(var(--u)*.8)] bg-white lg:h-auto">
              {i > 0 && <span aria-hidden className="num absolute top-1/2 -left-12 w-12 -translate-y-1/2 text-center fs-30 text-soft max-lg:hidden">+</span>}
              <Ask name={r.picture} className="absolute inset-0 size-full p-3" />
            </div>
            <h3 style={after(120)} className="disp go-rise mt-4 fs-17">{r.name}</h3>
            <div className="mt-2">
              <p className="num go-rise fs-40 text-stop"><Roll n={i + 1}>{usd(r.money)}</Roll></p>
              <p style={after(240)} className="go-rise mt-2 flex flex-col gap-0.5 tabular-nums"><span>{r.sum}</span><span className="fs-12 text-soft">{r.why}</span></p>
            </div>
          </li>
        ))}
      </ul>
      <div className={`mt-5 flex shrink-0 flex-wrap items-center gap-x-12 gap-y-3 border-t border-line pt-4 max-lg:mt-10 ${show(4)}`}>
        <h3 className="disp go-rise fs-15">{say("What no bill shows:", "Không hoá đơn nào ghi:")}</h3>
        {UNSEEN.map((u, i) => (
          <p key={u.icon} style={after(200 + i * 200)} className="go-rise flex items-center gap-3 text-soft"><svg viewBox="0 0 24 24" aria-hidden className="size-7 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={u.icon} /></svg>{pick(lang, u.what)}</p>
        ))}
      </div>
    </>
  );
}

// ---- 2. what the agent changes ---------------------------------------------------
function Changes({ lang, deal, b }: View) {
  const show = useShow();
  const say = (...two: Two) => pick(lang, two);
  const late = Math.round((100 * SEEN.late) / SEEN.failed), less = deal.minutes - b.quick;
  const half = deal.share === 50;
  const cards: { name: string; what: string; today: ReactNode; left: ReactNode; cut: number; sum: ReactNode; money: number; same: string }[] = [
    {
      name: say("Fewer failed deliveries", "Ít lượt giao thất bại hơn"),
      what: say("Failures each month because time ran out", "Lượt thất bại mỗi tháng vì không kịp giờ"),
      today: count(b.late), left: <Est on={deal.share === MINE.share}>{count(b.left)}</Est>, cut: deal.share,
      sum: <>{say(`${count(b.late - b.left)} fewer`, `Bớt ${count(b.late - b.left)} lượt`)} × <Est on={deal.cost === MINE.cost}>{usd(deal.cost)}</Est></>, money: b.gain.late,
      same: say(`These are ${late} of every 100 failures. I count on stopping ${half ? "half" : `${deal.share}%`} of them.`, `Loại này chiếm ${late} trên 100 lượt thất bại. Tôi tính chặn được ${half ? "một nửa" : `${deal.share}%`}.`),
    },
    {
      name: say("Less time checking files", "Ít giờ dò file hơn"),
      what: say("Minutes at each hub, each morning", "Số phút ở mỗi hub, mỗi sáng"),
      today: <Est on={deal.minutes === MINE.minutes}>{deal.minutes}</Est>, left: <Est>{b.quick}</Est>, cut: (100 * less) / deal.minutes,
      sum: <>{say(`${less} minutes less × ${deal.hubs} hubs × ${DAYS} mornings × `, `Bớt ${less} phút × ${deal.hubs} hub × ${DAYS} sáng × `)}<Est>{say(`${usd(HOUR)} an hour`, `${usd(HOUR)} một giờ`)}</Est></>, money: b.gain.checking,
      same: say(`${b.quick} minutes to ask, read and decide. The manager still makes the call.`, `${b.quick} phút để hỏi, đọc và quyết định. Người quyết định vẫn là quản lý.`),
    },
  ];
  return (
    <>
      <div className="grid grow content-center gap-x-24 gap-y-10 lg:grid-cols-2">
        {cards.map((c, i) => (
          <section key={c.name} className={`flex flex-col ${show(i * 2)}`}>
            <h3 className="disp go-rise flex items-center gap-4 fs-22"><Num>{i + 1}</Num>{c.name}</h3>
            <h4 style={after(120)} className="go-rise mt-7 mb-3 text-soft">{c.what}</h4>
            <dl style={after(200)} className="go-fade grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-4 tabular-nums">
              <dt>{say("Today", "Hiện nay")}</dt><dd aria-hidden><Bar wait={200} parts={[[100, "bg-stop"]]} /></dd><dd className="num text-right fs-20">{c.today}</dd>
              <dt>{say("With the agent", "Có agent")}</dt><dd aria-hidden><Bar wait={1000} parts={[[100 - c.cut, "bg-stop"], [c.cut, "bg-code/25"]]} /></dd><dd className="num text-right fs-20">{c.left}</dd>
            </dl>
            <p style={after(1200)} className="go-fade mt-4 text-soft lg:min-h-[2lh]">{c.same}</p>
            <p className={`go-rise mt-4 flex items-center justify-between gap-4 border-t-2 border-ink pt-4 tabular-nums lg:min-h-20 ${show(i * 2 + 1)}`}><span className="flex items-baseline gap-2.5"><span aria-hidden className="size-4 shrink-0 translate-y-0.5 rounded-[calc(var(--u)*.2)] bg-code/25" /><span>{c.sum}</span></span><strong className="num text-right fs-30 text-code"><Roll n={i * 2 + 1}>{usd(c.money)}</Roll></strong></p>
          </section>
        ))}
      </div>
      <section className={`go-open flex shrink-0 flex-wrap items-center justify-between gap-x-10 gap-y-3 rounded-[calc(var(--u)*.8)] bg-code px-10 py-6 text-white max-lg:mt-10 ${show(4)}`}>
        <div style={after(250)} className="go-rise">
          <h3 className="disp fs-20">{say("Saved every month", "Tiết kiệm mỗi tháng")}</h3>
          <p className="mt-1">{say("Not counted: fewer new shippers quitting, and customers who come back.", "Chưa tính: ít shipper mới nghỉ hơn, và khách quay lại mua tiếp.")}</p>
        </div>
        <p className="flex items-baseline gap-4 tabular-nums"><span className="fs-18">{usd(b.gain.late)} + {usd(b.gain.checking)} =</span><strong className="num text-right fs-45"><Roll n={4} wait={250} time={1200}>{usd(b.save)}</Roll></strong></p>
      </section>
    </>
  );
}

// ---- 3. what they get back --------------------------------------------------------
function Slider({ label, value, shown, onChange, ...range }: { label: string; value: number; shown: string; min: number; max: number; step: number; onChange: (x: number) => void }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3"><span className="fs-12">{label}</span><strong className="font-bold tabular-nums">{shown}</strong></span>
      <input type="range" value={value} aria-valuetext={shown} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={(e) => e.currentTarget.blur()} {...range} className="block h-7 w-full accent-model" />
    </label>
  );
}
const room = (cost: number) => Math.min(MOST, Math.max(2, 2 * cost));
function Back({ lang, deal, onDeal, b }: View) {
  const show = useShow();
  const [top, setTop] = useState(room(deal.cost)); // the end of the cost slider: it must not move while someone drags it
  if (deal.cost > top) setTop(room(deal.cost));
  const say = (...two: Two) => pick(lang, two);
  const facts: [name: string, money: number, sum: string, color: string][] = [
    [say("You pay once", "Trả một lần"), deal.price, say(`${usd(PILOT)} pilot + ${usd(deal.price - PILOT)} roll-out`, `${usd(PILOT)} chạy thử + ${usd(deal.price - PILOT)} triển khai`), ""],
    [say("You keep every month", "Mỗi tháng còn lại"), b.keep, say(`${usd(b.save)} saved − ${usd(RUN)} to run it`, `${usd(b.save)} tiết kiệm − ${usd(RUN)} phí vận hành`), b.keep < 0 ? "text-stop" : "text-code"],
  ];
  return (
    <div className="grid grow gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]">
      <div className="flex flex-col justify-between gap-6">
        <dl className="space-y-6 tabular-nums">
          {facts.map(([name, money, sum, color], i) => <div key={name} className={`go-rise ${show(i)}`}><dt className="disp fs-16">{name}</dt><dd className={`num mt-2 fs-40 ${color}`}><Roll n={i} wait={100}>{usd(money)}</Roll></dd><dd className="mt-2 fs-12 text-soft">{sum}</dd></div>)}
        </dl>
        <div className={`go-open space-y-2.5 rounded-[calc(var(--u)*.8)] bg-wash p-5 ${show(3)}`}>
          <h3 className="disp fs-14">{say("Too hopeful? Put in your own numbers", "Lạc quan quá? Thử số của bạn")}</h3>
          <Slider label={say("Late failures the agent stops", "Lượt không kịp giờ agent chặn được")} value={deal.share} shown={`${deal.share}%`} min={10} max={100} step={10} onChange={(share) => onDeal({ ...deal, share })} />
          <Slider label={say("Cost of one failed delivery", "Chi phí một lần giao thất bại")} value={deal.cost} shown={`$${deal.cost.toFixed(2)}`} min={0} max={top} step={0.05} onChange={(cost) => onDeal({ ...deal, cost: Math.max(0.1, cost) })} />
          <Slider label={say("Price to build it", "Giá làm ra nó")} value={deal.price} shown={usd(deal.price)} min={20_000} max={60_000} step={5_000} onChange={(price) => onDeal({ ...deal, price })} />
        </div>
      </div>
      <section className={`go-fade flex min-w-0 flex-col ${show(2)}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
          <h3 className="disp fs-16">{say("Saved so far, minus paid so far", "Đã tiết kiệm trừ đi đã trả")}</h3>
          <p className="flex flex-wrap gap-x-6">{([["bg-stop", say("Still to earn back", "Chưa hoàn vốn")], ["bg-code", say("Money ahead", "Đã có lời")]] as const).map(([color, name]) => <span key={name} className="flex items-center gap-2"><span aria-hidden className={`size-4 rounded-[calc(var(--u)*.2)] ${color}`} />{name}</span>)}</p>
        </div>
        <Curve lang={lang} b={b} />
      </section>
    </div>
  );
}

/** Round steps for the money axis, so that `min` fits in one of them. */
const step = (min: number) => { for (let p = 1000; ; p *= 10) for (const n of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) if (n * p >= min) return n * p; };
/** Everything saved minus everything paid, over three years. Drawn at its real size, with `k` for how large the slide is. */
function Curve({ lang, b: { money, paidBack, keep } }: { lang: Lang; b: View["b"] }) {
  const say = (...two: Two) => pick(lang, two);
  const box = useRef<HTMLDivElement>(null);
  const [[w, h, k], setSize] = useState([780, 350, 1]);
  useLayoutEffect(() => {
    const fit = () => setSize([box.current!.clientWidth, box.current!.clientHeight, parseFloat(getComputedStyle(box.current!).fontSize) / 16]);
    const seen = new ResizeObserver(fit);
    fit();
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  const L = 58 * k, TOP = 50 * k, W = (w - L - 8 * k) / 36, BOTTOM = h - 34 * k, X = (m: number) => L + m * W;
  const size = step(Math.max(Math.max(...money) / 3.8, -Math.min(...money), 1000)); // one step below zero, four above
  const Y = (v: number) => BOTTOM - ((v + size) / (5 * size)) * (BOTTOM - TOP);
  const at = money.map((v, m) => `${X(m)} ${Y(v)}`);
  const cut = paidBack ? X(paidBack - 1) + (W * -money[paidBack - 1]) / (money[paidBack] - money[paidBack - 1]) : X(36); // where the line crosses zero
  const zero = Y(0), behind = [...at.slice(0, paidBack ?? 37), ...(paidBack ? [`${cut} ${zero}`] : [])].join("L"), ahead = paidBack && [`${cut} ${zero}`, ...at.slice(paidBack)].join("L");
  const above = paidBack && ((paidBack > 12 && paidBack < 17) || paidBack > 24 || cut + 170 * k > w); // below the line, a loss at the end of the year just before takes the space
  const there = (month: number) => 450 + month * 33; // when the line, as it is drawn, gets to that month
  const months: [number, string][] = [[0, say("Signing", "Ký kết")], [12, say("1 year", "1 năm")], [24, say("2 years", "2 năm")], [36, say("3 years", "3 năm")]];
  return (
    <div ref={box} className="relative mt-3 min-h-72 grow lg:min-h-0">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={say("Money ahead or behind, month by month, for three years", "Tiền lời hoặc lỗ theo từng tháng trong ba năm")} className="absolute inset-0 size-full tabular-nums" fontSize={14 * k}>
        <g className="go-wipe" style={after(200)}>
          <path d={`M${X(0)} ${zero}L${behind}L${cut} ${zero}Z`} fill="var(--color-stop)" fillOpacity="0.16" />
          {ahead && <path d={`M${ahead}L${X(36)} ${zero}Z`} fill="var(--color-code)" fillOpacity="0.14" />}
        </g>
        {[-1, 0, 1, 2, 3, 4].map((n) => (
          <g key={n}><path d={`M${L} ${Y(n * size)}H${X(36)}`} stroke={n ? "var(--color-line)" : "var(--color-ink)"} strokeWidth={n ? 0.7 : 1.4} /><text x={L - 10 * k} y={Y(n * size)} dy={5 * k} textAnchor="end" fill="var(--color-soft)">{!n ? "$0" : Math.abs(n * size) < 1e6 ? `${usd((n * size) / 1000)}k` : brief(n * size)}</text></g>
        ))}
        {months.map(([m, name]) => <text key={m} x={X(m)} y={h - 7 * k} textAnchor={m === 36 ? "end" : "middle"} fill="var(--color-soft)">{name}</text>)}
        <g className="go-wipe" style={after(200)}>
          <path d={`M${behind}`} fill="none" stroke="var(--color-stop)" strokeWidth={4 * k} strokeLinejoin="round" strokeLinecap="round" />
          {ahead && <path d={`M${ahead}`} fill="none" stroke="var(--color-code)" strokeWidth={4 * k} strokeLinejoin="round" strokeLinecap="round" />}
        </g>
        {paidBack && <g className="go-fade" style={after(there(paidBack))}><circle cx={cut} cy={zero} r={9 * k} fill="#fff" stroke="var(--color-ink)" strokeWidth={4 * k} /><text x={cut} y={zero} dy={(paidBack > 33 ? -44 : above ? -18 : 32) * k} dx={above ? 0 : 10 * k} textAnchor={above ? "end" : "start"} fontSize={18 * k} fontWeight="700" fill="var(--color-ink)">{say(`Paid back, month ${paidBack}`, `Hoàn vốn, tháng ${paidBack}`)}</text></g>}
        {[12, 24, 36].map((m) => {
          const last = m === 36, under = money[m] < 0 && keep > 0 && !last; // the line climbs to a point below zero: only the space under it, to the right, is free
          const color = money[m] < 0 ? "var(--color-stop)" : "var(--color-code)";
          return <g key={m} className="go-fade" style={after(there(m))}><circle cx={X(m)} cy={Y(money[m])} r={7 * k} fill={color} stroke="#fff" strokeWidth={2.5 * k} /><text x={X(m) + (last ? 0 : under ? 9 : -12) * k} y={Y(money[m])} dy={(under ? 26 : last ? -20 : -14) * k} textAnchor={under ? "start" : "end"} fontSize={(last ? 34 : 20) * k} fontWeight="700" fill={color}>{money[m] > 0 && "+"}{brief(money[m])}</text></g>;
        })}
      </svg>
    </div>
  );
}

// ---- 4. how to start ---------------------------------------------------------------
const TICK = "M4 12.500l5 5L20 6.500";
function Start({ lang, deal, b }: View) {
  const show = useShow();
  const say = (...two: Two) => pick(lang, two);
  const good = b.keep > 0;
  const [ink, then] = b.paidBack ? ["text-code", say(`Every month you wait costs you ${usd(b.keep)}.`, `Mỗi tháng chờ thêm là mất ${usd(b.keep)}.`)]
    : good ? ["text-tight", say(`You keep ${usd(b.keep)} a month, but it takes over three years to pay back.`, `Mỗi tháng còn lại ${usd(b.keep)}, nhưng hơn ba năm mới hoàn vốn.`)]
    : ["text-stop", say("With these numbers it saves no more than it costs to run.", "Với các con số này, tiền tiết kiệm không nhiều hơn phí vận hành.")];
  const steps: { name: string; when: string; does: string; money: string; color?: string; what: string }[] = [
    { name: say("Pilot", "Chạy thử"), when: say("6 weeks, 3 hubs", "6 tuần, 3 hub"), does: say("You pay a fixed price", "Bạn trả giá cố định"), money: usd(PILOT), what: say("Your managers use it every morning.", "Quản lý hub dùng nó mỗi sáng.") },
    { name: say("Roll-out", "Triển khai"), when: say(`2 months, all ${deal.hubs} hubs`, `2 tháng, cả ${deal.hubs} hub`), does: say("You pay", "Bạn trả"), money: usd(deal.price - PILOT), what: say("Only if the pilot meets its targets.", "Chỉ làm khi đợt chạy thử đạt mục tiêu.") },
    { name: say("Every month after that", "Mỗi tháng sau đó"), when: say("As long as the hubs run", "Chừng nào hub còn hoạt động"), does: good ? say("You keep", "Bạn còn lại") : say("You lose", "Bạn lỗ"), money: `${good ? "+" : ""}${usd(b.keep)}`, color: good ? "text-code" : "text-stop", what: say(`${usd(b.save)} saved, minus ${usd(RUN)} to run it.`, `Tiết kiệm ${usd(b.save)}, trừ ${usd(RUN)} phí vận hành.`) },
  ];
  const targets: [string, string][] = [
    ...(deal.minutes > b.quick ? [[say(`${b.quick} minutes, not ${deal.minutes},`, `${b.quick} phút, không phải ${deal.minutes},`), say("to check the files each morning", "để dò file mỗi sáng")] as [string, string]] : []),
    [say("Before 15:00,", "Trước 15:00,"), say("every shortage for the next day is flagged", "hub nào mai thiếu người đều được báo")],
    [deal.share === 50 ? say("Half as many", "Giảm một nửa") : say(`${deal.share}% fewer`, `Giảm ${deal.share}%`), say("failures because time ran out", "số lượt thất bại vì không kịp giờ")],
    [say("9 answers in 10", "9 trên 10 câu trả lời"), say("marked right by your managers", "được quản lý hub chấm là đúng")],
  ];
  const needs = [say("3 hubs", "3 hub"), say("1 manager at each", "1 quản lý ở mỗi hub"), say("Your real cost of a failed delivery", "Chi phí thật của một lần giao thất bại")];
  const ways: [answer: string, color: string, title: string, text: string][] = [
    [say("Yes", "Có"), ink, good ? say("Go on to step 2", "Làm tiếp bước 2") : say("Not worth it yet", "Chưa đáng làm"), then],
    [say("No", "Không"), "text-soft", say("You stop there", "Bạn dừng ở đó"), say(`You have paid ${usd(PILOT)}, not ${usd(deal.price)}.`, `Bạn mới trả ${usd(PILOT)}, không phải ${usd(deal.price)}.`)],
  ];
  return (
    <>
      <ol className="grid gap-y-8 lg:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.name} style={after(i ? 300 : 100)} className={`relative lg:pr-10 ${show(i)}`}>
            <div className="flex items-center gap-4"><Num>{i + 1}</Num>{i < 2 ? <span style={after(0)} className={`go-grow h-[2px] grow bg-ink max-lg:hidden ${show(i + 1, false)}`} /> : <span className="grow" />}</div>
            <div className="go-rise">
              <h3 className="disp mt-3 fs-19">{s.name}</h3>
              <p className="text-soft">{s.when}</p>
              <p className="mt-3">{s.does}</p>
              <p className={`num mt-1.5 fs-40 ${s.color ?? ""}`}><Roll n={i} wait={i ? 300 : 100}>{s.money}</Roll></p>
              <p className="mt-2">{s.what}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-6 grid grow items-center gap-x-14 gap-y-8 border-t border-line pt-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className={show(3)}>
          <div className="go-rise flex flex-wrap items-baseline justify-between gap-x-6">
            <h3 className="disp fs-16">{say("After the pilot: did it meet these targets?", "Sau đợt chạy thử: có đạt các mục tiêu này không?")}</h3>
            <p className="text-soft">{say("Agreed on day one", "Chốt từ ngày đầu")}</p>
          </div>
          <ul className="mt-3 space-y-1.5">
            {targets.map(([strong, rest], i) => <li key={strong} style={after(200 + i * 170)} className="go-rise flex items-center gap-3"><svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0 text-code" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round"><path pathLength={1} className="go-draw" d={TICK} /></svg><span><strong className="font-bold">{strong}</strong> {rest}</span></li>)}
          </ul>
        </section>
        <div className="grid gap-5">
          {ways.map(([answer, color, title, text], i) => (
            <div key={answer} className={`go-rise grid grid-cols-[calc(var(--u)*8.5)_1fr] items-center ${show(4 + i)}`}>
              <p className={`disp fs-22 ${color}`}>{answer}</p>
              <div className="border-l-2 border-line pl-5"><h3 className="disp fs-16">{title}</h3><p className="mt-0.5 text-soft">{text}</p></div>
            </div>
          ))}
        </div>
      </div>
      <section className={`go-open mt-5 flex shrink-0 flex-wrap items-center gap-x-8 gap-y-2 rounded-[calc(var(--u)*.8)] bg-ink px-8 py-4 fs-15 text-panel ${show(6)}`}>
        <h3 style={after(250)} className="disp go-rise fs-17">{say("What I need from you", "Tôi cần gì ở bạn")}</h3>
        {needs.map((x, i) => <p key={x} style={after(400 + i * 170)} className="go-rise sm:border-l sm:border-white/35 sm:pl-8">{x}</p>)}
      </section>
    </>
  );
}
