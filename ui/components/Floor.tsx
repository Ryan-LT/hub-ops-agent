"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { memo, type ReactNode, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { type Lang, type Place, placeName, ui } from "@/lib/copy";
import { pictures, readouts, stamps } from "@/lib/readout";
import { ARRIVES, AT, DOCKS, HOME, pose, type Pose, ride } from "@/lib/route";
import { type Beat, isBad, whoActs } from "@/lib/run";
import Effects from "./Effects";
import { Belts, Choice, Courier, Dock, Gate, glide, Ground, HUE, leaving, Manager, Mind, Parcel, picking, Post, type Shared, Shelf, Spares, Trail, Vault } from "./Stations";
import Plinth from "./World";

export { HUE };

/** How far the viewer has turned the scene away from where the camera would be by itself, and moved it on the screen, in pixels. */
export interface View { yaw: number; pitch: number; zoom: number; x: number; y: number }

export type Cover = [top: number, bottom: number, left: number]; // pixels of the view that something else lies over; on the left only a corner, so the scene moves aside as far as there is room
export type Box = [x: number, y: number, width: number, height: number]; // x and y are its centre

interface FloorProps {
  beats: Beat[];
  focus: number; // which beat to show
  elapsed: () => number; // seconds since that beat began
  lang: Lang;
  signs: RefObject<HTMLDivElement | null>; // the layer of names over the canvas, see Signs
  calm?: boolean; // the camera shows the whole floor and stays there
  cover?: () => Cover;
  over?: () => Box[]; // what lies over the view inside that: no name goes under it
  view?: RefObject<View>;
  selected?: Place | null; // the station to go and look at
  onStation?: (p: Place) => void;
  plain?: boolean; // no shade and glow
  onReady?: () => void; // everything is built and can be shown
}

/** The sorting floor: the question is a parcel, each part of the harness is a station it has to pass. */
export default function Floor({ beats, focus, elapsed, lang, signs, calm, cover, over, view, selected, onStation, plain, onReady }: FloorProps) {
  const now = useRef<Pose | null>(null);
  useFrame(() => {
    now.current = pose(beats, focus, elapsed());
  }, -1);
  const beat = beats[focus];
  const hue = beat ? (isBad(beat) ? HUE.stop : HUE[whoActs(beat.kind)]) : HUE.model;
  const live = useRef(beat);
  live.current = beat;
  const shared = useMemo(() => ({ now, live, elapsed }), [elapsed]);
  const pick = useRef(onStation);
  pick.current = onStation;
  const found = useMemo(() => { // what earlier steps looked up stays on the machines; this step's shows once the parcel has been there
    const before = beats.slice(0, focus);
    return {
      before: Object.assign({}, ...before.map((b) => readouts(b, lang))) as ReturnType<typeof readouts>, here: beat ? readouts(beat, lang) : {},
      drawn: Object.assign({}, ...before.map(pictures), beat ? pictures(beat) : {}) as ReturnType<typeof pictures>,
    };
  }, [beats, focus, beat, lang]);
  const clicks = !!onStation;
  const stop = useCallback((place: Place, station: ReactNode) => ( // a click on the thing itself does what a click on its name does
    <group key={place} onClick={clicks ? (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 5) pick.current?.(place); } : undefined}>{station}</group>
  ), [clicks]);
  const stations = useMemo(() => [ // made once: a new step only moves them
    <Studio key="studio" />,
    <Plinth key="plinth" />,
    <Belts key="belts" />,
    <Spares key="spares" />,
    <Choice key="choice" {...shared} />,
    stop("in", <Manager {...shared} />),
    stop("book", <Shelf {...shared} />),
    stop("model", <Mind {...shared} />),
    stop("data", <Vault {...shared} />),
    stop("post", <Post {...shared} />),
    stop("gate", <Gate {...shared} />),
    stop("out", <Courier {...shared} />),
    <Parcel key="parcel" {...shared} />,
  ], [stop, shared]);
  const all = [
    ...stations,
    <Ground key="ground" now={now} hue={hue} lang={lang} />,
    <Trail key="trail" now={now} hue={hue} />,
    ...DOCKS.map((d) => stop(d, <Dock name={d} {...shared} before={found.before[d]} here={found.here[d]} picture={found.drawn[d]} />)),
  ];
  const [built, setBuilt] = useState(1); // one more with each picture, so the page never stands still while all of it is made
  const whole = built >= all.length;
  useEffect(() => {
    if (whole) return;
    const next = requestAnimationFrame(() => setBuilt(built + 1));
    return () => cancelAnimationFrame(next);
  }, [built, whole]);

  return (
    <>
      <Camera {...shared} calm={calm} cover={cover} view={view} selected={selected} />
      {all.slice(0, built)}
      {whole && <PlaceSigns layer={signs} hue={hue} cover={cover} over={over} {...shared} />}
      <Effects plain={plain} whole={whole} onReady={onReady} />
    </>
  );
}

/** Light as in a photo studio: soft boxes that show as highlights on everything glossy, and one lamp that casts the shadows. */
const Studio = memo(function Studio() {
  const backdrop = useMemo(() => { // part of the picture, not the page behind it: edges against nothing get a bright line
    const shades = ["#e3ebf5", "#f8fafd"].flatMap((c) => [...new THREE.Color(c).multiplyScalar(1.25).toArray(), 1]); // from the bottom up
    const t = new THREE.DataTexture(Uint16Array.from(shades, (v) => THREE.DataUtils.toHalfFloat(v)), 1, 2, THREE.RGBAFormat, THREE.HalfFloatType); // finer than 8 bits, or the shades show as stripes
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }, []);
  return (
    <>
      <primitive attach="background" object={backdrop} />
      <Environment resolution={256} environmentIntensity={0.8}>
        <color attach="background" args={["#c9ced8"]} />
        <Lightformer form="rect" intensity={3.2} position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={[16, 7, 1]} />
        <Lightformer form="rect" intensity={2.4} position={[-9, 4, 6]} rotation-y={-Math.PI / 3.2} scale={[8, 5, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#dbe9ff" position={[10, 3, 3]} rotation-y={Math.PI / 2} scale={[7, 5, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[0, 2, -10]} scale={[20, 3, 1]} />
      </Environment>
      <directionalLight position={[-8, 15, 9]} intensity={1.9} color="#fff8ee" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={2.5}>
        <orthographicCamera attach="shadow-camera" args={[-17, 17, 13, -13, 1, 45]} />
      </directionalLight>
    </>
  );
});

type Shot = [x: number, y: number, z: number, width: number, height: number, yaw: number, pitch: number]; // what to look at, how much of the floor to show there, and from which side
const ALL: Shot = [0.9, 0.2, -0.9, 26, 11.5, -0.26, 0.56];
const WHOLE: Shot = [0.6, 0.5, -0.9, 25.5, 11, 0, 0.62];
const HALL: Shot = [0, 1.1, -2.4, 19, 7.8, 0, 0.6]; // the machines, while the parcel goes round them
const CHOICE: Shot = [-3.2, 1.9, 1.2, 13, 6.6, -0.22, 0.36]; // the AI and the playbooks, while it picks one
const SHOTS: Partial<Record<Place, Shot>> = {
  in: [-5.6, 1.1, 2.4, 12, 7, -0.24, 0.44],
  book: [-6.2, 1.4, 1, 11, 6, -0.3, 0.42],
  model: [0.1, 2, 1.7, 10.5, 6, -0.2, 0.3],
  post: [2, 1.6, 1.7, 11, 6, 0.24, 0.36],
  gate: [5.2, 2.1, 1.7, 11.5, 6.6, 0.32, 0.36],
  out: [9, 1.3, 2, 11, 6.4, 0.4, 0.4],
  data: [0, 1.8, -6.6, 12, 6.4, 0.2, 0.52],
};

/** Goes to the station in use, and follows the bike home with the answer. The viewer can turn, tilt, move and zoom all the while: that is added to where the camera would be. */
function Camera({ now, live, elapsed, calm, cover, view, selected }: Shared & Pick<FloorProps, "calm" | "cover" | "view" | "selected">) {
  const at = useRef<Shot>([0.9, 0.2, -1.2, 34, 17, -0.7, 0.62]); // starts further away and comes closer
  const own = useRef<View>({ yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 });
  const covered = useRef<Cover | null>(null);
  const size = useThree((s) => s.size);
  useFrame(({ camera, clock }, delta) => {
    const cam = camera as THREE.PerspectiveCamera;
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const t = elapsed(), p = now.current, beat = live.current;
    const goal = cover?.() ?? [0, 0, 0];
    const [top, bottom, left] = covered.current = (covered.current ?? goal).map((v, i) => glide(v, goal[i], 7, delta)) as Cover;

    let shot = ALL;
    if (calm) shot = WHOLE;
    else if (selected) shot = SHOTS[selected] ?? [AT[selected][0], 1.7, -4, 9, 5.6, -0.2, 0.42];
    else if (beat && p) {
      shot = beat.kind === "tool" || beat.kind === "playbook" ? HALL : beat.kind === "find" ? CHOICE : (SHOTS[p.stop] ?? WHOLE);
      if (leaving(beat) && t > 1.3) { const { x, z } = ride(t).bike; shot = t > ARRIVES ? [HOME[0] + 3.3, 1, HOME[1] - 0.5, 12, 6.2, 0.16, 0.42] : [x, 1, z - 0.6, 12, 6.6, 0.1, 0.46]; }
    }
    at.current = at.current.map((v, i) => (calm ? shot[i] : glide(v, shot[i], 2.4, delta))) as Shot;
    const mine = view?.current;
    if (mine) for (const k of Object.keys(mine) as (keyof View)[]) own.current[k] = glide(own.current[k], mine[k], 12, delta);

    const [x, y, z, width, height] = at.current;
    const time = clock.elapsedTime;
    const drift = calm ? 0 : beat ? Math.sin(time * 0.22) * 0.035 : Math.sin(time * 0.13) * 0.16;
    const yaw = at.current[5] + drift + own.current.yaw;
    const pitch = THREE.MathUtils.clamp(at.current[6] + own.current.pitch, 0.06, 1.5);
    const fits = Math.max(width / 2 / (half * (size.width / size.height)), height / 2 / (half * Math.max(0.2, 1 - (top + bottom) / size.height))), d = own.current.zoom * fits; // all of it fits, whatever the shape of the view
    if (cover) { // centred in the part that can be seen
      const spare = size.width - (width * size.height) / (2 * half * fits), aside = Math.min(left / 2, Math.max(0, spare / 2 - 24)) / own.current.zoom;
      cam.setViewOffset(size.width, size.height, -own.current.x - aside, (bottom - top) / 2 - own.current.y, size.width, size.height);
    }
    cam.position.set(x + d * Math.sin(yaw) * Math.cos(pitch), y + d * Math.sin(pitch), z + d * Math.cos(yaw) * Math.cos(pitch));
    cam.lookAt(x, y, z);
  });
  return null;
}

const SIGNS: [Place | "pick", number, number, number][] = [
  ["in", HOME[0], 1.95, HOME[1]],
  ["book", -6.9, 0.3, 0.95],
  ["model", 0, 4.85, 2],
  ["pick", -4.3, 3.75, 1.45], // on the line from the AI to the playbooks
  ["post", 2.5, 0.1, 3.3],
  ["gate", 5, 2.42, 2.35],
  ["out", 10.95, 2.35, 2],
  ["data", 0, 3.8, -7.1],
  ...DOCKS.map((d): [Place, number, number, number] => [d, AT[d][0], 3.75, -4.4]),
];
const PILL = "rounded-full px-[0.75em] py-[0.2em] leading-snug whitespace-nowrap shadow-[0_1px_3px_rgba(0,0,0,0.12)]";

/** The names, as ordinary buttons over the canvas, and the figures the number check reads. PlaceSigns moves both to their stations. */
export function Signs({ layer, beat, lang, selected, onStation, size = 13 }: { layer: FloorProps["signs"]; beat?: Beat; lang: Lang; selected?: Place | null; onStation?: (p: Place) => void; size?: number }) {
  return (
    <div ref={layer} className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]" style={{ fontSize: `${size}px` }}>
      {SIGNS.map(([p]) => p === "pick" ? (
        <span key={p} style={{ fontSize: `clamp(10.5px, calc(3.1cqh * var(--shown, 1)), ${size}px)` }} className={`${PILL} absolute top-0 left-0 bg-panel/90 font-medium text-model transition-[color,background-color,opacity] duration-300 will-change-transform data-lit:bg-(--hue) data-lit:text-white data-off:opacity-0 max-sm:not-data-lit:hidden`}>{ui(lang)("picks")}</span>
      ) : (
        <button key={p} type="button" disabled={!onStation} onClick={() => onStation?.(p)} aria-pressed={selected === p}
          style={{ fontSize: `clamp(10.5px, calc(3.1cqh * var(--shown, 1)), ${size}px)` }} // smaller on a short screen, so the names do not cover each other
          className={`${PILL} pointer-events-auto absolute top-0 left-0 bg-panel/90 font-medium text-ink will-change-transform transition-[color,background-color,opacity] duration-300 enabled:hover:bg-panel disabled:cursor-default aria-pressed:ring-2 aria-pressed:ring-ink data-lit:bg-(--hue) data-lit:z-10 data-lit:text-white data-off:pointer-events-none data-off:opacity-0 max-sm:not-data-lit:hidden`}>
          {placeName(p, lang)}
        </button>
      ))}
      <div aria-hidden className="absolute top-0 left-0 flex w-[19em] flex-wrap gap-[0.4em]">{/* the same figures, stamped in the text, are in the panel below */}
        {stamps(beat).map(({ text, ok }) => <span key={text} data-ok={ok} className={`${PILL} bg-panel font-semibold text-ink tabular-nums opacity-0 data-stamped:text-white data-stamped:data-[ok=false]:bg-stop data-stamped:data-[ok=true]:bg-[#1fa84a]`}>{text}</span>)}
      </div>
    </div>
  );
}

/** Moves each name to its station, lights the one the parcel is heading for (and the data while it is being read), and lifts the draft's figures out of the parcel to be stamped. */
function PlaceSigns({ layer, now, hue, live, elapsed, cover, over }: Shared & Pick<FloorProps, "cover" | "over"> & { layer: FloorProps["signs"]; hue: string }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const root = layer.current, beat = live.current;
    if (!root) return;
    root.style.setProperty("--hue", hue);
    const [top, bottom] = cover?.() ?? [0, 0];
    root.style.setProperty("--shown", String(1 - (top + bottom) / size.height)); // the part of the view not covered
    const at = now.current?.at;
    const t = elapsed();
    const reading = !!at && at !== "read_handbook" && (DOCKS as readonly string[]).includes(at);
    const project = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height]; };
    const signs = SIGNS.map(([place, x, y, z], i) => {
      const el = root.children[i] as HTMLElement;
      return { place, x, y, z, el, main: now.current?.stop === place, lit: now.current?.stop === place || (place === "data" && reading) || (place === "pick" && picking(beat)), width: el.offsetWidth, height: el.offsetHeight };
    }).sort((a, b) => Number(b.main) - Number(a.main));
    const taken: Box[] = over?.() ?? [];
    const box = root.lastElementChild as HTMLElement;
    const [fx, fy] = project(5, 1.2, 2), to = project(6.35, 3.75, 2);
    const tx = Math.max(8, Math.min(to[0], size.width - box.offsetWidth - 8)), ty = Math.max(to[1], top + box.offsetHeight + size.height * 0.03); // all of it in view
    if (box.children.length) taken.push([tx + box.offsetWidth / 2, ty - box.offsetHeight / 2, box.offsetWidth, box.offsetHeight]);
    signs.forEach(({ place, x, y, z, el, main, lit, width, height }) => {
      el.toggleAttribute("data-lit", lit);
      const bike = place === "out" && leaving(beat) ? ride(t).bike : null; // the answer's name travels with it
      const [along, py] = project(bike?.x ?? x, y, bike?.z ?? z);
      const highest = top + height * 0.7, sy = main ? Math.max(highest, py) : py;
      const under = main && over?.().find(([ox, oy, ow, oh]) => ox < size.width / 2 && Math.abs(ox - along) < (ow + width) / 2 && Math.abs(oy - sy) < (oh + height) / 2);
      const px = under ? under[0] + (under[2] + width) / 2 : along; // the one in use is always shown, beside the words and not on them
      const room = el.hasAttribute("data-off") ? 5 : 1; // a hidden name needs more room to come back, so it does not flicker
      const off = v.z > 1 || (!main && (sy < highest + (room > 2 ? 6 : 0) || (bottom > 0 && sy > size.height - bottom - height * 0.7 - (room > 2 ? 6 : 0)) || taken.some(([ox, oy, ow, oh]) => Math.abs(ox - px) < (ow + width) / 2 + room && Math.abs(oy - sy) < (oh + height) / 2 + room)));
      el.toggleAttribute("data-off", off); // its station is out of view, or another name is there already
      if (!off) taken.push([px, sy, width, height]);
      el.style.transform = `translate(${px}px, ${sy}px) translate(-50%, -50%)`;
    });
    if (!box.children.length) return;
    box.style.transform = `translate(${tx}px, ${ty - box.offsetHeight}px)`;
    ([...box.children] as HTMLElement[]).forEach((el, i) => {
      const u = THREE.MathUtils.smoothstep(t, 0.25 + i * 0.09, 0.8 + i * 0.09);
      el.style.opacity = String(u);
      el.style.transform = `translate(${(fx - tx - el.offsetLeft) * (1 - u)}px, ${(fy - ty + box.offsetHeight - el.offsetTop) * (1 - u)}px) scale(${0.5 + 0.5 * u})`;
      el.toggleAttribute("data-stamped", t > 1 + i * 0.1);
    });
  });
  return null;
}

export const CAMERA = { fov: 28, near: 1, far: 300, position: [-3, 15, 20] as [number, number, number] };

export const GL = { toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05, antialias: false }; // Effects smooths the edges
