"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { pick, type Two, ui } from "@/lib/copy";
import { GUIDE } from "@/lib/samples";
import { isDeck, move, START, STEPS, useKeys, useTalk } from "@/lib/talk";
import { CARD, placeOf } from "./Frame";
import Problem from "./Problem";
import Value from "./Value";

/** The presenter's window: the whole of the slide the room is on, with what comes next outlined. A click in either window moves both. */
export default function Notes() {
  const [talk, change] = useTalk(true);
  const { mode, lang, guess, deal } = talk;
  const t = ui(lang), say = (...two: Two) => pick(lang, two);
  const deck = isDeck(mode) ? mode : null;
  const go = (by: 1 | -1) => change((now) => move(now, by));
  useKeys(!!deck, go);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const onDeal = (to: typeof deal) => change(() => ({ deal: to }));
  const { at, steps } = talk.decks[deck ?? "problem"];
  const button = "rounded-lg bg-white/15 px-3 py-1 font-medium hover:bg-white/25 disabled:opacity-35";
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col lg:h-dvh">
        <header className="flex flex-wrap items-center gap-x-5 gap-y-2 bg-ink px-5 py-2 text-[13px] text-white">
          <h1 className="text-[15px] font-semibold">{say("Notes, only for you", "Trang nhắc, chỉ bạn xem")}</h1>
          {deck && <p className="tabular-nums">{say(`Card ${steps[at] + 1} of ${STEPS[deck][at]}`, `Thẻ ${steps[at] + 1}/${STEPS[deck][at]}`)}</p>}
          {deck && <p className="flex items-center gap-2"><span aria-hidden className="h-3.5 w-5 rounded-[4px] outline-2 -outline-offset-2 outline-[#5aa9ff]" />{say("comes next", "sắp hiện")}<span aria-hidden className="ml-3 h-3.5 w-5 rounded-[4px] bg-white/25" />{say("later", "chưa hiện")}</p>}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={() => change((now) => ({ ...START, lang: now.lang }))} className={button}>{say("Start again", "Làm lại từ đầu")}</button>
            <button type="button" disabled={!deck || (mode === "problem" && !at && !steps[at])} onClick={() => go(-1)} className={button}>{say("Back", "Lùi")}</button>
            <button type="button" disabled={!deck} onClick={() => go(1)} className={button}>{say("Next", "Tiếp")}</button>
          </div>
        </header>
        {mode === "problem" && <Problem lang={lang} place={placeOf(mode, talk, change, true)} guess={guess} onGuess={(i) => change(() => ({ guess: i }))} deal={deal} onDeal={onDeal} />}
        {mode === "value" && <Value lang={lang} place={placeOf(mode, talk, change, true)} deal={deal} onDeal={onDeal} />}
        {!deck && (
          <main className="mx-auto w-full max-w-3xl px-6 py-10">
            <h2 className="text-[2.1rem] leading-tight font-semibold">{t(mode)}</h2>
            <p className="mt-2 text-[17px] text-soft">{say("The room is on this page. Click in that window.", "Phòng họp đang xem trang này. Bấm ở cửa sổ đó.")}</p>
            {mode === "overview" && (
              <ol className={`${CARD} mt-6 list-decimal space-y-3 pl-12 text-[17px] marker:text-soft`}>
                {[GUIDE[0].next[lang], say("Draft the request for 7 shippers", "Soạn yêu cầu xin 7 shipper"), say("Approve", "Duyệt"), GUIDE[1].next[lang], GUIDE[2].next[lang], t("worth")].map((x) => <li key={x} className="pl-2 font-semibold">{x}</li>)}
              </ol>
            )}
          </main>
        )}
      </div>
    </MotionConfig>
  );
}
