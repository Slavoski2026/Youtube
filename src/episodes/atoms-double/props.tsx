/**
 * Props for "What If Every Atom on Earth Doubled in Size?" (ep. 8).
 * Atom, Mug, PorchTable, Suburb, SpaceStation, BathroomScale, TownClock, ChipBag, AirColumn,
 * CrustSection, SignPost, Molecule, AtomizingHero, Sun, GravityArrows, Peaks, plus the Grow/pop helpers.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Ground, Road } from "../../slavoski/city";
import { BoxG, ConeG, CylG, IcoG, useDetail } from "../../slavoski/detail";
import { SmokeCluster } from "../../slavoski/fx";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Bush, LeafyTree } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { drawParts, heroParts, REST, type Pose } from "../../slavoski/rig/Hero";
import { SLAVOSKI, type HeroLook } from "../../slavoski/hero";
import { CanvasPanel, fitText } from "../../slavoski/screens";
import { House } from "../no-work-2036/props";

// ================================================================ helpers

/** Ease-out-back 0..1 with a ~10% overshoot. */
const back = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};

/** Doubling pop: 1 before `t0`, springs to 2 (with overshoot) over `d` seconds. */
export const pop2 = (lt: number, t0: number, d = 0.4) => {
  if (lt <= t0) return 1;
  const x = clamp01((lt - t0) / d);
  return 1 + back(x);
};

/** Scales its children by `s` about the point `at` (e.g. an object's base). */
export const Grow: React.FC<{ s: number | V3; at: V3; children: React.ReactNode }> = ({ s, at, children }) => (
  <group position={at} scale={s}>
    <group position={[-at[0], -at[1], -at[2]]}>{children}</group>
  </group>
);

const v3 = (p: V3) => new THREE.Vector3(...p);
const UP = new THREE.Vector3(0, 1, 0);

/** A glowing cylinder from a to b (beams, tethers, bonds). */
export const Beam: React.FC<{ a: V3; b: V3; r: number; color: string; opacity?: number; solid?: boolean }> = ({ a, b, r, color, opacity = 1, solid = false }) => {
  const dir = v3(b).sub(v3(a));
  const len = Math.max(0.001, dir.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  if (opacity <= 0.01) return null;
  return (
    <mesh position={mid} quaternion={q}>
      <CylG args={[r, r, len, 6]} />
      {solid ? <Flat color={color} opacity={opacity} /> : <Glow color={color} opacity={opacity} fog={false} />}
    </mesh>
  );
};

/** A far sun: a glowing ball plus a big soft halo. */
export const Sun: React.FC<{ position: V3; r?: number; color?: string; halo?: string; haloSize?: number }> = ({ position, r = 6, color = "#FFF4E0", halo = "#FFD8A0", haloSize }) => (
  <group>
    <mesh position={position}>
      <IcoG args={[r, 2]} />
      <Glow color={color} fog={false} />
    </mesh>
    <Halo position={position} size={haloSize ?? r * 12} color={halo} opacity={0.55} />
  </group>
);

// ================================================================ the atom

const ORBITS: { tilt: V3; speed: number; phase: number }[] = [
  { tilt: [1.25, 0, 0.35], speed: 1.7, phase: 0 },
  { tilt: [0.35, 0.95, -0.55], speed: -1.35, phase: 2.1 },
  { tilt: [-0.75, -0.55, 1.15], speed: 1.15, phase: 4.2 },
];

/**
 * A storybook atom: a faceted nucleus (protons amber-red, neutrons cream), three glowing electron orbits
 * and a faint electron cloud. `size` scales the orbits only (the nucleus stays put). `tether` 0..1 draws
 * glowing lines from the nucleus to each electron (the electric hold); `tetherThin` thins and dims them.
 */
export const Atom: React.FC<{
  position?: V3;
  rotation?: V3;
  scale?: number;
  size?: number;
  t: number;
  tether?: number;
  tetherThin?: number;
  cloud?: number;
  electron?: string;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, size = 1, t, tether = 0, tetherThin = 0, cloud = 0.1, electron = "#8FD3FF" }) => {
  const R = 2.2 * size;
  const nucleus = useMemo(
    () =>
      Array.from({ length: 11 }, (_, i) => {
        const u = random(`nu${i}`) * 2 - 1;
        const th = random(`nt${i}`) * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const d = i === 0 ? 0 : 0.36;
        return { p: [Math.cos(th) * s * d, u * d, Math.sin(th) * s * d] as V3, proton: i % 2 === 0 };
      }),
    [],
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {nucleus.map((n, i) => (
        <mesh key={i} position={n.p}>
          <IcoG args={[0.27, 1]} />
          <Flat color={n.proton ? "#E0603A" : "#F3E2B8"} />
        </mesh>
      ))}
      <Halo position={[0, 0, 0]} size={2.4} color="#FFB070" opacity={0.35} />
      {ORBITS.map((o, i) => {
        const a = o.phase + t * o.speed;
        const e: V3 = [Math.cos(a) * R, Math.sin(a) * R, 0];
        return (
          <group key={i} rotation={o.tilt}>
            <mesh>
              <torusGeometry args={[R, 0.022 + 0.008 * size, 4, 96]} />
              <Glow color={electron} opacity={0.55} fog={false} />
            </mesh>
            <mesh position={e}>
              <IcoG args={[0.15, 1]} />
              <Glow color="#DFF4FF" fog={false} />
            </mesh>
            <Halo position={e} size={1.1} color={electron} opacity={0.6} />
            <Beam a={[0, 0, 0]} b={e} r={0.05 * (1 - tetherThin * 0.75)} color="#FFE07A" opacity={tether * (1 - tetherThin * 0.7)} />
          </group>
        );
      })}
      {cloud > 0 ? (
        <mesh>
          <IcoG args={[R * 1.06, 2]} />
          <meshBasicMaterial color={electron} transparent opacity={cloud} depthWrite={false} toneMapped={false} fog={false} />
        </mesh>
      ) : null}
    </group>
  );
};

// ================================================================ breakfast porch

/** A coffee mug (base at the origin, ~0.62 tall), handle toward +X. */
export const Mug: React.FC<{ position: V3; color?: string; yaw?: number }> = ({ position, color = "#C8372D", yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.31, 0]} castShadow receiveShadow>
      <CylG args={[0.3, 0.27, 0.62, 12]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.25, 14]} />
      <Flat color="#4A2A1A" />
    </mesh>
    <mesh position={[0.32, 0.32, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.15, 0.045, 5, 10, Math.PI]} />
      <Flat color={color} />
    </mesh>
  </group>
);

/** A small porch table, top at y = 1.6, about 2.4 × 1.6. */
export const TABLE_TOP = 1.6;
export const PorchTable: React.FC<{ position: V3; color?: string }> = ({ position, color = "#8A5A3A" }) => (
  <group position={position}>
    <mesh position={[0, TABLE_TOP - 0.08, 0]} castShadow receiveShadow>
      <BoxG args={[2.4, 0.16, 1.6]} />
      <Flat color={color} />
    </mesh>
    {[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[sx * 1.0, (TABLE_TOP - 0.16) / 2, sz * 0.6]} castShadow>
          <BoxG args={[0.14, TABLE_TOP - 0.16, 0.14]} />
          <Flat color="#5A3A28" />
        </mesh>
      )),
    )}
  </group>
);

// ================================================================ suburb

/** House lots along both sides of a road on z (road |x| < 4.5). Each lot: house front toward the road. */
export const SUBURB_LOTS: { x: number; z: number; yaw: number; color: string; roof: string }[] = Array.from({ length: 14 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const row = Math.floor(i / 2);
  const colors = ["#E8DCC4", "#9FC2D6", "#E6B7A0", "#C9D6A8", "#E8E4DA", "#D8C3E0", "#F2D58A"];
  const roofs = ["#C8372D", "#566270", "#5A4A78", "#2E5A6A", "#8A4A2C"];
  return { x: side * 13, z: 10 - row * 15 - (side > 0 ? 6 : 0), yaw: side < 0 ? Math.PI / 2 : -Math.PI / 2, color: colors[i % colors.length], roof: roofs[(i * 3) % roofs.length] };
});

/**
 * A sunny suburban street on z: road, pavements, lawns, houses (hero scale: walls 6, door 3.4), leafy trees
 * and bushes, hills behind. `grow(i)` returns a scale for lot i (the doubling wave); `lit` lights windows.
 */
export const Suburb: React.FC<{ grow?: (i: number, lot: (typeof SUBURB_LOTS)[number]) => number; lit?: boolean; skip?: number[]; trees?: boolean }> = ({ grow, lit = false, skip = [], trees = true }) => (
  <group>
    <Ground color="#5E9A50" />
    <Road width={9} length={260} position={[0, 0, -60]} />
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 6, 0.06, -60]} receiveShadow>
        <BoxG args={[3, 0.12, 260]} />
        <Flat color="#B9B2A2" />
      </mesh>
    ))}
    {SUBURB_LOTS.map((l, i) =>
      skip.includes(i) ? null : (
        <group key={i}>
          <House position={[l.x, 0, l.z]} yaw={l.yaw} color={l.color} roof={l.roof} lit={lit} scale={grow?.(i, l) ?? 1} />
          {/* front path */}
          <mesh position={[Math.sign(l.x) * 8.5, 0.02, l.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.2, 1.6]} />
            <Flat color="#C9C0AC" />
          </mesh>
          {trees ? (
            <>
              <LeafyTree position={[l.x * 1.02, 0, l.z - 8.5]} scale={2.1 * (grow?.(i, l) ?? 1)} seed={`sub${i}`} />
              <Bush position={[l.x * 0.62, 0, l.z + 4.6]} size={1.2} seed={`sb${i}`} />
            </>
          ) : null}
        </group>
      ),
    )}
    {/* far hills so the street never ends in nothing */}
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={`h${i}`} position={[-160 + i * 40, -6, -230 - (i % 3) * 20]} scale={[1, 0.45, 1]}>
        <IcoG args={[38 + (i % 4) * 6, 1]} />
        <Flat color={i % 2 ? "#4E8A55" : "#5E9A60"} />
      </mesh>
    ))}
  </group>
);

// ================================================================ space station (our own generic design)

const PANEL = "#1D3A7A";
const FRAME = "#D8B85A";
const HULL = "#E8E4DA";

/**
 * A generic space station (~20 units wide): a long truss with four pairs of blue solar wings,
 * white pressurised modules in the middle, radiators, a blinking light. Truss along X.
 */
export const SpaceStation: React.FC<{ position?: V3; rotation?: V3; scale?: number; t?: number; on?: boolean }> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, t = 0, on = true }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh castShadow>
      <BoxG args={[20, 0.55, 0.55]} />
      <Flat color="#B8BCC6" />
    </mesh>
    {[-8.6, -6.2, 6.2, 8.6].map((x) =>
      [-1, 1].map((s) => (
        <group key={`${x}${s}`} position={[x, s * 3.5, 0]}>
          <mesh>
            <BoxG args={[1.9, 6, 0.06]} />
            <Flat color={PANEL} />
          </mesh>
          {[-2, -1, 0, 1, 2].map((k) => (
            <mesh key={k} position={[0, k * 1.2, 0.04]}>
              <boxGeometry args={[1.9, 0.05, 0.02]} />
              <Flat color={FRAME} />
            </mesh>
          ))}
          <mesh position={[0, -s * 3.0, 0]}>
            <boxGeometry args={[0.12, 0.6, 0.12]} />
            <Flat color="#8E96A6" />
          </mesh>
        </group>
      )),
    )}
    {/* modules: one along Z through the middle, a node, one along X */}
    <mesh position={[0, -1.0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <CylG args={[0.75, 0.75, 7.5, 10]} />
      <Flat color={HULL} />
    </mesh>
    <mesh position={[0, -1.0, 0]}>
      <IcoG args={[0.95, 1]} />
      <Flat color="#D6D2C6" />
    </mesh>
    <mesh position={[-1.9, -1.0, 2.4]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <CylG args={[0.6, 0.6, 3, 10]} />
      <Flat color={HULL} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 3.2, -1.5, 0]} rotation={[0.5, 0, 0]}>
        <BoxG args={[1.3, 0.06, 2.6]} />
        <Flat color="#F4F6FA" />
      </mesh>
    ))}
    <mesh position={[0, -1.0, 3.9]}>
      <IcoG args={[0.14, 1]} />
      <Glow color={on && Math.floor(t * 1.5) % 2 === 0 ? "#FF4A3A" : "#3A1414"} />
    </mesh>
  </group>
);

// ================================================================ bathroom scale

/** A bathroom scale (top at y = 0.3) with a digital readout at its front edge reading `kg`. */
export const SCALE_TOP = 0.3;
export const BathroomScale: React.FC<{ position: V3; kg: number; yaw?: number }> = ({ position, kg, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, SCALE_TOP / 2, 0]} castShadow receiveShadow>
      <BoxG args={[2.4, SCALE_TOP, 2.6]} />
      <Flat color="#E8EEF5" />
    </mesh>
    <CanvasPanel
      position={[0, SCALE_TOP + 0.004, 0.86]}
      rotation={[-Math.PI / 2, 0, 0]}
      w={1.3}
      h={0.56}
      px={512}
      fog={false}
      draw={(ctx, W, H) => {
        ctx.fillStyle = "#10181E";
        ctx.fillRect(0, 0, W, H);
        fitText(ctx, `${Math.round(kg)} KG`, W / 2, H / 2 + 4, W * 0.86, H * 0.62, "#7FE8FF");
      }}
    />
  </group>
);

// ================================================================ town clock

const drawClock = (hours: number) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  const cx = W / 2;
  const cy = H / 2;
  const r = W * 0.46;
  ctx.fillStyle = "#2B2F3E";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#F6EBC4";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#2B2F3E";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 14 : 7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * r * 0.8, cy - Math.cos(a) * r * 0.8);
    ctx.lineTo(cx + Math.sin(a) * r * 0.93, cy - Math.cos(a) * r * 0.93);
    ctx.stroke();
  }
  const hand = (a: number, len: number, w: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len);
    ctx.stroke();
  };
  hand((hours / 12) * Math.PI * 2, r * 0.5, 18, "#1A1A22");
  hand((hours % 1) * Math.PI * 2, r * 0.75, 11, "#C8372D");
  ctx.fillStyle = "#1A1A22";
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
};

/** A park clock on a post (face centre at y = 10.4, facing +Z), showing `hours` (any real number). */
export const CLOCK_Y = 10.4;
export const TownClock: React.FC<{ position: V3; hours: number; yaw?: number }> = ({ position, hours, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 4.6, 0]} castShadow>
      <CylG args={[0.22, 0.32, 9.2, 8]} />
      <Flat color={P.pole} />
    </mesh>
    <mesh position={[0, CLOCK_Y, 0]} castShadow>
      <BoxG args={[2.6, 2.6, 1.0]} />
      <Flat color="#2B2F3E" />
    </mesh>
    <mesh position={[0, CLOCK_Y + 1.75, 0]} rotation={[0, Math.PI / 4, 0]}>
      <ConeG args={[1.9, 0.9, 4]} />
      <Flat color="#2E5A6A" />
    </mesh>
    <CanvasPanel position={[0, CLOCK_Y, 0.505]} w={2.3} h={2.3} px={512} draw={drawClock(hours)} fog={false} />
  </group>
);

// ================================================================ chip bag (low pressure puffs it up)

/** A sealed snack bag (generic, no brand): `puff` 0..1 swells it; `burst` > 0 replaces it with a flash. */
export const ChipBag: React.FC<{ position: V3; rotation?: V3; puff: number; burst?: number; scale?: number }> = ({ position, rotation = [0, 0, 0], puff, burst = 0, scale = 1 }) => {
  if (burst > 0.15) return null;
  const th = 0.22 + puff * 0.55;
  const sx = 1 + puff * 0.08;
  return (
    <group position={position} rotation={rotation} scale={scale * (1 + burst * 0.4)}>
      <mesh scale={[0.62 * sx, 0.82, th]} castShadow>
        <IcoG args={[1, 1]} />
        <Flat color="#E8C23A" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * 0.82, 0]}>
          <BoxG args={[1.2 * sx, 0.12, 0.1]} />
          <Flat color="#C9A02A" />
        </mesh>
      ))}
      <mesh position={[0, 0.05, th * 0.9 + 0.01]}>
        <circleGeometry args={[0.3, 12]} />
        <Flat color="#C8372D" />
      </mesh>
      <mesh position={[0, 0.05, th * 0.9 + 0.02]}>
        <circleGeometry args={[0.12, 5]} />
        <Flat color="#F6EBC4" />
      </mesh>
    </group>
  );
};

// ================================================================ air column diagram

/**
 * A square of ground with a glass column of air above it. `k` 0..1: the base doubles in width (four times
 * the area) and the column grows four times taller; the same molecules spread out to 1/16 the density.
 */
export const AirColumn: React.FC<{ k: number; t: number; count?: number; base?: number; height?: number }> = ({ k, t, count = 150, base = 4, height = 6 }) => {
  const w = base * (1 + k);
  const h = height * (1 + 3 * k);
  const pts = useMemo(() => Array.from({ length: count }, (_, i) => [random(`ac${i}x`), random(`ac${i}y`), random(`ac${i}z`), random(`ac${i}p`)] as const), [count]);
  const edges: [V3, V3][] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) edges.push([[sx * w / 2, 0, sz * w / 2], [sx * w / 2, h, sz * w / 2]]);
  for (const s of [-1, 1]) {
    edges.push([[-w / 2, h, s * w / 2], [w / 2, h, s * w / 2]]);
    edges.push([[s * w / 2, h, -w / 2], [s * w / 2, h, w / 2]]);
  }
  return (
    <group>
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <BoxG args={[w + 0.3, 0.5, w + 0.3]} />
        <Flat color="#5E9A50" />
      </mesh>
      <mesh position={[0, -0.75, 0]}>
        <BoxG args={[w + 0.3, 0.5, w + 0.3]} />
        <Flat color="#7A5A3E" />
      </mesh>
      {edges.map(([a, b], i) => (
        <Beam key={i} a={a} b={b} r={0.05} color="#BFE3FF" opacity={0.7} />
      ))}
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, w]} />
        <meshBasicMaterial color="#8FD3FF" transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {pts.map(([x, y, z, p], i) => (
        <mesh key={i} position={[(x - 0.5) * w * 0.92 + Math.sin(t * 2 + p * 9) * 0.06, 0.2 + y * (h - 0.4), (z - 0.5) * w * 0.92 + Math.cos(t * 2.2 + p * 7) * 0.06]}>
          <IcoG args={[0.13, 0]} />
          <Glow color={p < 0.78 ? "#BFE3FF" : "#FFFFFF"} fog={false} />
        </mesh>
      ))}
    </group>
  );
};

// ================================================================ crust cross-section

const LAYERS: { top: number; bottom: number; color: string }[] = [
  { top: 0, bottom: -1.2, color: "#5E9A50" },
  { top: -1.2, bottom: -9, color: "#8A6A48" },
  { top: -9, bottom: -24, color: "#6E4E36" },
  { top: -24, bottom: -44, color: "#8A4030" },
  { top: -44, bottom: -80, color: "#B0502C" },
];

/** A slab of ground cut open toward +Z (front face at z = 0), layered rock down to y = -80. */
export const CrustSection: React.FC<{ width?: number; depth?: number }> = ({ width = 60, depth = 24 }) => (
  <group>
    {LAYERS.map((l, i) => (
      <mesh key={i} position={[0, (l.top + l.bottom) / 2, -depth / 2]} receiveShadow>
        <BoxG args={[width, l.top - l.bottom, depth]} />
        <Flat color={l.color} />
      </mesh>
    ))}
    {/* pebbles on the cut face */}
    {Array.from({ length: 70 }, (_, i) => {
      const y = -2 - random(`peb${i}y`) * 76;
      return (
        <mesh key={i} position={[(random(`peb${i}x`) - 0.5) * width * 0.95, y, 0.05]} rotation={[0, 0, random(`peb${i}r`) * 3]}>
          <circleGeometry args={[0.25 + random(`peb${i}s`) * 0.6, 5]} />
          <Flat color={new THREE.Color(LAYERS.find((l) => y <= l.top && y > l.bottom)?.color ?? "#6E4E36").multiplyScalar(0.78).getStyle()} />
        </mesh>
      );
    })}
  </group>
);

// ================================================================ sign post

/** A two-post sign board facing +Z, text drawn on a canvas (occludable). Board centre at y = 5.4. */
export const SignPost: React.FC<{ position: V3; yaw?: number; lines: { text: string; color?: string; size?: number }[]; w?: number; h?: number; bg?: string }> = ({
  position,
  yaw = 0,
  lines,
  w = 7,
  h = 3,
  bg = "#2E5A6A",
}) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * (w / 2 - 0.5), 2.6, -0.36]} castShadow>
        <BoxG args={[0.24, 5.2 + h / 2, 0.24]} />
        <Flat color="#5A3A28" />
      </mesh>
    ))}
    <mesh position={[0, 5.4, -0.12]} castShadow>
      <BoxG args={[w + 0.3, h + 0.3, 0.2]} />
      <Flat color="#F6EBC4" />
    </mesh>
    <CanvasPanel
      position={[0, 5.4, 0.0]}
      w={w}
      h={h}
      px={1024}
      draw={(ctx, W, H) => {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        const n = lines.length;
        lines.forEach((l, i) => fitText(ctx, l.text, W / 2, (H * (i + 0.5)) / n + 6, W * 0.88, (H / n) * (l.size ?? 0.62), l.color ?? "#FFFFFF"));
      }}
    />
  </group>
);

// ================================================================ molecule

/**
 * A water molecule (O red, two H white) with glowing bonds. `loose` 0..1: bonds stretch, thin and fade,
 * and the hydrogens drift away.
 */
export const Molecule: React.FC<{ position?: V3; rotation?: V3; scale?: number; loose: number; t: number }> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, loose, t }) => {
  const ang = (52.25 * Math.PI) / 180;
  const d = 1.9 + ease(loose) * 2.6;
  const wob = Math.sin(t * 7) * 0.06 * loose;
  const H = [-1, 1].map((s): V3 => [s * Math.sin(ang + loose * 0.25) * d + wob * s, -Math.cos(ang) * d - loose * 0.4, 0]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh>
        <IcoG args={[1.05, 2]} />
        <Flat color="#E0503A" />
      </mesh>
      {H.map((h, i) => (
        <React.Fragment key={i}>
          <mesh position={h}>
            <IcoG args={[0.62, 2]} />
            <Flat color="#E8EEF5" />
          </mesh>
          <Beam a={[0, 0, 0]} b={h} r={0.2 * (1 - loose * 0.8)} color="#FFE07A" opacity={1 - loose * 0.85} />
        </React.Fragment>
      ))}
    </group>
  );
};

// ================================================================ Slavoski coming apart into atoms

/**
 * Slavoski with `k` 0..1: his parts drift apart and shrink, shedding small cubes ("atoms") that float
 * off. Non-graphic: a toy taking itself apart. k = 0 draws him whole.
 */
export const AtomizingHero: React.FC<{ pose?: Pose; position?: V3; yaw?: number; look?: HeroLook; k: number; t: number }> = ({ pose = REST, position = [0, 0, 0], yaw = 0, look = SLAVOSKI, k, t }) => {
  const { mid } = useDetail();
  const parts = useMemo(() => drawParts(heroParts(pose, look), mid), [pose, look, mid]);
  const chest = new THREE.Vector3(0, 2.4, 0);
  const kk = ease(clamp01(k));
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {parts.map((p, i) => {
        const c = new THREE.Vector3().setFromMatrixPosition(p.matrix);
        const dir = c.clone().sub(chest);
        if (dir.length() < 0.01) dir.set(0, 1, 0);
        dir.normalize();
        const off = dir.multiplyScalar(kk * (0.35 + random(`ah${i}`) * 0.4)).add(new THREE.Vector3(0, kk * (0.3 + random(`ahy${i}`) * 0.6), 0));
        const shrink = 1 - kk * 0.85;
        const rot = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(kk * (random(`ar${i}`) - 0.5) * 2, kk * (random(`ar2${i}`) - 0.5) * 2, 0));
        // move to the part centre, rotate and shrink there, move back, then offset
        const m = new THREE.Matrix4()
          .makeTranslation(c.x + off.x, c.y + off.y, c.z + off.z)
          .multiply(rot)
          .multiply(new THREE.Matrix4().makeScale(shrink, shrink, shrink))
          .multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z))
          .multiply(p.matrix);
        return (
          <React.Fragment key={p.name}>
            {shrink > 0.2 ? (
              <mesh geometry={p.geometry} matrix={m} matrixAutoUpdate={false} castShadow>
                <Flat color={p.color} />
              </mesh>
            ) : null}
            {kk > 0.02
              ? Array.from({ length: 7 }, (_, j) => {
                  const a = random(`aa${i}-${j}`) * Math.PI * 2;
                  const u = random(`au${i}-${j}`) * 2 - 1;
                  const s = Math.sqrt(1 - u * u);
                  const sp = (0.25 + random(`as${i}-${j}`) * 0.6) * kk;
                  const pos: V3 = [c.x + off.x + Math.cos(a) * s * sp, c.y + off.y + u * sp * 0.5 + kk * (1.2 + 2.6 * random(`aup${i}-${j}`)), c.z + off.z + Math.sin(a) * s * sp];
                  const size = 0.07 + random(`az${i}-${j}`) * 0.1;
                  return (
                    <mesh key={j} position={pos} rotation={[t * 2 + j, t * 1.5 + i, 0]}>
                      <boxGeometry args={[size, size, size]} />
                      <Flat color={p.color} opacity={1 - Math.max(0, kk - 0.75) * 2} />
                    </mesh>
                  );
                })
              : null}
          </React.Fragment>
        );
      })}
    </group>
  );
};

// ================================================================ gravity arrows

/** Amber arrows around a planet (in the XY plane) pointing at its centre; `len` scales the arrows. */
export const GravityArrows: React.FC<{ r: number; len: number; count?: number; position?: V3; color?: string; spin?: number }> = ({ r, len, count = 8, position = [0, 0, 0], color = "#FFBA58", spin = 0 }) => (
  <group position={position} rotation={[0, 0, spin]}>
    {Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const tip = dir.clone().multiplyScalar(r + 0.25);
      const tail = dir.clone().multiplyScalar(r + 0.25 + len);
      const head = 0.32 * Math.min(1, 0.5 + len / 2);
      const neck = dir.clone().multiplyScalar(r + 0.25 + head);
      return (
        <group key={i}>
          <Beam a={[neck.x, neck.y, 0]} b={[tail.x, tail.y, 0]} r={0.07} color={color} />
          <mesh position={[(tip.x + neck.x) / 2, (tip.y + neck.y) / 2, 0]} rotation={[0, 0, a + Math.PI / 2]}>
            <coneGeometry args={[0.2, head, 6]} />
            <Glow color={color} fog={false} />
          </mesh>
        </group>
      );
    })}
  </group>
);

// ================================================================ mountains that crumble

const PEAKS: { x: number; z: number; h: number; r: number }[] = [
  { x: -46, z: -40, h: 62, r: 42 },
  { x: 0, z: -70, h: 92, r: 56 },
  { x: 44, z: -46, h: 70, r: 44 },
  { x: -88, z: -90, h: 70, r: 50 },
  { x: 90, z: -96, h: 76, r: 52 },
];

/** A mountain range; `crumble` 0..1 slumps the peaks (they sag, widen, shed boulders and throw up dust). */
export const Peaks: React.FC<{ crumble: number; t: number; tint?: string; snow?: string }> = ({ crumble, t, tint = "#56606F", snow = "#F2F6FA" }) => (
  <group>
    {PEAKS.map((p, i) => {
      const c = clamp01(crumble * (1.1 - i * 0.05));
      const sag = 1 - c * 0.55;
      const widen = 1 + c * 0.3;
      const h = p.h * sag;
      return (
        <group key={i} position={[p.x, 0, p.z]}>
          <group rotation={[0, random(`pk${i}`) * Math.PI, c * 0.08 * (i % 2 ? 1 : -1)]}>
            <mesh position={[0, h / 2, 0]} scale={[widen, sag, widen]} castShadow receiveShadow>
              <ConeG args={[p.r, p.h, 7]} />
              <Flat color={tint} />
            </mesh>
          </group>
          {/* the summit breaks off and slides down the near slope */}
          <group position={[0, h * 0.82 - c * p.h * 0.32, c * p.r * 0.45]} rotation={[c * 0.5, 0, c * 0.15 * (i % 2 ? 1 : -1)]}>
            <mesh scale={[widen, sag, widen]}>
              <ConeG args={[p.r * 0.37, p.h * 0.37, 7]} />
              <Flat color={snow} />
            </mesh>
          </group>
          {/* boulders rolling down the slope that faces +Z */}
          {c > 0.03
            ? Array.from({ length: 9 }, (_, j) => {
                const a = Math.PI / 2 + (random(`rk${i}-${j}`) - 0.5) * 1.6;
                const fall = clamp01(c * 1.5 - j * 0.07);
                const along = 0.15 + fall * 0.85;
                const rr = p.r * widen * along;
                const y = Math.max(2, h * (1 - along)) + 2.5;
                return (
                  <mesh key={j} position={[Math.cos(a) * rr * 0.9, y, Math.sin(a) * rr * 0.9]} rotation={[t * 2.3 + j, t * 1.7 + i, 0]} castShadow>
                    <IcoG args={[2.2 + random(`rs${i}-${j}`) * 2.6, 0]} />
                    <Flat color="#6E6A66" />
                  </mesh>
                );
              })
            : null}
          {/* dust on the near slope */}
          <group position={[0, 0, p.r * widen * 0.8]}>
            <SmokeCluster position={[0, 0, 0]} progress={c * 0.7} radius={p.r * 0.12} count={6} seed={`dust${i}`} rise={h * 0.1} color="#A89488" />
          </group>
        </group>
      );
    })}
  </group>
);
