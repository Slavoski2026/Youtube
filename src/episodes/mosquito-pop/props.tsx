/**
 * Sets and props for "What If Every Mosquito Exploded at Once?" (ep. 8).
 * Everything rests on y = 0 (or the surface named) with its real extents and follows the kit detail level.
 * Small creatures are exaggerated in size (NOT TO SCALE) so they read in a 9:16 frame.
 */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { BoxG, ConeG, CylG, IcoG } from "../../slavoski/detail";
import { ToonEyes, type Face } from "../../slavoski/critters";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, ease, noise1, type V3 } from "../../slavoski/noise";
import { mix, P } from "../../slavoski/palette";
import { DIM, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel, CANVAS_FONT } from "../../slavoski/screens";
import { Strut } from "../no-work-2036/props";

const tmp = new THREE.Object3D();
const tmpColor = new THREE.Color();

// ================================================================ mosquito

const BUG = { dark: "#2B2622", band: "#D9D3C6", eye: "#5A1E1E", wing: "#DCEBFF", leg: "#3A332E" };

/**
 * A tiger mosquito, ≈ 1 unit long at scale 1, facing +Z. Body centre at the origin; when `landed`, its feet
 * reach y = -0.35 (so place it 0.35 × scale above the surface). `t` beats the wings while flying.
 * `ghost` > 0 draws it see-through (a missing pollinator).
 */
export const Mosquito: React.FC<{ position: V3; yaw?: number; pitch?: number; scale?: number; t: number; landed?: boolean; ghost?: number }> = ({
  position,
  yaw = 0,
  pitch = 0,
  scale = 1,
  t,
  landed = false,
  ghost = 0,
}) => {
  const mat = (c: string) =>
    ghost > 0 ? <meshBasicMaterial color={mix(c, P.ghost, 0.6)} transparent opacity={ghost} depthWrite={false} toneMapped={false} /> : <Flat color={c} />;
  const flap = landed ? 0 : Math.sin(t * 90) * 0.55;
  const legs: { a: V3; k: V3; f: V3 }[] = [];
  for (const sx of [1, -1]) {
    [0.12, 0.03, -0.06].forEach((z, i) => {
      const fwd = i === 0 ? 0.32 : i === 1 ? 0.0 : -0.38;
      legs.push(
        landed
          ? { a: [sx * 0.07, -0.08, z], k: [sx * 0.42, 0.16, z + fwd * 0.6], f: [sx * 0.62, -0.35, z + fwd * 1.3] }
          : { a: [sx * 0.07, -0.08, z], k: [sx * 0.22, -0.2, z + fwd * 0.3 - 0.1], f: [sx * 0.28, -0.55, z + fwd * 0.4 - 0.35] },
      );
    });
  }
  return (
    <group position={position} rotation={[pitch, yaw, 0]} scale={scale}>
      {/* thorax and head */}
      <mesh position={[0, 0, 0.05]} scale={[1, 1.1, 1.2]} castShadow={!ghost}>
        <IcoG args={[0.15, 1]} />
        {mat(BUG.dark)}
      </mesh>
      <mesh position={[0, 0.06, 0.05]} scale={[0.25, 0.25, 1.1]}>
        <IcoG args={[0.15, 1]} />
        {mat(BUG.band)}
      </mesh>
      <mesh position={[0, -0.01, 0.27]}>
        <IcoG args={[0.085, 1]} />
        {mat(BUG.dark)}
      </mesh>
      {[1, -1].map((sx) => (
        <mesh key={sx} position={[sx * 0.055, 0.01, 0.31]}>
          <IcoG args={[0.05, 1]} />
          {mat(BUG.eye)}
        </mesh>
      ))}
      {/* proboscis and antennae */}
      <group position={[0, -0.04, 0.33]} rotation={[0.55, 0, 0]}>
        <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <CylG args={[0.006, 0.014, 0.32, 5]} />
          {mat(BUG.dark)}
        </mesh>
      </group>
      {[1, -1].map((sx) => (
        <group key={sx} position={[sx * 0.03, 0.04, 0.33]} rotation={[-0.5, sx * 0.35, 0]}>
          <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <CylG args={[0.005, 0.01, 0.2, 4]} />
            {mat(BUG.leg)}
          </mesh>
        </group>
      ))}
      {/* striped abdomen, tail slightly up */}
      <group position={[0, 0.0, -0.1]} rotation={[-0.12, 0, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0, 0, -0.08 - i * 0.12]} scale={[1, 0.9, 1.25]}>
            <IcoG args={[0.1 - i * 0.012, 1]} />
            {mat(i % 2 ? BUG.band : BUG.dark)}
          </mesh>
        ))}
      </group>
      {/* wings (flat, translucent), folded back when landed */}
      {[1, -1].map((sx) => (
        <group key={sx} position={[sx * 0.05, 0.11, 0.02]} rotation={[0, sx * (landed ? 0.12 : 0.55), sx * flap]}>
          <mesh position={[0, 0, -0.3]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.22, 1, 1]}>
            <circleGeometry args={[0.32, 10]} />
            <meshBasicMaterial color={BUG.wing} transparent opacity={(ghost > 0 ? ghost : 1) * 0.42} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* six long legs */}
      {legs.map((l, i) => (
        <React.Fragment key={i}>
          <Strut a={l.a} b={l.k} w={0.022} color={BUG.leg} />
          <Strut a={l.k} b={l.f} w={0.016} color={i % 2 ? BUG.band : BUG.leg} />
        </React.Fragment>
      ))}
    </group>
  );
};

/**
 * A mosquito bursting: a white-amber flash, then tiny dark and pale shards flying out, slowing, falling
 * and fading. `k` = seconds since the pop. Sized for a mosquito of `scale` (as in `Mosquito`).
 */
export const PopBurst: React.FC<{ position: V3; k: number; scale?: number; seed?: string; count?: number; floor?: number }> = ({
  position,
  k,
  scale = 1,
  seed = "pop",
  count = 22,
  floor = -Infinity,
}) => {
  if (k < 0 || k > 1.6) return null;
  const flash = Math.max(0, 1 - k / 0.18);
  return (
    <group position={position}>
      {flash > 0 ? (
        <>
          <mesh scale={scale * (0.4 + k * 4)}>
            <IcoG args={[0.5, 1]} />
            <Glow color="#FFF4D8" opacity={flash * 0.85} additive />
          </mesh>
          <Halo size={scale * 4.5} color="#FFD27A" opacity={flash * 0.9} />
        </>
      ) : null}
      {Array.from({ length: count }, (_, i) => {
        const u = random(`${seed}u${i}`) * 2 - 1;
        const a = random(`${seed}a${i}`) * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        const sp = scale * (1.2 + random(`${seed}s${i}`) * 1.6);
        const out = sp * (1 - Math.exp(-k * 5)) * 0.9;
        const drop = 0.6 * scale * k * k;
        const y = Math.max(floor - position[1], u * out - drop);
        const s = scale * (0.025 + random(`${seed}z${i}`) * 0.05);
        const wing = i % 5 === 0;
        const o = 1 - clamp01((k - 0.7) / 0.9);
        return (
          <mesh key={i} position={[r * Math.cos(a) * out, y, r * Math.sin(a) * out]} rotation={[k * 9 + i, k * 6, i]} scale={wing ? [s * 2.2, s * 0.3, s * 1.4] : [s, s, s]}>
            <BoxG args={[1, 1, 1]} />
            {wing ? (
              <meshBasicMaterial color={BUG.wing} transparent opacity={o * 0.6} toneMapped={false} />
            ) : (
              <meshLambertMaterial color={i % 3 === 0 ? BUG.band : BUG.dark} flatShading transparent={o < 1} opacity={o} />
            )}
          </mesh>
        );
      })}
    </group>
  );
};

// ================================================================ swarms

/**
 * A buzzing swarm: `count` tiny bodies in an ellipsoid around `center` (radii `size`), each jittering on its
 * own seeded path. With `popAt` (seconds, scene time) every body bursts within `popSpread` seconds:
 * it vanishes and leaves a brief sparkle. Instanced, so thousands are cheap.
 */
export const Swarm: React.FC<{
  center: V3;
  size: V3;
  count?: number;
  t: number;
  body?: number;
  color?: string;
  popAt?: number;
  popSpread?: number;
  sparkle?: string;
  seed?: string;
}> = ({ center, size, count = 400, t, body = 0.12, color = "#1E1A1C", popAt, popSpread = 0.6, sparkle = "#FFE3A0", seed = "swarm" }) => {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // uniform-ish in a ball, denser toward the middle
        const u = random(`${seed}u${i}`) * 2 - 1;
        const a = random(`${seed}a${i}`) * Math.PI * 2;
        const rr = Math.cbrt(random(`${seed}r${i}`)) * (0.55 + 0.45 * random(`${seed}q${i}`));
        const r = Math.sqrt(1 - u * u);
        return {
          p: [r * Math.cos(a) * rr * size[0], u * rr * size[1], r * Math.sin(a) * rr * size[2]] as V3,
          ph: random(`${seed}p${i}`) * 100,
          pop: random(`${seed}t${i}`),
        };
      }),
    [count, size, seed],
  );
  useLayoutEffect(() => {
    const b = bodies.current;
    const s = sparks.current;
    if (!b || !s) return;
    pts.forEach((q, i) => {
      const jx = noise1(`${seed}x${i}`, t * 2.2 + q.ph) * size[0] * 0.18;
      const jy = noise1(`${seed}y${i}`, t * 2.6 + q.ph) * size[1] * 0.18;
      const jz = noise1(`${seed}z${i}`, t * 2.2 + q.ph) * size[2] * 0.18;
      const at = popAt === undefined ? Infinity : popAt + q.pop * popSpread;
      const alive = t < at;
      tmp.position.set(center[0] + q.p[0] + jx, center[1] + q.p[1] + jy, center[2] + q.p[2] + jz);
      tmp.rotation.set(0, q.ph, 0);
      tmp.scale.setScalar(alive ? body : 0.0001);
      tmp.updateMatrix();
      b.setMatrixAt(i, tmp.matrix);
      const k = t - at;
      const sk = k >= 0 && k < 0.3 ? Math.sin((k / 0.3) * Math.PI) : 0;
      tmp.scale.setScalar(Math.max(0.0001, sk * body * 3.2));
      tmp.updateMatrix();
      s.setMatrixAt(i, tmp.matrix);
    });
    b.instanceMatrix.needsUpdate = true;
    s.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, pts.length]} key={`b${pts.length}`}>
        <boxGeometry args={[0.7, 0.55, 1.3]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={sparks} args={[undefined, undefined, pts.length]} key={`s${pts.length}`}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={sparkle} toneMapped={false} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};

// ================================================================ swamp set

/** Calm water: a big flat plane, a sun glint strip and a few expanding ripple rings. */
export const Water: React.FC<{ t: number; color?: string; size?: number; glint?: string; glintX?: number; ripples?: V3[]; opacity?: number }> = ({
  t,
  color = "#2C4A55",
  size = 700,
  glint,
  glintX = 0,
  ripples = [],
  opacity = 1,
}) => (
  <group>
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshLambertMaterial color={color} flatShading transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
    </mesh>
    {glint ? (
      <mesh position={[glintX, 0.02, -150]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 300]} />
        <Glow color={glint} opacity={0.32} />
      </mesh>
    ) : null}
    {ripples.map((r, i) => {
      const k = ((t * 0.5 + i * 0.37) % 1 + 1) % 1;
      return (
        <mesh key={i} position={[r[0], 0.03, r[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3 + k * 2.2, 0.38 + k * 2.2, 18]} />
          <meshBasicMaterial color="#C8D8E0" transparent opacity={(1 - k) * 0.35} toneMapped={false} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** A cluster of cattail reeds around `position` (stems rise from y = -0.2, below the waterline). */
export const Reeds: React.FC<{ position: V3; count?: number; radius?: number; height?: number; seed?: string; t?: number }> = ({
  position,
  count = 14,
  radius = 1.4,
  height = 3.2,
  seed = "reed",
  t = 0,
}) => (
  <group position={position}>
    {Array.from({ length: count }, (_, i) => {
      const a = random(`${seed}a${i}`) * Math.PI * 2;
      const d = Math.sqrt(random(`${seed}d${i}`)) * radius;
      const h = height * (0.55 + random(`${seed}h${i}`) * 0.6);
      const lean = (random(`${seed}l${i}`) - 0.5) * 0.25 + Math.sin(t * 1.3 + i) * 0.03;
      const head = random(`${seed}c${i}`) < 0.45;
      return (
        <group key={i} position={[Math.cos(a) * d, -0.2, Math.sin(a) * d]} rotation={[lean * 0.6, a, lean]}>
          <mesh position={[0, h / 2, 0]}>
            <BoxG args={[0.07, h, 0.07]} />
            <Flat color={i % 3 ? "#5E7A3A" : "#7A8E46"} />
          </mesh>
          {head ? (
            <mesh position={[0, h * 0.82, 0]}>
              <CylG args={[0.11, 0.11, h * 0.16, 6]} />
              <Flat color="#6A4A2E" />
            </mesh>
          ) : null}
        </group>
      );
    })}
  </group>
);

/** A bald-cypress-like swamp tree: flared trunk, flat canopy layers and hanging moss. Base at y = -0.2. */
export const SwampTree: React.FC<{ position: V3; scale?: number; seed?: string; color?: string }> = ({ position, scale = 1, seed = "st", color = "#3E5A3A" }) => {
  const h = 8 + random(`${seed}h`) * 4;
  return (
    <group position={position} scale={scale} rotation={[0, random(`${seed}y`) * 6, 0]}>
      <mesh position={[0, 1.0, 0]} castShadow>
        <CylG args={[0.45, 1.25, 2.4, 7]} />
        <Flat color="#4A3A2E" />
      </mesh>
      <mesh position={[0, h / 2 + 1.6, 0]} castShadow>
        <CylG args={[0.22, 0.45, h, 6]} />
        <Flat color="#4A3A2E" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[(random(`${seed}x${i}`) - 0.5) * 2, h + 0.8 - i * 1.6, (random(`${seed}z${i}`) - 0.5) * 2]} scale={[1, 0.38, 1]} castShadow>
          <IcoG args={[2.6 - i * 0.2 + random(`${seed}s${i}`), 1]} />
          <Flat color={i === 1 ? P.leafDark : color} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + random(`${seed}m${i}`);
        return (
          <mesh key={`m${i}`} position={[Math.cos(a) * 1.8, h - 1.6 - random(`${seed}mh${i}`), Math.sin(a) * 1.8]} rotation={[Math.PI, 0, 0]}>
            <ConeG args={[0.32, 2.2, 4]} />
            <Flat color="#7E8A72" />
          </mesh>
        );
      })}
    </group>
  );
};

/** A lily pad (a notched disc) with an optional flower, floating at y = 0.03. */
export const LilyPad: React.FC<{ position: V3; r?: number; yaw?: number; flower?: boolean }> = ({ position, r = 0.9, yaw = 0, flower = false }) => (
  <group position={[position[0], 0.03, position[2]]} rotation={[0, yaw, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[r, 10, 0.25, Math.PI * 2 - 0.5]} />
      <Flat color="#3E7D45" />
    </mesh>
    {flower ? (
      <group position={[r * 0.2, 0.12, r * 0.1]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.cos(i) * 0.14, 0.04, Math.sin(i) * 0.14]} rotation={[0.6 * Math.cos(i), 0, 0.6 * Math.sin(i)]} scale={[0.5, 0.25, 1]}>
            <IcoG args={[0.22, 0]} />
            <Flat color="#F2D6E2" />
          </mesh>
        ))}
        <mesh position={[0, 0.1, 0]}>
          <IcoG args={[0.08, 0]} />
          <Flat color={P.amber} />
        </mesh>
      </group>
    ) : null}
  </group>
);

/** DOCK: plank deck along -z from the shore, deck top at y = DOCK.top. The hero stands near its end (z ≈ 0). */
export const DOCK = { top: 0.9, w: 2.6, z0: -2.2, z1: 16 };
export const Dock: React.FC = () => (
  <group>
    {Array.from({ length: 22 }, (_, i) => {
      const z = DOCK.z0 + 0.4 + i * ((DOCK.z1 - DOCK.z0) / 22);
      return (
        <mesh key={i} position={[0, DOCK.top - 0.09, z]} castShadow receiveShadow>
          <BoxG args={[DOCK.w, 0.18, ((DOCK.z1 - DOCK.z0) / 22) * 0.92]} />
          <Flat color={i % 3 ? "#7A5A3E" : "#6A4C34"} />
        </mesh>
      );
    })}
    {[DOCK.z0 + 0.3, 4, 10, DOCK.z1 - 0.3].flatMap((z) =>
      [-1, 1].map((sx) => (
        <mesh key={`${z}${sx}`} position={[sx * (DOCK.w / 2 - 0.12), DOCK.top / 2 - 0.4, z]} castShadow>
          <CylG args={[0.14, 0.16, DOCK.top + 1.0, 6]} />
          <Flat color="#4A3A2E" />
        </mesh>
      )),
    )}
    {/* end posts stick up as mooring bollards */}
    {[-1, 1].map((sx) => (
      <mesh key={sx} position={[sx * (DOCK.w / 2 - 0.12), DOCK.top + 0.35, DOCK.z0 + 0.3]} castShadow>
        <CylG args={[0.15, 0.15, 0.7, 6]} />
        <Flat color="#4A3A2E" />
      </mesh>
    ))}
  </group>
);

/**
 * The swamp: water, a dock at the origin (end at z = DOCK.z0), reed clusters, cypress trees around and a
 * distant treeline ring so no background is ever empty. `sun` places a low sun disc + glint.
 */
export const Swamp: React.FC<{ t: number; water?: string; tree?: string; sun?: V3 | null; sunColor?: string; dock?: boolean; seed?: string; ripples?: V3[]; glint?: boolean }> = ({
  t,
  water = "#3A3A55",
  tree = "#3E5A3A",
  sun = null,
  sunColor = "#FFC27A",
  glint = true,
  dock = true,
  seed = "swamp",
  ripples,
}) => (
  <group>
    <Water t={t} color={water} glint={sun && glint ? sunColor : undefined} glintX={sun ? sun[0] * 0.6 : 0} ripples={ripples ?? [[-6, 0, -12], [7, 0, -20], [-12, 0, -30]]} />
    {dock ? <Dock /> : null}
    {/* reeds in the foreground and along the banks */}
    {([
      [-5.5, 0, -4],
      [4.6, 0, -6.5],
      [-9, 0, -16],
      [10, 0, -14],
      [-3.5, 0, -26],
      [14, 0, -30],
      [-16, 0, -6],
      [16, 0, 2],
      [-14, 0, 6],
      [6, 0, 8],
    ] as V3[]).map((p, i) => (
      <Reeds key={i} position={p} seed={`${seed}r${i}`} t={t} radius={1.2 + (i % 3) * 0.5} height={2.6 + (i % 2) * 1.2} />
    ))}
    {([
      [-14, -24, 1.1],
      [12, -36, 1.3],
      [-24, -44, 1.4],
      [26, -18, 1.2],
      [-30, -10, 1.0],
      [2, -58, 1.5],
      [30, -50, 1.3],
      [-40, -60, 1.6],
      [22, 8, 1.1],
      [-24, 12, 1.0],
    ] as [number, number, number][]).map(([x, z, s], i) => (
      <SwampTree key={i} position={[x, -0.2, z]} scale={s} seed={`${seed}t${i}`} color={tree} />
    ))}
    {/* distant treeline all around */}
    {Array.from({ length: 34 }, (_, i) => {
      const a = (i / 34) * Math.PI * 2;
      const r = 95 + random(`${seed}tl${i}`) * 25;
      return <SwampTree key={`f${i}`} position={[Math.cos(a) * r, -0.2, Math.sin(a) * r]} scale={1.8 + random(`${seed}ts${i}`)} seed={`${seed}f${i}`} color={tree} />;
    })}
    {([
      [-3, -9],
      [-1.5, -13],
      [3.2, -11],
      [-7, -20],
      [5, -24],
      [1, -17],
      [-4.5, -31],
    ] as [number, number][]).map(([x, z], i) => (
      <LilyPad key={i} position={[x, 0, z]} r={0.7 + (i % 3) * 0.3} yaw={i * 1.7} flower={i % 3 === 0} />
    ))}
    {sun ? (
      <>
        <mesh position={sun}>
          <circleGeometry args={[9, 16]} />
          <Glow color="#FFE2B0" fog={false} />
        </mesh>
        <Halo position={[sun[0], sun[1], sun[2] + 1]} size={90} color={sunColor} opacity={0.55} />
      </>
    ) : null}
  </group>
);

// ================================================================ the giant cereal bowl (generic, no branding)

/** A giant plain cereal bowl (rim radius 8, height 5) full of milk and puffed rice that hops and crackles. */
export const BOWL = { r: 8, h: 5, milk: 4.3 };
export const CerealBowl: React.FC<{ position: V3; t: number; pop?: number; seed?: string }> = ({ position, t, pop = 1, seed = "rice" }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(3.6, 0),
      new THREE.Vector2(4.0, 0.4),
      new THREE.Vector2(5.8, 1.6),
      new THREE.Vector2(7.2, 3.3),
      new THREE.Vector2(BOWL.r, BOWL.h),
      new THREE.Vector2(BOWL.r - 0.35, BOWL.h),
      new THREE.Vector2(6.9, 3.4),
      new THREE.Vector2(0.01, 0.4),
    ];
    const g = new THREE.LatheGeometry(pts, 22);
    return g.toNonIndexed();
  }, []);
  const puffs = useMemo(
    () =>
      Array.from({ length: 260 }, (_, i) => {
        const a = random(`${seed}a${i}`) * Math.PI * 2;
        const d = Math.sqrt(random(`${seed}d${i}`)) * (BOWL.r - 1.3);
        return { x: Math.cos(a) * d, z: Math.sin(a) * d, ph: random(`${seed}p${i}`), yaw: random(`${seed}y${i}`) * 6, c: random(`${seed}c${i}`) };
      }),
    [seed],
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    puffs.forEach((q, i) => {
      // each puff hops on its own rhythm (quick, small jumps) while `pop` is on
      const cyc = (t * 2.4 + q.ph * 7) % 1;
      const hop = pop * (cyc < 0.22 ? Math.sin((cyc / 0.22) * Math.PI) * (0.35 + q.ph * 0.6) : 0);
      tmp.position.set(q.x, BOWL.milk + 0.12 + hop, q.z);
      tmp.rotation.set(hop * 3, q.yaw + hop * 2, 0);
      tmp.scale.set(0.32, 0.22, 0.5);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
      m.setColorAt(i, tmpColor.set(q.c < 0.5 ? "#E2BE78" : q.c < 0.8 ? "#EBCB8A" : "#CFA460"));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <group position={position}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshLambertMaterial color="#EDE6D6" flatShading side={THREE.DoubleSide} />
      </mesh>
      {/* a blue band near the rim */}
      <mesh position={[0, BOWL.h - 0.9, 0]}>
        <CylG args={[BOWL.r - 0.18, BOWL.r - 0.42, 0.45, 22, 1, true]} />
        <meshLambertMaterial color="#24748F" flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, BOWL.milk, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7.45, 22]} />
        <Flat color="#F4F1EA" />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, puffs.length]} castShadow>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
    </group>
  );
};

// ================================================================ pond creatures (cartoon faces)

const FROG = { body: "#4F8F4A", dark: "#3A6E3A", belly: "#C9D29A", tongue: "#E06A7A" };

/**
 * A cartoon frog, ≈ 1.2 wide at scale 1, sitting on y = 0 and facing +Z. `tongue` 0..1 shoots a tongue of
 * length `reach` along `aim` (frog-local direction). `throat` puffs the throat sac.
 */
export const Frog: React.FC<{ position: V3; yaw?: number; scale?: number; face?: Face; tongue?: number; reach?: number; aim?: V3; throat?: number; mouth?: number; hop?: number }> = ({
  position,
  yaw = 0,
  scale = 1,
  face,
  tongue = 0,
  reach = 2,
  aim = [0, 0.3, 1],
  throat = 0,
  mouth = 0,
  hop = 0,
}) => {
  const len = Math.hypot(...aim) || 1;
  const dir = new THREE.Vector3(aim[0] / len, aim[1] / len, aim[2] / len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  const L = reach * tongue;
  return (
    <group position={[position[0], position[1] + hop, position[2]]} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, 0.36, 0]} rotation={[-0.22, 0, 0]} scale={[1.15, 0.62, 1.05]} castShadow>
        <IcoG args={[0.52, 1]} />
        <Flat color={FROG.body} />
      </mesh>
      <mesh position={[0, 0.24, 0.3]} scale={[0.85, 0.4, 0.6]}>
        <IcoG args={[0.5, 1]} />
        <Flat color={FROG.belly} />
      </mesh>
      {/* eye bumps with toon eyes */}
      {[1, -1].map((sx) => (
        <mesh key={sx} position={[sx * 0.26, 0.66, 0.24]} castShadow>
          <IcoG args={[0.2, 1]} />
          <Flat color={FROG.body} />
        </mesh>
      ))}
      <group position={[0, 0.7, 0.42]}>
        <ToonEyes face={face} size={0.17} spacing={0.26} browColor={FROG.dark} />
      </group>
      {/* wide mouth */}
      <mesh position={[0, 0.36, 0.55]}>
        <BoxG args={[0.62, 0.03 + mouth * 0.14, 0.06]} />
        <Flat color="#2A1E1A" />
      </mesh>
      {throat > 0 ? (
        <mesh position={[0, 0.2, 0.48]} scale={[1, 0.8, 0.9].map((v) => v * (0.4 + throat * 0.8)) as V3}>
          <IcoG args={[0.26, 1]} />
          <Flat color={FROG.belly} />
        </mesh>
      ) : null}
      {/* legs: front legs down, big folded back legs */}
      {[1, -1].map((sx) => (
        <group key={sx}>
          <mesh position={[sx * 0.32, 0.12, 0.36]} rotation={[0.2, 0, sx * 0.2]}>
            <BoxG args={[0.14, 0.3, 0.14]} />
            <Flat color={FROG.body} />
          </mesh>
          <mesh position={[sx * 0.38, 0.02, 0.48]} rotation={[0, sx * 0.4, 0]}>
            <BoxG args={[0.26, 0.05, 0.22]} />
            <Flat color={FROG.dark} />
          </mesh>
          <mesh position={[sx * 0.56, 0.2, -0.12]} rotation={[0.3, sx * 0.25, 0]} scale={[0.5, 0.55, 1.1]} castShadow>
            <IcoG args={[0.4, 1]} />
            <Flat color={FROG.dark} />
          </mesh>
          <mesh position={[sx * 0.66, 0.02, 0.2]} rotation={[0, sx * 0.3, 0]}>
            <BoxG args={[0.3, 0.05, 0.42]} />
            <Flat color={FROG.dark} />
          </mesh>
        </group>
      ))}
      {L > 0.01 ? (
        <group position={[0, 0.36, 0.56]} quaternion={q}>
          <mesh position={[0, 0, L / 2]}>
            <BoxG args={[0.12, 0.05, L]} />
            <Flat color={FROG.tongue} />
          </mesh>
          <mesh position={[0, 0, L]}>
            <IcoG args={[0.1, 1]} />
            <Flat color={FROG.tongue} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

/** Tip of the frog's tongue in world space (for catching a midge exactly). */
export const frogTongueTip = (position: V3, yaw: number, scale: number, aim: V3, reach: number, tongue: number, hop = 0): V3 => {
  const len = Math.hypot(...aim) || 1;
  const L = reach * tongue;
  const local = new THREE.Vector3(0, 0.36, 0.56).add(new THREE.Vector3(aim[0] / len, aim[1] / len, aim[2] / len).multiplyScalar(L)).multiplyScalar(scale);
  local.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  return [position[0] + local.x, position[1] + hop + local.y, position[2] + local.z];
};

/** A cartoon fish facing +Z (about 1.4 long at scale 1); `mouth` 0..1 opens its round mouth. */
export const Fish: React.FC<{ position: V3; rotation?: V3; scale?: number; face?: Face; mouth?: number; t?: number; color?: string }> = ({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  face,
  mouth = 0,
  t = 0,
  color = "#6F9A8E",
}) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh scale={[0.55, 0.72, 1.25]} castShadow>
      <IcoG args={[0.55, 1]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, -0.18, 0.1]} scale={[0.45, 0.4, 1.0]}>
      <IcoG args={[0.5, 1]} />
      <Flat color="#C9D8C4" />
    </mesh>
    <group position={[0, 0, -0.7]} rotation={[0, Math.sin(t * 7) * 0.35, 0]}>
      <mesh position={[0, 0, -0.25]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.25, 1, 1]}>
        <ConeG args={[0.5, 0.6, 4]} />
        <Flat color={mix(color, "#000000", 0.2)} />
      </mesh>
    </group>
    <mesh position={[0, 0.42, -0.1]} rotation={[0.4, 0, 0]} scale={[0.2, 1, 1]}>
      <ConeG args={[0.3, 0.45, 4]} />
      <Flat color={mix(color, "#000000", 0.2)} />
    </mesh>
    <group position={[0, 0.17, 0.58]}>
      <ToonEyes face={face} size={0.15} spacing={0.17} />
    </group>
    <mesh position={[0, -0.12, 0.66]} scale={[1, 0.5 + mouth * 0.9, 1]}>
      <torusGeometry args={[0.1, 0.035, 5, 8]} />
      <Flat color="#4A2A2A" />
    </mesh>
    <mesh position={[0, -0.12, 0.655]} scale={[1, 0.5 + mouth * 0.9, 1]}>
      <circleGeometry args={[0.1, 8]} />
      <Flat color="#2A1414" />
    </mesh>
  </group>
);

/** An orb-web in the XY plane (facing +Z) centred at `position`: `spokes` radial threads and a spiral. */
export const Web: React.FC<{ position: V3; r?: number; spokes?: number; rings?: number; color?: string; wobble?: number }> = ({
  position,
  r = 2,
  spokes = 12,
  rings = 8,
  color = "#E6EEF6",
  wobble = 0,
}) => {
  const pt = (i: number, rr: number): V3 => {
    const a = (i / spokes) * Math.PI * 2 + 0.2;
    return [Math.cos(a) * rr, Math.sin(a) * rr, Math.sin(i * 1.7) * wobble];
  };
  const W = 0.018;
  return (
    <group position={position}>
      {Array.from({ length: spokes }, (_, i) => (
        <Strut key={`s${i}`} a={[0, 0, 0]} b={pt(i, r * (1 + 0.15 * Math.sin(i * 2.3)))} w={W} color={color} glow />
      ))}
      {Array.from({ length: rings }, (_, k) =>
        Array.from({ length: spokes }, (_, i) => {
          const rr = r * (0.18 + (k / rings) * 0.8);
          return <Strut key={`r${k}${i}`} a={pt(i, rr + (i / spokes) * 0.05)} b={pt(i + 1, rr + ((i + 1) / spokes) * 0.05)} w={W * 0.8} color={color} glow />;
        }),
      )}
    </group>
  );
};

/** A cartoon garden spider facing +Z (on a web in the XY plane), legs spread around it. */
export const Spider: React.FC<{ position: V3; scale?: number; face?: Face; t?: number }> = ({ position, scale = 1, face, t = 0 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.42, -0.08]} scale={[1, 1.15, 0.8]} castShadow>
      <IcoG args={[0.38, 1]} />
      <Flat color="#5A3A26" />
    </mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.3 + i * 0.16, 0.22]} scale={[1 - i * 0.2, 0.35, 0.4]}>
        <IcoG args={[0.14, 0]} />
        <Flat color={P.amber} />
      </mesh>
    ))}
    <mesh position={[0, -0.04, 0.04]} castShadow>
      <IcoG args={[0.24, 1]} />
      <Flat color="#3A2A22" />
    </mesh>
    <group position={[0, -0.02, 0.24]}>
      <ToonEyes face={face} size={0.12} spacing={0.1} />
    </group>
    {[1, -1].flatMap((sx) =>
      [0, 1, 2, 3].map((i) => {
        const a = (i - 1.5) * 0.48 + Math.sin(t * 3 + i) * 0.04;
        const base: V3 = [sx * 0.15, -0.04, 0.02];
        const knee: V3 = [sx * (0.55 + Math.cos(a) * 0.1), -0.04 + Math.sin(a) * 0.55 + 0.25, 0.28];
        const foot: V3 = [sx * (0.95 + Math.cos(a) * 0.2), -0.04 + Math.sin(a) * 1.05, 0.0];
        return (
          <React.Fragment key={`${sx}${i}`}>
            <Strut a={base} b={knee} w={0.06} color="#3A2A22" />
            <Strut a={knee} b={foot} w={0.045} color="#3A2A22" />
          </React.Fragment>
        );
      }),
    )}
  </group>
);

/**
 * A slender pale orchid (blunt-leaf type): stem, two basal leaves and a spike of small green-white
 * florets. `wilt` 0..1 bends the stem over, browns the florets and drops their petals.
 */
export const Orchid: React.FC<{ position: V3; scale?: number; wilt?: number; seed?: string }> = ({ position, scale = 1, wilt = 0, seed = "orchid" }) => {
  const segs = 6;
  const segL = 0.42;
  const bend = wilt * 0.32;
  const joints: V3[] = [[0, 0, 0]];
  let ang = 0;
  for (let i = 0; i < segs; i++) {
    ang += i >= 2 ? bend : 0;
    const p = joints[i];
    joints.push([p[0], p[1] + Math.cos(ang) * segL, p[2] + Math.sin(ang) * segL]);
  }
  const petal = mix("#DDE8C4", "#8A6A3A", clamp01(wilt * 1.3));
  return (
    <group position={position} scale={scale}>
      {[1, -1].map((sx) => (
        <mesh key={sx} position={[sx * 0.25, 0.06, 0.05]} rotation={[0, sx * 0.4, sx * -1.25]} scale={[0.22, 1, 0.5]}>
          <IcoG args={[0.5, 1]} />
          <Flat color={mix("#4F8F4A", "#7A6A3A", wilt * 0.6)} />
        </mesh>
      ))}
      {joints.slice(0, -1).map((a, i) => (
        <Strut key={i} a={a} b={joints[i + 1]} w={0.05} color={mix("#5E8A4C", "#7A6A3A", wilt * 0.7)} />
      ))}
      {joints.slice(3).map((j, i) =>
        [0, 1].map((side) => {
          const fid = i * 2 + side;
          const drop = clamp01((wilt - 0.35 - random(`${seed}d${fid}`) * 0.4) / 0.3);
          const off: V3 = [side ? 0.13 : -0.13, -0.02, 0.08];
          return (
            <group key={fid} position={[j[0] + off[0], j[1] + off[1] - drop * (j[1] + 0.1), j[2] + off[2]]} rotation={[drop * 2, 0, drop * 1.5]}>
              {[0, 1, 2].map((k) => (
                <mesh key={k} position={[Math.cos(k * 2.1) * 0.07, Math.sin(k * 2.1) * 0.07 + 0.04, 0]} scale={[0.35, 0.6, 0.22]}>
                  <IcoG args={[0.16, 0]} />
                  <Flat color={petal} />
                </mesh>
              ))}
              <mesh position={[0, -0.12, 0.04]} rotation={[0.3, 0, 0]}>
                <BoxG args={[0.05, 0.2, 0.04]} />
                <Flat color={petal} />
              </mesh>
            </group>
          );
        }),
      )}
    </group>
  );
};

/** A dragonfly, ≈ 2 long at scale 1, facing +Z, wings buzzing with t. */
export const Dragonfly: React.FC<{ position: V3; yaw?: number; scale?: number; t: number; color?: string }> = ({ position, yaw = 0, scale = 1, t, color = "#2E8FB8" }) => (
  <group position={position} rotation={[0, yaw, 0]} scale={scale}>
    <mesh position={[0, 0, 0.1]} scale={[1, 1, 1.3]}>
      <IcoG args={[0.16, 1]} />
      <Flat color={color} />
    </mesh>
    {[1, -1].map((sx) => (
      <mesh key={sx} position={[sx * 0.1, 0.04, 0.34]}>
        <IcoG args={[0.12, 1]} />
        <Flat color="#5ACFA8" />
      </mesh>
    ))}
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} position={[0, 0.0, -0.18 - i * 0.2]}>
        <BoxG args={[0.08 - i * 0.006, 0.08 - i * 0.006, 0.19]} />
        <Flat color={i % 2 ? "#1E5A7A" : color} />
      </mesh>
    ))}
    {[1, -1].flatMap((sx) =>
      [0.12, -0.06].map((z, j) => (
        <group key={`${sx}${j}`} position={[sx * 0.08, 0.1, z]} rotation={[0, 0, sx * (Math.sin(t * 70 + j * 1.6) * 0.35 + 0.05)]}>
          <mesh position={[sx * 0.62, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.2, 1]}>
            <circleGeometry args={[0.62, 10]} />
            <meshBasicMaterial color="#E4F4FF" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      )),
    )}
  </group>
);

// ================================================================ health diagram

/** A cartoon germ: a red faceted ball with stubby spikes. */
export const Germ: React.FC<{ position: V3; r?: number; color?: string; t?: number }> = ({ position, r = 0.4, color = "#E0444A", t = 0 }) => (
  <group position={position} rotation={[t * 0.8, t * 1.1, 0]}>
    <mesh>
      <IcoG args={[r, 1]} />
      <Flat color={color} />
    </mesh>
    {Array.from({ length: 10 }, (_, i) => {
      const u = ((i * 0.618) % 1) * 2 - 1;
      const a = i * 2.4;
      const s = Math.sqrt(1 - u * u);
      const d = new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a));
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      return (
        <mesh key={i} position={[d.x * r * 1.05, d.y * r * 1.05, d.z * r * 1.05]} quaternion={q}>
          <ConeG args={[r * 0.18, r * 0.5, 4]} />
          <Flat color={mix(color, "#FFFFFF", 0.25)} />
        </mesh>
      );
    })}
  </group>
);

/** Point on a quadratic arc from a to b bulging up by `lift` (u in 0..1). */
export const arcPoint = (a: V3, b: V3, lift: number, u: number): V3 => {
  const c: V3 = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + lift, (a[2] + b[2]) / 2];
  const w = 1 - u;
  return [w * w * a[0] + 2 * w * u * c[0] + u * u * b[0], w * w * a[1] + 2 * w * u * c[1] + u * u * b[1], w * w * a[2] + 2 * w * u * c[2] + u * u * b[2]];
};

/** A dashed glowing arc a → b. `progress` draws it in; `cut` 0..1 breaks the middle (dashes fall and fade red). */
export const DashedArc: React.FC<{ a: V3; b: V3; lift: number; progress?: number; cut?: number; color?: string; dashes?: number }> = ({
  a,
  b,
  lift,
  progress = 1,
  cut = 0,
  color = P.amber,
  dashes = 22,
}) => (
  <group>
    {Array.from({ length: dashes }, (_, i) => {
      const u0 = i / dashes;
      if (u0 > progress) return null;
      const u1 = u0 + 0.55 / dashes;
      const mid = Math.abs((u0 + u1) / 2 - 0.5) < 0.22;
      const k = mid ? clamp01(cut * 1.4 - Math.abs((u0 + u1) / 2 - 0.5) * 2) : 0;
      const p0 = arcPoint(a, b, lift, u0);
      const p1 = arcPoint(a, b, lift, u1);
      const fall = k * k * 3;
      if (k >= 0.99) return null;
      return (
        <Strut key={i} a={[p0[0], p0[1] - fall, p0[2]]} b={[p1[0], p1[1] - fall, p1[2]]} w={0.16} color={k > 0 ? mix(color, "#E0444A", Math.min(1, k * 3)) : color} glow />
      );
    })}
  </group>
);

// ================================================================ the "remains" on Slavoski

/**
 * Specks of insect remains stuck to Slavoski's jacket front, face and hair, following his pose
 * (torso lean/twist and head pitch/yaw). `amount` 0..1 reveals them.
 */
export const Remains: React.FC<{ pose: Pose; position: V3; yaw?: number; amount?: number; seed?: string }> = ({ pose, position, yaw = 0, amount = 1, seed = "rem" }) => {
  const n = Math.round(46 * amount);
  const torso: { p: V3; s: number; c: string }[] = [];
  const face: { p: V3; s: number; c: string; n: V3 }[] = [];
  for (let i = 0; i < n; i++) {
    const c = random(`${seed}c${i}`) < 0.75 ? "#1E1A1C" : "#CFC6B4";
    const s = 0.035 + random(`${seed}s${i}`) * 0.05;
    if (i % 3 !== 2) {
      const x = (random(`${seed}x${i}`) - 0.5) * (DIM.torsoW - 0.2);
      const y = 0.25 + random(`${seed}y${i}`) * (DIM.torsoH - 0.35);
      if (Math.abs(x) < 0.06) continue; // keep the zipper clean
      torso.push({ p: [x, y, DIM.torsoD / 2 + 0.012], s, c });
    } else {
      // face: cheeks, chin and forehead, avoiding eyes and mouth
      const spots: [number, number][] = [[0.38, -0.1], [-0.36, -0.18], [0.28, -0.38], [-0.22, -0.44], [0.14, -0.52], [-0.44, 0.02], [0.46, 0.06], [0.0, -0.18]];
      const [fx, fy] = spots[i % spots.length];
      const jx = fx + (random(`${seed}fx${i}`) - 0.5) * 0.08;
      const jy = fy + (random(`${seed}fy${i}`) - 0.5) * 0.08;
      const r = DIM.headR;
      const zz = 0.95 * Math.sqrt(Math.max(0.01, r * r - jx * jx - (jy / 1.06) ** 2));
      const nrm = new THREE.Vector3(jx, jy, zz).normalize();
      face.push({ p: [jx + nrm.x * 0.012, jy + nrm.y * 0.012, zz + 0.012], s: s * 0.8, c, n: [nrm.x, nrm.y, nrm.z] });
    }
  }
  const hips: V3 = [0, DIM.hipY + pose.bob, 0];
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group position={hips} rotation={[pose.lean, pose.twist, -pose.side, "YXZ"]}>
        {torso.map((q, i) => (
          <mesh key={`t${i}`} position={[q.p[0], 0.05 + q.p[1], q.p[2]]} rotation={[0, 0, i]}>
            <boxGeometry args={[q.s, q.s * 0.7, 0.012]} />
            <Flat color={q.c} />
          </mesh>
        ))}
        <group position={[0, DIM.headY, 0]} rotation={[-pose.headPitch, pose.headYaw, pose.headRoll, "YXZ"]}>
          {face.map((q, i) => {
            const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...q.n));
            return (
              <mesh key={`f${i}`} position={q.p} quaternion={quat}>
                <boxGeometry args={[q.s, q.s * 0.7, 0.012]} />
                <Flat color={q.c} />
              </mesh>
            );
          })}
        </group>
      </group>
    </group>
  );
};

// ================================================================ backyard (golden summer evening)

/** A string of warm bulbs hanging from a to b with a sag. */
export const StringLights: React.FC<{ a: V3; b: V3; sag?: number; bulbs?: number; on?: number }> = ({ a, b, sag = 0.8, bulbs = 12, on = 1 }) => {
  const pts = Array.from({ length: bulbs + 1 }, (_, i) => {
    const u = i / bulbs;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u] as V3;
  });
  return (
    <group>
      {pts.slice(0, -1).map((p, i) => (
        <Strut key={`w${i}`} a={p} b={pts[i + 1]} w={0.03} color="#2A2A30" />
      ))}
      {pts.slice(1, -1).map((p, i) => (
        <group key={i} position={[p[0], p[1] - 0.16, p[2]]}>
          <mesh>
            <IcoG args={[0.11, 1]} />
            {on > 0 ? <Glow color="#FFD58A" /> : <Flat color="#8A7A5A" />}
          </mesh>
          {on > 0 && i % 2 === 0 ? <Halo size={1.1} color="#FFC870" opacity={0.4 * on} /> : null}
        </group>
      ))}
    </group>
  );
};

/** A picnic table (top at y = 1.35) with two benches (top 0.8), long side along x. */
export const TABLE = { top: 1.35, bench: 0.8, len: 5, w: 1.8, benchZ: 1.35 };
export const PicnicTable: React.FC<{ position: V3; yaw?: number; bench?: number }> = ({ position, yaw = 0, bench = TABLE.bench }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, TABLE.top - 0.08, 0]} castShadow receiveShadow>
      <BoxG args={[TABLE.len, 0.16, TABLE.w]} />
      <Flat color="#9A6A44" />
    </mesh>
    {[-1, 1].map((s) => (
      <group key={s}>
        <mesh position={[0, bench - 0.07, s * TABLE.benchZ]} castShadow receiveShadow>
          <BoxG args={[TABLE.len, 0.14, 0.5]} />
          <Flat color="#8A5E3C" />
        </mesh>
        {[-1.55, 1.55].map((x) => (
          <mesh key={x} position={[x, (bench - 0.14) / 2, s * TABLE.benchZ]} castShadow>
            <BoxG args={[0.14, bench - 0.14, 0.4]} />
            <Flat color="#7A5236" />
          </mesh>
        ))}
      </group>
    ))}
    {[-1.9, 1.9].flatMap((x) =>
      [-1, 1].map((s) => (
        <mesh key={`${x}${s}`} position={[x, TABLE.top / 2 - 0.05, s * 0.7]} rotation={[-s * 0.4, 0, 0]} castShadow>
          <BoxG args={[0.16, 1.55, 0.16]} />
          <Flat color="#7A5236" />
        </mesh>
      )),
    )}
    {/* plates, a jug and a corn cob */}
    {[-1.4, 0.2, 1.5].map((x, i) => (
      <mesh key={x} position={[x, TABLE.top + 0.02, i % 2 ? 0.45 : -0.45]}>
        <CylG args={[0.32, 0.28, 0.05, 10]} />
        <Flat color="#F2EEE6" />
      </mesh>
    ))}
    <mesh position={[-0.6, TABLE.top + 0.3, 0.1]} castShadow>
      <CylG args={[0.17, 0.2, 0.6, 8]} />
      <Flat color="#E8B04E" />
    </mesh>
  </group>
);

/** A kettle grill (grate at y ≈ 2.2) with a wisp of smoke. */
export const Grill: React.FC<{ position: V3; t: number }> = ({ position, t }) => (
  <group position={position}>
    {[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return <Strut key={i} a={[Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75]} b={[Math.cos(a) * 0.35, 1.7, Math.sin(a) * 0.35]} w={0.08} color="#2A2A30" />;
    })}
    <mesh position={[0, 2.0, 0]} scale={[1, 0.55, 1]} castShadow>
      <IcoG args={[0.8, 1]} />
      <Flat color="#1E1E24" />
    </mesh>
    <mesh position={[0, 2.25, 0]}>
      <CylG args={[0.78, 0.78, 0.06, 12]} />
      <Glow color="#F18E1C" opacity={0.85} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const k = ((t * 0.35 + i / 5) % 1 + 1) % 1;
      return (
        <mesh key={i} position={[Math.sin(t + i) * 0.3 * k, 2.6 + k * 3.2, Math.cos(t * 0.7 + i) * 0.2 * k]} scale={0.25 + k * 0.6}>
          <IcoG args={[0.5, 1]} />
          <meshLambertMaterial color="#C8C2BC" flatShading transparent opacity={(1 - k) * 0.55} depthWrite={false} />
        </mesh>
      );
    })}
    <pointLight position={[0, 2.6, 0]} color="#FF9A40" intensity={3} distance={5} decay={2} />
  </group>
);

/** A wooden lawn chair facing +Z: seat top at y = LAWN.seat, slanted back behind. */
export const LAWN = { seat: 0.95, depth: 1.6 };
export const LawnChair: React.FC<{ position: V3; yaw?: number; color?: string; seat?: number }> = ({ position, yaw = 0, color = "#E6DCC6", seat = LAWN.seat }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, seat - 0.06, 0]} castShadow receiveShadow>
      <BoxG args={[1.7, 0.12, LAWN.depth]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, seat + 0.9, -LAWN.depth / 2 - 0.25]} rotation={[-0.35, 0, 0]} castShadow>
      <BoxG args={[1.7, 2.0, 0.12]} />
      <Flat color={color} />
    </mesh>
    {[-0.78, 0.78].flatMap((x) =>
      [-0.7, 0.7].map((z) => (
        <mesh key={`${x}${z}`} position={[x, (seat - 0.12) / 2, z]} castShadow>
          <BoxG args={[0.12, seat - 0.12, 0.12]} />
          <Flat color={mix(color, "#000000", 0.2)} />
        </mesh>
      )),
    )}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.95, seat + 0.45, 0]} castShadow>
        <BoxG args={[0.22, 0.1, LAWN.depth]} />
        <Flat color={color} />
      </mesh>
    ))}
  </group>
);

/** An open trash bin (rim at y = BIN.h), lid flipped back. */
export const BIN = { h: 2.2, r: 0.9 };
export const TrashBin: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, BIN.h / 2, 0]} castShadow receiveShadow>
      <CylG args={[BIN.r, BIN.r * 0.85, BIN.h, 10, 1, true]} />
      <meshLambertMaterial color="#3A6A4A" flatShading side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.05, 0]}>
      <CylG args={[BIN.r * 0.85, BIN.r * 0.85, 0.1, 10]} />
      <Flat color="#2A4A34" />
    </mesh>
    <mesh position={[0, BIN.h - 0.4, 0]}>
      <CylG args={[BIN.r * 0.97, BIN.r * 0.97, 0.05, 10]} />
      <Flat color="#1E1E24" />
    </mesh>
    <group position={[0, BIN.h, -BIN.r]} rotation={[-2.0, 0, 0]}>
      <mesh position={[0, 0.04, BIN.r]}>
        <CylG args={[BIN.r + 0.08, BIN.r + 0.08, 0.1, 10]} />
        <Flat color="#2E5A3E" />
      </mesh>
    </group>
  </group>
);

/** A can of bug spray (generic: plain orange label, no text), 0.9 tall, base at its origin. */
export const SprayCan: React.FC<{ position: V3; rotation?: V3 }> = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 0.4, 0]} castShadow>
      <CylG args={[0.22, 0.22, 0.8, 10]} />
      <Flat color="#D8DDE6" />
    </mesh>
    <mesh position={[0, 0.4, 0]}>
      <CylG args={[0.225, 0.225, 0.4, 10]} />
      <Flat color="#E8862A" />
    </mesh>
    <mesh position={[0, 0.88, 0]}>
      <CylG args={[0.15, 0.2, 0.16, 10]} />
      <Flat color="#C8372D" />
    </mesh>
  </group>
);

/** A fly swatter, 2.2 long along +Y from its handle end. */
export const Swatter: React.FC<{ position: V3; rotation?: V3 }> = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 0.8, 0]} castShadow>
      <BoxG args={[0.06, 1.6, 0.06]} />
      <Flat color="#C8372D" />
    </mesh>
    <mesh position={[0, 1.85, 0]} castShadow>
      <BoxG args={[0.65, 0.6, 0.04]} />
      <Flat color="#E0444A" />
    </mesh>
    {[-0.2, 0, 0.2].map((x) => (
      <mesh key={x} position={[x, 1.85, 0.025]}>
        <BoxG args={[0.04, 0.55, 0.01]} />
        <Flat color="#A82A22" />
      </mesh>
    ))}
  </group>
);

// ================================================================ night: fireworks, clock

/**
 * A firework launched at `at` (scene seconds) from `from` that bursts at `burst` after `rise` seconds:
 * a rising spark trail, then a sphere of sparks that slow, droop and fade. Lights the scene briefly.
 */
export const Firework: React.FC<{ from: V3; burst: V3; t: number; at: number; rise?: number; color?: string; seed?: string; sparks?: number; size?: number }> = ({
  from,
  burst,
  t,
  at,
  rise = 0.7,
  color = P.amber,
  seed = "fw",
  sparks = 46,
  size = 9,
}) => {
  const lt = t - at;
  if (lt < 0 || lt > rise + 2.4) return null;
  if (lt < rise) {
    const k = ease(lt / rise);
    const p: V3 = [from[0] + (burst[0] - from[0]) * k, from[1] + (burst[1] - from[1]) * k, from[2] + (burst[2] - from[2]) * k];
    return (
      <group>
        <mesh position={p}>
          <IcoG args={[0.25, 0]} />
          <Glow color="#FFF2D0" />
        </mesh>
        <Halo position={p} size={3} color="#FFD8A0" opacity={0.7} />
      </group>
    );
  }
  const k = lt - rise;
  const fade = 1 - clamp01((k - 0.6) / 1.6);
  const flash = Math.max(0, 1 - k / 0.35);
  return (
    <group position={burst}>
      {Array.from({ length: sparks }, (_, i) => {
        const u = random(`${seed}u${i}`) * 2 - 1;
        const a = random(`${seed}a${i}`) * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        const out = size * (1 - Math.exp(-k * 3.2)) * (0.85 + random(`${seed}s${i}`) * 0.3);
        const p: V3 = [r * Math.cos(a) * out, u * out - 1.4 * k * k, r * Math.sin(a) * out];
        const tail: V3 = [p[0] * 0.86, p[1] * 0.86 + 0.25 * k, p[2] * 0.86];
        return (
          <React.Fragment key={i}>
            <mesh position={p}>
              <IcoG args={[0.18, 0]} />
              <Glow color={i % 4 === 0 ? "#FFF4E0" : color} opacity={fade} additive />
            </mesh>
            {k < 1.2 ? <Strut a={tail} b={p} w={0.08} color={color} glow /> : null}
          </React.Fragment>
        );
      })}
      <Halo size={size * 2.6} color={color} opacity={0.55 * fade} />
      {flash > 0 ? <Halo size={size * 1.4} color="#FFF4E0" opacity={flash} /> : null}
      <pointLight color={color} intensity={60 * fade} distance={80} decay={1.6} />
    </group>
  );
};

/** A small bedside clock (face toward +Z) whose red digits read `text`. Base on its origin. */
export const BedsideClock: React.FC<{ position: V3; yaw?: number; text: string }> = ({ position, yaw = 0, text }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.2, 0]} castShadow>
      <BoxG args={[0.62, 0.4, 0.3]} />
      <Flat color="#15161C" />
    </mesh>
    <CanvasPanel
      position={[0, 0.2, 0.153]}
      w={0.52}
      h={0.28}
      px={256}
      draw={(ctx, W, H) => {
        ctx.fillStyle = "#1A0606";
        ctx.fillRect(0, 0, W, H);
        ctx.font = CANVAS_FONT(H * 0.78);
        ctx.fillStyle = "#FF4A3A";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, W / 2, H / 2 + H * 0.04);
      }}
    />
    <pointLight position={[0, 0.25, 0.5]} color="#FF3A2A" intensity={1.6} distance={2.5} decay={2} />
  </group>
);
