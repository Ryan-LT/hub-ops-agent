"use client";

import { Billboard, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { memo, type ReactNode, type RefObject, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Lang } from "@/lib/copy";
import type { Picture, Readout } from "@/lib/readout";
import { ARRIVES, AT, DOCKS, HOME, type Pose, ride } from "@/lib/route";
import { type Beat, whoActs } from "@/lib/run";
import { person, RIDER, rider, TOY } from "./World";

export const HUE = { you: "#10203a", model: "#1463d8", code: "#11764a", stop: "#c9242d", kraft: "#c8955a" };
const PASS = "#30d158";
const GLOW: Record<string, string> = { [HUE.you]: "#aeb4c2", [HUE.model]: "#1f93ff", [HUE.code]: "#1fbf56", [HUE.stop]: "#ff3347" }; // the same colours as light, on a dark belt
const BELT = 0.42; // height of the belt's surface

type DockName = (typeof DOCKS)[number];
type V3 = [x: number, y: number, z: number];
/** Everything that changes is read while drawing, never passed down: a new step or word leaves what stands on the floor as it is. */
export interface Shared { now: RefObject<Pose | null>; live: RefObject<Beat | undefined>; elapsed: () => number }

/** Moves a value towards its goal at the same speed on every screen, and in the replay, where a frame has no length. */
export const glide = (from: number, to: number, speed: number, delta: number) => THREE.MathUtils.damp(from, to, speed, THREE.MathUtils.clamp(delta, 1 / 120, 1 / 20));
const smooth = THREE.MathUtils.smoothstep;
const reading = (now: Pose | null): DockName | null => ((DOCKS as readonly string[]).includes(now?.at ?? "") ? (now!.at as DockName) : null);
/** The answer passed the number check and may leave. */
export const leaving = (beat: Beat | undefined) => beat?.kind === "answer" && !beat.blocked;
/** What the number check says; it takes a moment. */
export const verdict = (beat: Beat | undefined, t: number): boolean | null =>
  beat?.kind === "check" ? (t > 1.5 ? beat.check!.ok : null) : beat?.kind === "answer" ? !beat.blocked : null;

// ---- materials: one of each, shared by everything on the floor -----------------
const M = {
  white: new THREE.MeshPhysicalMaterial({ color: "#f3f4f7", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  metal: new THREE.MeshStandardMaterial({ color: "#c3c7cf", metalness: 0.95, roughness: 0.28 }),
  dark: new THREE.MeshPhysicalMaterial({ color: "#202227", roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  belt: new THREE.MeshStandardMaterial({ color: "#39445a", roughness: 0.75 }),
  roller: new THREE.MeshStandardMaterial({ color: "#56627a", roughness: 0.5, metalness: 0.4 }),
  kraft: new THREE.MeshStandardMaterial({ color: "#d39c5b", roughness: 0.8 }),
  green: new THREE.MeshPhysicalMaterial({ color: "#1c9a45", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 }),
  red: new THREE.MeshPhysicalMaterial({ color: "#e0182d", roughness: 0.35, clearcoat: 0.7 }),
  paper: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }),
  tyre: new THREE.MeshStandardMaterial({ color: "#1b1c1f", roughness: 0.85 }),
  ghost: new THREE.MeshPhysicalMaterial({ color: "#1c9a45", roughness: 0.3, transparent: true, opacity: 0.22 }),
  glass: new THREE.MeshPhysicalMaterial({ color: "#dcebf7", roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.2, depthWrite: false }),
};

function Block({ size, at = [0, 0, 0], m, radius = 0.06, shadow = true, ...rest }: { size: V3; at?: V3; m: THREE.Material; radius?: number; shadow?: boolean; rotation?: V3 }) {
  return <RoundedBox args={size} radius={Math.min(radius, Math.min(...size) / 2.01)} smoothness={4} position={at} material={m} castShadow={shadow} receiveShadow {...rest} />;
}

/** A drawing on a canvas, for the few places where the 3D floor needs words or signs. Drawn again when `key` changes. */
export function useDrawing(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void, key: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d")!);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` says everything the drawing depends on
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
export const FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, sans-serif";

// ---- light that moves: belts in use, data on its way ----------------------------
const FLOW_VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
/** Shaders here write colours as they look on screen; the picture is put together in linear light. A part above 1 glows. */
const seen = (fragment: string) => fragment.replace(/}\s*$/, " gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.), vec3(2.2)); }");
const flow = (fragment: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: FLOW_VERTEX, fragmentShader: seen(fragment), uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide });
/** A line through the air, with light running along it while it is in use. */
const wire = (idle: V3, lit: V3) => flow(`
  varying vec2 vUv; uniform float time, on; uniform vec3 idle, lit;
  void main() {
    float p = fract(vUv.x * 5. - time * 1.6);
    float pulse = smoothstep(.0, .5, p) * smoothstep(1., .85, p);
    gl_FragColor = vec4(mix(idle, lit, on), mix(.4, .25 + .75 * pulse, on));
  }`, { time: { value: 0 }, on: { value: 0 }, idle: { value: idle }, lit: { value: lit } });
const lamp = (color: string, power = 1) => new THREE.Color(color).multiplyScalar(power);

/** Lights the belts the parcel is using, with arrows in the direction it goes, in the colour of whoever is acting. */
export function Trail({ now, hue }: { now: Shared["now"]; hue: string }) {
  const parts = useRef<(THREE.Mesh | null)[]>([]);
  const materials = useMemo(() => [0, 1, 2].map(() => flow(`
    varying vec2 vUv; uniform vec3 hue; uniform float time, len;
    void main() {
      float v = abs(vUv.y - .5) * 2.;
      float c = fract(vUv.x * len * 1.35 - time * 1.5 + v * .5);
      float arrow = smoothstep(.0, .06, c) * smoothstep(.46, .4, c) * step(v, .74);
      float edge = smoothstep(.84, .9, v);
      gl_FragColor = vec4(mix(hue, vec3(1.), arrow * .3) * (1. + .35 * max(arrow, edge)), max(.34, max(arrow, edge)));
    }`, { hue: { value: new THREE.Color() }, time: { value: 0 }, len: { value: 1 } })), []);
  useFrame(({ clock }) => {
    const path = now.current?.path ?? [];
    parts.current.forEach((m, i) => {
      if (!m) return;
      const [a, b] = [path[i], path[i + 1]];
      m.visible = !!(a && b);
      if (!m.visible) return;
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const length = Math.hypot(dx, dz) + 0.84;
      m.position.set((a[0] + b[0]) / 2, BELT + 0.03 + i * 0.003, (a[1] + b[1]) / 2);
      m.rotation.y = Math.atan2(-dz, dx);
      m.scale.x = length;
      const u = materials[i].uniforms;
      u.hue.value.set(GLOW[hue]).convertLinearToSRGB();
      u.time.value = clock.elapsedTime;
      u.len.value = length;
    });
  });
  return [0, 1, 2].map((i) => <mesh key={i} ref={(m) => { parts.current[i] = m; }} material={materials[i]}><planeGeometry args={[1, 0.84]} onUpdate={(g) => { if (!g.userData.flat) { g.rotateX(-Math.PI / 2); g.userData.flat = true; } }} /></mesh>);
}

// ---- belts --------------------------------------------------------------------
const STRIPS: [x: number, z: number, width: number, depth: number][] = [
  [0, 2, 20.6, 1.2],
  [0, -1.2, 15, 1.2],
  [-5, 0.4, 1.2, 2.1],
  [0, 0.4, 1.2, 2.1],
  ...DOCKS.map((d): [number, number, number, number] => [AT[d][0], -2.6, 1.2, 1.7]),
  [5, 3.35, 1.2, 1.6],
  [0, 3.35, 1.2, 1.6],
  [2.5, 4.1, 6.2, 1.2],
];
export function Belts() {
  const rollers = useMemo(() => {
    const out: [number, number, boolean][] = [];
    STRIPS.forEach(([x, z, w, d], n) => {
      const wide = w > d;
      const length = wide ? w : d;
      for (let s = -length / 2 + 0.2; s < length / 2 - 0.1; s += 0.3) {
        const [px, pz] = wide ? [x + s, z] : [x, z + s];
        if (STRIPS.some(([ox, oz, ow, od], o) => o < n && Math.abs(px - ox) < ow / 2 && Math.abs(pz - oz) < od / 2 + 0.05)) continue; // crossings are drawn once
        out.push([px, pz, wide]);
      }
    });
    return out;
  }, []);
  const place = (m: THREE.InstancedMesh | null) => {
    if (!m) return;
    const o = new THREE.Object3D();
    rollers.forEach(([x, z, wide], i) => {
      o.position.set(x, BELT, z);
      o.rotation.set(wide ? Math.PI / 2 : 0, 0, wide ? 0 : Math.PI / 2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return (
    <group>
      {STRIPS.map(([x, z, w, d], i) => (
        <group key={i} position={[x, 0, z]}>
          <Block size={[w + 0.14, 0.4, d + 0.14]} at={[0, 0.2 - i * 0.001, 0]} m={M.white} radius={0.07} />
          <mesh position={[0, BELT / 2 - i * 0.0015, 0]} material={M.belt} receiveShadow><boxGeometry args={[w - 0.1, BELT, d - 0.1]} /></mesh>
        </group>
      ))}
      <instancedMesh ref={place} args={[undefined, undefined, rollers.length]} material={M.roller} receiveShadow><cylinderGeometry args={[0.022, 0.022, 0.92, 6]} /></instancedMesh>
    </group>
  );
}

// ---- the parcel ---------------------------------------------------------------
const seal = (c: CanvasRenderingContext2D, color: string, sign: "?" | "✓" | "✕") => {
  c.fillStyle = color;
  c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill();
  c.strokeStyle = c.fillStyle = "#ffffff";
  c.lineWidth = 26; c.lineCap = c.lineJoin = "round";
  c.beginPath();
  if (sign === "✓") { c.moveTo(76, 134); c.lineTo(112, 170); c.lineTo(182, 92); }
  else if (sign === "✕") { c.moveTo(88, 88); c.lineTo(168, 168); c.moveTo(168, 88); c.lineTo(88, 168); }
  else { c.font = `700 170px ${FONT}`; c.textAlign = "center"; c.fillText("?", 128, 188); }
  c.stroke();
};
const useSeals = () => ({
  ask: useDrawing(256, 256, (c) => seal(c, HUE.you, "?"), "ask"),
  yes: useDrawing(256, 256, (c) => seal(c, "#1fa84a", "✓"), "yes"),
  no: useDrawing(256, 256, (c) => seal(c, HUE.stop, "✕"), "no"),
});

export function Parcel({ now, live, elapsed }: Shared) {
  const group = useRef<THREE.Group>(null);
  const cubes = useRef<(THREE.Mesh | null)[]>([]);
  const label = useRef<THREE.MeshBasicMaterial>(null);
  const seals = useSeals();
  const tape = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f5e6cb", roughness: 0.5 }), []);
  const goal = useMemo(() => new THREE.Color(), []);
  useFrame((_, delta) => {
    const g = group.current;
    const p = now.current, beat = live.current;
    if (!g) return;
    g.visible = !!p;
    if (!p || !beat) return;
    const t = elapsed();
    const u = beat.kind === "question" ? smooth(t, 0.1, 0.85) : 1; // thrown onto the belt by the manager
    const trip = leaving(beat) ? ride(t).parcel : null;
    const refused = beat.kind === "nudge" || verdict(beat, t) === false;
    const since = beat.kind === "nudge" ? t : t - 1.5;
    const shake = refused ? Math.sin(since * 38) * 0.13 * Math.max(0, 1 - since / 0.7) : 0;
    if (trip) g.position.set(...trip);
    else g.position.set(THREE.MathUtils.lerp(HOME[0], p.x, u) + shake, THREE.MathUtils.lerp(1.1, BELT + 0.02, u) + 3.6 * u * (1 - u), THREE.MathUtils.lerp(HOME[1], p.z, u));
    g.rotation.set(0, trip ? ride(t).bike.turn * smooth(t, 0.7, 1.2) * (1 - smooth(t, ARRIVES, ARRIVES + 0.7)) : 0, 0);
    g.scale.setScalar(trip ? 1 - 0.36 * smooth(t, 0.7, 1.2) + 0.2 * smooth(t, ARRIVES, ARRIVES + 0.7) : 0.35 + 0.65 * u);
    tape.color.lerp(goal.set(refused ? HUE.stop : "#f5e6cb"), 0.15);
    if (label.current) label.current.map = refused ? seals.no : verdict(beat, t) ? seals.yes : seals.ask;
    cubes.current.forEach((c, i) => {
      if (!c) return;
      const s = glide(c.scale.x, i < p.evidence ? 1 : 0.001, 12, delta);
      c.scale.setScalar(s);
      c.visible = s > 0.02;
    });
  });
  return (
    <group ref={group}>
      <Block size={[0.98, 0.74, 0.92]} at={[0, 0.37, 0]} m={M.kraft} radius={0.045} />
      <mesh position={[0, 0.372, 0]} material={tape}><boxGeometry args={[0.2, 0.746, 0.926]} /></mesh>
      <mesh position={[0, 0.37, 0.468]}><planeGeometry args={[0.52, 0.52]} /><meshBasicMaterial ref={label} map={seals.ask} transparent toneMapped={false} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => ( // what has been looked up so far travels with the question
        <RoundedBox key={i} ref={(m) => { cubes.current[i] = m; }} args={[0.26, 0.26, 0.26]} radius={0.05} material={M.green} position={[(i % 3) * 0.31 - 0.31, 0.88 + Math.floor(i / 3) * 0.29, 0]} scale={0.001} castShadow />
      ))}
    </group>
  );
}

// ---- stations -----------------------------------------------------------------
/** The hub manager, who asks and gets the answer back. */
export function Manager({ now, live, elapsed }: Shared) {
  const body = useRef<THREE.Group>(null);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const shape = useMemo(() => person("#2f4a7d", "#10203a", false), []);
  useFrame((_, delta) => {
    const t = elapsed(), p = now.current, beat = live.current, back = leaving(beat) && t > ARRIVES;
    const hands = (beat?.kind === "question" && t < 0.7) || (back && t < ARRIVES + 1.4); // gives the question away, takes the answer
    if (body.current) body.current.rotation.y = glide(body.current.rotation.y, back ? 1.1 : p ? THREE.MathUtils.clamp(Math.atan2(p.x - HOME[0], p.z - HOME[1]), 0.6, 2.4) : 0.5, 3, delta); // watches the parcel
    arms.current.forEach((a, i) => {
      if (!a) return;
      a.rotation.set(glide(a.rotation.x, hands ? -1.35 : 0, 8, delta), 0, (i ? 1 : -1) * 0.2);
    });
  });
  return (
    <group position={[HOME[0], 0, HOME[1]]} scale={1.45}>
      <mesh position={[0, 0.02, 0]} material={M.metal} receiveShadow><cylinderGeometry args={[0.42, 0.46, 0.05, 40]} /></mesh>
      <group ref={body}>
        <mesh geometry={shape} material={TOY} position={[0, 0.03, 0]} castShadow />
        {[-1, 1].map((s, i) => (
          <group key={s} ref={(g) => { arms.current[i] = g; }} position={[s * 0.15, 0.6, 0]}>
            <mesh position={[0, -0.16, 0]} castShadow><capsuleGeometry args={[0.052, 0.22, 6, 14]} /><meshStandardMaterial color="#2f4a7d" roughness={0.7} /></mesh>
            <mesh position={[0, -0.32, 0]}><sphereGeometry args={[0.06, 14, 14]} /><meshStandardMaterial color="#f0c199" roughness={0.7} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Two playbooks on a desk; the one that was picked rises and turns to the viewer. */
export function Shelf({ live }: Shared) {
  const books = useRef<(THREE.Group | null)[]>([]);
  const cover = useDrawing(256, 340, (c) => {
    c.strokeStyle = "#ffffff"; c.lineCap = c.lineJoin = "round";
    [70, 160, 250].forEach((y) => {
      c.lineWidth = 15; c.beginPath(); c.moveTo(38, y); c.lineTo(56, y + 18); c.lineTo(88, y - 20); c.stroke();
      c.lineWidth = 17; c.beginPath(); c.moveTo(120, y); c.lineTo(218, y); c.stroke();
    });
  }, "cover");
  useFrame((_, delta) => books.current.forEach((b, i) => {
    if (!b) return;
    const beat = live.current, picked = (beat?.kind === "find" && beat.pick?.name) || (beat?.kind === "playbook" ? String(beat.args?.name) : null);
    const up = picked === ["diagnose_hub", "monday_review"][i];
    b.position.y = glide(b.position.y, up ? 1.75 : 1.14, 7, delta);
    b.position.z = glide(b.position.z, up ? 0.3 : 0, 7, delta);
    b.scale.setScalar(glide(b.scale.x, up ? 1.18 : 1, 7, delta));
  }));
  return (
    <group position={[-6.9, 0, 0.3]}>
      <Block size={[2, 0.56, 1.05]} at={[0, 0.28, 0]} m={M.white} radius={0.12} />
      {[-0.47, 0.47].map((x, i) => (
        <group key={x} ref={(g) => { books.current[i] = g; }} position={[x, 1.14, 0]} rotation={[-0.14, 0.12, 0]}>
          {[-0.15, 0.15].map((z) => <Block key={z} size={[0.84, 1.1, 0.06]} at={[0, 0, z]} m={i ? M.kraft : M.green} radius={0.03} />)}
          <Block size={[0.07, 1.1, 0.36]} at={[-0.4, 0, 0]} m={i ? M.kraft : M.green} radius={0.03} />
          <Block size={[0.74, 1.02, 0.25]} at={[0.01, 0, 0]} m={M.paper} radius={0.01} />
          <mesh position={[0.03, 0, 0.183]}><planeGeometry args={[0.72, 0.96]} /><meshBasicMaterial map={cover} transparent toneMapped={false} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** The AI is asked whether a playbook fits, or it has just picked one. */
export const picking = (beat: Beat | undefined) => beat?.kind === "find" && (!!beat.running || !!beat.pick);
const PICKS = new THREE.CubicBezierCurve3(new THREE.Vector3(-1.05, 3.15, 2), new THREE.Vector3(-2.8, 3.7, 1.8), new THREE.Vector3(-6.7, 4.1, 0.9), new THREE.Vector3(-6.9, 2.25, 0.4));
/** From the AI to the playbooks: it is the one that picks, before anything is looked up. */
export function Choice({ live }: Shared) {
  const line = useMemo(() => wire([0.5, 0.67, 0.93], [0.08, 0.55, 1]), []);
  const tip = useMemo(() => new THREE.MeshBasicMaterial({ color: "#8fb6ee", toneMapped: false }), []);
  const [idle, lit] = useMemo(() => [new THREE.Color("#8fb6ee"), new THREE.Color("#1f93ff")], []);
  useFrame(({ clock }, delta) => {
    const { time, on } = line.uniforms;
    time.value = clock.elapsedTime;
    on.value = glide(on.value, picking(live.current) ? 1 : 0, 10, delta);
    tip.color.lerpColors(idle, lit, on.value);
  });
  return (
    <group>
      <mesh material={line}><tubeGeometry args={[PICKS, 64, 0.045, 10]} /></mesh>
      <mesh position={[-6.9, 2.12, 0.39]} rotation={[Math.PI, 0, 0]} material={tip}><coneGeometry args={[0.15, 0.32, 28]} /></mesh>
    </group>
  );
}

const ORB = `
  varying vec3 vNormal2, vView, vPos; uniform float time, energy;
  vec3 warp(vec3 p) { for (int i = 0; i < 4; i++) p += .55 * sin(p.yzx * 1.7 + vec3(0., 1.7, 3.1) + time * vec3(.5, .37, .43)); return p; }
  void main() {
    vec3 w = warp(vPos * 1.35);
    float a = .5 + .5 * sin(w.x * 1.5 + w.y), b = .5 + .5 * sin(w.y * 1.3 - w.z * 1.1 + 1.);
    float facing = clamp(dot(normalize(vNormal2), normalize(vView)), 0., 1.);
    vec3 c = mix(vec3(.02, .16, .62), vec3(.0, .44, .93), smoothstep(.15, .8, a));
    c = mix(c, vec3(.22, .78, 1.), smoothstep(.55, 1., b) * .85);
    c = mix(c, vec3(.52, .4, 1.), smoothstep(.72, 1., a * b * 1.35) * .55);
    c += vec3(.75, .92, 1.) * pow(1. - facing, 2.6) * .75;             // lit from the edge, like glass
    c += vec3(.5, .8, 1.) * smoothstep(.8, 1., a) * energy * .55;      // brighter while it thinks
    gl_FragColor = vec4(min(c, 1.12), 1.);
  }`;
const ORB_VERTEX = `
  varying vec3 vNormal2, vView, vPos; uniform float time, energy;
  void main() {
    vec3 p = position + normal * energy * .05 * sin(position.x * 5. + time * 4.) * sin(position.y * 6. - time * 3.);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    vPos = position; vNormal2 = normalMatrix * normal; vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const halfRing = (from: V3, over: V3, to: V3) => new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...over), new THREE.Vector3(...to));

/** The model: a glass orb over the belt. While it works it brightens, its rings spin up, and words fall into the parcel. */
export function Mind({ live }: Shared) {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const orb = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const words = useRef<THREE.InstancedMesh>(null);
  const energy = useRef(0);
  const turn = useRef(0);
  const COUNT = 26;
  const core = useMemo(() => new THREE.ShaderMaterial({ vertexShader: ORB_VERTEX, fragmentShader: seen(ORB), uniforms: { time: { value: 0 }, energy: { value: 0 } } }), []);
  const light = useMemo(() => flow("varying vec2 vUv; uniform float power; void main() { gl_FragColor = vec4(.1, .5, 1., power * (.1 + .4 * vUv.y)); }", { power: { value: 0 } }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const arms = useMemo(() => [-1, 1].map((s) => halfRing([s * 1.12, 0, -1.02], [s * 1.2, 2.5, -1.2], [s * 0.6, 2.16, -0.3])), []);
  useFrame(({ clock }, delta) => {
    const beat = live.current, working = !!beat?.running && whoActs(beat.kind) === "model";
    const e = energy.current = glide(energy.current, working ? 1 : 0, 4, delta);
    const time = clock.elapsedTime;
    turn.current += THREE.MathUtils.clamp(delta, 0, 1 / 20) * (0.35 + e * 2.2);
    core.uniforms.time.value = turn.current * 1.8;
    core.uniforms.energy.value = e;
    light.uniforms.power.value = e;
    if (orb.current) { orb.current.position.y = 3.2 + Math.sin(time * 1.1) * 0.05; orb.current.scale.setScalar(1 + e * (0.05 + 0.02 * Math.sin(time * 6))); }
    rings.current.forEach((r, i) => r?.rotation.set(1.2 + i * 0.35, (i ? -0.5 : 0.45) + Math.sin(turn.current * 0.4 + i) * 0.12, turn.current * (i ? -1.6 : 2)));
    if (beam.current) beam.current.visible = e > 0.02;
    if (words.current) {
      words.current.visible = e > 0.02;
      for (let i = 0; i < COUNT; i++) {
        const u = (time * 0.7 + i / COUNT) % 1;
        const a = i * 2.4;
        const r = 0.46 * (1 - u * 0.45);
        dummy.position.set(Math.cos(a) * r, 2.25 - u * 1.05, Math.sin(a) * r);
        dummy.scale.set(e * (1 + (i % 3) * 0.7), e, e).multiplyScalar(Math.sin(u * Math.PI));
        dummy.updateMatrix();
        words.current.setMatrixAt(i, dummy.matrix);
      }
      words.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group position={[0, 0, 2]}>
      {arms.map((c, i) => <mesh key={i} material={M.white} castShadow><tubeGeometry args={[c, 40, 0.115, 16]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 1.12, 0.06, -1.02]} material={M.metal} castShadow><cylinderGeometry args={[0.27, 0.3, 0.12, 32]} /></mesh>)}
      <mesh position={[0, 2.16, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.metal} castShadow><torusGeometry args={[0.67, 0.085, 20, 72]} /></mesh>
      <group ref={orb} position={[0, 3.2, 0]}>
        <mesh material={core} castShadow><sphereGeometry args={[0.92, 96, 64]} /></mesh>
        <mesh material={M.glass}><sphereGeometry args={[1.0, 64, 48]} /></mesh>
        {[1.2, 1.34].map((r, i) => <mesh key={r} ref={(m) => { rings.current[i] = m; }} material={M.metal}><torusGeometry args={[r, 0.018, 12, 96]} /><mesh position={[r, 0, 0]}><sphereGeometry args={[0.065, 20, 20]} /><meshBasicMaterial color={lamp("#4fb4ff", 3)} /></mesh></mesh>)}
      </group>
      <mesh ref={beam} position={[0, 1.7, 0]} material={light}><cylinderGeometry args={[0.6, 0.5, 0.95, 40, 1, true]} /></mesh>
      <instancedMesh ref={words} args={[undefined, undefined, COUNT]} frustumCulled={false}><boxGeometry args={[0.09, 0.045, 0.045]} /><meshBasicMaterial color={lamp("#2d95ff", 2)} /></instancedMesh>
    </group>
  );
}

const BARS = 13;
/** A machine that looks one thing up. Bars run across its screen while its query runs, then the screen shows what came back. */
export const Dock = memo(function Dock({ name, now, live, elapsed, before, here, picture }: Shared & { name: DockName; before?: Readout; here?: Readout; picture?: Picture }) {
  const readout = here ?? before;
  const bars = useRef<THREE.InstancedMesh>(null);
  const figure = useRef<THREE.MeshBasicMaterial>(null);
  const piece = useRef<THREE.Group>(null);
  const badge = useRef<THREE.Group>(null);
  const strip = useMemo(() => new THREE.MeshBasicMaterial({ color: "#b9bdc6", toneMapped: false }), []);
  const ink = useMemo(() => new THREE.MeshBasicMaterial({ color: "#4a5a50", toneMapped: false }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const goal = useMemo(() => new THREE.Color(), []);
  const lit = useRef(0);
  const book = name === "read_handbook";
  const text = useDrawing(640, 224, (c) => {
    if (!readout) return;
    c.textAlign = "center"; c.fillStyle = "#ffffff";
    if (readout.hub) { c.font = `500 58px ${FONT}`; c.globalAlpha = 0.75; c.fillText(readout.hub, 320, 66); c.globalAlpha = 1; }
    c.fillStyle = readout.alert === null ? "#fff" : readout.alert ? "#ffb54a" : "#5af08a";
    for (let px = 138; px > 40; px -= 6) { c.font = `700 ${px}px ${FONT}`; if (c.measureText(readout.value).width < 610) break; }
    c.fillText(readout.value, 320, readout.hub ? 194 : 160);
  }, `${readout?.hub} ${readout?.value}`);
  const shown = useRef(false);
  useFrame(({ clock }, delta) => {
    const p = now.current, beat = live.current;
    const active = reading(p) === name && (!!beat?.running || beat?.kind === "playbook" || elapsed() < 1.7); // then its result shows, even while the parcel is still here
    lit.current = glide(lit.current, active ? 1 : 0, 9, delta);
    shown.current = !active && (here ? !!p?.seen.includes(name) : !!before);
    if (figure.current) figure.current.opacity = glide(figure.current.opacity, shown.current ? 1 : 0, 10, delta);
    strip.color.lerp(goal.set(active ? PASS : shown.current ? "#6fce8c" : "#b9bdc6").multiplyScalar(active ? 3.5 : 1), 0.2);
    ink.color.lerp(goal.set(active ? "#4be37e" : "#46554c"), 0.2);
    if (piece.current && !book) { piece.current.rotation.y += Math.min(delta, 0.05) * lit.current * 3; if (!active) piece.current.rotation.y = glide(piece.current.rotation.y % (Math.PI * 2), 0, 5, delta); }
    if (badge.current) { badge.current.scale.setScalar(glide(badge.current.scale.x, picture && shown.current ? 0.001 : 1, 9, delta)); badge.current.visible = badge.current.scale.x > 0.02; badge.current.position.y = 1.7 * (1 - badge.current.scale.x); }
    if (!bars.current) return;
    bars.current.visible = !shown.current;
    for (let i = 0; i < BARS; i++) {
      const rest = 0.28 + 0.2 * Math.sin(i * 1.9 + name.length);
      const busy = 0.5 + 0.42 * Math.sin(clock.elapsedTime * 9 + i * 0.9) * Math.sin(clock.elapsedTime * 3.1 + i * 2.3);
      const size = THREE.MathUtils.lerp(rest, busy, lit.current);
      if (book) { dummy.position.set((size - 1) * 0.35, 0.24 - (i % 5) * 0.12, 0); dummy.scale.set(8 + size * 7, 0.09, 1); } // lines of text, not bars
      else { dummy.position.set((i - (BARS - 1) / 2) * 0.155, -0.29 + size * 0.29, 0); dummy.scale.set(1, size, 1); }
      dummy.updateMatrix();
      bars.current.setMatrixAt(i, dummy.matrix);
    }
    bars.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={[AT[name][0], 0, -4.55]}>
      <Block size={[3, 1.7, 1.9]} at={[0, 0.85, 0]} m={M.white} radius={0.2} />
      <Block size={[2.54, 0.96, 0.1]} at={[0, 1.02, 0.93]} m={M.dark} radius={0.05} shadow={false} />
      <mesh position={[0, 0.47, 0.975]} material={strip}><boxGeometry args={[2.3, 0.045, 0.03]} /></mesh>
      <instancedMesh ref={bars} args={[undefined, undefined, BARS]} position={[0, 1.04, 0.99]} material={ink} frustumCulled={false}><boxGeometry args={[0.095, 0.58, 0.012]} /></instancedMesh>
      <mesh position={[0, 1.04, 1]}><planeGeometry args={[2.46, 0.861]} /><meshBasicMaterial ref={figure} map={text} transparent opacity={0} toneMapped={false} depthWrite={false} /></mesh>
      <group ref={badge}>
        <mesh position={[0, 1.74, 0]} material={M.metal} receiveShadow><cylinderGeometry args={[0.78, 0.82, 0.08, 48]} /></mesh>
        <group ref={piece} position={[0, 1.78, 0]}><RoofPiece name={name} lit={lit} /></group>
      </group>
      {picture && <Found key={JSON.stringify(picture)} picture={picture} shown={shown} />}
    </group>
  );
}, (a, b) => a.elapsed === b.elapsed && JSON.stringify([a.before, a.here, a.picture]) === JSON.stringify([b.before, b.here, b.picture]));

const SHIPPER = person("#23a052", "#ffffff");
const MISSING = new THREE.MeshStandardMaterial({ color: "#ff2b45", emissive: "#ff1f3a", transparent: true, opacity: 0.5, roughness: 0.4 });
const BAR = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8 });
const FRONT = 0.2; // the middle of the free part of a machine's roof; the pipe comes in behind it
const COLUMNS = 8;
/** What the machine found, on its roof: a bar for each figure, or one shipper for each shipper. */
function Found({ picture, shown }: { picture: Picture; shown: RefObject<boolean> }) {
  const grown = useRef(0);
  const solid = useRef<THREE.InstancedMesh>(null);
  const ghosts = useRef<THREE.InstancedMesh>(null);
  const target = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const bars = picture.kind === "bars" ? picture.bars : [];
  const highest = Math.max(1, picture.kind === "bars" ? (picture.line ?? 0) : 0, ...bars.map((b) => b.value));
  const people = picture.kind === "crew" ? [Math.ceil(picture.here), picture.missing] : picture.kind === "leavers" ? [picture.stayed, picture.left] : [0, 0];
  const total = people[0] + people[1];
  const columns = total > 2 * COLUMNS ? COLUMNS : Math.ceil(total / 2);
  const tall = total > 2 * COLUMNS ? 0.6 : 0.74;
  useEffect(() => { bars.forEach((b, i) => solid.current!.setColorAt(i, new THREE.Color(b.alert ? "#e3243a" : "#23a855"))); }); // eslint-disable-line react-hooks/exhaustive-deps -- set once: another picture is another component
  useFrame(({ clock }, delta) => {
    const g = grown.current = glide(grown.current, shown.current ? 1 : 0, 2.6, delta);
    const time = clock.elapsedTime;
    const each = (i: number, n: number) => { const u = THREE.MathUtils.clamp(g * 1.7 - (i / n) * 0.7, 0, 1); return u * (1 + 1.1 * (1 - u) * u); }; // one after the other, a little too far and back
    if (bars.length && solid.current) {
      const step = Math.min(0.72, 2.6 / bars.length);
      bars.forEach((b, i) => {
        const h = Math.max(0.001, (b.value / highest) * 1.5 * each(i, bars.length));
        dummy.position.set((i - (bars.length - 1) / 2) * step, 1.7 + h / 2, FRONT);
        dummy.scale.set(step * 0.68, h, 0.5);
        dummy.updateMatrix();
        solid.current!.setMatrixAt(i, dummy.matrix);
      });
      solid.current.instanceMatrix.needsUpdate = true;
      if (target.current && picture.kind === "bars" && picture.line) { target.current.position.y = 1.7 + (picture.line / highest) * 1.5; target.current.scale.x = Math.max(0.001, g); }
      return;
    }
    MISSING.emissiveIntensity = 0.55 + 0.45 * Math.sin(time * 3.2);
    for (let i = 0; i < total; i++) {
      const row = Math.floor(i / columns), rows = Math.ceil(total / columns), gone = i >= people[0];
      const half = picture.kind === "crew" && i === people[0] - 1 && picture.here % 1 ? 0.62 : 1; // half a shift
      const wide = 2.62 / columns;
      dummy.position.set((i % columns - (columns - 1) / 2) * wide, 1.7 + (gone ? 0.03 + 0.03 * Math.sin(time * 3 + i) : 0), FRONT + (row - (rows - 1) / 2) * 0.46);
      dummy.scale.setScalar(Math.max(0.001, tall * half * each(i, total)));
      dummy.rotation.y = gone && picture.kind === "leavers" ? Math.PI * 0.62 : Math.sin(time * 0.7 + i * 2.1) * 0.25; // those who left have turned away
      dummy.updateMatrix();
      if (gone) ghosts.current?.setMatrixAt(i - people[0], dummy.matrix); else solid.current?.setMatrixAt(i, dummy.matrix);
    }
    if (solid.current) solid.current.instanceMatrix.needsUpdate = true;
    if (ghosts.current) ghosts.current.instanceMatrix.needsUpdate = true;
  });
  if (picture.kind === "bars") return (
    <>
      <instancedMesh ref={solid} args={[undefined, BAR, bars.length]} frustumCulled={false} castShadow receiveShadow><boxGeometry /></instancedMesh>
      {!!picture.line && <mesh ref={target} position={[0, 1.7, FRONT + 0.27]}><boxGeometry args={[2.7, 0.035, 0.02]} /><meshBasicMaterial color="#1d1d1f" /></mesh>}
    </>
  );
  return (
    <>
      <instancedMesh ref={solid} args={[SHIPPER, TOY, people[0]]} frustumCulled={false} castShadow />
      {people[1] > 0 && <instancedMesh ref={ghosts} args={[SHIPPER, MISSING, people[1]]} frustumCulled={false} />}
    </>
  );
}

/** One of each thing that can turn up later, never shown: Effects draws them once at the start, so the graphics card has nothing to prepare in the middle of an answer. */
export const Spares = () => (
  <group visible={false}>
    <instancedMesh args={[SHIPPER, TOY, 1]} castShadow />
    <instancedMesh args={[SHIPPER, MISSING, 1]} />
    <instancedMesh ref={(m) => { m?.setColorAt(0, new THREE.Color()); }} args={[undefined, BAR, 1]} castShadow receiveShadow><boxGeometry /></instancedMesh>
  </group>
);

const Person = ({ x, m = M.green }: { x: number; m?: THREE.Material }) => (
  <group position={[x, 0, 0]}>
    <mesh position={[0, 0.27, 0]} material={m} castShadow={m !== M.ghost}><capsuleGeometry args={[0.155, 0.22, 8, 24]} /></mesh>
    <mesh position={[0, 0.66, 0]} material={m} castShadow={m !== M.ghost}><sphereGeometry args={[0.145, 24, 24]} /></mesh>
  </group>
);
/** What this machine counts: a returned parcel, a crew with a gap, someone leaving, a book. */
function RoofPiece({ name, lit }: { name: DockName; lit: RefObject<number> }) {
  if (name === "failed_deliveries") return (
    <group rotation={[0, 0.45, 0]}>
      <Block size={[0.74, 0.58, 0.7]} at={[0, 0.29, 0]} m={M.kraft} radius={0.04} />
      <Block size={[0.16, 0.59, 0.71]} at={[0, 0.291, 0]} m={M.red} radius={0.01} />
      <Block size={[0.75, 0.13, 0.71]} at={[0, 0.3, 0]} m={M.red} radius={0.01} />
    </group>
  );
  if (name === "staffing_gap") return <>{[-0.54, -0.18, 0.18].map((x) => <Person key={x} x={x} />)}<Person x={0.54} m={M.ghost} /></>;
  if (name === "early_attrition") return (
    <>
      <Person x={-0.42} /><Person x={0.46} m={M.ghost} />
      <Block size={[0.24, 0.1, 0.1]} at={[-0.06, 0.4, 0]} m={M.red} radius={0.02} />
      <mesh position={[0.13, 0.4, 0]} rotation={[0, 0, -Math.PI / 2]} material={M.red} castShadow><coneGeometry args={[0.15, 0.2, 24]} /></mesh>
    </>
  );
  return <Book lit={lit} />;
}
/** The handbook, open; its pages turn while it is read. */
function Book({ lit }: { lit: RefObject<number> }) {
  const leaves = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => leaves.current.forEach((l, i) => {
    if (!l) return;
    const u = (clock.elapsedTime * 0.9 + i / 3) % 1;
    l.visible = lit.current > 0.3;
    l.rotation.z = 0.2 + smooth(u, 0, 1) * (Math.PI - 0.4);
  }));
  return (
    <group rotation={[0.5, 0, 0]} position={[0, 0.34, 0]} scale={1.25}>
      {[-1, 1].map((side) => (
        <group key={side} rotation={[0, 0, side * 0.2]}>
          <Block size={[0.66, 0.06, 0.82]} at={[side * 0.33, -0.05, 0]} m={M.green} radius={0.02} />
          <Block size={[0.6, 0.09, 0.74]} at={[side * 0.31, 0.02, 0]} m={M.paper} radius={0.03} />
          {[-0.2, -0.06, 0.08, 0.22].map((z) => <mesh key={z} position={[side * 0.32, 0.069, z]} material={M.roller}><boxGeometry args={[0.4, 0.004, 0.035]} /></mesh>)}
        </group>
      ))}
      {[0, 1, 2].map((i) => <group key={i} ref={(g) => { leaves.current[i] = g; }} position={[0, 0.06, 0]} visible={false}><Block size={[0.56, 0.012, 0.7]} at={[0.3, 0, 0]} m={M.paper} radius={0.004} /></group>)}
    </group>
  );
}

/** The cleaned database, locked: it is opened for reading only. Data leaves it for the machine that asks; nothing goes in. */
export function Vault({ now }: Shared) {
  const lines = useMemo(() => DOCKS.filter((d) => d !== "read_handbook").map((d) => { // the handbook is a file
    const x = AT[d][0];
    const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(Math.sign(x) * 1.1, 1.8, -7), new THREE.Vector3(x * 0.45, 3.5, -6.8), new THREE.Vector3(x, 3.4, -5.6), new THREE.Vector3(x, 1.8, -5));
    return { d, curve, material: wire([0.55, 0.72, 0.61], [0.1, 0.74, 0.33]) };
  }), []);
  const packets = useRef<(THREE.Mesh | null)[]>([]);
  const glow = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#1c9a45", emissive: "#1fc456", emissiveIntensity: 0.15, roughness: 0.25, clearcoat: 1 }), []);
  useFrame(({ clock }, delta) => {
    const from = lines.find((l) => l.d === reading(now.current));
    for (const l of lines) {
      l.material.uniforms.time.value = clock.elapsedTime;
      l.material.uniforms.on.value = glide(l.material.uniforms.on.value, l === from ? 1 : 0, 10, delta);
    }
    glow.emissiveIntensity = glide(glow.emissiveIntensity, from ? 0.75 : 0.15, 6, delta);
    packets.current.forEach((m, i) => {
      if (!m) return;
      m.visible = !!from;
      if (!from) return;
      const u = (clock.elapsedTime * 0.95 + i / 5) % 1;
      from.curve.getPoint(u, m.position);
      m.rotation.set(u * 5, u * 4, 0);
      m.scale.setScalar(Math.min(1, 6 * u, 6 * (1 - u)));
    });
  });
  return (
    <group>
      <group position={[0, 0, -7.1]}>
        <mesh position={[0, 0.16, 0]} material={M.white} castShadow receiveShadow><cylinderGeometry args={[1.62, 1.7, 0.32, 72]} /></mesh>
        {[0, 1].map((i) => <mesh key={i} position={[0, 0.66 + i * 0.64, 0]} material={glow} castShadow><cylinderGeometry args={[1.28, 1.28, 0.48, 72]} /></mesh>)}
        <mesh position={[0, 0.98, 0]} material={M.metal}><cylinderGeometry args={[1.36, 1.36, 0.06, 72]} /></mesh>
        <mesh position={[0, 0.98, 0]} material={M.glass}><cylinderGeometry args={[1.46, 1.46, 1.32, 72, 1, true]} /></mesh>
        <mesh position={[0, 1.72, 0]} material={M.white} castShadow><cylinderGeometry args={[1.56, 1.56, 0.24, 72]} /></mesh>
        <group position={[0, 1.84, 0.2]} rotation={[-0.25, 0, 0]}>
          <Block size={[0.72, 0.54, 0.26]} at={[0, 0.3, 0]} m={M.dark} radius={0.1} />
          <mesh position={[0, 0.58, 0]} material={M.metal} castShadow><torusGeometry args={[0.22, 0.055, 16, 40, Math.PI]} /></mesh>
          <mesh position={[0, 0.31, 0.135]} material={M.paper}><circleGeometry args={[0.07, 24]} /></mesh>
        </group>
      </group>
      {lines.map((l) => <mesh key={l.d} material={l.material}><tubeGeometry args={[l.curve, 64, 0.04, 10]} /></mesh>)}
      {[0, 1, 2, 3, 4].map((i) => <RoundedBox key={i} ref={(m) => { packets.current[i] = m; }} args={[0.24, 0.24, 0.24]} radius={0.05} material={glow} visible={false} />)}
    </group>
  );
}

/** A round sign over a station that pops up with the verdict. `says`: true passes, false stops, null says nothing yet. */
function Verdict({ says, at, size = 0.55 }: { says: () => boolean | null; at: V3; size?: number }) {
  const group = useRef<THREE.Group>(null);
  const face = useRef<THREE.MeshBasicMaterial>(null);
  const seals = useSeals();
  useFrame((_, delta) => {
    const v = says();
    if (v !== null && face.current) face.current.map = v ? seals.yes : seals.no;
    if (!group.current) return;
    group.current.scale.setScalar(glide(group.current.scale.x, v === null ? 0.001 : 1, 9, delta));
    group.current.visible = group.current.scale.x > 0.02;
  });
  return (
    <Billboard position={at}>
      <group ref={group} scale={0.001}>
        <mesh position={[0, 0, -0.02]} material={M.paper}><circleGeometry args={[size * 1.12, 48]} /></mesh>
        <mesh><circleGeometry args={[size, 48]} /><meshBasicMaterial ref={face} map={seals.yes} transparent toneMapped={false} /></mesh>
      </group>
    </Billboard>
  );
}

/** The first check on a draft: was anything looked up for it? Only a parcel that carries data gets past. */
export function Post({ now, live }: Shared) {
  const says = () => { const beat = live.current; return beat?.kind === "nudge" ? false : beat?.kind === "check" && now.current?.evidence ? true : null; };
  const lit = useMemo(() => new THREE.MeshBasicMaterial({ color: "#b9bdc6" }), []);
  const goal = useMemo(() => new THREE.Color(), []);
  useFrame(() => { const v = says(); lit.color.lerp(goal.set(v === null ? "#b9bdc6" : v ? PASS : HUE.stop).multiplyScalar(v === null ? 1 : 3), 0.2); });
  return (
    <group position={[2.5, 0, 2]}>
      {[-1, 1].map((z) => <Block key={z} size={[0.26, 1.72, 0.22]} at={[0, 0.86, z * 0.86]} m={M.white} radius={0.08} />)}
      <Block size={[0.34, 0.24, 2]} at={[0, 1.78, 0]} m={M.white} radius={0.1} />
      <mesh position={[0, 1.65, 0]} material={lit}><boxGeometry args={[0.1, 0.03, 1.5]} /></mesh>
      <mesh position={[-0.02, 1.78, 1.005]} material={lit}><circleGeometry args={[0.07, 24]} /></mesh>
      <Verdict says={says} at={[0, 2.35, 0]} size={0.32} />
    </group>
  );
}

/** The number check: an open scanner. A sheet of light passes over the parcel, then the sign over it says pass or stop. */
export function Gate({ live, elapsed }: Shared) {
  const sheet = useRef<THREE.Mesh>(null);
  const bar = useRef<THREE.Group>(null);
  const lit = useMemo(() => new THREE.MeshBasicMaterial({ color: "#b9bdc6" }), []);
  const goal = useMemo(() => new THREE.Color(), []);
  const laser = useMemo(() => flow("varying vec2 vUv; void main() { float e = pow(abs(vUv.x - .5) * 2., 8.); gl_FragColor = vec4(.2, 1.3, .55, .3 + .7 * e); }", {}), []);
  const says = () => verdict(live.current, elapsed());
  useFrame((_, delta) => {
    const t = elapsed(), beat = live.current;
    const scanning = beat?.kind === "check" && t > 0.5 && t < 1.6;
    if (sheet.current) {
      sheet.current.visible = scanning;
      sheet.current.position.x = -Math.cos((t - 0.5) * 5.7) * 0.68;
    }
    const v = says();
    lit.color.lerp(goal.set(scanning ? "#34d36a" : v === null ? "#b9bdc6" : v ? PASS : HUE.stop).multiplyScalar(scanning || v !== null ? 3.4 : 1), 0.25);
    if (bar.current) bar.current.rotation.x = glide(bar.current.rotation.x, beat?.kind === "answer" && !beat.blocked ? -1.4 : 0, 9, delta);
  });
  return (
    <group position={[5, 0, 2]}>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Block key={`${x}${z}`} size={[0.24, 2.2, 0.24]} at={[x * 0.92, 1.1, z * 0.98]} m={M.white} radius={0.09} />))}
      <Block size={[2.2, 0.24, 2.3]} at={[0, 2.28, 0]} m={M.white} radius={0.11} />
      <Block size={[1.8, 0.06, 1.9]} at={[0, 2.4, 0]} m={M.dark} radius={0.03} shadow={false} />
      <mesh position={[0, 2.28, 1.155]} material={lit}><boxGeometry args={[1.7, 0.07, 0.02]} /></mesh>
      <mesh position={[0, 2.14, 0]} material={lit}><boxGeometry args={[1.5, 0.02, 1.5]} /></mesh>
      <mesh ref={sheet} position={[0, 1.28, 0]} material={laser} visible={false}><boxGeometry args={[0.07, 1.66, 1.5]} /></mesh>
      <group position={[1.3, 0, -0.86]}>
        <Block size={[0.26, 1.2, 0.26]} at={[0, 0.6, 0]} m={M.dark} radius={0.06} />
        <group ref={bar} position={[0, 1.08, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => <Block key={i} size={[0.11, 0.13, 0.3]} at={[0, 0, 0.24 + i * 0.29]} m={i % 2 ? M.paper : M.red} radius={0.02} />)}
        </group>
      </group>
      <Verdict says={says} at={[0, 3.5, -0.3]} />
    </group>
  );
}

/** Only a checked answer is loaded, and a shipper takes it back to the one who asked. */
export function Courier({ live, elapsed }: Shared) {
  const bike = useRef<THREE.Group>(null);
  const shape = useMemo(() => rider("#23a052", "#f4f5f8"), []);
  useFrame(({ clock }) => {
    const t = leaving(live.current) ? elapsed() : 0;
    const { x, z, turn, gone } = ride(t).bike;
    const rides = gone > 0 && gone < 1;
    const dip = t > 1.2 ? 0.1 * Math.exp(-(t - 1.2) * 5) * Math.cos((t - 1.2) * 22) : 0; // the parcel lands on it
    bike.current?.position.set(x, -Math.max(0, dip) * 0.6 + (rides ? Math.abs(Math.sin(clock.elapsedTime * 11)) * 0.02 : 0), z);
    bike.current?.rotation.set(0, turn, rides ? 0.03 : 0);
  });
  return (
    <group ref={bike} scale={RIDER}><mesh geometry={shape} material={TOY} castShadow /></group>
  );
}

// ---- the ground ----------------------------------------------------------------
type Zone = [x: number, z: number, halfWidth: number, halfDepth: number, code: boolean];
const ZONES: Zone[] = [[0, 2.55, 1.62, 2.75, false], [4.35, 2.55, 2.42, 2.75, true], [-0.2, -4.75, 10.9, 4.05, true]];
const NOOK = [-8.4, -1.6, 2.7, 2.95]; // the last area reaches round the playbooks: code follows their steps, as it runs the lookups
const LABELS: Record<Lang, [string, string, string]> = { en: ["AI decides", "Code checks", "Code looks up"], vi: ["AI quyết định", "Code kiểm tra", "Code tra cứu"] };

/** What is painted on the floor: three tinted areas that say who acts there, and a pool of light under the station in use. */
export function Ground({ now, hue, lang }: { now: Shared["now"]; hue: string; lang: Lang }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { hue: { value: new THREE.Color() }, spot: { value: new THREE.Vector3(0, 2, 0) }, time: { value: 0 }, zones: { value: ZONES.map(([x, z, w, d]) => new THREE.Vector4(x, z, w, d)) }, code: { value: ZONES.map((z) => (z[4] ? 1 : 0)) }, nook: { value: new THREE.Vector4(...NOOK) } },
    vertexShader: "varying vec2 p; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: seen(`
      varying vec2 p; uniform vec3 hue, spot; uniform float time; uniform vec4 nook, zones[3]; uniform float code[3];
      float box(vec2 q, vec2 b, float r) { vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
      vec4 over(vec4 a, vec4 b) { float o = a.a + b.a * (1. - a.a); return vec4((a.rgb * a.a + b.rgb * b.a * (1. - a.a)) / max(o, 1e-4), o); }
      void main() {
        vec4 c = vec4(0.);
        for (int i = 0; i < 3; i++) {
          float d = box(p - zones[i].xy, zones[i].zw, .55);
          if (i == 2) d = min(d, box(p - nook.xy, nook.zw, .55));
          float e = fwidth(d);
          vec3 tint = mix(vec3(.08, .39, .85), vec3(.07, .52, .32), code[i]);
          c = over(vec4(tint, (1. - smoothstep(-e, e, d)) * (.08 + .07 * smoothstep(-1.4, 0., d))), c);
          c = over(vec4(tint, (1. - smoothstep(.02, .02 + e * 1.4, abs(d))) * .75), c);
        }
        float r = distance(p, spot.xy);
        c = over(vec4(hue, spot.z * (.34 * exp(-r * r * .28) + .22 * smoothstep(.12, .0, abs(r - 1.2 - fract(time * .45) * 1.9)) * (1. - fract(time * .45)))), c);
        gl_FragColor = c;
      }`),
  }), []);
  useFrame(({ clock }, delta) => {
    const u = material.uniforms;
    const p = now.current;
    u.time.value = clock.elapsedTime;
    u.hue.value.set(hue).convertLinearToSRGB();
    const s = u.spot.value as THREE.Vector3;
    if (p) { const [x, z] = AT[p.stop]; s.set(glide(s.x, x, 6, delta), glide(s.y, z, 6, delta), glide(s.z, 1, 3, delta)); } else s.z = glide(s.z, 0, 3, delta);
  });
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1, 0.014, -1]} material={material} renderOrder={-3}><planeGeometry args={[27, 18.6]} /></mesh>
      <Words at={[0, 4.98]} width={3.1} color="#0d4fae">{LABELS[lang][0]}</Words>
      <Words at={[4.35, 4.98]} width={3.1} color="#0d5f3b">{LABELS[lang][1]}</Words>
      <Words at={[-9.6, -0.95]} width={2.7} color="#0d5f3b">{LABELS[lang][2]}</Words>
    </>
  );
}

/** Words painted on the floor. */
function Words({ at: [x, z], width, color, children }: { at: [number, number]; width: number; color: string; children: ReactNode }) {
  const map = useDrawing(768, 128, (c) => { c.fillStyle = color; c.font = `600 88px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(children), 384, 66, 760); }, String(children));
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.024, z]} renderOrder={-1}><planeGeometry args={[width, width / 6]} /><meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} /></mesh>;
}
