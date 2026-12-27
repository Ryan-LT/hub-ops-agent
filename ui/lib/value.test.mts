// The money page: its counts are the demo data's own, and its sums add up whatever the room types in.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CYCLE } from "./problem.ts";
import { business, type Deal, MINE, QUICK, SEEN, THU_DUC, usd } from "./value.ts";

test("the counts are what the cleaned data says", () => {
  const db = JSON.parse(execFileSync("python3", ["-c", `
import json, tempfile, pathlib
from hubops import clean
with tempfile.TemporaryDirectory() as d:
    path = pathlib.Path(d) / "t.db"
    clean.build(path)
    db = clean.connect(path)
    one = lambda sql: db.execute(sql).fetchone()[0]
    kept = "SELECT COUNT(*) FROM scans WHERE duplicate_of IS NULL AND status IN ('DELIVERED','FAILED')"
    late = kept + " AND reason_code = 'out_of_time'"
    last = " AND scan_date BETWEEN '2026-12-14' AND '2026-12-20'"
    td = " AND hub_id = 'HUB-TD'"
    month = " AND scan_date BETWEEN '2026-11-23' AND '2026-12-20'"
    print(json.dumps(dict(
        failed=one(kept + month + " AND status = 'FAILED'"), late=one(late + month),
        hubs=one("SELECT COUNT(*) FROM hubs"),
        quit=one("SELECT COUNT(*) FROM shippers WHERE start_date BETWEEN '2026-10-01' AND '2026-10-31' AND julianday(end_date) - julianday(start_date) <= 30"),
        tdWork=one(kept + last + td),
        tdDays=one("SELECT COUNT(*) FROM (SELECT DISTINCT shipper_id, scan_date FROM scans WHERE duplicate_of IS NULL" + last + td + ")"))))
`], { cwd: "..", encoding: "utf8" }).trim().split("\n").pop()!);
  const { tdWork, tdDays, ...seen } = db;
  assert.deepEqual(seen, SEEN);
  // tab 1: "16 a day", "last week’s parcels needed 18", "44 each"
  const [short, loaded] = CYCLE;
  assert.ok(short.figure[0].startsWith(`${Math.round(tdDays / 7)} `) && loaded.figure[0].startsWith(`${Math.round(tdWork / tdDays)} `));
  for (const words of short.what) assert.match(words, new RegExp(`\\b${Math.ceil(tdWork / 7 / THU_DUC.each)}$`));
});

test("the handbook still sets the limit and the hour the request is written for", () => {
  const book = readFileSync("../data/docs/hub_ops_handbook.md", "utf8");
  assert.match(book, /short by more than 2 shippers for tomorrow must request part-time shippers from the city pool by 15:00/);
});

test("my own numbers give the figures in the talk", () => {
  const b = business(MINE);
  assert.deepEqual([b.total, b.save, b.keep, b.paidBack], [106_200, 9_300, 7_800, 8]);
  assert.deepEqual([12, 24, 36].map((m) => b.money[m]), [38_700, 132_300, 225_900]);
  assert.deepEqual([usd(-1500), usd(1.5), usd(38_700)], ["−$1,500", "$1.50", "$38,700"]);
});

test("every column adds up, and no deal breaks the page", () => {
  const deals: Deal[] = [];
  for (const hubs of [4, 7, 40, 999]) for (const minutes of [5, 15, 60, 240]) for (const cost of [0.1, 1, 20]) for (const share of [10, 50, 100]) for (const price of [20_000, 60_000]) deals.push({ hubs, minutes, cost, share, price });
  for (const d of deals) {
    const b = business(d);
    assert.equal(b.total, b.pay.failed + b.pay.checking + b.pay.quitting);
    assert.equal(b.save, b.gain.late + b.gain.checking);
    assert.ok(b.quick <= QUICK && b.quick <= d.minutes && b.gain.checking >= 0);
    assert.equal(b.money.length, 37);
    assert.ok(b.money.every(Number.isFinite));
    if (b.paidBack) assert.ok(b.money[b.paidBack] >= 0 && b.money[b.paidBack - 1] < 0);
    else assert.ok(b.money.slice(1).every((x) => x < 0));
  }
});
