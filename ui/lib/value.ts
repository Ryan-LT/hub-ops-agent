/** The money behind the third tab. The counts are the demo data's own, four weeks at four hubs; value.test.mts checks them against the database. */
export const SEEN = { hubs: 4, failed: 9_559, late: 1_016, quit: 5 };
/** Thu Duc tomorrow. */
export const THU_DUC = { parcels: 885, each: 40, needed: 23, working: 16.5 };

/** What the room can change: the first three at the end of tab 1, the last three with the sliders. */
export interface Deal { hubs: number; minutes: number; cost: number; share: number; price: number }
export const MINE: Deal = { hubs: 40, minutes: 60, cost: 1, share: 50, price: 30_000 };
export const LIMITS = { hubs: [SEEN.hubs, 999], minutes: [5, 240], cost: [0.1, 20] } as const;

/** My other estimates. A month is the four weeks that were counted. */
export const HOUR = 5, SHIPPER = 100, QUICK = 15, RUN = 1_500, PILOT = 10_000, DAYS = 28;

const near = (x: number) => (x < 1000 ? Math.round(x / 10) * 10 : Math.round(x / 100) * 100); // the rows are rounded first and then added up, so every column on the page adds up
export const usd = (x: number) => `${x < 0 ? "−" : ""}$${Math.abs(x).toLocaleString("en", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 })}`;

export function business({ hubs, minutes, cost, share, price }: Deal) {
  const scale = hubs / SEEN.hubs, quick = Math.min(QUICK, minutes);
  const failed = SEEN.failed * scale, late = SEEN.late * scale, quit = SEEN.quit * scale;
  const hours = (each: number) => (hubs * DAYS * each) / 60;
  const pay = { failed: near(failed * cost), checking: near(hours(minutes) * HOUR), quitting: near(quit * SHIPPER) };
  const gain = { late: near((late * share * cost) / 100), checking: near(hours(minutes - quick) * HOUR) };
  const save = gain.late + gain.checking, keep = save - RUN;
  // The pilot is paid in month 1 and counts as saving nothing, the rest is paid in month 3, and the two months of roll-out save half.
  const money = [0]; // everything saved minus everything paid, at the end of each month
  for (let m = 1; m <= 36; m++) {
    const now = m < 3 ? 0 : m < 5 ? save / 2 : save;
    money.push(money[m - 1] + now - (m < 3 ? 0 : RUN) - (m === 1 ? PILOT : m === 3 ? price - PILOT : 0));
  }
  const paid = money.findIndex((x, m) => m > 0 && x >= 0);
  return {
    failed, late, quit, hours: hours(minutes), quick, pay, total: pay.failed + pay.checking + pay.quitting,
    left: late * (1 - share / 100), gain, save, keep, money, paidBack: paid > 0 ? paid : null,
  };
}
