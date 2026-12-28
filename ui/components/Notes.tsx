"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { pick, type Two, ui } from "@/lib/copy";
import { GUIDE, sampleOf } from "@/lib/samples";
import { DEMO, spoken } from "@/lib/say";
import { isDeck, move, START, STEPS, toneOf, useKeys, useTalk } from "@/lib/talk";
import { placeOf } from "./Frame";
import Problem from "./Problem";
import Value from "./Value";

/** The presenter's window: the whole of the slide the room is on, with what comes next outlined, and under it what to say. A click in either window moves both. */
export default function Notes() {
  const [talk, change] = useTalk(true);
  const { mode, lang, guess, deal } = talk;
  const t = ui(lang), say = (...two: Two) => pick(lang, two);
  const deck = isDeck(mode) ? mode : null;
  const go = (by: 1 | -1) => change((now) => move(now, by));
  useKeys(!!deck, go);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const onDeal = (to: typeof deal) => change(() => ({ deal: to }));
  const { at, step } = talk.decks[deck ?? "problem"];
  const lines = spoken(deal)[deck ?? "problem"], line = lines[at][step], next = lines[at][step + 1] ?? lines[at + 1]?.[0];
  const ask = (i: number) => sampleOf(GUIDE[i].id).q[lang];
  const button = "rounded-lg bg-white/15 px-3 py-1 font-medium hover:bg-white/25 disabled:opacity-35";
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col lg:h-dvh">
        <header className="flex flex-wrap items-center gap-x-5 gap-y-2 bg-ink px-5 py-2 text-[13px] text-white">
          <h1 className="text-[15px] font-semibold">{say("Notes, only for you", "Trang nhắc, chỉ bạn xem")}</h1>
          {deck && <p className="tabular-nums">{say(`Card ${step + 1} of ${STEPS[deck][at]}`, `Thẻ ${step + 1}/${STEPS[deck][at]}`)}</p>}
          {deck && <p className="flex items-center gap-2"><span aria-hidden className="h-3.5 w-5 rounded-[4px] outline-2 -outline-offset-2 outline-[#5aa9ff]" />{say("comes next", "sắp hiện")}<span aria-hidden className="ml-3 h-3.5 w-5 rounded-[4px] bg-white/25" />{say("later", "chưa hiện")}</p>}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={() => change((now) => ({ ...START, lang: now.lang }))} className={button}>{say("Start again", "Làm lại từ đầu")}</button>
            <button type="button" disabled={!deck || (mode === "problem" && !at && !step)} onClick={() => go(-1)} className={button}>{say("Back", "Lùi")}</button>
            <button type="button" disabled={!deck} onClick={() => go(1)} className={button}>{say("Next", "Tiếp")}</button>
          </div>
        </header>
        {deck && (
          <main data-tone={toneOf(talk)} className="flex min-h-0 flex-1 flex-col bg-floor text-ink">
            {deck === "problem" ? <Problem lang={lang} place={placeOf(deck, talk, change, true)} guess={guess} onGuess={(i) => change(() => ({ guess: i }))} />
              : <Value lang={lang} place={placeOf(deck, talk, change, true)} deal={deal} onDeal={onDeal} />}
          </main>
        )}
        {deck && (
          <section aria-label={say("What to say", "Lời nói")} className="h-48 shrink-0 overflow-y-auto border-t border-line bg-panel px-6 py-4">{/* one height, so the slide above never changes size */}
            <p aria-live="polite" className="max-w-[80ch] text-[21px] leading-snug font-semibold text-balance">{line}</p>
            <p className="mt-2.5 max-w-[95ch] text-[16px] leading-snug text-soft">{next && <><span className="font-semibold">{say("Next:", "Kế tiếp:")}</span> {next}</>}</p>
          </section>
        )}
        {!deck && (
          <main className="mx-auto w-full max-w-5xl overflow-y-auto px-6 py-8">
            <h2 className="text-[2rem] leading-tight font-bold">{t(mode)}</h2>
            <p className="mt-2 text-[17px] text-soft">{say("The room is on this page. Click in that window.", "Phòng họp đang xem trang này. Bấm ở cửa sổ đó.")}</p>
            {mode === "overview" && (
              <ol className="mt-5 divide-y divide-line border-y border-line">
                {[ask(0), say("Draft the request for 7 shippers", "Soạn yêu cầu xin 7 shipper"), say("Approve", "Duyệt"), ask(1), ask(2), `3. ${t("value")}`].map((x, i) => (
                  <li key={x} className="grid gap-x-8 gap-y-1 py-3.5 md:grid-cols-[17rem_1fr]"><p className="text-[16px] font-bold">{i + 1}. {x}</p><p className="text-[17px] leading-snug">{DEMO[i]}</p></li>
                ))}
              </ol>
            )}
          </main>
        )}
      </div>
    </MotionConfig>
  );
}
