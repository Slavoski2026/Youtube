/**
 * Props for "What If Every Human Had NINE Lives?" (ep. 8).
 * The device of the episode: every person carries a row of nine floating faceted hearts above their head
 * (filled = lives left). Losing a life pops a heart; coming back is a golden respawn beam.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { BoxG, CylG, ConeG, IcoG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { crowdLook, suitLook, type HeroLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { DIM, handPosition, headPosition, type Pose } from "../../slavoski/rig/Hero";
import { CANVAS_FONT, CanvasPanel, fitText } from "../../slavoski/screens";

export const HEART = "#F0445A";
export const HEART_GOLD = "#FFC94A";
export const HEART_EMPTY = "#3E3850";
export const BEAM = "#FFE6A0";

/** Head top of a standing hero is ≈ 4.2: the heart row floats just above. */
export const HEARTS_Y = 4.85;

// ---------------------------------------------------------------- hearts

let heartGeo: THREE.ExtrudeGeometry | null = null;
/** A faceted extruded heart about 1.1 wide, centred on the origin, facing +Z. */
export const heartGeometry = () => {
  if (heartGeo) return heartGeo;
  const s = new THREE.Shape();
  const pt = (x: number, y: number): [number, number] => [(x - 5) / 22, -(y - 9.5) / 22];
  const b = (x1: number, y1: number, x2: number, y2: number, x: number, y: number) => s.bezierCurveTo(...pt(x1, y1), ...pt(x2, y2), ...pt(x, y));
  s.moveTo(...pt(5, 5));
  b(5, 5, 4, 0, 0, 0);
  b(-6, 0, -6, 7, -6, 7);
  b(-6, 11, -3, 15.4, 5, 19);
  b(12, 15.4, 16, 11, 16, 7);
  b(16, 7, 16, 0, 10, 0);
  b(7, 0, 5, 5, 5, 5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.06, bevelThickness: 0.07, curveSegments: 4 });
  g.center();
  g.computeVertexNormals();
  heartGeo = g;
  return g;
};

export const Heart: React.FC<{ position?: V3; rotation?: V3; size?: number; color?: string; glow?: number; opacity?: number; halo?: number }> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size = 1,
  color = HEART,
  glow = 0.5,
  opacity = 1,
  halo = 0,
}) => (
  <group position={position} rotation={rotation}>
    <mesh geometry={heartGeometry()} scale={size}>
      <meshLambertMaterial color={color} emissive={color} emissiveIntensity={glow} flatShading transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
    </mesh>
    {halo > 0 ? <Halo position={[0, 0, -0.2 * size]} size={size * 2.8} color={color} opacity={halo * opacity} /> : null}
  </group>
);

/** Tiny glowing shards flying out of a point and falling (a heart breaking). k 0..1. */
export const ShardBurst: React.FC<{ center?: V3; k: number; color?: string; count?: number; seed?: string; spread?: number; size?: number }> = ({
  center = [0, 0, 0],
  k,
  color = HEART,
  count = 14,
  seed = "shard",
  spread = 1,
  size = 0.1,
}) => {
  if (k <= 0 || k >= 1) return null;
  const e = ease(k);
  return (
    <group position={center}>
      {Array.from({ length: count }, (_, i) => {
        const th = random(`${seed}t${i}`) * Math.PI * 2;
        const up = random(`${seed}u${i}`);
        const v = spread * (0.5 + random(`${seed}v${i}`));
        return (
          <mesh
            key={i}
            position={[Math.cos(th) * v * e, (up * 1.1 - 0.15) * v * e - 1.4 * k * k * spread, Math.sin(th) * v * e * 0.5]}
            rotation={[k * 6 + i, k * 4 + i * 0.7, 0]}
            scale={size * (1 - k * 0.5) * (0.6 + random(`${seed}s${i}`) * 0.8)}
          >
            <tetrahedronGeometry args={[1, 0]} />
            <Glow color={i % 3 === 0 ? "#FFFFFF" : color} opacity={1 - k} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * A row of `total` hearts floating above someone. `lives` filled from the left; the heart at index `lives`
 * pops when `losing` runs 0..1. `face` turns the row toward a camera position. `flicker` (0..1) makes the
 * last filled heart flutter (one life left, fear). `gold` = the 9/9 elite.
 */
export const HeartRow: React.FC<{
  center: V3;
  lives: number;
  total?: number;
  size?: number;
  face?: V3;
  yaw?: number;
  gold?: boolean;
  losing?: number;
  flicker?: number;
  t?: number;
  empties?: boolean;
  halo?: number;
  seed?: string;
  opacity?: number;
  /** Full rotation override (e.g. to lie flat for a top-down camera). */
  rotation?: V3;
}> = ({ center, lives, total = 9, size = 0.3, face, yaw, gold = false, losing = 0, flicker = 0, t = 0, empties = true, halo = 0, seed = "row", opacity = 1, rotation }) => {
  const ry = yaw ?? (face ? Math.atan2(face[0] - center[0], face[2] - center[2]) : 0);
  const gap = size * 1.28;
  const color = gold ? HEART_GOLD : HEART;
  return (
    <group position={center} rotation={rotation ?? [0, ry, 0]}>
      {Array.from({ length: total }, (_, i) => {
        const x = (i - (total - 1) / 2) * gap;
        const bob = Math.sin(t * 2.2 + i * 0.7 + random(seed) * 6) * size * 0.08;
        if (i < lives) {
          const fl = flicker > 0 && i === lives - 1 ? 1 - flicker * (0.5 + 0.5 * Math.abs(Math.sin(t * 11 + Math.sin(t * 3.1) * 2))) : 1;
          return <Heart key={i} position={[x, bob, 0]} size={size} color={color} glow={(gold ? 0.75 : 0.5) * fl} opacity={opacity * (0.35 + 0.65 * fl)} halo={halo * fl} />;
        }
        if (i === lives && losing > 0 && losing < 1) {
          const k = losing;
          const flash = clamp01(k / 0.35);
          const c = new THREE.Color(color).lerp(new THREE.Color("#FFFFFF"), flash).getStyle();
          return (
            <group key={i} position={[x, bob, 0]}>
              {k < 0.55 ? <Heart size={size * (1 + 0.9 * ease(clamp01(k / 0.55)))} color={c} glow={1} opacity={opacity * (1 - clamp01((k - 0.35) / 0.2))} halo={0.9} /> : null}
              <ShardBurst k={clamp01((k - 0.3) / 0.7)} color={color} spread={size * 4} size={size * 0.3} seed={`${seed}${i}`} />
              {empties ? <Heart size={size * 0.92} color={HEART_EMPTY} glow={0.1} opacity={opacity * 0.55 * clamp01((k - 0.4) / 0.3)} /> : null}
            </group>
          );
        }
        return empties ? <Heart key={i} position={[x, bob, 0]} size={size * 0.92} color={HEART_EMPTY} glow={0.1} opacity={opacity * 0.55} /> : null;
      })}
    </group>
  );
};

/** Golden respawn: a light column rises, rings climb, the person grows back out of it. k 0..1 over its life. */
export const RespawnBeam: React.FC<{ position: V3; k: number; height?: number; radius?: number; color?: string }> = ({ position, k, height = 8, radius = 1.3, color = BEAM }) => {
  if (k <= 0 || k >= 1) return null;
  const grow = ease(clamp01(k / 0.25));
  const fade = 1 - clamp01((k - 0.6) / 0.4);
  return (
    <group position={position}>
      <mesh position={[0, (height * grow) / 2, 0]} scale={[1, Math.max(0.01, grow), 1]}>
        <cylinderGeometry args={[radius, radius * 1.15, height, 12, 1, true]} />
        <Glow color={color} opacity={0.2 * fade} additive />
      </mesh>
      <mesh position={[0, (height * grow) / 2, 0]} scale={[1, Math.max(0.01, grow), 1]}>
        <cylinderGeometry args={[radius * 0.45, radius * 0.55, height, 10, 1, true]} />
        <Glow color="#FFFFFF" opacity={0.12 * fade} additive />
      </mesh>
      {[0, 1, 2].map((j) => {
        const u = (k * 1.8 + j / 3) % 1;
        return (
          <mesh key={j} position={[0, u * height * 0.85 * grow, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius * 1.08, 0.06, 4, 18]} />
            <Glow color={color} opacity={fade * (1 - u)} additive />
          </mesh>
        );
      })}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 1.5, 16]} />
        <Glow color={color} opacity={0.45 * fade} additive />
      </mesh>
      <Halo position={[0, 2.2, 0]} size={radius * 6} color={color} opacity={0.45 * fade} />
    </group>
  );
};

/** Hero `vanish` value that makes someone grow back out of a respawn beam with life k. */
export const respawnVanish = (k: number) => (k <= 0 ? 1 : 1 - ease(clamp01((k - 0.12) / 0.38)));

// ---------------------------------------------------------------- HUD (HTML)

const HEART_PTS = "12,21 3,12.4 1.6,8 3.6,4.4 8,3.4 12,6.6 16,3.4 20.4,4.4 22.4,8 21,12.4";
const HEART_LIGHT = "3.6,4.4 8,3.4 12,6.6 7.2,10.6 1.6,8";

export const SvgHeart: React.FC<{ size: number; fill: string; empty?: boolean; style?: React.CSSProperties }> = ({ size, fill, empty, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    {empty ? (
      <polygon points={HEART_PTS} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.32)" strokeWidth={1.4} strokeLinejoin="round" />
    ) : (
      <>
        <polygon points={HEART_PTS} fill={fill} />
        <polygon points={HEART_LIGHT} fill="rgba(255,255,255,0.28)" />
      </>
    )}
  </svg>
);

/** Top-right HUD: "LIVES LEFT" over nine hearts. `losing` 0..1 pops the heart at index `lives`. `question` = the end. */
export const LivesHud: React.FC<{ lives: number; losing?: number; question?: number; label?: string }> = ({ lives, losing = 0, question = 0, label = "LIVES LEFT" }) => (
  <div style={{ position: "absolute", top: 86, right: 87, textAlign: "right", fontFamily: FONT, color: P.white }}>
    <div style={{ fontSize: 17, letterSpacing: "0.16em", opacity: 0.6 }}>{question > 0.5 ? "YOUR LIVES LEFT" : label}</div>
    {question > 0 ? (
      <div style={{ marginTop: 4, fontWeight: 700, fontSize: 52, color: P.amber, opacity: question, textShadow: `0 0 18px ${P.amber}66`, transform: `scale(${0.8 + 0.2 * question})`, transformOrigin: "100% 0" }}>
        ? / 9
      </div>
    ) : (
      <div style={{ marginTop: 10, display: "flex", gap: 5, justifyContent: "flex-end" }}>
        {Array.from({ length: 9 }, (_, i) => {
          if (i === lives && losing > 0 && losing < 1) {
            const s = 1 + 0.7 * Math.sin(Math.min(1, losing / 0.6) * Math.PI * 0.5);
            return (
              <div key={i} style={{ position: "relative", width: 30, height: 30 }}>
                <SvgHeart size={30} fill={HEART} empty style={{ position: "absolute", left: 0, top: 0, opacity: clamp01((losing - 0.4) / 0.3) }} />
                <SvgHeart size={30} fill={losing < 0.3 ? "#FFFFFF" : HEART} style={{ position: "absolute", left: 0, top: 0, transform: `scale(${s})`, opacity: 1 - clamp01((losing - 0.35) / 0.4) }} />
              </div>
            );
          }
          return <SvgHeart key={i} size={30} fill={HEART} empty={i >= lives} style={{ filter: i < lives ? `drop-shadow(0 0 6px ${HEART}88)` : undefined }} />;
        })}
      </div>
    )}
  </div>
);

// ---------------------------------------------------------------- canvas helpers

/** The faceted heart on a 2D canvas (same outline as the HUD). */
export const drawHeart = (ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, fill: string, empty = false) => {
  const pts = HEART_PTS.split(" ").map((p) => p.split(",").map(Number));
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    const X = cx + ((x - 12) / 24) * s;
    const Y = cy + ((y - 12) / 24) * s;
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  });
  ctx.closePath();
  if (empty) {
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = s * 0.06;
    ctx.stroke();
  } else {
    ctx.fillStyle = fill;
    ctx.fill();
  }
};

/** A dark card with a title and a row of hearts (registry scanners, quotes). */
export const drawLivesCard =
  (title: string, lives: number, opts: { sub?: string; color?: string; bg?: string; total?: number } = {}) =>
  (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const total = opts.total ?? 9;
    ctx.fillStyle = opts.bg ?? "#0E1430";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = opts.color ?? "#6FD3FF";
    ctx.lineWidth = H * 0.03;
    ctx.strokeRect(H * 0.03, H * 0.03, W - H * 0.06, H - H * 0.06);
    fitText(ctx, title, W / 2, H * 0.27, W * 0.86, H * 0.2, opts.color ?? "#6FD3FF");
    const s = Math.min((W * 0.86) / total, H * 0.3);
    for (let i = 0; i < total; i++) drawHeart(ctx, W / 2 + (i - (total - 1) / 2) * s, H * 0.58, s * 0.86, HEART, i >= lives);
    if (opts.sub) fitText(ctx, opts.sub, W / 2, H * 0.85, W * 0.86, H * 0.13, "#FFFFFF", false);
  };

export const drawPlain =
  (lines: { text: string; color?: string; size?: number; y: number; bold?: boolean; strike?: number }[], bg = "#0E1430") =>
  (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    lines.forEach((l) => {
      const size = H * (l.size ?? 0.2);
      fitText(ctx, l.text, W / 2, H * l.y, W * 0.88, size, l.color ?? "#FFFFFF", l.bold ?? true);
      if (l.strike && l.strike > 0) {
        ctx.font = CANVAS_FONT(size);
        const w = Math.min(ctx.measureText(l.text).width, W * 0.88);
        ctx.strokeStyle = HEART;
        ctx.lineWidth = size * 0.14;
        ctx.beginPath();
        ctx.moveTo(W / 2 - w / 2 - size * 0.1, H * l.y);
        ctx.lineTo(W / 2 - w / 2 - size * 0.1 + (w + size * 0.2) * l.strike, H * l.y);
        ctx.stroke();
      }
    });
  };

// ---------------------------------------------------------------- the hook: a falling safe

export const SAFE = { w: 2.0, h: 2.1, d: 1.8 };
/** A cartoon steel safe, bottom centre at `position`, door facing +Z, a snapped rope loop on top. */
export const Safe: React.FC<{ position: V3; rotation?: V3 }> = ({ position, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, SAFE.h / 2 + 0.12, 0]} castShadow receiveShadow>
      <BoxG args={[SAFE.w, SAFE.h, SAFE.d]} />
      <Flat color="#5A6A6C" />
    </mesh>
    <mesh position={[0, SAFE.h / 2 + 0.12, SAFE.d / 2 + 0.02]} castShadow>
      <BoxG args={[SAFE.w * 0.8, SAFE.h * 0.8, 0.08]} />
      <Flat color="#52625F" />
    </mesh>
    <mesh position={[-0.25, SAFE.h / 2 + 0.25, SAFE.d / 2 + 0.1]} rotation={[Math.PI / 2, 0, 0]}>
      <CylG args={[0.3, 0.3, 0.1, 12]} />
      <Flat color="#C9CDD4" />
    </mesh>
    <mesh position={[-0.25, SAFE.h / 2 + 0.25, SAFE.d / 2 + 0.16]} rotation={[Math.PI / 2, 0, 0]}>
      <CylG args={[0.1, 0.1, 0.06, 8]} />
      <Flat color="#2A2E36" />
    </mesh>
    <mesh position={[0.5, SAFE.h / 2 - 0.05, SAFE.d / 2 + 0.12]}>
      <BoxG args={[0.14, 0.6, 0.12]} />
      <Flat color="#C9CDD4" />
    </mesh>
    {[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[sx * (SAFE.w / 2 - 0.2), 0.06, sz * (SAFE.d / 2 - 0.2)]}>
          <BoxG args={[0.3, 0.12, 0.3]} />
          <Flat color="#22282A" />
        </mesh>
      )),
    )}
    <mesh position={[0, SAFE.h + 0.42, 0]}>
      <torusGeometry args={[0.28, 0.06, 5, 10]} />
      <Flat color="#B89A6A" />
    </mesh>
    <mesh position={[0.05, SAFE.h + 1.1, 0]} rotation={[0, 0, 0.25]}>
      <CylG args={[0.05, 0.05, 1.0, 5]} />
      <Flat color="#B89A6A" />
    </mesh>
  </group>
);

/** A puff of dust (brown-grey icospheres) that bursts out and settles. k 0..1. */
export const DustPuff: React.FC<{ center: V3; k: number; size?: number; seed?: string; color?: string }> = ({ center, k, size = 2.4, seed = "dust", color = "#B4A894" }) => {
  if (k <= 0 || k >= 1) return null;
  const e = ease(k);
  return (
    <group position={center}>
      {Array.from({ length: 16 }, (_, i) => {
        const th = (i / 16) * Math.PI * 2 + random(`${seed}${i}`);
        const r = size * (0.4 + random(`${seed}r${i}`) * 0.8) * (0.3 + e);
        const s = size * (0.25 + random(`${seed}s${i}`) * 0.35) * (0.5 + e * 0.8) * (1 - k * 0.4);
        return (
          <mesh key={i} position={[Math.cos(th) * r, s * 0.6 + e * random(`${seed}y${i}`) * size * 0.6, Math.sin(th) * r * 0.7]}>
            <IcoG args={[s, 1]} />
            <Flat color={color} opacity={1 - Math.max(0, k - 0.5) * 2} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- reckless

/** Farmland patchwork seen from the sky: fields, a road, tree clumps, farmhouses. */
export const Fields: React.FC<{ seed?: string; size?: number; cell?: number }> = ({ seed = "fields", size = 900, cell = 60 }) => {
  const n = Math.floor(size / cell);
  const cols = ["#5E8F4A", "#7FA85A", "#B39A62", "#C9B46A", "#4F7A44", "#8C7A4E", "#6E9A52"];
  return (
    <group>
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[size * 1.4, 0.2, size * 1.4]} />
        <Flat color="#4E7444" />
      </mesh>
      {Array.from({ length: n * n }, (_, i) => {
        const gx = (i % n) - n / 2 + 0.5;
        const gz = Math.floor(i / n) - n / 2 + 0.5;
        const w = cell * (0.86 + random(`${seed}w${i}`) * 0.1);
        return (
          <mesh key={i} position={[gx * cell, 0, gz * cell]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w, w * (0.8 + random(`${seed}h${i}`) * 0.18)]} />
            <Flat color={cols[Math.floor(random(`${seed}c${i}`) * cols.length)]} />
          </mesh>
        );
      })}
      <mesh position={[cell * 0.5, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0.18]}>
        <planeGeometry args={[6, size * 1.3]} />
        <Flat color="#6A6458" />
      </mesh>
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={`t${i}`} position={[(random(`${seed}tx${i}`) - 0.5) * size, 4, (random(`${seed}tz${i}`) - 0.5) * size]}>
          <IcoG args={[5 + random(`${seed}ts${i}`) * 5, 1]} />
          <Flat color="#2F5E3A" />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <group key={`h${i}`} position={[(random(`${seed}hx${i}`) - 0.5) * size * 0.8, 0, (random(`${seed}hz${i}`) - 0.5) * size * 0.8]}>
          <mesh position={[0, 3, 0]}>
            <BoxG args={[8, 6, 6]} />
            <Flat color="#E8DCC4" />
          </mesh>
          <mesh position={[0, 7.4, 0]} rotation={[0, Math.PI / 4, 0]}>
            <ConeG args={[6.4, 3, 4]} />
            <Flat color="#A33A2E" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** A parachute pack (backpack box) placed on a hero's back. */
export const ParachutePack: React.FC<{ position: V3; yaw?: number; pose: Pose }> = ({ position, yaw = 0, pose }) => {
  const y = DIM.hipY + pose.bob + 0.7;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <group position={[0, DIM.hipY + pose.bob, 0]} rotation={[pose.lean, 0, 0]}>
        <mesh position={[0, y - DIM.hipY - pose.bob, -DIM.torsoD / 2 - 0.28]} castShadow>
          <BoxG args={[1.1, 1.2, 0.56]} />
          <Flat color="#3A6A4A" />
        </mesh>
        {[-0.38, 0.38].map((x) => (
          <mesh key={x} position={[x, y - DIM.hipY - pose.bob + 0.1, DIM.torsoD / 2 + 0.02]}>
            <BoxG args={[0.12, 1.1, 0.05]} />
            <Flat color="#2A2E36" />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** The tightrope: a line between two points with a slight sag. */
export const Rope: React.FC<{ a: V3; b: V3; sag?: number; color?: string; segments?: number }> = ({ a, b, sag = 0.8, color = "#D8CDB4", segments = 12 }) => (
  <group>
    {Array.from({ length: segments }, (_, i) => {
      const p = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];
      const p0 = p(i / segments);
      const p1 = p((i + 1) / segments);
      const mid: V3 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
      const d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      return (
        <mesh key={i} position={mid} quaternion={q}>
          <cylinderGeometry args={[0.06, 0.06, d.length(), 5]} />
          <Flat color={color} />
        </mesh>
      );
    })}
  </group>
);

// ---------------------------------------------------------------- counted

/** A walk-through registry scanner (human scale), front facing +Z; a readout card on top. */
export const SCANNER = { w: 4.4, h: 5.6 };
export const LifeScanner: React.FC<{ position: V3; yaw?: number; t: number; scan?: number; draw?: (ctx: CanvasRenderingContext2D, W: number, H: number) => void }> = ({
  position,
  yaw = 0,
  t,
  scan = 0,
  draw,
}) => {
  const beamY = 0.3 + (Math.sin(t * 4) * 0.5 + 0.5) * (SCANNER.h - 0.8);
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (SCANNER.w / 2 + 0.3), SCANNER.h / 2, 0]} castShadow receiveShadow>
          <BoxG args={[0.6, SCANNER.h, 0.9]} />
          <Flat color="#C9CED8" />
        </mesh>
      ))}
      <mesh position={[0, SCANNER.h + 0.3, 0]} castShadow>
        <BoxG args={[SCANNER.w + 1.2, 0.6, 0.9]} />
        <Flat color="#C9CED8" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`g${s}`} position={[s * SCANNER.w * 0.5, SCANNER.h / 2, 0.46]}>
          <boxGeometry args={[0.08, SCANNER.h - 0.2, 0.02]} />
          <Glow color="#6FD3FF" />
        </mesh>
      ))}
      {scan > 0 ? (
        <mesh position={[0, beamY, 0]}>
          <boxGeometry args={[SCANNER.w, 0.05, 0.7]} />
          <Glow color="#6FD3FF" opacity={0.8 * scan} additive />
        </mesh>
      ) : null}
      {draw ? <CanvasPanel position={[0, SCANNER.h + 1.75, 0.1]} w={4.2} h={2.2} px={640} draw={draw} /> : null}
      <Halo position={[0, SCANNER.h + 1.75, -0.2]} size={6} color="#6FD3FF" opacity={0.25} />
    </group>
  );
};

/** Floor, back wall (z = -wallZ), optional left wall: a box room for interiors. */
export const RoomShell: React.FC<{ floor: string; wall: string; side?: string; wallZ?: number; width?: number; height?: number; sideX?: number }> = ({
  floor,
  wall,
  side,
  wallZ = 6,
  width = 40,
  height = 14,
  sideX = -10,
}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <BoxG args={[width, 0.1, 40]} />
      <Flat color={floor} />
    </mesh>
    <mesh position={[0, height / 2, -wallZ]} receiveShadow>
      <BoxG args={[width, height, 0.3]} />
      <Flat color={wall} />
    </mesh>
    <mesh position={[0, 0.3, -wallZ + 0.2]}>
      <BoxG args={[width, 0.6, 0.12]} />
      <Flat color="#2E2A30" />
    </mesh>
    {side ? (
      <mesh position={[sideX, height / 2, 0]} receiveShadow>
        <BoxG args={[0.3, height, 40]} />
        <Flat color={side} />
      </mesh>
    ) : null}
  </group>
);

/** A window pane (sky + distant skyline drawn on canvas) set in a back wall. */
export const drawWindowView =
  (top: string, bottom: string, opts: { city?: string; lights?: number; moon?: boolean; seed?: string } = {}) =>
  (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (opts.moon) {
      ctx.fillStyle = "#E8ECF4";
      ctx.beginPath();
      ctx.arc(W * 0.72, H * 0.22, H * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    if (opts.city) {
      const seed = opts.seed ?? "win";
      let x = 0;
      let i = 0;
      while (x < W) {
        const w = W * (0.08 + random(`${seed}w${i}`) * 0.1);
        const h = H * (0.18 + random(`${seed}h${i}`) * 0.35);
        ctx.fillStyle = opts.city;
        ctx.fillRect(x, H - h, w - 3, h);
        if (opts.lights) {
          ctx.fillStyle = P.windowLit;
          for (let wy = H - h + 10; wy < H - 6; wy += 16)
            for (let wx = x + 6; wx < x + w - 10; wx += 12) if (random(`${seed}${i}${wx}${wy}`) < opts.lights) ctx.fillRect(wx, wy, 5, 7);
        }
        x += w;
        i++;
      }
    }
    // mullions
    ctx.fillStyle = "#2A2630";
    ctx.fillRect(W / 2 - 4, 0, 8, H);
    ctx.fillRect(0, H / 2 - 4, W, 8);
  };

export const WindowFrame: React.FC<{ position: V3; w: number; h: number; draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void; rotation?: V3 }> = ({
  position,
  w,
  h,
  draw,
  rotation = [0, 0, 0],
}) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 0, -0.06]}>
      <BoxG args={[w + 0.4, h + 0.4, 0.1]} />
      <Flat color="#E8E2D6" />
    </mesh>
    <CanvasPanel position={[0, 0, 0.01]} w={w} h={h} px={512} draw={draw} fog={false} />
    <mesh position={[0, -h / 2 - 0.25, 0.15]}>
      <BoxG args={[w + 0.7, 0.16, 0.4]} />
      <Flat color="#E8E2D6" />
    </mesh>
  </group>
);

export const Plant: React.FC<{ position: V3; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <CylG args={[0.45, 0.35, 0.9, 8]} />
      <Flat color="#B4644A" />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[Math.cos(i * 1.7) * 0.3, 1.3 + i * 0.32, Math.sin(i * 1.7) * 0.3]} castShadow>
        <IcoG args={[0.55 - i * 0.07, 1]} />
        <Flat color={i % 2 ? P.leaf : P.leafDark} />
      </mesh>
    ))}
  </group>
);

/** Insurance office: back wall with a big quote screen (at SCREEN_C), desk, customer chair, plant, cabinet. */
export const QUOTE = { c: [0, 6.4, -5.8] as V3, w: 7.2, h: 4.0 };
export const InsuranceOffice: React.FC<{ draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void }> = ({ draw }) => (
  <group>
    <RoomShell floor="#4E5466" wall="#B8C0CC" side="#A8B0BC" wallZ={6} sideX={-11} />
    <mesh position={[QUOTE.c[0], QUOTE.c[1], QUOTE.c[2] - 0.08]}>
      <BoxG args={[QUOTE.w + 0.3, QUOTE.h + 0.3, 0.16]} />
      <Flat color="#17181E" />
    </mesh>
    <CanvasPanel position={[QUOTE.c[0], QUOTE.c[1], QUOTE.c[2] + 0.01]} w={QUOTE.w} h={QUOTE.h} px={900} draw={draw} />
    <CanvasPanel position={[-6.8, 9.6, -5.8]} w={5.4} h={0.9} px={640} draw={drawPlain([{ text: "LIFE INSURANCE", y: 0.55, size: 0.6, color: "#1D274B" }], "#B8C0CC")} />
    <WindowFrame position={[7.6, 6.6, -5.78]} w={4.6} h={5} draw={drawWindowView(P.overcastSky, P.overcastGlow, { city: "#6E7684", seed: "ins" })} />
    {/* desk */}
    <mesh position={[0, 1.55, -1.2]} castShadow receiveShadow>
      <BoxG args={[5.6, 0.14, 2.0]} />
      <Flat color="#E2DCCE" />
    </mesh>
    <mesh position={[0, 0.75, -1.9]} castShadow>
      <BoxG args={[5.4, 1.5, 0.12]} />
      <Flat color="#566270" />
    </mesh>
    <mesh position={[1.6, 2.15, -1.5]} rotation={[0, -0.4, 0]} castShadow>
      <BoxG args={[1.5, 1.0, 0.1]} />
      <Flat color="#17181E" />
    </mesh>
    <mesh position={[1.6, 1.7, -1.5]}>
      <CylG args={[0.06, 0.1, 0.4, 6]} />
      <Flat color="#2A2A30" />
    </mesh>
    <Plant position={[-8.6, 0, -4.6]} scale={1.6} />
    <mesh position={[9.4, 1.6, -4.8]} castShadow>
      <BoxG args={[1.6, 3.2, 1.4]} />
      <Flat color="#7A8294" />
    </mesh>
    {[0.8, 1.8, 2.8].map((y) => (
      <mesh key={y} position={[9.4, y, -4.08]}>
        <BoxG args={[1.3, 0.06, 0.04]} />
        <Flat color="#C9CED8" />
      </mesh>
    ))}
  </group>
);

// ---------------------------------------------------------------- sentenced

export const JUDGE: HeroLook = { ...suitLook(41), jacket: "#16161E", jacketShade: "#0E0E14", zipper: "#E8E4DA", jeans: "#16161E", hair: "#8A8A8A" };
export const BENCH = { z: -3.2, top: 3.3, w: 8.6, platform: 1.0 };
export const BOARD = { c: [7.4, 6.6, -5.7] as V3, w: 5.2, h: 2.8 };

/** Courtroom at night: wood panelling, raised judge's bench, emblem, tall windows, sentence board. */
export const Courtroom: React.FC<{ board: (ctx: CanvasRenderingContext2D, W: number, H: number) => void }> = ({ board }) => (
  <group>
    <RoomShell floor="#5A3E2C" wall="#6A4A34" side="#5E422E" wallZ={6} sideX={-12} />
    {/* wall panelling */}
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} position={[-12 + i * 3, 2.2, -5.8]}>
        <BoxG args={[2.6, 3.4, 0.1]} />
        <Flat color="#7A563C" />
      </mesh>
    ))}
    {/* platform + bench */}
    <mesh position={[0, BENCH.platform / 2, BENCH.z - 1.4]} receiveShadow>
      <BoxG args={[BENCH.w + 2, BENCH.platform, 4]} />
      <Flat color="#4E3626" />
    </mesh>
    <mesh position={[0, BENCH.top / 2, BENCH.z]} castShadow receiveShadow>
      <BoxG args={[BENCH.w, BENCH.top, 1.4]} />
      <Flat color="#7A563C" />
    </mesh>
    <mesh position={[0, BENCH.top + 0.08, BENCH.z + 0.1]} castShadow>
      <BoxG args={[BENCH.w + 0.4, 0.16, 1.8]} />
      <Flat color="#4E3626" />
    </mesh>
    {[-2.8, 0, 2.8].map((x) => (
      <mesh key={x} position={[x, BENCH.top / 2, BENCH.z + 0.72]}>
        <BoxG args={[2.2, BENCH.top - 0.8, 0.06]} />
        <Flat color="#8A6448" />
      </mesh>
    ))}
    {/* emblem: scales with a heart (generic, not any real seal) */}
    <CanvasPanel
      position={[0, 8.4, -5.8]}
      w={3.2}
      h={3.2}
      px={400}
      draw={(ctx, W, H) => {
        ctx.fillStyle = "#6A4A34";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#C9A44E";
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, W * 0.46, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2A1E14";
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, W * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#C9A44E";
        ctx.lineWidth = W * 0.025;
        ctx.beginPath();
        ctx.moveTo(W * 0.28, H * 0.38);
        ctx.lineTo(W * 0.72, H * 0.38);
        ctx.moveTo(W / 2, H * 0.3);
        ctx.lineTo(W / 2, H * 0.7);
        ctx.stroke();
        [0.3, 0.7].forEach((x) => {
          ctx.beginPath();
          ctx.arc(W * x, H * 0.48, W * 0.08, 0, Math.PI);
          ctx.stroke();
        });
        drawHeart(ctx, W / 2, H * 0.62, W * 0.16, HEART);
      }}
    />
    <CanvasPanel position={BOARD.c} w={BOARD.w} h={BOARD.h} px={700} draw={board} />
    <mesh position={[BOARD.c[0], BOARD.c[1], BOARD.c[2] - 0.08]}>
      <BoxG args={[BOARD.w + 0.3, BOARD.h + 0.3, 0.12]} />
      <Flat color="#2E2018" />
    </mesh>
    {/* tall night windows on the left wall */}
    {[-3, 3].map((z) => (
      <WindowFrame key={z} position={[-11.8, 6.4, z]} rotation={[0, Math.PI / 2, 0]} w={3} h={6} draw={drawWindowView(P.nightSky, "#22305A", { city: "#141A34", lights: 0.25, moon: z < 0, seed: `ct${z}` })} />
    ))}
    {/* defendant's table */}
    <mesh position={[2.2, 1.45, 2.2]} castShadow receiveShadow>
      <BoxG args={[4.4, 0.14, 1.6]} />
      <Flat color="#7A563C" />
    </mesh>
    {[-1.9, 1.9].map((x) => (
      <mesh key={x} position={[2.2 + x, 0.7, 2.2]}>
        <BoxG args={[0.14, 1.4, 1.4]} />
        <Flat color="#5E422E" />
      </mesh>
    ))}
    {/* lamps on the bench */}
    {[-3.4, 3.4].map((x) => (
      <group key={x} position={[x, BENCH.top + 0.16, BENCH.z + 0.3]}>
        <mesh position={[0, 0.35, 0]}>
          <CylG args={[0.05, 0.08, 0.7, 6]} />
          <Flat color="#C9A44E" />
        </mesh>
        <mesh position={[0, 0.75, 0.1]}>
          <BoxG args={[0.8, 0.2, 0.3]} />
          <Glow color="#7FC48A" />
        </mesh>
        <Halo position={[0, 0.7, 0.2]} size={2.2} color={P.lampGlow} opacity={0.5} />
      </group>
    ))}
  </group>
);

/** The judge's gavel resting at angle `swing` (0 = up, 1 = down on the block). */
export const Gavel: React.FC<{ position: V3; swing: number; yaw?: number }> = ({ position, swing, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[1.05, 0.3, 0]}>
      <IcoG args={[0.24, 1]} />
      <Flat color="#C48E68" />
    </mesh>
    <mesh position={[1.75, 0.38, 0]} rotation={[0, 0, 0.12]}>
      <BoxG args={[1.2, 0.42, 0.42]} />
      <Flat color="#16161E" />
    </mesh>
    <mesh position={[0, 0.06, 0]}>
      <CylG args={[0.38, 0.42, 0.12, 12]} />
      <Flat color="#5A3A26" />
    </mesh>
    <group position={[0.9, 0.3, 0]} rotation={[0, 0, 1.0 * (1 - swing)]}>
      <mesh position={[-0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <CylG args={[0.05, 0.06, 1.1, 6]} />
        <Flat color="#7A4E30" />
      </mesh>
      <mesh position={[-0.9, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <CylG args={[0.17, 0.17, 0.62, 10]} />
        <Flat color="#5A3A26" />
      </mesh>
    </group>
  </group>
);

// ---------------------------------------------------------------- status

export const RICH: HeroLook = { ...suitLook(52), jacket: "#F2F0EA", jacketShade: "#D8D4CA", zipper: "#C9A44E", jeans: "#22283A", shoe: "#141418", hair: "#C9A46A" };
export const BOUNCER: HeroLook = { ...suitLook(17), jacket: "#14141A", jacketShade: "#0C0C10", jeans: "#14141A", hair: "#14100C" };

/** The "9/9 CLUB": a glossy entrance on a street at sunset, neon sign, red carpet, velvet ropes. Faces +Z at z = 0. */
export const ClubEntrance: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 9, -2]} castShadow receiveShadow>
      <BoxG args={[24, 18, 3]} />
      <Flat color="#2A2240" />
    </mesh>
    <mesh position={[0, 3.4, -0.45]}>
      <BoxG args={[5.4, 6.8, 0.2]} />
      <Flat color="#C9A44E" />
    </mesh>
    <mesh position={[0, 3.2, -0.3]}>
      <BoxG args={[4.6, 6.4, 0.1]} />
      <Glow color="#F7D49A" />
    </mesh>
    <Halo position={[0, 3.4, 0.4]} size={9} color="#FFD8A0" opacity={0.35} />
    <CanvasPanel
      position={[0, 8.8, -0.3]}
      w={9}
      h={2.6}
      px={900}
      draw={(ctx, W, H) => {
        ctx.fillStyle = "#14101E";
        ctx.fillRect(0, 0, W, H);
        const on = 0.85 + 0.15 * Math.sin(t * 7);
        ctx.globalAlpha = on;
        ctx.shadowColor = HEART_GOLD;
        ctx.shadowBlur = H * 0.12;
        fitText(ctx, "9/9 CLUB", W * 0.56, H * 0.52, W * 0.66, H * 0.62, HEART_GOLD);
        ctx.shadowBlur = H * 0.1;
        ctx.shadowColor = HEART;
        drawHeart(ctx, W * 0.13, H * 0.5, H * 0.62, HEART);
        ctx.globalAlpha = 1;
      }}
    />
    <Halo position={[0, 8.8, 0.6]} size={14} color={HEART_GOLD} opacity={0.3} />
    {/* red carpet */}
    <mesh position={[0, 0.03, 6]} receiveShadow>
      <BoxG args={[4.4, 0.06, 13]} />
      <Flat color="#A62A34" />
    </mesh>
    {/* velvet rope posts */}
    {[-1, 1].flatMap((s) =>
      [1.5, 5, 8.5, 12].map((z) => (
        <group key={`${s}${z}`} position={[s * 3.0, 0, z]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <CylG args={[0.09, 0.12, 1.8, 8]} />
            <Flat color="#C9A44E" />
          </mesh>
          <mesh position={[0, 1.85, 0]}>
            <IcoG args={[0.16, 1]} />
            <Flat color="#E8C878" />
          </mesh>
        </group>
      )),
    )}
    {[-1, 1].flatMap((s) => [1.5, 5, 8.5].map((z) => <Rope key={`r${s}${z}`} a={[s * 3.0, 1.65, z]} b={[s * 3.0, 1.65, z + 3.5]} sag={0.35} color="#8A1E2A" segments={6} />))}
    <CanvasPanel position={[2.0, 2.6, 13.2]} w={1.6} h={0.9} px={300} draw={drawPlain([{ text: "9 ONLY", y: 0.55, size: 0.5, color: HEART_GOLD }], "#14101E")} />
    <mesh position={[2.0, 1.2, 13.15]}>
      <CylG args={[0.05, 0.05, 2.0, 6]} />
      <Flat color="#C9A44E" />
    </mesh>
  </group>
);

/** Photographer flashes: short white halo bursts at seeded times around a point. */
export const Flashes: React.FC<{ t: number; around: V3; spread?: number; seed?: string; rate?: number }> = ({ t, around, spread = 6, seed = "flash", rate = 5 }) => (
  <group>
    {Array.from({ length: 8 }, (_, i) => {
      const period = 1 + random(`${seed}p${i}`) * 1.4;
      const phase = (t * (rate / 5) + random(`${seed}o${i}`) * period) % period;
      const on = phase < 0.08 ? 1 - phase / 0.08 : 0;
      if (on <= 0) return null;
      return <Halo key={i} position={[around[0] + (random(`${seed}x${i}`) - 0.5) * spread * 2, around[1] + random(`${seed}y${i}`) * 2, around[2] + random(`${seed}z${i}`) * spread * 0.5]} size={5} color="#FFFFFF" opacity={on} />;
    })}
  </group>
);

/** A one-lifer's safety gear: bike helmet, bubble-wrap vest, umbrella in the right hand. */
export const SafetyGear: React.FC<{ pose: Pose; position: V3; yaw?: number; umbrella?: boolean }> = ({ pose, position, yaw = 0, umbrella = true }) => {
  const head = headPosition(pose, position, yaw);
  const hand = handPosition(pose, "r", position, yaw);
  return (
    <group>
      <group position={[head[0], head[1] + 0.22, head[2]]} rotation={[pose.headPitch * -0.6, yaw + pose.headYaw, 0]}>
        <mesh scale={[1, 0.75, 1.08]} castShadow>
          <sphereGeometry args={[0.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Flat color="#F2C230" />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.8, 0.05, 4, 14]} />
          <Flat color="#2A2A30" />
        </mesh>
      </group>
      <group position={position} rotation={[0, yaw, 0]}>
        <mesh position={[0, DIM.hipY + pose.bob + 0.62, 0]} rotation={[pose.lean, 0, 0]}>
          <BoxG args={[DIM.torsoW + 0.24, DIM.torsoH + 0.1, DIM.torsoD + 0.28]} />
          <meshLambertMaterial color="#CFE8F5" transparent opacity={0.42} flatShading depthWrite={false} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[(i % 5) * 0.3 - 0.6, DIM.hipY + pose.bob + 0.2 + Math.floor(i / 5) * 0.6, DIM.torsoD / 2 + 0.15]}>
            <IcoG args={[0.09, 0]} />
            <meshLambertMaterial color="#FFFFFF" transparent opacity={0.6} flatShading />
          </mesh>
        ))}
      </group>
      {umbrella ? (
        <group position={hand}>
          <mesh position={[0, 1.5, 0]}>
            <CylG args={[0.04, 0.04, 3.0, 5]} />
            <Flat color="#2A2A30" />
          </mesh>
          <mesh position={[0, 3.0, 0]}>
            <ConeG args={[1.9, 0.75, 8, 1, true]} />
            <meshLambertMaterial color="#2E4A7A" flatShading side={THREE.DoubleSide} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

// ---------------------------------------------------------------- old age

export const GRANDPA: HeroLook = {
  skin: "#E0AC84",
  skinShade: "#C48E68",
  hair: "#E2E2E2",
  jacket: "#7A3E3A",
  jacketShade: "#62302C",
  zipper: "#E8DCC4",
  jeans: "#5A5A62",
  shoe: "#4A3428",
};

/**
 * Armchair sized for Slavoski's rig: the seated hip sits at local z = -0.2 (in front of the back), the seat
 * ends at z = 0.55 so the shins hang clear of it, and the arms leave room for his upper arms (|x| < 1.1).
 */
export const ARMCHAIR = { seatTop: 0.68, w: 3.0, d: 2.2 };
/** A cosy armchair, front facing +Z, seat top at ARMCHAIR.seatTop. */
export const Armchair: React.FC<{ position: V3; yaw?: number; color?: string }> = ({ position, yaw = 0, color = "#5E7A5A" }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, ARMCHAIR.seatTop / 2, -0.2]} castShadow receiveShadow>
      <BoxG args={[ARMCHAIR.w - 0.8, ARMCHAIR.seatTop, 1.5]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, 1.9, -0.8]} castShadow>
      <BoxG args={[ARMCHAIR.w, 3.8, 0.5]} />
      <Flat color={color} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * (ARMCHAIR.w / 2 - 0.2), 0.75, -0.3]} castShadow>
        <BoxG args={[0.4, 1.5, 1.8]} />
        <Flat color={new THREE.Color(color).multiplyScalar(0.85).getStyle()} />
      </mesh>
    ))}
  </group>
);

/** Birthday cake with candles (flames lit while `lit` > 0). Bottom centre at `position`. */
export const Cake: React.FC<{ position: V3; lit?: number; t?: number }> = ({ position, lit = 1, t = 0 }) => (
  <group position={position}>
    <mesh position={[0, 0.03, 0]}>
      <CylG args={[0.8, 0.8, 0.06, 14]} />
      <Flat color="#E8E4DA" />
    </mesh>
    <mesh position={[0, 0.3, 0]} castShadow>
      <CylG args={[0.62, 0.62, 0.5, 14]} />
      <Flat color="#F2D7C4" />
    </mesh>
    <mesh position={[0, 0.58, 0]}>
      <CylG args={[0.64, 0.64, 0.08, 14]} />
      <Flat color="#E86FA8" />
    </mesh>
    {Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return (
        <group key={i} position={[Math.cos(a) * 0.4, 0.62, Math.sin(a) * 0.4]}>
          <mesh position={[0, 0.16, 0]}>
            <CylG args={[0.03, 0.03, 0.32, 5]} />
            <Flat color={i % 2 ? "#6FB8FF" : "#FFE07A"} />
          </mesh>
          {lit > 0 ? (
            <mesh position={[0, 0.4 + Math.sin(t * 13 + i) * 0.01, 0]} scale={[1, 1.6, 1]}>
              <IcoG args={[0.05 * lit, 0]} />
              <Glow color="#FFC94A" />
            </mesh>
          ) : null}
        </group>
      );
    })}
    {lit > 0 ? <Halo position={[0, 1.05, 0]} size={2.2} color="#FFC070" opacity={0.6 * lit} /> : null}
  </group>
);

export const Cane: React.FC<{ hand: V3; foot: V3 }> = ({ hand, foot }) => {
  const d = new THREE.Vector3(hand[0] - foot[0], hand[1] - foot[1], hand[2] - foot[2]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <group>
      <mesh position={[(hand[0] + foot[0]) / 2, (hand[1] + foot[1]) / 2, (hand[2] + foot[2]) / 2]} quaternion={q}>
        <CylG args={[0.05, 0.05, d.length(), 6]} />
        <Flat color="#5A3A26" />
      </mesh>
    </group>
  );
};

/** A wall calendar page: weekday + date, flipping by `day` (fractional = mid-flip). */
export const drawCalendar = (day: number) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  const names = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN", "MON", "TUE"];
  const d = Math.floor(day);
  const flip = day - d;
  ctx.fillStyle = "#F4F0E6";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = HEART;
  ctx.fillRect(0, 0, W, H * 0.26);
  fitText(ctx, names[d % names.length], W / 2, H * 0.14, W * 0.8, H * 0.17, "#FFFFFF");
  fitText(ctx, String(12 + d), W / 2, H * 0.62, W * 0.8, H * 0.5, "#1D274B");
  if (flip > 0) {
    ctx.fillStyle = `rgba(230,224,210,${0.95})`;
    ctx.fillRect(0, H * 0.26, W, H * 0.74 * flip);
  }
};

/** The old man's living room at dawn: window, rug, lamp, picture frames, a HAPPY 80TH banner and the calendar. */
export const CAL = { c: [5.2, 5.8, -5.8] as V3, w: 1.8, h: 2.2 };
export const LivingRoom: React.FC<{ day?: number }> = ({ day = 0 }) => (
  <group>
    <RoomShell floor="#7A5A40" wall="#D8C8A8" side="#CDBC9C" wallZ={6} sideX={-10} />
    <mesh position={[0, 0.02, 0.5]} receiveShadow>
      <BoxG args={[8, 0.04, 6]} />
      <Flat color="#8A3A3A" />
    </mesh>
    <WindowFrame position={[-4.2, 6.2, -5.78]} w={4.4} h={4.8} draw={drawWindowView("#2F4466", "#F2A878", { city: "#3E4A62", seed: "liv" })} />
    <Halo position={[-4.2, 6.2, -5.2]} size={9} color="#FFC890" opacity={0.3} />
    <CanvasPanel
      position={[0.2, 8.1, -5.82]}
      w={4.2}
      h={0.85}
      px={800}
      draw={(ctx, W, H) => {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "#D8C8A8";
        ctx.fillRect(0, 0, W, H);
        const cols = ["#E86FA8", "#6FB8FF", "#FFE07A", "#7FD6A0"];
        "HAPPY 80TH".split("").forEach((ch, i, arr) => {
          const x = (W / arr.length) * (i + 0.5);
          ctx.fillStyle = cols[i % 4];
          ctx.beginPath();
          ctx.moveTo(x - W * 0.04, H * 0.08);
          ctx.lineTo(x + W * 0.04, H * 0.08);
          ctx.lineTo(x, H * 0.96);
          ctx.closePath();
          if (ch !== " ") ctx.fill();
          ctx.fillStyle = "#1D274B";
          ctx.font = CANVAS_FONT(H * 0.36);
          ctx.textAlign = "center";
          ctx.fillText(ch, x, H * 0.48);
        });
      }}
    />
    <CanvasPanel position={CAL.c} w={CAL.w} h={CAL.h} px={300} draw={drawCalendar(day)} />
    {[
      [-0.6, 6.6, "#5A7A9A"],
      [8.0, 7.2, "#9A6A5A"],
      [8.0, 4.6, "#6A8A5A"],
    ].map(([x, y, c], i) => (
      <group key={i} position={[x as number, y as number, -5.8]}>
        <mesh>
          <BoxG args={[1.5, 1.2, 0.08]} />
          <Flat color="#5A3A26" />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[1.2, 0.9]} />
          <Flat color={c as string} />
        </mesh>
      </group>
    ))}
    {/* floor lamp */}
    <group position={[-6.6, 0, -2.4]}>
      <mesh position={[0, 2.4, 0]}>
        <CylG args={[0.05, 0.05, 4.8, 6]} />
        <Flat color="#2A2A30" />
      </mesh>
      <mesh position={[0, 5.0, 0]}>
        <CylG args={[0.45, 0.75, 0.8, 8, 1, true]} />
        <meshLambertMaterial color="#F2E2B8" emissive="#F2D49A" emissiveIntensity={0.6} flatShading side={THREE.DoubleSide} />
      </mesh>
      <Halo position={[0, 4.9, 0]} size={4} color={P.lampGlow} opacity={0.6} />
    </group>
    {/* side table */}
    <mesh position={[2.6, 1.15, -0.4]} castShadow receiveShadow>
      <CylG args={[0.9, 0.9, 0.12, 12]} />
      <Flat color="#7A563C" />
    </mesh>
    <mesh position={[2.6, 0.55, -0.4]}>
      <CylG args={[0.1, 0.14, 1.1, 6]} />
      <Flat color="#5A3A26" />
    </mesh>
  </group>
);

// ---------------------------------------------------------------- the last life

export const LOVED: HeroLook = {
  skin: "#E8B894",
  skinShade: "#CC9A76",
  hair: "#2A1E18",
  jacket: "#5FA88A",
  jacketShade: "#4C8C72",
  zipper: "#F3E2B8",
  jeans: "#3A3048",
  shoe: "#E8E4DA",
};

export const PARK_BENCH = { seatTop: 0.7, w: 5.6 };
/** A park bench (seat top PARK_BENCH.seatTop), front facing +Z. */
export const ParkBench: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[-0.35, 0, 0.35].map((z) => (
      <mesh key={z} position={[0, PARK_BENCH.seatTop - 0.06, z]} castShadow receiveShadow>
        <BoxG args={[PARK_BENCH.w, 0.12, 0.3]} />
        <Flat color="#8A5A3A" />
      </mesh>
    ))}
    {[1.3, 1.75].map((y) => (
      <mesh key={y} position={[0, y, -0.7]} rotation={[-0.15, 0, 0]} castShadow>
        <BoxG args={[PARK_BENCH.w, 0.3, 0.1]} />
        <Flat color="#8A5A3A" />
      </mesh>
    ))}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * (PARK_BENCH.w / 2 - 0.3), 0, 0]}>
        <mesh position={[0, 0.32, 0.2]}>
          <BoxG args={[0.14, 0.64, 0.14]} />
          <Flat color="#2A2E36" />
        </mesh>
        <mesh position={[0, 0.95, -0.55]} rotation={[-0.15, 0, 0]}>
          <BoxG args={[0.14, 1.9, 0.14]} />
          <Flat color="#2A2E36" />
        </mesh>
        <mesh position={[0, 1.05, -0.05]}>
          <BoxG args={[0.14, 0.12, 1.1]} />
          <Flat color="#2A2E36" />
        </mesh>
      </group>
    ))}
  </group>
);

/** A lake surface with slow faceted ripples (flat plane + a few glinting quads). */
export const Lake: React.FC<{ position: V3; size?: number; color?: string; t: number; glint?: string }> = ({ position, size = 300, color = "#2C4A78", t, glint = "#F7C0A0" }) => (
  <group position={position}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <Flat color={color} />
    </mesh>
    {Array.from({ length: 40 }, (_, i) => {
      const x = (random(`lk${i}`) - 0.5) * 60;
      const z = -20 - random(`lz${i}`) * 120;
      const on = 0.5 + 0.5 * Math.sin(t * 1.5 + i);
      return (
        <mesh key={i} position={[x, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.6 + random(`lw${i}`) * 3, 0.18]} />
          <Glow color={glint} opacity={0.35 * on} />
        </mesh>
      );
    })}
  </group>
);

// ---------------------------------------------------------------- the fear

/** Thousands of tiny hearts glowing above the streets of a CityGrid (kit scale), seen from the air at night. */
export const HeartSea: React.FC<{ blocks: number; block: number; t: number; count?: number; pops?: number; seed?: string; y?: number; size?: number }> = ({
  blocks,
  block,
  t,
  count = 700,
  pops = 0,
  seed = "sea",
  y = 1.6,
  size = 0.42,
}) => {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const along = random(`${seed}x${i}`) < 0.5;
        const line = Math.floor(random(`${seed}l${i}`) * (blocks + 1)) - blocks / 2;
        const off = (random(`${seed}o${i}`) - 0.5) * 3.2;
        const pos = (random(`${seed}p${i}`) - 0.5) * blocks * block;
        const speed = (random(`${seed}s${i}`) - 0.5) * 1.2;
        return { along, c: line * block + off, pos, speed, popAt: random(`${seed}q${i}`) };
      }),
    [count, blocks, block, seed],
  );
  const geo = heartGeometry();
  const half = (blocks * block) / 2;
  return (
    <group>
      {items.map((it, i) => {
        if (pops > 0 && it.popAt < pops * 0.18) return null;
        let p = it.pos + it.speed * t;
        p = ((((p + half) % (2 * half)) + 2 * half) % (2 * half)) - half;
        const x = it.along ? p : it.c;
        const z = it.along ? it.c : p;
        return (
          <mesh key={i} geometry={geo} position={[x, y + Math.sin(t * 2 + i) * 0.08, z]} rotation={[-0.9, 0, 0]} scale={size}>
            <meshBasicMaterial color={i % 23 === 0 ? HEART_GOLD : HEART} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Generic townsfolk for crowds (re-exported for the shots). */
export { crowdLook };
