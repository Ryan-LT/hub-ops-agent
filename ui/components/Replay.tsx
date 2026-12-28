"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { ThreeCanvas } from "@remotion/three";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { actor, beatWho, describe, type Lang, ui, why } from "@/lib/copy";
import { ARRIVES } from "@/lib/route";
import { type Beat, HOP, isBad, type Run, tour, written } from "@/lib/run";
import Floor, { CAMERA, GL, HUE, Signs } from "./Floor";
import StepBody from "./StepBody";

const FPS = 60;
const SIZE = { width: 1920, height: 1080 };

/** Seconds each step stays on screen: the parcel's trip, then time to read. */
const length = (b: Beat): number =>
  b.kind === "playbook" ? tour(b.visits) + 6 : b.kind === "tool" || b.kind === "check" ? 6 : b.kind === "question" ? 4 : b.kind === "answer" && !b.blocked ? ARRIVES + 4 : 5; // the bike rides back first

/** The step as it looked `t` seconds after it began. */
function at(b: Beat, t: number): Beat {
  if (b.kind === "playbook") return { ...b, running: t < tour(b.visits) + 0.3 };
  if (b.kind === "tool") return { ...b, running: t < HOP + 0.2 };
  if (b.kind === "find" || b.kind === "section") return t < 1.6 ? { ...b, running: true, pick: undefined } : b;
  if (b.kind === "think" || b.kind === "rewrite") {
    if (t < 1.4) return { ...b, running: true, text: "", step: undefined };
    const text = b.step?.tool_calls ? "" : written(b);
    const shown = Math.floor((t - 1.4) * Math.max(110, text.length / 2)); // long drafts write faster
    return shown < text.length ? { ...b, running: true, text: text.slice(0, shown), step: undefined } : b;
  }
  return b;
}

function Journey({ run, lang, starts }: { run: Run; lang: Lang; starts: number[] }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = Math.max(0, starts.findLastIndex((s) => frame >= s));
  const t = (frame - starts[i]) / fps;
  const clock = useRef(0);
  const signs = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  clock.current = t; // the floor reads the time of the frame being drawn
  const elapsed = useCallback(() => clock.current, []);
  const beat = at(run.beats[i], t);
  const text = describe(beat, lang);
  const hue = isBad(beat) ? HUE.stop : HUE[beatWho(beat)];
  const beats = useMemo(() => run.beats.map((b, n) => (n === i ? beat : b)), [run.beats, i, beat]);
  return (
    <AbsoluteFill className="bg-floor font-sans text-ink">
      <div className="absolute inset-x-0 top-0 h-[600px]">
        <div className={`transition-opacity duration-300 ${drawn ? "" : "opacity-0"}`}>
          <ThreeCanvas width={SIZE.width} height={600} gl={GL} dpr={1.5} shadows="percentage" camera={CAMERA}>
            <Floor beats={beats} focus={i} elapsed={elapsed} lang={lang} signs={signs} onReady={() => setDrawn(true)} />
          </ThreeCanvas>
          <Signs layer={signs} beat={beat} lang={lang} size={27} />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 grid h-[480px] grid-cols-[780px_1fr] gap-16 bg-panel px-20 py-12">
        <div>
          <p className="flex items-center gap-4 text-[26px] font-semibold" style={{ color: hue }}><span className="size-5 rounded-full" style={{ background: hue }} />{actor(run, i, lang)}</p>
          {/* room for two lines, so the text below never moves */}
          <h2 className="mt-3 min-h-[2.16em] text-[56px] leading-[1.08] font-semibold text-balance">{text.title}</h2>
          <p className="mt-4 text-[28px] leading-snug">{text.what}</p>
          <p className="mt-4 text-[23px] leading-snug text-soft">{why(beat.kind, lang)}</p>
        </div>
        {/* a long result fades out at the bottom instead of being cut through a line */}
        <div className="@container h-[270px] overflow-hidden mask-b-from-[246px] mask-b-to-[270px]" style={{ zoom: 1.45 }}><StepBody key={i} beat={beat} run={run} lang={lang} brief /></div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-2 gap-1" aria-hidden>
        {starts.map((s, n) => <span key={s} className="h-full" style={{ flex: length(run.beats[n]), background: n <= i ? HUE[beatWho(run.beats[n])] : "#d9d9de" }} />)}
      </div>
    </AbsoluteFill>
  );
}

/** The same run, slower and explained: a Remotion composition the viewer can pause, scrub and step through. */
export default function Replay({ run, lang, onClose }: { run: Run; lang: Lang; onClose: () => void }) {
  const t = ui(lang);
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<PlayerRef>(null);
  const [now, setNow] = useState(0);
  const { starts, total } = useMemo(() => {
    let at = 0;
    const begin = run.beats.map((b) => {
      const s = at;
      at += Math.round(length(b) * FPS);
      return s;
    });
    return { starts: begin, total: at };
  }, [run.beats]);
  const [open, setOpen] = useState(false);
  useEffect(() => { // the window first, the player after it is on screen: the player starts the sound system, which takes a moment
    dialog.current?.showModal();
    let next = requestAnimationFrame(() => { next = requestAnimationFrame(() => setOpen(true)); });
    return () => cancelAnimationFrame(next);
  }, []);
  useEffect(() => {
    const p = player.current;
    const follow = (e: { detail: { frame: number } }) => setNow(Math.max(0, starts.findLastIndex((s) => e.detail.frame >= s)));
    p?.addEventListener("frameupdate", follow);
    return () => p?.removeEventListener("frameupdate", follow);
  }, [starts, open]);
  const props = useMemo(() => ({ run, lang, starts }), [run, lang, starts]);
  return (
    <dialog ref={dialog} onClose={onClose} aria-label={t("replay")} className="m-auto w-[min(96vw,calc((100dvh-9rem)*16/9))] max-w-none overflow-visible rounded-2xl bg-panel p-4 text-ink backdrop:bg-ink/70">
      <div className="mb-2 flex items-center justify-between gap-6 px-1">
        <h2 className="truncate text-[15px] font-semibold tracking-normal">{run.question}</h2>
        <button type="button" onClick={() => dialog.current?.close()} className="rounded-full bg-ink/[0.07] px-4 py-1.5 text-[13px] font-medium hover:bg-ink/10">{t("close")}</button>
      </div>
      <div className="aspect-video overflow-hidden rounded-xl bg-floor">
        {open && <Player ref={player} component={Journey} inputProps={props} durationInFrames={total} fps={FPS} compositionWidth={SIZE.width} compositionHeight={SIZE.height}
          controls autoPlay clickToPlay showPlaybackRateControl acknowledgeRemotionLicense style={{ width: "100%" }} />}
      </div>
      <ol className="mt-2 flex gap-1.5 overflow-x-auto text-[13px]">
        {run.beats.map((b, i) => (
          <li key={b.id} className="flex-1"><button type="button" onClick={() => { player.current?.seekTo(starts[i]); player.current?.play(); }} aria-current={i === now ? "step" : undefined}
            className={`w-full rounded-full px-3 py-1.5 whitespace-nowrap ${i === now ? "bg-ink text-white" : "bg-wash hover:bg-line"}`}>{describe(b, lang).short}</button></li>
        ))}
      </ol>
    </dialog>
  );
}
