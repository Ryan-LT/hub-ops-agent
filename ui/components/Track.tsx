"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { beatWho, describe, type Lang } from "@/lib/copy";
import { type Beat, isBad } from "@/lib/run";
import { WHO } from "./App";

/** The journey so far, like the tracking page of a parcel. Pick a step to look inside it. */
export default function Track({ beats, focus, lang, onPick, label }: { beats: Beat[]; focus: number; lang: Lang; onPick: (i: number) => void; label: string }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = list.current?.children[focus] as HTMLElement | undefined;
    if (el) list.current!.scrollTo({ left: el.offsetLeft - list.current!.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [focus, beats.length]);
  return (
    <ol ref={list} aria-label={label} className="relative isolate flex min-w-0 grow overflow-x-auto [scrollbar-width:none]">
      {beats.map((b, i) => (
        <motion.li key={b.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="relative w-1/7 min-w-26 shrink-0">{/* one width however many steps, so a new one never moves the rest */}
          {i > 0 && <motion.span aria-hidden initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.5 }} className="absolute top-[13px] right-1/2 -z-10 h-0.5 w-full origin-left bg-line" />}
          <button type="button" onClick={() => onPick(i)} aria-current={i === focus ? "step" : undefined} className="flex w-full flex-col items-center gap-1.5 rounded-lg px-1 pt-2 pb-1 text-center">
            <span className={`relative size-3 rounded-full ring-4 ring-panel ${isBad(b) ? "bg-stop" : WHO[beatWho(b)]}`}>
              {b.running && <motion.span className={`absolute inset-0 rounded-full ${WHO[beatWho(b)]}`} animate={{ opacity: [0.5, 0], scale: [1, 2.6] }} transition={{ duration: 1.2, repeat: Infinity }} />}
            </span>
            {/* thickened, not set in bold: bold is wider */}
            <span className={`text-[13px] leading-tight whitespace-nowrap ${i === focus ? "[-webkit-text-stroke:0.45px]" : "text-soft"}`}>{describe(b, lang).short}</span>
          </button>
        </motion.li>
      ))}
    </ol>
  );
}
