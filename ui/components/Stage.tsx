"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, events, useThree } from "@react-three/fiber";
import { type ComponentProps, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import Floor, { CAMERA, GL, Signs, type View } from "./Floor";

type Props = Omit<ComponentProps<typeof Floor> & ComponentProps<typeof Signs>, "signs" | "layer" | "beat" | "view" | "plain" | "onReady"> & { paused?: boolean };

/** Only clicks count here. Without this, each move of the pointer is held against every triangle of the floor. */
const clicks: typeof events = (store) => { const all = events(store); return { ...all, handlers: { ...all.handlers!, onPointerMove: () => {} } }; };

const within = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The floor as a thing to pick up: drag to turn and tilt it, drag with the right button (or Shift) to move it, scroll or pinch to come closer, double-click for the usual view. No buttons for it: the scene stays clean. The camera keeps following the steps. */
export default function Stage({ paused, ...props }: Props) {
  const signs = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const view = useRef<View>({ yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 });
  const [plain, setPlain] = useState(false);
  const [drawn, setDrawn] = useState(false); // everything is made as soon as possible, also while nobody looks
  const [dots, setDots] = useState(1); // for each point of the screen
  const turn = (yaw: number, pitch: number) => {
    const v = view.current;
    v.yaw += yaw;
    v.pitch = within(v.pitch + pitch, -0.55, 1);
  };
  const push = (dx: number, dy: number) => {
    const v = view.current, { clientWidth, clientHeight } = area.current!;
    v.x = within(v.x + dx, (-0.6 * clientWidth) / v.zoom, (0.6 * clientWidth) / v.zoom); // never out of reach
    v.y = within(v.y + dy, (-0.6 * clientHeight) / v.zoom, (0.6 * clientHeight) / v.zoom);
  };
  /** Comes closer to the point under the pointer. */
  const zoomBy = (by: number, at: { clientX: number; clientY: number }) => {
    const v = view.current, before = v.zoom, box = area.current!.getBoundingClientRect(), [top, bottom] = props.cover?.() ?? [0, 0];
    v.zoom = within(before * by, 0.35, 2.2);
    const x = at.clientX - box.left - box.width / 2, y = at.clientY - box.top - (box.height + top - bottom) / 2;
    push((x - v.x) * (1 - before / v.zoom), (y - v.y) * (1 - before / v.zoom));
  };
  const reset = () => {
    const round = Math.PI * 2;
    view.current = { yaw: Math.round(view.current.yaw / round) * round, pitch: 0, zoom: 1, x: 0, y: 0 }; // the short way, not all the turns back
  };

  const beat = props.beats[props.focus]?.id;
  useEffect(() => { view.current.x = view.current.y = 0; }, [beat, props.selected]); // the camera goes to the next station: that belongs in the middle

  const fingers = useRef(new Map<number, [x: number, y: number]>());
  const drag = (e: PointerEvent) => {
    if (e.button === 1 || (e.target as Element).closest("button")) return;
    const pushes = e.button === 2 || e.shiftKey;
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

  return (
    <div ref={area} onPointerDown={drag} onDoubleClick={reset} onContextMenu={(e) => e.preventDefault()} className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing lg:touch-none">
      <Canvas gl={GL} events={clicks} shadows="percentage" dpr={dots} frameloop={paused && drawn ? "never" : "always"} camera={CAMERA} className={`!absolute inset-0 transition-opacity duration-300 ${drawn ? "" : "opacity-0"}`}>
        <PerformanceMonitor bounds={() => [40, 1000]} onDecline={() => setPlain(true)} />{/* once and for good: going back and forth is a hitch each time */}
        <Dots most={plain ? 1.4e6 : 2.4e6} set={setDots} />
        <Floor {...props} signs={signs} view={view} plain={plain} onReady={() => setDrawn(true)} />
      </Canvas>
      <Signs layer={signs} beat={props.beats[props.focus]} lang={props.lang} selected={props.selected} onStation={props.onStation} />
    </div>
  );
}

/** How finely to draw: `most` is the number of dots the graphics card can do in time, so a large screen gets fewer for each of its points. */
function Dots({ most, set }: { most: number; set: (dots: number) => void }) {
  const { width, height } = useThree((s) => s.size);
  useLayoutEffect(() => { if (width && height) set(Math.min(devicePixelRatio, 2, Math.sqrt(most / (width * height)))); }, [most, width, height, set]);
  return null;
}
