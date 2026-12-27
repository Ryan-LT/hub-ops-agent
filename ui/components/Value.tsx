"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { type Lang, pick, type Two } from "@/lib/copy";
import { business, DAYS, type Deal, HOUR, LIMITS, MINE, PILOT, RUN, SEEN, SHIPPER, usd } from "@/lib/value";
import Frame, { Aside, CARD, Est, nextUp, type Place, useShow } from "./Frame";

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
      note: ["Dashed boxes are my estimates: give me your own numbers and the total changes. The counts come from the demo data.", "Ô viền đứt là ước lượng của tôi: bạn cho số thật thì tổng sẽ đổi theo. Số lượng thì đếm từ dữ liệu demo."],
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

const BIG = "text-[3.6rem] leading-none font-semibold tracking-tight tabular-nums tall:text-[5rem]";
const Num = ({ children }: { children: ReactNode }) => <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{children}</span>;
const Bar = ({ parts }: { parts: [size: number, color: string][] }) => ( // sizes in percent of the longest bar on the card
  <span aria-hidden className="flex h-5 gap-0.5 tall:h-7">{parts.map(([size, color]) => size > 0 && <span key={color} className={`min-w-1 rounded-[5px] ${color}`} style={{ width: `${size}%` }} />)}</span>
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
  const rows: { name: string; money: number; sum: ReactNode; why: ReactNode }[] = [
    { name: say("Failed deliveries", "Giao thất bại"), money: b.pay.failed, sum: <>{say(`${count(b.failed)} failures`, `${count(b.failed)} lượt`)} × <Est on={deal.cost === MINE.cost}>{usd(deal.cost)}</Est></>, why: say("Another trip, a call to the customer, a possible penalty", "Thêm một chuyến, gọi lại cho khách, có thể bị phạt") },
    { name: say("Managers checking files by hand", "Quản lý dò file bằng tay"), money: b.pay.checking, sum: <>{say(`${count(b.hours)} hours`, `${count(b.hours)} giờ`)} × <Est>{usd(HOUR)}</Est></>, why: <>{say(`${deal.hubs} hubs, 28 mornings, `, `${deal.hubs} hub, 28 buổi sáng, `)}<Est on={deal.minutes === MINE.minutes}>{say(`${deal.minutes} minutes`, `${deal.minutes} phút`)}</Est></> },
    { name: say("Replacing new shippers who quit", "Tuyển lại khi shipper mới nghỉ"), money: b.pay.quitting, sum: <>{say(`${count(b.quit)} people`, `${count(b.quit)} người`)} × <Est>{usd(SHIPPER)}</Est></>, why: say("Those who leave in their first 30 days", "Những người nghỉ trong 30 ngày đầu") },
  ];
  const most = Math.max(...rows.map((r) => r.money));
  return (
    <div className="flex grow flex-col gap-4">
      <div className="grid grow gap-4 lg:grid-cols-[1fr_2fr]">
        <section className={`${CARD} flex flex-col justify-center`}>
          <h3 className="font-semibold">{say("Lost every month", "Mỗi tháng đang mất")}</h3>
          <p className={`mt-2 text-stop ${BIG}`}>{usd(b.total)}</p>
          <p className="mt-3 text-soft">{say(`${a} a year, if nothing changes.`, `${a} một năm, nếu không thay đổi gì.`)}</p>
        </section>
        <section className={`${CARD} flex flex-col justify-evenly gap-4 py-4 tall:py-6 ${show(1, false)}`}>
          {rows.map((r, i) => (
            <div key={r.name} className={show(i + 1)}>
              <h3 className="mb-1.5 flex items-baseline justify-between gap-4 font-semibold tall:mb-2"><span>{r.name}</span><span className="text-xl tabular-nums tall:text-2xl">{usd(r.money)}</span></h3>
              <Bar parts={[[(100 * r.money) / most, "bg-stop"]]} />
              <p className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-6 text-[15px] tabular-nums tall:mt-2"><span>{r.sum}</span><span className="text-soft">{r.why}</span></p>
            </div>
          ))}
        </section>
      </div>
      <section className={`${CARD} flex flex-wrap items-center gap-x-9 gap-y-2 py-3 tall:py-4.5 ${show(4)}`}>
        <h3 className="font-semibold">{say("What no bill shows:", "Không hoá đơn nào ghi:")}</h3>
        {UNSEEN.map((u) => (
          <p key={u.icon} className="flex items-center gap-2.5 text-soft"><svg viewBox="0 0 24 24" aria-hidden className="size-5.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={u.icon} /></svg>{pick(lang, u.what)}</p>
        ))}
      </section>
    </div>
  );
}

// ---- 2. what the agent changes ---------------------------------------------------
function Changes({ lang, deal, b }: View) {
  const show = useShow();
  const say = (...two: Two) => pick(lang, two);
  const late = Math.round((100 * SEEN.late) / SEEN.failed), less = deal.minutes - b.quick;
  const half = deal.share === 50;
  const cards: { name: string; how: string; what: string; today: ReactNode; left: ReactNode; cut: number; sum: ReactNode; money: number; same: string }[] = [
    {
      name: say("Fewer failed deliveries", "Ít lượt giao thất bại hơn"),
      how: say("A hub without enough shippers runs out of time, and parcels fail. The agent warns you the day before, while you can still book more people.", "Hub thiếu shipper thì hết giờ mà chưa giao hết hàng. Agent báo trước một ngày, khi bạn còn kịp gọi thêm người."),
      what: say("Failures each month because time ran out", "Lượt thất bại mỗi tháng vì không kịp giờ"),
      today: count(b.late), left: <Est on={deal.share === MINE.share}>{count(b.left)}</Est>, cut: deal.share,
      sum: <>{say(`${count(b.late - b.left)} fewer`, `Bớt ${count(b.late - b.left)} lượt`)} × <Est on={deal.cost === MINE.cost}>{usd(deal.cost)}</Est></>, money: b.gain.late,
      same: say(`These are ${late} of every 100 failures. I count on stopping ${half ? "half" : `${deal.share}%`} of them.`, `Loại này chiếm ${late} trên 100 lượt thất bại. Tôi tính chặn được ${half ? "một nửa" : `${deal.share}%`}.`),
    },
    {
      name: say("Less time checking files", "Ít giờ dò file hơn"),
      how: say("Every morning a manager compares three files by hand. The agent compares them, and the manager reads the answer.", "Sáng nào quản lý cũng so ba file bằng tay. Agent so giúp, quản lý chỉ cần đọc câu trả lời."),
      what: say("Minutes at each hub, each morning", "Số phút ở mỗi hub, mỗi sáng"),
      today: <Est on={deal.minutes === MINE.minutes}>{deal.minutes}</Est>, left: <Est>{b.quick}</Est>, cut: (100 * less) / deal.minutes,
      sum: <>{say(`${less} minutes less × ${deal.hubs} hubs × ${DAYS} mornings × `, `Bớt ${less} phút × ${deal.hubs} hub × ${DAYS} sáng × `)}<Est>{say(`${usd(HOUR)} an hour`, `${usd(HOUR)} một giờ`)}</Est></>, money: b.gain.checking,
      same: say(`${b.quick} minutes to ask, read and decide. The manager still makes the call.`, `${b.quick} phút để hỏi, đọc và quyết định. Người quyết định vẫn là quản lý.`),
    },
  ];
  return (
    <div className="flex grow flex-col gap-4">
      <div className="grid grow gap-4 lg:grid-cols-2">
        {cards.map((c, i) => (
          <section key={c.name} className={`${CARD} flex flex-col py-4 tall:py-7 ${show(i * 2)}`}>
            <h3 className="flex items-center gap-3 text-xl font-semibold"><Num>{i + 1}</Num>{c.name}</h3>
            <Aside className="mt-2">{c.how}</Aside>
            <div className="my-auto py-3">
              <h4 className="mb-2.5 text-[15px] font-medium">{c.what}</h4>
              <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2.5 tabular-nums tall:gap-y-3.5">
                <dt>{say("Today", "Hiện nay")}</dt><dd aria-hidden><Bar parts={[[100, "bg-stop"]]} /></dd><dd className="text-right text-lg font-semibold">{c.today}</dd>
                <dt>{say("With the agent", "Có agent")}</dt><dd aria-hidden><Bar parts={[[100 - c.cut, "bg-stop"], [c.cut, "bg-code/25"]]} /></dd><dd className="text-right text-lg font-semibold">{c.left}</dd>
              </dl>
              <p className="mt-3 text-[15px] text-soft">{c.same}</p>
            </div>
            <p className={`flex items-center justify-between gap-4 border-t border-line pt-3 tabular-nums tall:pt-4 ${show(i * 2 + 1)}`}><span className="flex items-baseline gap-2.5"><span aria-hidden className="size-3.5 shrink-0 translate-y-0.5 rounded-[4px] bg-code/25" /><span>{c.sum}</span></span><strong className="text-2xl font-semibold text-code">{usd(c.money)}</strong></p>
          </section>
        ))}
      </div>
      <section className={`flex flex-wrap items-center justify-between gap-x-8 gap-y-2 rounded-2xl bg-code-wash px-7 py-3 tall:px-9 tall:py-5 ${show(4)}`}>
        <div>
          <h3 className="text-lg font-semibold">{say("Saved every month", "Tiết kiệm mỗi tháng")}</h3>
          <p className="text-[15px]">{say("Not counted: fewer new shippers quitting, and customers who come back.", "Chưa tính: ít shipper mới nghỉ hơn, và khách quay lại mua tiếp.")}</p>
        </div>
        <p className="flex items-baseline gap-3 tabular-nums"><span className="text-lg">{usd(b.gain.late)} + {usd(b.gain.checking)} =</span><strong className="text-[2.5rem] leading-none font-semibold tracking-tight text-code tall:text-[3.2rem]">{usd(b.save)}</strong></p>
      </section>
    </div>
  );
}

// ---- 3. what they get back --------------------------------------------------------
function Slider({ label, value, shown, onChange, ...range }: { label: string; value: number; shown: string; min: number; max: number; step: number; onChange: (x: number) => void }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3"><span className="text-[15px]">{label}</span><strong className="font-semibold tabular-nums">{shown}</strong></span>
      <input type="range" value={value} aria-valuetext={shown} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={(e) => e.currentTarget.blur()} {...range} className="block h-6 w-full accent-model tall:h-8" />
    </label>
  );
}
const room = (cost: number) => Math.min(LIMITS.cost[1], Math.max(2, 2 * cost));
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
    <div className="grid grow gap-4 lg:grid-cols-[1fr_2.1fr]">
      <section className={`${CARD} flex flex-col justify-between gap-3 py-3 tall:py-5`}>
        <dl className="space-y-3 tabular-nums tall:space-y-5">
          {facts.map(([name, money, sum, color], i) => <div key={name} className={show(i)}><dt className="font-semibold">{name}</dt><dd className={`text-[2rem] leading-tight font-semibold tracking-tight tall:text-[2.5rem] ${color}`}>{usd(money)}</dd><dd className="text-[15px] text-soft">{sum}</dd></div>)}
        </dl>
        <div className={`space-y-1.5 border-t border-line pt-3 tall:space-y-3 tall:pt-5 ${show(3)}`}>
          <h3 className="font-semibold">{say("Too hopeful? Put in your own numbers", "Lạc quan quá? Thử số của bạn")}</h3>
          <Slider label={say("Late failures the agent stops", "Lượt không kịp giờ agent chặn được")} value={deal.share} shown={`${deal.share}%`} min={10} max={100} step={10} onChange={(share) => onDeal({ ...deal, share })} />
          <Slider label={say("Cost of one failed delivery", "Chi phí một lần giao thất bại")} value={deal.cost} shown={`$${deal.cost.toFixed(2)}`} min={0} max={top} step={0.05} onChange={(cost) => onDeal({ ...deal, cost: Math.max(0.1, cost) })} />
          <Slider label={say("Price to build it", "Giá làm ra nó")} value={deal.price} shown={usd(deal.price)} min={20_000} max={60_000} step={5_000} onChange={(price) => onDeal({ ...deal, price })} />
        </div>
      </section>
      <section className={`${CARD} flex flex-col py-4 tall:py-6 ${show(2)}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
          <h3 className="font-semibold">{say("Saved so far, minus paid so far", "Đã tiết kiệm trừ đi đã trả")}</h3>
          <p className="flex flex-wrap gap-x-5 text-[15px]">{([["bg-stop", say("Still to earn back", "Chưa hoàn vốn")], ["bg-code", say("Money ahead", "Đã có lời")]] as const).map(([color, name]) => <span key={name} className="flex items-center gap-2"><span aria-hidden className={`size-3 rounded-[3px] ${color}`} />{name}</span>)}</p>
        </div>
        <Curve lang={lang} b={b} />
      </section>
    </div>
  );
}

/** Round steps for the money axis, so that `min` fits in one of them. */
const step = (min: number) => { for (let p = 1000; ; p *= 10) for (const n of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) if (n * p >= min) return n * p; };
const L = 58, TOP = 44;
/** Everything saved minus everything paid, over three years. Drawn at its real size, so it fills the card and the text never shrinks. */
function Curve({ lang, b: { money, paidBack, keep } }: { lang: Lang; b: View["b"] }) {
  const say = (...two: Two) => pick(lang, two);
  const box = useRef<HTMLDivElement>(null);
  const [[w, h], setSize] = useState([780, 350]);
  useLayoutEffect(() => {
    const fit = () => setSize([box.current!.clientWidth, box.current!.clientHeight]);
    const seen = new ResizeObserver(fit);
    fit();
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  const W = (w - L - 8) / 36, BOTTOM = h - 32, X = (m: number) => L + m * W;
  const size = step(Math.max(Math.max(...money) / 3.8, -Math.min(...money), 1000)); // one step below zero, four above
  const Y = (v: number) => BOTTOM - ((v + size) / (5 * size)) * (BOTTOM - TOP);
  const at = money.map((v, m) => `${X(m)} ${Y(v)}`);
  const cut = paidBack ? X(paidBack - 1) + (W * -money[paidBack - 1]) / (money[paidBack] - money[paidBack - 1]) : X(36); // where the line crosses zero
  const zero = Y(0), behind = [...at.slice(0, paidBack ?? 37), ...(paidBack ? [`${cut} ${zero}`] : [])].join("L"), ahead = paidBack && [`${cut} ${zero}`, ...at.slice(paidBack)].join("L");
  const above = paidBack && ((paidBack > 12 && paidBack < 17) || paidBack > 24 || cut + 150 > w); // below the line, a loss at the end of the year just before takes the space
  const months: [number, string][] = [[0, say("Signing", "Ký kết")], [12, say("1 year", "1 năm")], [24, say("2 years", "2 năm")], [36, say("3 years", "3 năm")]];
  return (
    <div ref={box} className="relative min-h-64 grow">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={say("Money ahead or behind, month by month, for three years", "Tiền lời hoặc lỗ theo từng tháng trong ba năm")} className="absolute inset-0 size-full tabular-nums" fontSize="13">
        <path d={`M${X(0)} ${zero}L${behind}L${cut} ${zero}Z`} fill="var(--color-stop)" fillOpacity="0.16" />
        {ahead && <path d={`M${ahead}L${X(36)} ${zero}Z`} fill="var(--color-code)" fillOpacity="0.14" />}
        {[-1, 0, 1, 2, 3, 4].map((n) => (
          <g key={n}><path d={`M${L} ${Y(n * size)}H${X(36)}`} stroke={n ? "var(--color-line)" : "var(--color-ink)"} strokeWidth={n ? 0.7 : 1.4} /><text x={L - 9} y={Y(n * size)} dy="4" textAnchor="end" fill="var(--color-soft)">{!n ? "$0" : Math.abs(n * size) < 1e6 ? `${usd((n * size) / 1000)}k` : brief(n * size)}</text></g>
        ))}
        {months.map(([m, name]) => <text key={m} x={X(m)} y={h - 6} textAnchor={m === 36 ? "end" : "middle"} fill="var(--color-soft)">{name}</text>)}
        <path d={`M${behind}`} fill="none" stroke="var(--color-stop)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {ahead && <path d={`M${ahead}`} fill="none" stroke="var(--color-code)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
        {paidBack && <><circle cx={cut} cy={zero} r="7" fill="#fff" stroke="var(--color-ink)" strokeWidth="3" /><text x={cut} y={zero} dy={paidBack > 33 ? -40 : above ? -16 : 26} dx={above ? 0 : 8} textAnchor={above ? "end" : "start"} fontSize="15" fontWeight="600" fill="var(--color-ink)">{say(`Paid back, month ${paidBack}`, `Hoàn vốn, tháng ${paidBack}`)}</text></>}
        {[12, 24, 36].map((m) => {
          const last = m === 36, under = money[m] < 0 && keep > 0 && !last; // the line climbs to a point below zero: only the space under it, to the right, is free
          const color = money[m] < 0 ? "var(--color-stop)" : "var(--color-code)";
          return <g key={m}><circle cx={X(m)} cy={Y(money[m])} r="5.5" fill={color} stroke="#fff" strokeWidth="2" /><text x={X(m) + (last ? 0 : under ? 8 : -10)} y={Y(money[m])} dy={under ? 22 : -13} textAnchor={under ? "start" : "end"} fontSize={(last ? 24 : 16) - (w < 480 ? 3 : 0)} fontWeight="600" fill={color}>{money[m] > 0 && "+"}{brief(money[m])}</text></g>;
        })}
      </svg>
    </div>
  );
}

// ---- 4. how to start ---------------------------------------------------------------
const Arrow = () => <svg viewBox="0 0 24 24" aria-hidden className="mx-auto size-6 shrink-0 text-soft max-lg:rotate-90" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h17M14 6l6 6-6 6" /></svg>;
function Start({ lang, deal, b }: View) {
  const show = useShow();
  const say = (...two: Two) => pick(lang, two);
  const good = b.keep > 0;
  const [wash, ink, then] = b.paidBack ? ["bg-code-wash", "text-code", say(`Every month you wait costs you ${usd(b.keep)}.`, `Mỗi tháng chờ thêm là mất ${usd(b.keep)}.`)]
    : good ? ["bg-tight-wash", "text-tight", say(`You keep ${usd(b.keep)} a month, but it takes over three years to pay back.`, `Mỗi tháng còn lại ${usd(b.keep)}, nhưng hơn ba năm mới hoàn vốn.`)]
    : ["bg-stop-wash", "text-stop", say("With these numbers it saves no more than it costs to run.", "Với các con số này, tiền tiết kiệm không nhiều hơn phí vận hành.")];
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
  const ways: [answer: string, color: string, card: string, title: string, text: string][] = [
    [say("Yes", "Có"), ink, `rounded-2xl px-7 tall:px-9 ${wash}`, good ? say("Go on to step 2", "Làm tiếp bước 2") : say("Not worth it yet", "Chưa đáng làm"), then],
    [say("No", "Không"), "text-soft", CARD, say("You stop there", "Bạn dừng ở đó"), say(`You have paid ${usd(PILOT)}, not ${usd(deal.price)}.`, `Bạn mới trả ${usd(PILOT)}, không phải ${usd(deal.price)}.`)],
  ];
  return (
    <div className="flex grow flex-col gap-2 tall:gap-3.5">
      <ol className="grid gap-2.5 lg:grid-cols-3 lg:gap-12">
        {steps.map((s, i) => (
          <li key={s.name} className={`${CARD} relative py-3 tall:py-5 ${show(i)}`}>
            <h3 className="flex items-center gap-3 text-lg font-semibold tall:text-xl"><Num>{i + 1}</Num>{s.name}</h3>
            <p className="mt-1 text-soft tall:mt-2">{s.when}</p>
            <p className="mt-1.5 text-[15px] font-medium tall:mt-2.5">{s.does}</p>
            <p className={`text-[2rem] leading-tight font-semibold tracking-tight tabular-nums tall:text-[2.75rem] ${s.color ?? ""}`}>{s.money}</p>
            <p className="tall:mt-1">{s.what}</p>
            {i < 2 && <span className="absolute inset-y-0 left-full grid w-12 items-center max-lg:hidden"><span className={show(i + 1, false)}><Arrow /></span></span>}
          </li>
        ))}
      </ol>
      <div className="grid grow gap-2.5 lg:grid-cols-[1.25fr_1fr] tall:gap-4">
        <section className={`${CARD} flex flex-col py-3 tall:py-4 ${show(3)}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <h3 className="text-lg font-semibold tall:text-xl">{say("After the pilot: did it meet these targets?", "Sau đợt chạy thử: có đạt các mục tiêu này không?")}</h3>
            <p className="text-soft">{say("Agreed on day one", "Chốt từ ngày đầu")}</p>
          </div>
          <ul className="flex grow flex-col justify-evenly gap-1 pt-1.5">
            {targets.map(([strong, rest]) => <li key={strong} className="flex gap-3"><svg viewBox="0 0 24 24" aria-hidden className="mt-0.5 size-5 shrink-0 text-code" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.500l5 5L20 6.500" /></svg><span><strong className="font-semibold">{strong}</strong> {rest}</span></li>)}
          </ul>
        </section>
        <div className="grid auto-rows-fr gap-2.5 tall:gap-4">
          {ways.map(([answer, color, card, title, text], i) => (
            <div key={answer} className={`grid items-center gap-2.5 lg:grid-cols-[4rem_1fr] ${show(4 + i)}`}>
              <span className={`grid justify-items-center font-semibold ${color}`}>{answer}<Arrow /></span>
              <section className={`flex h-full flex-col justify-center ${card} py-3 tall:py-4`}><h3 className={`text-lg font-semibold tall:text-xl ${color === "text-soft" ? "" : color}`}>{title}</h3><p>{text}</p></section>
            </div>
          ))}
        </div>
      </div>
      <section className={`flex flex-wrap items-center gap-x-8 gap-y-2 rounded-2xl bg-ink px-7 py-2.5 text-white tall:px-9 tall:py-3.5 tall:text-lg ${show(6)}`}>
        <h3 className="font-semibold">{say("What I need from you", "Tôi cần gì ở bạn")}</h3>
        {needs.map((x) => <p key={x} className="sm:border-l sm:border-white/30 sm:pl-8">{x}</p>)}
      </section>
    </div>
  );
}
