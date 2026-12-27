"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { generateMagicSquareNoise, GTAOShader } from "three/addons/shaders/GTAOShader.js";

const VERTEX = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const step = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const target = (options?: THREE.RenderTargetOptions) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...options });

/** Draws the scene as a camera would see it: soft shade where things meet, and a glow around light. The scene itself is drawn once; shade and glow are worked out from that picture at half its size, and all of it is put together in one go. `plain` leaves both out, for a slow computer. Nothing shows before the scene is `whole` and the graphics card has seen every part of it. */
export default function Effects({ plain, whole, onReady }: { plain?: boolean; whole: boolean; onReady?: () => void }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const fx = useMemo(() => {
    const picture = target({ samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1) }); // only this one has its edges smoothed
    const [shade, across, down, small] = [target(), target(), target(), target()];
    const find = new THREE.ShaderMaterial({ // how much of the surroundings is in the way: red; how far off this point is: green
      ...GTAOShader, uniforms: THREE.UniformsUtils.clone(GTAOShader.uniforms), depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      defines: { ...GTAOShader.defines, NORMAL_VECTOR_TYPE: 0, FRAGMENT_OUTPUT: "vec4(1. - ao, viewPos.z, 0., 1.)" },
    });
    for (const [k, value] of Object.entries({ tDepth: picture.depthTexture, tNoise: generateMagicSquareNoise(), radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: 1.1, distanceFallOff: 1 })) find.uniforms[k].value = value;
    const even = step(`
      varying vec2 vUv; uniform sampler2D map; uniform vec2 way;
      void main() { // the pattern of the samples repeats every 5 points, so 5 points together show none of it; a point much nearer or further is another thing
        vec2 here = texture2D(map, vUv).rg; vec2 sum = vec2(here.r, 1.);
        for (int i = -2; i <= 2; i++) if (i != 0) { vec2 s = texture2D(map, vUv + way * float(i)).rg; float w = max(0., 1. - abs(s.g - here.g) * 1.6); sum += vec2(s.r * w, w); }
        gl_FragColor = vec4(sum.r / sum.g, here.g, 0., 1.);
      }`, { map: { value: null }, way: { value: new THREE.Vector2() } });
    const copy = step("varying vec2 vUv; uniform sampler2D map; void main() { gl_FragColor = texture2D(map, vUv); }", { map: { value: picture.texture } });
    const glow = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.4, 1.9);
    glow.blendMaterial.blending = THREE.NoBlending; // leaves the glow alone in `small`, not on top of the picture
    const mix = step(`
      varying vec2 vUv; uniform sampler2D picture, shade, glow; uniform float on;
      void main() {
        gl_FragColor = texture2D(picture, vUv);
        if (on > 0.) gl_FragColor.rgb = gl_FragColor.rgb * (1. - texture2D(shade, vUv).r) + texture2D(glow, vUv).rgb;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { picture: { value: picture.texture }, shade: { value: down.texture }, glow: { value: small.texture }, on: { value: 1 } });
    const quad = new FullScreenQuad();
    const draw = (material: THREE.Material, to: THREE.WebGLRenderTarget | null) => { quad.material = material; gl.setRenderTarget(to); quad.render(gl); };
    const blur = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, x: number, y: number) => { even.uniforms.map.value = from.texture; even.uniforms.way.value.set(x / from.width, y / from.height); draw(even, to); };
    gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // asking for errors makes the page wait for the graphics card
    return {
      /** Gets the graphics card ready for one part after the other, also for what is hidden now, with a picture of the page in between. Done at once, the page would stand still. */
      async prepare(stopped: () => boolean) {
        const parts = scene.children.filter((o) => !(o instanceof THREE.Light));
        const turn = () => new Promise(requestAnimationFrame);
        for (const part of parts) {
          gl.setRenderTarget(picture); // the shaders depend on where the picture goes
          gl.compile(part, camera, scene);
          await turn();
          if (stopped()) return;
        }
        gl.setRenderTarget(picture);
        await gl.compileAsync(scene, camera);
        for (const part of parts) {
          if (stopped()) return;
          const before = new Map<THREE.Object3D, boolean>();
          const show = (o: THREE.Object3D, visible: boolean) => { before.set(o, o.visible); o.visible = visible; };
          parts.forEach((o) => { if (o !== part) show(o, false); });
          part.traverse((o) => show(o, true));
          gl.setRenderTarget(picture);
          gl.render(scene, camera);
          before.forEach((visible, o) => { o.visible = visible; });
          await turn();
        }
      },
      resize(width: number, height: number) {
        picture.setSize(width, height);
        const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)];
        [shade, across, down, small].forEach((t) => t.setSize(w, h));
        glow.setSize(w, h);
        find.uniforms.resolution.value.set(w, h);
      },
      render(delta: number, plain?: boolean) {
        gl.setRenderTarget(picture);
        gl.render(scene, camera);
        mix.uniforms.on.value = plain ? 0 : 1;
        if (!plain) {
          const u = find.uniforms, cam = camera as THREE.PerspectiveCamera;
          u.cameraNear.value = cam.near;
          u.cameraFar.value = cam.far;
          u.cameraProjectionMatrix.value.copy(cam.projectionMatrix);
          u.cameraProjectionMatrixInverse.value.copy(cam.projectionMatrixInverse);
          draw(find, shade);
          blur(shade, across, 1, 0);
          blur(across, down, 0, 1);
          draw(copy, small);
          glow.render(gl, small, small, delta, false);
        }
        draw(mix, null);
      },
      dispose() { [picture, shade, across, down, small, find, even, copy, mix, glow, quad, find.uniforms.tNoise.value].forEach((x) => x.dispose()); },
    };
  }, [gl, scene, camera]);
  useEffect(() => () => fx.dispose(), [fx]);
  useLayoutEffect(() => fx.resize(gl.domElement.width, gl.domElement.height), [fx, gl, size, viewport.dpr]);
  const ready = useRef(false);
  const told = useRef(onReady);
  told.current = onReady;
  useEffect(() => {
    if (!whole) return;
    let stopped = false;
    ready.current = false;
    fx.prepare(() => stopped).then(() => {
      if (stopped) return;
      ready.current = true;
      told.current?.();
    });
    return () => { stopped = true; };
  }, [fx, whole]);
  useFrame((_, delta) => { if (ready.current) fx.render(delta, plain); }, 1);
  return null;
}
