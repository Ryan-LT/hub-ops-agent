"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, events, useThree } from "@react-three/fiber";
import { type ComponentProps, type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ui } from "@/lib/copy";
import Floor, { CAMERA, GL, Signs, type View } from "./Floor";

type Props = Omit<ComponentProps<typeof Floor> & ComponentProps<typeof Signs>, "signs" | "layer" | "beat" | "view" | "plain" | "onReady"> & { paused?: boolean; bare?: boolean; onBare?: () => void };

/** Only clicks count here. Without this, each move of the pointer is held against every triangle of the floor. */
const clicks: typeof events = (store) => { const all = events(store); return { ...all, handlers: { ...all.handlers!, onPointerMove: () => {} } }; };

const within = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The floor as a thing to pick up: drag to turn and tilt it, drag with the right button (or Shift, or the first button of the view) to move it, scroll or pinch to come closer. The camera keeps following the steps. */
export default function Stage({ paused, bare, onBare, ...props }: Props) {
  const t = ui(props.lang);
  const signs = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const view = useRef<View>({ yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 });
  const [moves, setMoves] = useState(false); // a plain drag moves the scene instead of turning it
  const [moved, setMoved] = useState(false); // away from the usual view
  const [known, setKnown] = useState(false); // the viewer has found out that it turns
  const [plain, setPlain] = useState(false);
  const [drawn, setDrawn] = useState(false); // everything is made as soon as possible, also while nobody looks
  const [dots, setDots] = useState(1); // for each point of the screen
  const touched = () => { setMoved(true); setKnown(true); };
  const turn = (yaw: number, pitch: number) => {
    const v = view.current;
    v.yaw += yaw;
    v.pitch = within(v.pitch + pitch, -0.55, 1);
    touched();
  };
  const push = (dx: number, dy: number) => {
    const v = view.current, { clientWidth, clientHeight } = area.current!;
    v.x = within(v.x + dx, (-0.6 * clientWidth) / v.zoom, (0.6 * clientWidth) / v.zoom); // never out of reach
    v.y = within(v.y + dy, (-0.6 * clientHeight) / v.zoom, (0.6 * clientHeight) / v.zoom);
    touched();
  };
  /** Comes closer to the point under the pointer, or to the middle. */
  const zoomBy = (by: number, at?: { clientX: number; clientY: number }) => {
    const v = view.current, before = v.zoom, box = area.current!.getBoundingClientRect(), [top, bottom] = props.cover?.() ?? [0, 0];
    v.zoom = within(before * by, 0.35, 2.2);
    const x = at ? at.clientX - box.left - box.width / 2 : 0, y = at ? at.clientY - box.top - (box.height + top - bottom) / 2 : 0;
    push((x - v.x) * (1 - before / v.zoom), (y - v.y) * (1 - before / v.zoom));
  };
  const reset = () => {
    const round = Math.PI * 2;
    view.current = { yaw: Math.round(view.current.yaw / round) * round, pitch: 0, zoom: 1, x: 0, y: 0 }; // the short way, not all the turns back
    setMoved(false);
    if (props.selected) props.onStation?.(props.selected); // a second pick lets go of it
  };

  const beat = props.beats[props.focus]?.id;
  useEffect(() => { view.current.x = view.current.y = 0; }, [beat, props.selected]); // the camera goes to the next station: that belongs in the middle

  const fingers = useRef(new Map<number, [x: number, y: number]>());
  const drag = (e: PointerEvent) => {
    if (e.button === 1 || (e.target as Element).closest("button")) return;
    const pushes = moves || e.button === 2 || e.shiftKey;
    const down = fingers.current;
    down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size > 1) return;
    let last = [0, 0, 0]; // speed and time of the last move, for the flick at the end
    const pinch = () => { const [a, b] = [...down.values()]; return { width: Math.hypot(a[0] - b[0], a[1] - b[1]), clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }; };
    const go = (m: globalThis.PointerEvent) => {
      const from = down.get(m.pointerId);
      if (!from) return;
      const before = down.size > 1 ? pinch() : null;
      down.set(m.pointerId, [m.clientX, m.clientY]);
      if (before) {
        const after = pinch();
        push(after.clientX - before.clientX, after.clientY - before.clientY);
        return zoomBy(before.width / Math.max(1, after.width), after);
      }
      const [dx, dy] = [m.clientX - from[0], m.clientY - from[1]];
      if (pushes) return push(dx, dy);
      last = [dx, dy, m.timeStamp];
      if (dx || dy) turn(-dx * 0.006, dy * 0.005);
    };
    const end = (m: globalThis.PointerEvent) => {
      down.delete(m.pointerId);
      if (down.size) return;
      removeEventListener("pointermove", go);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      if (m.timeStamp - last[2] < 40 && Math.abs(last[0]) > 3 && !props.calm) turn(-within(last[0], -30, 30) * 0.03, 0); // it turns on for a moment
    };
    addEventListener("pointermove", go);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  };
  useEffect(() => { // React's own wheel events cannot stop the page from scrolling or zooming
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && document.documentElement.scrollHeight > innerHeight + 1) return; // on a small screen the wheel scrolls the page
      e.preventDefault();
      zoomBy(Math.exp(within(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.0025)), e);
    };
    const el = area.current!;
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }); // every time, as `zoomBy` needs to know what covers the view now
  const keys = (e: KeyboardEvent) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    if (moves) push(way[0] * 60, way[1] * 60);
    else turn(way[0] * -0.25, way[1] * -0.15);
  };

  return (
    <div ref={area} onPointerDown={drag} onContextMenu={(e) => e.preventDefault()} className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing lg:touch-none">
      <Canvas gl={GL} events={clicks} shadows="percentage" dpr={dots} frameloop={paused && drawn ? "never" : "always"} camera={CAMERA} className={`!absolute inset-0 transition-opacity duration-300 ${drawn ? "" : "opacity-0"}`}>
        <PerformanceMonitor bounds={() => [40, 1000]} onDecline={() => setPlain(true)} />{/* once and for good: going back and forth is a hitch each time */}
        <Dots most={plain ? 1.4e6 : 2.4e6} set={setDots} />
        <Floor {...props} signs={signs} view={view} plain={plain} onReady={() => setDrawn(true)} />
      </Canvas>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[calc(var(--head)+3.5rem)] bg-linear-to-b from-floor from-[calc(var(--head)*0.8)] to-floor/0 xl:hidden" />{/* the scene fades out under the words */}
      <Signs layer={signs} beat={props.beats[props.focus]} lang={props.lang} selected={props.selected} onStation={props.onStation} />
      <div role="group" aria-label={t("view")} onKeyDown={keys} className="absolute right-4 flex flex-col gap-1.5" style={{ top: `calc(${props.cover ? "var(--head, 0px)" : "0px"} + 0.75rem)` }}>
        <ViewButton label={t(bare ? "sceneAndSteps" : "sceneOnly")} disabled={!onBare} onClick={() => onBare?.()} path={bare ? "M6.5 2.5v4h-4M9.500 13.500v-4h4M6.500 6.500l-4-4M9.500 9.500l4 4" : "M9.500 2.500h4v4M6.500 13.500h-4v-4M13.500 2.500l-4 4M2.500 13.500l4-4"} />
        <ViewButton label={t("dragMoves")} pressed={moves} onClick={() => setMoves(!moves)} path="M8 2v12M2 8h12M6.300 3.700 8 2l1.700 1.700M6.300 12.300 8 14l1.700-1.700M3.700 6.300 2 8l1.700 1.700M12.300 6.300 14 8l-1.700 1.700" />
        <ViewButton label={t("zoomIn")} onClick={() => zoomBy(0.8)} path="M8 3.500v9M3.500 8h9" />
        <ViewButton label={t("zoomOut")} onClick={() => zoomBy(1.25)} path="M3.500 8h9" />
        <ViewButton label={t("resetView")} onClick={reset} disabled={!moved && !props.selected} path="M3 8a5 5 0 1 0 1.600-3.650M3 2.500v3h3" />
      </div>
      <p aria-hidden className={`pointer-events-none absolute top-[calc(var(--head,0px)+0.75rem)] left-4 rounded-full bg-panel/85 px-3 py-1 text-[13px] text-soft transition-opacity duration-500 max-lg:hidden xl:top-auto xl:bottom-4 ${known || props.beats.length ? "opacity-0" : ""}`}>{t("dragHint")}</p>
    </div>
  );
}

/** How finely to draw: `most` is the number of dots the graphics card can do in time, so a large screen gets fewer for each of its points. */
function Dots({ most, set }: { most: number; set: (dots: number) => void }) {
  const { width, height } = useThree((s) => s.size);
  useLayoutEffect(() => { if (width && height) set(Math.min(devicePixelRatio, 2, Math.sqrt(most / (width * height)))); }, [most, width, height, set]);
  return null;
}

function ViewButton({ label, path, pressed, ...button }: { label: string; path: string; pressed?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} {...button} className="grid size-8 place-items-center rounded-full bg-panel/90 shadow-[0_1px_3px_rgba(0,0,0,0.18)] enabled:hover:bg-panel disabled:text-soft disabled:opacity-50 aria-pressed:bg-ink aria-pressed:text-white">
      <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
    </button>
  );
}
