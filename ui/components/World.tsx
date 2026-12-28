"use client";

import { memo, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { WAY } from "@/lib/route";

type V3 = [x: number, y: number, z: number];
type Part = [shape: THREE.BufferGeometry, color: string, at?: V3, turn?: V3, scale?: V3];

/** Many coloured parts as one shape, so a whole street costs the graphics card a single draw. */
export function mould(parts: Part[]): THREE.BufferGeometry {
  return mergeGeometries(parts.map(([shape, color, at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1]]) => {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    g.deleteAttribute("uv");
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale)));
    const { r, g: green, b } = new THREE.Color(color);
    g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [r, green, b]).flat(), 3));
    return g;
  }));
}
export const TOY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const soft = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r);
const ball = (r: number, detail = 20) => new THREE.SphereGeometry(r, detail, detail);
const pill = (r: number, length: number) => new THREE.CapsuleGeometry(r, length, 6, 14);
const dome = (r: number) => new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);

// ---- people and riders ----------------------------------------------------------
const SKIN = "#f0c199";
/** A person, looking towards +z, 1 unit tall. */
export const person = (shirt: string, hat: string, arms = true) => mould([
  [pill(0.06, 0.16), "#39404f", [-0.08, 0.14, 0]], [pill(0.06, 0.16), "#39404f", [0.08, 0.14, 0]],
  [pill(0.155, 0.2), shirt, [0, 0.44, 0]],
  ...(arms ? [[pill(0.05, 0.2), shirt, [-0.2, 0.46, 0.02], [0, 0, -0.25]], [pill(0.05, 0.2), shirt, [0.2, 0.46, 0.02], [0, 0, 0.25]]] as Part[] : []),
  [ball(0.15), SKIN, [0, 0.8, 0]], [dome(0.172), hat, [0, 0.82, -0.01]], [box(0.2, 0.025, 0.12), hat, [0, 0.83, 0.17]],
  [ball(0.02, 8), "#2a2320", [-0.055, 0.79, 0.142]], [ball(0.02, 8), "#2a2320", [0.055, 0.79, 0.142]],
]);

/** A shipper on a scooter, riding towards +x. */
export const rider = (shirt: string, scooter: string, load?: string) => mould([
  ...[-0.5, 0.5].flatMap((x): Part[] => [[new THREE.TorusGeometry(0.15, 0.06, 10, 22), "#24262c", [x, 0.21, 0]], [new THREE.CylinderGeometry(0.1, 0.1, 0.08, 14), "#cfd4dc", [x, 0.21, 0], [Math.PI / 2, 0, 0]]]),
  [soft(0.56, 0.09, 0.26, 0.03), scooter, [0.04, 0.27, 0]], [soft(0.58, 0.3, 0.3, 0.1), scooter, [-0.32, 0.45, 0]], [soft(0.52, 0.09, 0.27, 0.04), "#2b2d34", [-0.3, 0.64, 0]],
  [soft(0.1, 0.56, 0.34, 0.05), scooter, [0.4, 0.5, 0], [0, 0, 0.2]], [soft(0.34, 0.07, 0.17, 0.03), scooter, [0.5, 0.4, 0]],
  [new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), "#2b2d34", [0.32, 0.84, 0], [Math.PI / 2, 0, 0]], [ball(0.075, 12), "#fff3c2", [0.44, 0.76, 0]],
  [box(0.42, 0.04, 0.38), "#2b2d34", [-0.74, 0.64, 0]],
  ...[-0.12, 0.12].map((z): Part => [pill(0.065, 0.3), "#39404f", [-0.04, 0.53, z], [0, 0, 0.5]]),
  [pill(0.16, 0.24), shirt, [-0.22, 0.95, 0], [0, 0, -0.12]],
  ...[-0.2, 0.2].map((z): Part => [pill(0.05, 0.34), shirt, [0.08, 0.97, z], [0, 0, 1.17]]),
  [ball(0.15), SKIN, [-0.17, 1.34, 0]], [dome(0.185), "#ffffff", [-0.18, 1.35, 0]], [box(0.12, 0.025, 0.2), "#ffffff", [0.01, 1.36, 0]],
  ...(load ? [[soft(0.46, 0.42, 0.44, 0.04), load, [-0.74, 0.88, 0]] as Part] : []),
]);
export const RIDER = 1.15; // the shipper is drawn this much larger, to be made out from above

/** What the sorting floor stands on: a plinth, as under an architect's model, with the lane the answer goes back on. */
const Plinth = memo(function Plinth() {
  const [plinth, lane] = useMemo(() => {
    const [x0, z0, x1, z1, r] = [-12.6, -10.4, 14.7, 8.4, 1.3];
    const outline = new THREE.Shape();
    outline.moveTo(x0 + r, -z0);
    outline.absarc(x1 - r, -z0 - r, r, Math.PI / 2, 0, true);
    outline.absarc(x1 - r, -z1 + r, r, 0, -Math.PI / 2, true);
    outline.absarc(x0 + r, -z1 + r, r, -Math.PI / 2, -Math.PI, true);
    outline.absarc(x0 + r, -z0 - r, r, Math.PI, Math.PI / 2, true);
    const slab = new THREE.ExtrudeGeometry(outline, { depth: 0.55, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2).translate(0, -0.55, 0);
    const middle = [[10.7, 2], ...WAY, [-9.6, 6.75]].map(([x, z]) => new THREE.Vector2(x, -z));
    const edge = (off: number) => middle.map((p, i) => { const d = middle[Math.min(i + 1, middle.length - 1)].clone().sub(middle[Math.max(i - 1, 0)]).normalize(); return new THREE.Vector2(p.x - d.y * off, p.y + d.x * off); });
    return [slab, new THREE.ShapeGeometry(new THREE.Shape([...edge(0.72), ...edge(-0.72).reverse()])).rotateX(-Math.PI / 2)];
  }, []);
  return (
    <>
      <mesh geometry={plinth} castShadow receiveShadow><meshStandardMaterial color="#cbd9ea" roughness={0.85} /></mesh>
      <mesh geometry={lane} position={[0, 0.01, 0]} receiveShadow><meshStandardMaterial color="#a9bdd8" roughness={0.9} /></mesh>
    </>
  );
});
export default Plinth;
