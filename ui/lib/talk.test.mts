// The talk, click by click: every card comes once, and the way back is the way there.
import assert from "node:assert/strict";
import test from "node:test";
import { ASKS, COSTS, CYCLE, NEEDS, PARTS, STOPS } from "./problem.ts";
import { type Deck, isDeck, move, START, STEPS, type Talk } from "./talk.ts";

test("there is a click for every card", () => {
  assert.equal(STEPS.problem.length, PARTS.length);
  assert.deepEqual(STEPS.problem, [STOPS.length + 1, COSTS.length + 1, CYCLE.length + 1, 3, NEEDS.length, ASKS.length + 1]);
});

test("a deck is walked to its end, on to the next page, and back", () => {
  const after = { problem: "overview", value: "how" } as const, before = { problem: "problem", value: "overview" } as const;
  for (const mode of Object.keys(STEPS) as Deck[]) {
    const seen: Talk[] = [{ ...START, mode }];
    while (seen.at(-1)!.mode === mode) seen.push(move(seen.at(-1)!, 1));
    assert.equal(seen.length - 1, STEPS[mode].reduce((a, b) => a + b));
    assert.equal(seen.at(-1)!.mode, after[mode]);
    let talk = { ...seen.at(-1)!, mode } as Talk; // coming back, the last slide is still full
    for (const was of seen.slice(0, -1).reverse()) {
      const { at } = was.decks[mode];
      assert.deepEqual([talk.decks[mode].at, talk.decks[mode].steps[at]], [at, was.decks[mode].steps[at]]);
      talk = move(talk, -1);
    }
    assert.equal(talk.mode, before[mode]);
    assert.deepEqual(talk.decks, START.decks);
  }
  assert.ok(!isDeck("overview") && move({ ...START, mode: "overview" }, 1).mode === "overview");
});
