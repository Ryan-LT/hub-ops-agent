import type { Deck } from "./talk.ts";
import { business, type Deal, PILOT, usd } from "./value.ts";

/** What the presenter says with each click, slide by slide. Only the notes window shows it. The amounts follow the sliders. */
export function spoken(deal: Deal): Record<Deck, string[][]> {
  const b = business(deal), about = (x: number) => usd(Number(x.toPrecision(3)));
  return {
    problem: [
      [
        "Let me start with the company. Someone buys something online.",
        "The parcel goes to a hub, a small warehouse for one part of the city. There are about forty hubs in Ho Chi Minh City. From there a shipper, a rider on a motorbike, takes about forty parcels a day…",
        "…to the customers’ doors.",
        "Every day each hub manager has one question: do I have enough shippers for tomorrow? The company and the data are invented, but the problem is real: I have seen it up close through family who work in this field.",
      ],
      ["Here are a hundred deliveries. Last week twelve failed.", "Each one means another trip,", "sometimes a penalty,", "and more work tomorrow."],
      ["At the worst hub, Thu Duc, it goes round in a circle. Too few shippers,", "so each one carries too many parcels.", "They run out of time, so more deliveries fail.", "The job is hard, so new people quit.", "And then there are even fewer shippers."],
      [
        "You are the manager. This is tomorrow’s shift sheet, exactly as people typed it. Twenty-two lines.",
        "Tomorrow there are eight hundred and eighty-five parcels, so you need twenty-three shippers.",
        "Is this hub ready? What do you say? (Wait for an answer, then press it.) Keep that answer in mind. We will ask the agent the same question.",
      ],
      ["So the business is not asking for AI. It needs four things. Warn me while I can still fix it.", "Tell me why, and what to do first.", "Never give me a made-up number.", "And do not change our systems or send our data away."],
      ["Before I show you anything: is this your morning too? How many hubs do you run? I count with forty.", "How long does a manager check files each morning? I count an hour.", "And what does one failed delivery cost you? I take one dollar.", "If this is not your problem, tell me now."],
    ],
    value: [
      [
        `What does this problem cost? About ${about(b.total)} every month.`,
        `${Math.round((100 * b.pay.failed) / b.total)}% of it is failed deliveries. The count comes from the data. The price in the dashed box is mine: please correct me.`,
        "Then the time managers spend on files,", "and replacing new people who quit.", "And two things no bill shows.",
      ],
      [
        `The agent saves you money in ${b.gain.checking ? "two places" : "one place"}. First, failed deliveries. A hub without enough shippers runs out of time, like Thu Duc. The agent warns you the day before, so you can still book more people. I count on stopping ${deal.share === 50 ? "half" : `${deal.share}%`} of these.`,
        `That is ${usd(b.gain.late)} a month.`,
        `Second, time. Checking the files takes a manager ${deal.minutes} minutes every morning. With the agent, ${b.quick}.`,
        `That is ${usd(b.gain.checking)} a month.`,
        `Together, ${usd(b.save)}. It does not fix everything. Some customers will never pick up the phone.`,
      ],
      [
        `You pay ${usd(deal.price)}, once.`,
        b.keep > 0 ? `After that you keep ${usd(b.keep)} every month.` : "With these numbers it saves no more than it costs to run.",
        `Red is money you have not earned back yet. Green is money ahead. ${b.paidBack ? `It pays for itself in month ${b.paidBack}. After three years you are about ${about(b.money[36])} ahead.` : "With these numbers it is not paid back in three years."}`,
        "If you think I am too hopeful, pull this down.",
      ],
      [
        `So start small. First a pilot: three hubs, six weeks, ${usd(PILOT)}.`,
        `Then the roll-out, ${usd(deal.price - PILOT)}.`,
        b.keep > 0 ? `After that you keep ${usd(b.keep)} every month.` : "After that, with these numbers, it does not pay yet.",
        "We agree the targets on day one.", "If the pilot meets them, we go on.",
        `If it does not, you stop there, and you have paid ${usd(PILOT)}, not ${usd(deal.price)}.`,
        "I need three things from you: three hubs, one manager at each, and your real cost of a failed delivery. Which three hubs would you pick?",
      ],
    ],
  };
}

/** The same for the live demo, one line for each button, in the order of the list in Notes. */
export const DEMO = [
  "Same question, same files. Blue is the AI, green is ordinary code. The AI decides what to look up. Code does the counting. The files say seven short. Five people work only half a day, and three lines cannot be counted: one name is there twice, one is not on the staff list, one has no shift.",
  "And it does not stop at the answer. The request is ready, filled in by code from the same numbers. The agent cannot send it. You read it, change it, and approve it.",
  "This demo stops here: nothing is sent.",
  "Now, why did Thu Duc get worse last week? It follows a checklist, the way an experienced manager would, and it ends with what to do first.",
  "This one goes wrong, and I kept it in on purpose. The AI added up four numbers and got it wrong. Code could not find that number in the data, so it stopped the answer. No answer is better than a wrong one. And the fourth one: all of this ran on the files you already have, on this laptop. Nothing was changed, and nothing was sent out.",
  "So what is this worth to you?",
];
