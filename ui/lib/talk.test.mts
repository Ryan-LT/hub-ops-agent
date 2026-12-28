// The talk, click by click: every card comes once, and the way back is the way there.
import assert from "node:assert/strict";
import test from "node:test";
import { ASKS, COSTS, CYCLE, NEEDS, PARTS, STOPS } from "./problem.ts";
import { spoken } from "./say.ts";
import { type Deck, isDeck, move, open, START, STEPS, type Talk } from "./talk.ts";
import { MINE } from "./value.ts";

test("there is a click for every card", () => {
  assert.equal(STEPS.problem.length, PARTS.length);
  assert.deepEqual(STEPS.problem, [STOPS.at(-1)!.click + 2, COSTS.length + 1, CYCLE.length + 1, 3, NEEDS.length, ASKS.length + 1]);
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
      assert.deepEqual(talk.decks[mode], was.decks[mode]);
      talk = move(talk, -1);
    }
    assert.equal(talk.mode, before[mode]);
    assert.deepEqual(talk.decks, START.decks);
  }
  assert.ok(!isDeck("overview") && move({ ...START, mode: "overview" }, 1).mode === "overview");
});

test("a slide starts empty every time the talk moves on to it", () => {
  for (const mode of Object.keys(STEPS) as Deck[]) {
    let talk = open(START, mode);
    while (talk.mode === mode) talk = move(talk, 1); // a rehearsal, to the end
    talk = open({ ...talk, guess: 1 }, mode); // and then the real one, from the menu
    assert.deepEqual([talk.decks, talk.guess], [START.decks, 1]); // what the room said stays
    while (talk.mode === mode) {
      const on = move(talk, 1);
      if (on.mode === mode && on.decks[mode].at !== talk.decks[mode].at) assert.equal(on.decks[mode].step, 0);
      talk = on;
    }
  }
});

test("the notes have a line to say for every click", () => {
  const lines = spoken(MINE);
  for (const deck of Object.keys(STEPS) as Deck[]) assert.deepEqual(lines[deck].map((slide) => slide.length), STEPS[deck]);
});
