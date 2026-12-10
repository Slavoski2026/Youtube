/**
 * Props for "What If Everyone Could See Your Bank Balance?" (ep. 8).
 * The star prop is `BalanceTag`: a glowing number floating above a head (a camera-facing sprite drawn
 * on a canvas, so it is part of the 3D scene: buildings hide it and it never shimmers).
 * Generic world: the bank is a plain classical "BANK", no real brands, no logos.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Building, Lamp, Road } from "../../slavoski/city";
import { BoxG, CylG, IcoG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { crowdLook, suitLook, type HeroLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { DIM, groundedBob, handPosition, headPosition, Hero, mergePose, reach, REST, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel, CANVAS_FONT, fitText } from "../../slavoski/screens";

// ================================================================ money

/** £12.47, £3.12, £85,000, £2,000,000, -£214.60, £0. */
export const money = (v: number): string => {
  const a = Math.abs(v);
  const body = a >= 1000 || Number.isInteger(a) ? Math.round(a).toLocaleString("en-GB") : a.toFixed(2);
  return `${v < 0 ? "-" : ""}£${body}`;
};

export const TAG = {
  broke: "#FF6B5B",
  normal: P.cream,
  rich: "#5CF29A",
  millionaire: "#FFD35A",
  zero: "#AEB4C2",
};

/** Colour by amount: red when tiny or negative, cream for normal, green for big, gold for millions, grey at zero. */
export const tagColor = (v: number): string =>
  v === 0 ? TAG.zero : v < 100 ? TAG.broke : v < 10000 ? TAG.normal : v < 1e6 ? TAG.rich : TAG.millionaire;

/** Slot-machine digits while k < 1, then the real text. Seeded by time so every frame is repeatable. */
export const rollText = (target: string, k: number, t: number, seed = "roll"): string => {
  if (k >= 1) return target;
  const tick = Math.floor(t * 24);
  return target.replace(/\d/g, (_, i: number) => String(Math.floor(random(`${seed}${tick}:${i}`) * 10)));
};

const backOut = (k: number) => {
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const c1 = 1.9;
  return 1 + (c1 + 1) * (k - 1) ** 3 + c1 * (k - 1) ** 2;
};

const TAG_PX = { w: 512, h: 160 };

/**
 * The glowing number above a head: a dark pill with a coloured rim and glowing figures, plus a soft
 * halo. `pop` 0..1 springs it in. `size` is its width in world units (2.2 reads well 10–25 units away).
 */
export const BalanceTag: React.FC<{
  position: V3;
  value: number;
  /** Text to show instead of money(value) (e.g. rolling digits); the colour still follows `value`. */
  text?: string;
  pop?: number;
  size?: number;
  color?: string;
  glow?: number;
}> = ({ position, value, text, pop = 1, size = 2.2, color, glow = 1 }) => {
  const label = text ?? money(value);
  const col = color ?? tagColor(value);
  const { canvas, tex } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = TAG_PX.w;
    canvas.height = TAG_PX.h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { canvas, tex };
  }, []);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const W = TAG_PX.w;
    const H = TAG_PX.h;
    ctx.clearRect(0, 0, W, H);
    const m = 12;
    const r = (H - 2 * m) / 2;
    ctx.beginPath();
    ctx.moveTo(m + r, m);
    ctx.lineTo(W - m - r, m);
    ctx.arc(W - m - r, H / 2, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(m + r, H - m);
    ctx.arc(m + r, H / 2, r, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.closePath();
    ctx.fillStyle = "rgba(8,10,24,0.8)";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 20;
    fitText(ctx, label, W / 2, H / 2 + 5, W * 0.8, H * 0.6, col);
    ctx.shadowBlur = 0;
    fitText(ctx, label, W / 2, H / 2 + 5, W * 0.8, H * 0.6, col);
    tex.needsUpdate = true;
  }
  const s = backOut(pop);
  if (s <= 0.001) return null;
  return (
    <group position={position}>
      <Halo size={size * 1.35 * s} color={col} opacity={0.3 * glow} />
      <sprite scale={[size * s, size * (TAG_PX.h / TAG_PX.w) * s, 1]} renderOrder={6}>
        <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} fog={false} />
      </sprite>
    </group>
  );
};

/** Height of a tag's centre above the head centre. */
export const TAG_LIFT = 1.45;
export const tagAt = (pose: Pose, position: V3, yaw = 0, lift = TAG_LIFT): V3 => {
  const h = headPosition(pose, position, yaw);
  return [h[0], h[1] + lift, h[2]];
};

/** A person with their balance floating above them (value null: no tag yet). */
export const Person: React.FC<{
  pose?: Pose;
  position: V3;
  yaw?: number;
  look?: HeroLook;
  value?: number | null;
  text?: string;
  pop?: number;
  tagSize?: number;
  tagColor?: string;
  lift?: number;
}> = ({ pose = REST, position, yaw = 0, look, value = null, text, pop = 1, tagSize, tagColor: col, lift }) => (
  <>
    <Hero pose={pose} position={position} yaw={yaw} look={look} />
    {value !== null ? <BalanceTag position={tagAt(pose, position, yaw, lift)} value={value} text={text} pop={pop} size={tagSize} color={col} /> : null}
  </>
);

// ================================================================ poses

/** Walking: phase from time; pair with `walkAt` for the matching position (speed ≈ 2.4 units/s). */
export const WALK = { cadence: 0.9, speed: 2.4 };
export const walkAt = (start: V3, yaw: number, t: number, speed = WALK.speed): V3 => [start[0] + Math.sin(yaw) * t * speed, start[1], start[2] + Math.cos(yaw) * t * speed];

/** A sprint: long strides, high knees, pumping arms, leaning into it. */
export const runPose = (phase: number): Pose => {
  const s = Math.sin(phase * Math.PI * 2);
  const c = Math.cos(phase * Math.PI * 2);
  const p = mergePose(REST, {
    lHip: [0.75 * s, 0.04],
    rHip: [-0.75 * s, 0.04],
    lKnee: Math.max(0, -c) * 1.3 + 0.15,
    rKnee: Math.max(0, c) * 1.3 + 0.15,
    lShoulder: [-0.8 * s, 0.16],
    rShoulder: [0.8 * s, 0.16],
    lElbow: 1.4,
    rElbow: 1.4,
    lean: 0.24,
    expression: "alarm",
  });
  return { ...p, bob: groundedBob(p) + Math.abs(s) * 0.12 };
};

/** Pointing at something ahead with the right arm, laughing. `k` 0..1 shakes the laugh. */
export const pointLaugh = (k: number, side: "l" | "r" = "r"): Pose => {
  const shake = Math.abs(Math.sin(k * Math.PI * 7)) * 0.05;
  const point: [number, number] = [1.45, 0.05];
  const belly: [number, number] = [0.55, -0.15];
  return mergePose(REST, {
    lShoulder: side === "l" ? point : belly,
    rShoulder: side === "r" ? point : belly,
    lElbow: side === "l" ? 0.05 : 1.55,
    rElbow: side === "r" ? 0.05 : 1.55,
    lean: -0.08,
    headPitch: 0.18,
    expression: "smile",
    bob: shake,
  });
};

/** Shrug: shoulders out, forearms up, palms out, head tilted. */
export const shrugPose = (k: number, over: Partial<Pose> = {}): Pose =>
  mergePose(REST, {
    lShoulder: [0.2 + 0.1 * k, 0.12 + 0.45 * k],
    rShoulder: [0.2 + 0.1 * k, 0.12 + 0.45 * k],
    lElbow: 0.15 + 1.5 * k,
    rElbow: 0.15 + 1.5 * k,
    headRoll: 0.16 * k,
    bob: 0.05 * k,
    ...over,
  });

/** Staring: the whole body frozen, head turned toward a point. */
export const stareAt = (from: V3, yaw: number, at: V3, over: Partial<Pose> = {}): Pose => {
  const dx = at[0] - from[0];
  const dz = at[2] - from[2];
  const want = Math.atan2(dx, dz);
  let d = want - yaw;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return mergePose(REST, { headYaw: Math.max(-1.1, Math.min(1.1, d)), expression: "awe", ...over });
};

const reachCache = new Map<string, Pose>();
/** reach() is a numeric search: cache by its inputs (shots reuse a few fixed holds every frame). */
export const reachC = (pose: Pose, side: "l" | "r", target: V3, opts: { position?: V3; yaw?: number } = {}): Pose => {
  const key = JSON.stringify([pose, side, target.map((v) => v.toFixed(3)), opts]);
  const hit = reachCache.get(key);
  if (hit) return hit;
  const out = reach(pose, side, target, opts).pose;
  reachCache.set(key, out);
  return out;
};

/** Arms folded across the chest (hero-root space targets, cached). */
export const armsCrossed = (over: Partial<Pose> = {}): Pose => {
  let p = mergePose(REST, over);
  p = reachC(p, "l", [-0.32, 2.5, 0.62]);
  p = reachC(p, "r", [0.32, 2.38, 0.66]);
  return p;
};

// ================================================================ looks

/** The "fake rich" guy: white blazer, black shirt line, shades, gold chain, slick dark hair. */
export const DESIGNER: HeroLook = {
  skin: "#E0AC84",
  skinShade: "#C48E68",
  hair: "#141010",
  jacket: "#F0EEE8",
  jacketShade: "#D2CEC4",
  zipper: "#22222A",
  jeans: "#22222A",
  shoe: "#C9A13A",
  shades: "#101014",
  chain: "#F2C230",
};

/** Slavoski's date: long auburn hair, raspberry top, dark trousers. */
export const DATE: HeroLook = {
  skin: "#E0AC84",
  skinShade: "#C48E68",
  hair: "#7A3A22",
  hairStyle: "long",
  jacket: "#B8325A",
  jacketShade: "#9A2A4C",
  zipper: "#B8325A",
  jeans: "#2A2A3A",
  shoe: "#8A2A3A",
};

/** The quiet cleaner: grey hair under a navy cap, hi-vis vest over a grey jacket. */
export const CLEANER: HeroLook = {
  skin: "#A86F4C",
  skinShade: "#93603F",
  hair: "#C8C8C8",
  cap: "#1F2A44",
  jacket: "#4A5060",
  jacketShade: "#3C4250",
  zipper: "#4A5060",
  jeans: "#2A3040",
  shoe: "#2A2A30",
  vest: "#E6E23A",
};

/** Thieves: hoods up, everything dark. */
export const thiefLook = (seed: number): HeroLook => ({
  ...crowdLook(seed),
  hood: "#1A1B22",
  jacket: "#1C1D24",
  jacketShade: "#15161C",
  zipper: "#2A2B34",
  jeans: "#15161C",
  shoe: "#2A2A30",
});

/** Well-off townsfolk: suits and smart coats. */
export const richLook = (seed: number): HeroLook => (seed % 3 === 0 ? { ...crowdLook(seed), jacket: "#6A5040", jacketShade: "#574234", zipper: "#E8E4DA" } : suitLook(seed));

/** A woman's look on the crowd rig (long hair or a bun). */
export const womanLook = (seed: number): HeroLook => ({ ...crowdLook(seed), hairStyle: seed % 2 ? "long" : "bun", zipper: crowdLook(seed).jacket });

/** Crowd variety: mixes men and women. */
export const townLook = (seed: number): HeroLook => (seed % 3 === 1 ? womanLook(seed) : crowdLook(seed));

// ================================================================ held props

/** A broom: handle from `top` to `bottom`, brush at the bottom (flat, sweeping along x). */
export const Broom: React.FC<{ top: V3; bottom: V3 }> = ({ top, bottom }) => {
  const a = new THREE.Vector3(...top);
  const b = new THREE.Vector3(...bottom);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return (
    <group>
      <mesh position={mid.toArray() as V3} rotation={[e.x, e.y, e.z]} castShadow>
        <CylG args={[0.07, 0.07, len, 6]} />
        <Flat color="#A87A4A" />
      </mesh>
      <group position={bottom} rotation={[0, 0, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <BoxG args={[1.1, 0.22, 0.36]} />
          <Flat color="#C8372D" />
        </mesh>
        <mesh position={[0, -0.04, 0]} castShadow>
          <BoxG args={[1.15, 0.22, 0.32]} />
          <Flat color="#3A3430" />
        </mesh>
      </group>
    </group>
  );
};

/** Fallen leaves on the ground (flat faceted chips), seeded. */
export const Leaves: React.FC<{ area: [number, number, number, number]; count?: number; y?: number; seed?: string }> = ({ area, count = 60, y = 0.02, seed = "leaves" }) => {
  const leaves = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        i,
        x: area[0] + random(`${seed}x${i}`) * (area[1] - area[0]),
        z: area[2] + random(`${seed}z${i}`) * (area[3] - area[2]),
        r: random(`${seed}r${i}`) * Math.PI,
        c: ["#C8802A", "#B5562A", "#D9A23A", "#8A6A2A"][Math.floor(random(`${seed}c${i}`) * 4)],
      })),
    [area, count, seed],
  );
  return (
    <group>
      {leaves.map((l) => (
        <mesh key={l.i} position={[l.x, y, l.z]} rotation={[-Math.PI / 2, 0, l.r]}>
          <circleGeometry args={[0.28, 5]} />
          <Flat color={l.c} />
        </mesh>
      ))}
    </group>
  );
};

/** A silver briefcase stuffed with cash, carried by its handle: handle centre at the origin. */
export const CashCase: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, -0.12, 0]}>
      <BoxG args={[0.5, 0.1, 0.1]} />
      <Flat color="#2A1E18" />
    </mesh>
    <mesh position={[0, -0.72, 0]} castShadow>
      <BoxG args={[1.4, 1.05, 0.36]} />
      <Flat color="#B9C0CA" />
    </mesh>
    {/* bills bursting out of the top seam */}
    {[-0.45, -0.15, 0.15, 0.45].map((x, i) => (
      <mesh key={x} position={[x, -0.18 + (i % 2) * 0.05, 0]} rotation={[0, 0, (i - 1.5) * 0.18]} castShadow>
        <BoxG args={[0.34, 0.16, 0.3]} />
        <Flat color={i % 2 ? "#5E9A5A" : "#7FB86A"} />
      </mesh>
    ))}
  </group>
);

/** A stack of gold bars (pyramid of trapezoid-ish bars), base centre at the origin. */
export const GoldStack: React.FC<{ position: V3; rows?: number; yaw?: number; scale?: number }> = ({ position, rows = 3, yaw = 0, scale = 1 }) => {
  const bars: V3[] = [];
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    for (let i = 0; i < n; i++) bars.push([(i - (n - 1) / 2) * 0.5, 0.12 + r * 0.24, 0]);
  }
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {bars.map((b, i) => (
        <mesh key={i} position={b} castShadow>
          <BoxG args={[0.46, 0.22, 0.9]} />
          <Flat color={i % 2 ? "#E8B830" : "#F2C84A"} />
        </mesh>
      ))}
    </group>
  );
};

// ================================================================ café terrace (sunset)

const SEATED = (() => {
  // thighs level, shins down, forearms resting forward on the table
  const p = mergePose(REST, {
    lHip: [1.5, 0.08],
    rHip: [1.5, 0.08],
    lKnee: 1.5,
    rKnee: 1.5,
    lShoulder: [0.75, -0.18],
    rShoulder: [0.75, -0.18],
    lElbow: 0.95,
    rElbow: 0.95,
  });
  return { ...p, bob: groundedBob(p) };
})();
/** Seated pose (feet on the floor) and the seat top it needs. */
export const seated = (over: Partial<Pose> = {}): Pose => ({ ...SEATED, ...over, bob: SEATED.bob + (over.bob ?? 0) });
export const SEAT_TOP = DIM.hipY + SEATED.bob - 0.2;
/** Table top height: just above the resting forearms. */
export const TABLE_TOP = (() => {
  const h = handPosition(SEATED, "l");
  return h[1] - DIM.fistR + 0.02;
})();

export const CafeChair: React.FC<{ position: V3; yaw?: number; color?: string }> = ({ position, yaw = 0, color = "#2E5A6A" }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, SEAT_TOP - 0.08, 0]} castShadow receiveShadow>
      <BoxG args={[1.5, 0.16, 1.4]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, SEAT_TOP + 0.75, -0.72]} castShadow>
      <BoxG args={[1.5, 1.5, 0.14]} />
      <Flat color={color} />
    </mesh>
    {[-0.62, 0.62].map((x) =>
      [-0.55, 0.55].map((z) => (
        <mesh key={`${x}${z}`} position={[x, (SEAT_TOP - 0.16) / 2, z]} castShadow>
          <BoxG args={[0.1, SEAT_TOP - 0.16, 0.1]} />
          <Flat color="#22242E" />
        </mesh>
      )),
    )}
  </group>
);

/** A round bistro table (top at TABLE_TOP) with two cups and a small candle. */
export const CafeTable: React.FC<{ position: V3; radius?: number; candle?: boolean }> = ({ position, radius = 1.15, candle = true }) => (
  <group position={position}>
    <mesh position={[0, TABLE_TOP - 0.07, 0]} castShadow receiveShadow>
      <CylG args={[radius, radius, 0.14, 16]} />
      <Flat color="#E8E4DA" />
    </mesh>
    <mesh position={[0, (TABLE_TOP - 0.14) / 2, 0]} castShadow>
      <CylG args={[0.1, 0.1, TABLE_TOP - 0.14, 6]} />
      <Flat color="#22242E" />
    </mesh>
    <mesh position={[0, 0.04, 0]}>
      <CylG args={[0.55, 0.6, 0.08, 10]} />
      <Flat color="#22242E" />
    </mesh>
    {[
      [0.45, 0.5],
      [-0.4, -0.5],
    ].map(([x, z], i) => (
      <group key={i} position={[x, TABLE_TOP, z]}>
        <mesh position={[0, 0.02, 0]}>
          <CylG args={[0.28, 0.28, 0.04, 10]} />
          <Flat color="#F4F4F0" />
        </mesh>
        <mesh position={[0, 0.17, 0]} castShadow>
          <CylG args={[0.15, 0.12, 0.28, 10]} />
          <Flat color="#F4F4F0" />
        </mesh>
      </group>
    ))}
    {candle ? (
      <group position={[0, TABLE_TOP, 0]}>
        <mesh position={[0, 0.12, 0]}>
          <CylG args={[0.12, 0.12, 0.24, 8]} />
          <Flat color="#C83A3A" />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <IcoG args={[0.05, 1]} />
          <Glow color={P.fireCore} />
        </mesh>
        <Halo position={[0, 0.3, 0]} size={0.7} color={P.fire} opacity={0.5} />
      </group>
    ) : null}
  </group>
);

/** String lights: warm bulbs hanging in a sag between two points. */
export const StringLights: React.FC<{ a: V3; b: V3; n?: number; sag?: number }> = ({ a, b, n = 12, sag = 0.8 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const k = (i + 0.5) / n;
      const p: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k];
      return (
        <group key={i} position={p}>
          <mesh>
            <IcoG args={[0.1, 1]} />
            <Glow color="#FFE2A0" />
          </mesh>
          <Halo size={0.8} color="#FFC870" opacity={0.45} />
        </group>
      );
    })}
  </group>
);

/** The café: a ground-floor front (facing +Z, face at z = 0) with a striped awning, a lit window, a sign, and building floors above. */
export const CafeFront: React.FC<{ position?: V3; w?: number }> = ({ position = [0, 0, 0], w = 26 }) => (
  <group position={position}>
    <group scale={3.5}>
      <Building position={[0, 0, -2.2]} w={w / 3.5} d={4} h={9} color={P.bldgPurple} seed="cafe" litRatio={0.4} power={0.7} />
    </group>
    {/* shopfront band and window */}
    <mesh position={[0, 3.6, 0.15]} receiveShadow>
      <BoxG args={[w - 1, 7.2, 0.3]} />
      <Flat color="#3A2A30" />
    </mesh>
    <mesh position={[-3, 3.2, 0.32]}>
      <planeGeometry args={[12, 4.6]} />
      <Glow color="#E8B868" />
    </mesh>
    {/* window mullions */}
    {[-7, -3, 1].map((x) => (
      <mesh key={x} position={[x, 3.2, 0.36]}>
        <boxGeometry args={[0.2, 4.6, 0.05]} />
        <Flat color="#2A2024" />
      </mesh>
    ))}
    <mesh position={[6.5, 2.8, 0.32]}>
      <planeGeometry args={[3, 5.4]} />
      <Glow color="#C8904A" />
    </mesh>
    <CanvasPanel position={[0, 8.7, 0.36]} w={10} h={1.6} draw={(ctx, W, H) => {
      ctx.fillStyle = "#2A1E22";
      ctx.fillRect(0, 0, W, H);
      fitText(ctx, "CAFÉ", W / 2, H / 2 + H * 0.05, W * 0.8, H * 0.7, "#FFD8A0");
    }} />
    {/* striped awning, sloping out over the terrace */}
    {Array.from({ length: 13 }, (_, i) => (
      <mesh key={i} position={[-w / 2 + 1 + (i + 0.5) * ((w - 2) / 13), 7.0, 1.6]} rotation={[0.42, 0, 0]} castShadow>
        <BoxG args={[(w - 2) / 13, 0.12, 3.4]} />
        <Flat color={i % 2 ? "#F2EEE6" : "#2E5A6A"} />
      </mesh>
    ))}
    {/* planters */}
    {[-11, 11].map((x) => (
      <group key={x} position={[x, 0, 1.4]}>
        <mesh position={[0, 0.7, 0]} castShadow>
          <BoxG args={[2.4, 1.4, 1.2]} />
          <Flat color="#5A4038" />
        </mesh>
        <mesh position={[0, 1.8, 0]} castShadow>
          <IcoG args={[1.0, 1]} />
          <Flat color={P.leaf} />
        </mesh>
      </group>
    ))}
  </group>
);

// ================================================================ rainy alley (night)

/**
 * A narrow alley running along Z (toward -Z), walls of kit buildings ×3.5 on both sides (|x| > 5.6),
 * wet slabs with puddles, a dumpster, pipes, a door lamp, a neon blade sign, a lit street far away.
 */
export const ALLEY_HALF = 5.6;
export const Alley: React.FC = () => {
  const walls = useMemo(() => {
    const out: { key: string; pos: V3; w: number; d: number; h: number; color: string }[] = [];
    for (const side of [1, -1]) {
      let z = 44;
      let i = 0;
      while (z > -52) {
        const k = `alley${side}${i}`;
        const d = 3.2 + random(`${k}d`) * 2;
        const h = 6 + random(`${k}h`) * 7;
        out.push({ key: k, pos: [side * (ALLEY_HALF / 3.5 + 1.8), 0, z - d / 2], w: 3.6, d, h, color: [P.bldgNavy, P.bldgSlate, P.bldgPurple, "#3A2A2E"][i % 4] });
        z -= d + 0.05;
        i++;
      }
    }
    return out;
  }, []);
  return (
    <group>
      <mesh position={[0, -0.05, -30]} receiveShadow>
        <BoxG args={[ALLEY_HALF * 2 + 1, 0.1, 200]} />
        <Flat color="#23263A" />
      </mesh>
      <group scale={3.5}>
        {walls.map((wl) => (
          <Building key={wl.key} position={wl.pos} w={wl.w} d={wl.d} h={wl.h} color={wl.color} seed={wl.key} litRatio={0.2} power={0.6} />
        ))}
      </group>
      {/* wet slab joints and puddles that catch the neon */}
      {Array.from({ length: 26 }, (_, i) => (
        <mesh key={i} position={[0, 0.011, 40 - i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[ALLEY_HALF * 2, 0.08]} />
          <Flat color="#181A28" />
        </mesh>
      ))}
      {[
        [-2.2, -3, 2.6, 1.2, "#E84A8A"],
        [2.4, -11, 3.2, 1.4, "#4ACFE8"],
        [-1.4, -19, 2.4, 1.0, "#E84A8A"],
        [1.6, -27, 2.8, 1.2, "#5CF29A"],
      ].map(([x, z, w, d, c], i) => (
        <mesh key={i} position={[x as number, 0.015, z as number]} rotation={[-Math.PI / 2, 0, 0]} scale={[w as number, d as number, 1]}>
          <circleGeometry args={[1, 10]} />
          <Glow color={c as string} opacity={0.22} />
        </mesh>
      ))}
      {/* dumpster on the left */}
      <group position={[-ALLEY_HALF + 1.3, 0, -8]}>
        <mesh position={[0, 1.3, 0]} castShadow>
          <BoxG args={[2.2, 2.6, 4.2]} />
          <Flat color="#2E5A3A" />
        </mesh>
        <mesh position={[0.1, 2.7, 0]} rotation={[0, 0, -0.08]} castShadow>
          <BoxG args={[2.3, 0.14, 4.3]} />
          <Flat color="#24482E" />
        </mesh>
      </group>
      {/* drainpipes */}
      {[
        [ALLEY_HALF - 0.2, -4],
        [-ALLEY_HALF + 0.2, -16],
        [ALLEY_HALF - 0.2, -22],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 7, z]} castShadow>
          <CylG args={[0.14, 0.14, 14, 6]} />
          <Flat color="#3A3E4A" />
        </mesh>
      ))}
      {/* neon blade sign on the right wall */}
      <group position={[ALLEY_HALF - 0.6, 7.5, -14]}>
        <mesh>
          <boxGeometry args={[0.3, 3.4, 1.4]} />
          <Flat color="#1A1A22" />
        </mesh>
        <mesh position={[-0.17, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[1.1, 3.0]} />
          <Glow color="#E84A8A" />
        </mesh>
        <Halo position={[-0.5, 0, 0]} size={6} color="#E84A8A" opacity={0.5} />
        <pointLight position={[-1.5, 0, 0]} color="#E84A8A" intensity={30} distance={14} decay={2} />
      </group>
      {/* door lamp on the left wall */}
      <group position={[-ALLEY_HALF + 0.4, 6, -24]}>
        <mesh>
          <boxGeometry args={[0.5, 0.3, 0.7]} />
          <Glow color={P.lampGlow} />
        </mesh>
        <Halo size={4} color={P.lampGlow} opacity={0.5} />
        <pointLight position={[0.8, -1, 0]} color={P.lampGlow} intensity={26} distance={14} decay={2} />
      </group>
      {/* the lit streets at both ends */}
      <mesh position={[0, 8, 48]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[ALLEY_HALF * 2, 16]} />
        <Glow color="#3A4A78" />
      </mesh>
      <Halo position={[0, 4, 46]} size={22} color="#8FB3D9" opacity={0.35} />
      <mesh position={[0, 8, -62]}>
        <planeGeometry args={[ALLEY_HALF * 2, 16]} />
        <Glow color="#3A4A78" />
      </mesh>
      <Halo position={[0, 4, -60]} size={22} color="#8FB3D9" opacity={0.35} />
    </group>
  );
};

// ================================================================ the bank (stormy day)

export const BANK = { stepTop: 1.5, frontZ: 0, doorZ: -2.4, colZ: 0.6, w: 30, signX: 1.0 };

/** A generic classical bank: steps, six columns, a pediment, BANK on the frieze, big doors and a door sign. */
export const Bank: React.FC<{ position?: V3; closed?: number }> = ({ position = [0, 0, 0], closed = 0 }) => {
  const stone = "#C9C0AA";
  const stoneDark = "#A89F8A";
  const flip = clamp01(closed) * Math.PI;
  return (
    <group position={position}>
      {/* body, with its front face at the door line */}
      <group scale={3.5}>
        <Building position={[0, 0, (BANK.doorZ - 7) / 3.5]} w={BANK.w / 3.5} d={4} h={6.2} color={stoneDark} seed="bank" litRatio={0.3} power={0.5} />
      </group>
      {/* two steps up to the portico floor (each 0.5 high, 1.2 deep) */}
      {[0, 1].map((i) => (
        <mesh key={i} position={[0, 0.25 * (i + 1), 4.2 - i * 1.2]} receiveShadow castShadow>
          <BoxG args={[BANK.w - 4 - i * 0.6, 0.5 * (i + 1), 1.2]} />
          <Flat color={i % 2 ? stone : stoneDark} />
        </mesh>
      ))}
      {/* portico floor, front edge at z = 2.4 */}
      <mesh position={[0, BANK.stepTop / 2, -0.1]} receiveShadow castShadow>
        <BoxG args={[BANK.w - 2, BANK.stepTop, 5]} />
        <Flat color={stone} />
      </mesh>
      {/* columns */}
      {[-11, -7, -3.2, 3.2, 7, 11].map((x) => (
        <group key={x} position={[x, BANK.stepTop, BANK.colZ]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <BoxG args={[1.9, 0.6, 1.9]} />
            <Flat color={stone} />
          </mesh>
          <mesh position={[0, 5.2, 0]} castShadow>
            <CylG args={[0.7, 0.78, 9.2, 10]} />
            <Flat color="#DDD6C2" />
          </mesh>
          <mesh position={[0, 10.1, 0]} castShadow>
            <BoxG args={[1.9, 0.6, 1.9]} />
            <Flat color={stone} />
          </mesh>
        </group>
      ))}
      {/* entablature with BANK on the frieze */}
      <mesh position={[0, BANK.stepTop + 11.3, -0.6]} castShadow>
        <BoxG args={[BANK.w - 1, 1.8, 4.6]} />
        <Flat color={stone} />
      </mesh>
      <CanvasPanel
        position={[0, BANK.stepTop + 11.3, 1.72]}
        w={12}
        h={1.4}
        draw={(ctx, W, H) => {
          ctx.fillStyle = stone;
          ctx.fillRect(0, 0, W, H);
          ctx.font = CANVAS_FONT(H * 0.7);
          fitText(ctx, "B A N K", W / 2, H / 2 + H * 0.05, W * 0.9, H * 0.72, "#4A4436");
        }}
      />
      {/* pediment: a triangular prism */}
      <mesh position={[0, BANK.stepTop + 12.2 + 1.2, -0.6]} rotation={[-Math.PI / 2, 0, 0]} scale={[(BANK.w - 1) / 1.732, 4.6, 3.6 / 1.5]} castShadow>
        <cylinderGeometry args={[1, 1, 1, 3]} />
        <Flat color={stone} />
      </mesh>
      {/* doors */}
      <mesh position={[0, BANK.stepTop + 3.4, BANK.doorZ + 0.05]}>
        <boxGeometry args={[5.4, 6.8, 0.1]} />
        <Flat color="#2A221C" />
      </mesh>
      <mesh position={[0, BANK.stepTop + 3.4, BANK.doorZ + 0.12]}>
        <boxGeometry args={[0.12, 6.8, 0.05]} />
        <Flat color="#C9A13A" />
      </mesh>
      {/* door sign: OPEN on the front, CLOSED on the back, spun round on its cord */}
      <group position={[BANK.signX, BANK.stepTop + 3.4, BANK.doorZ + 0.3]} rotation={[0, flip, 0]}>
        <mesh position={[0, 0.75, 0]}>
          <boxGeometry args={[0.04, 0.7, 0.04]} />
          <Flat color="#C9A13A" />
        </mesh>
        <CanvasPanel position={[0, 0, 0.03]} w={1.6} h={0.8} px={512} draw={drawDoorSign("OPEN", "#1E7A4A")} />
        <CanvasPanel position={[0, 0, -0.03]} rotation={[0, Math.PI, 0]} w={1.6} h={0.8} px={512} draw={drawDoorSign("CLOSED", "#B82A2A")} />
      </group>
      {/* lanterns either side of the door */}
      {[-3.6, 3.6].map((x) => (
        <group key={x} position={[x, BANK.stepTop + 5.2, BANK.doorZ + 0.4]}>
          <mesh>
            <boxGeometry args={[0.5, 0.8, 0.5]} />
            <Glow color={P.lampGlow} />
          </mesh>
          <Halo size={2.4} color={P.lampGlow} opacity={0.4} />
        </group>
      ))}
    </group>
  );
};

const drawDoorSign = (text: string, bg: string) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#F4F0E6";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = bg;
  ctx.fillRect(10, 10, W - 20, H - 20);
  fitText(ctx, text, W / 2, H / 2 + H * 0.04, W * 0.82, H * 0.62, "#FFFFFF");
};

/** A street of buildings facing the bank across a road (background for the bank shots). */
export const BankStreet: React.FC<{ seed?: string }> = ({ seed = "bankst" }) => (
  <group>
    <mesh position={[0, -0.06, 30]} receiveShadow>
      <BoxG args={[220, 0.12, 90]} />
      <Flat color={P.pavement} />
    </mesh>
    <group scale={3.5}>
      <Road position={[0, 0.0, 40 / 3.5]} width={7} length={80} yaw={Math.PI / 2} />
      {Array.from({ length: 12 }, (_, i) => {
        const k = `${seed}${i}`;
        const w = 3.4 + random(`${k}w`) * 1.4;
        return (
          <Building key={i} position={[-26 + i * 4.7, 0, 64 / 3.5]} w={w} d={4} h={6 + random(`${k}h`) * 8} color={[P.bldgNavy, P.bldgSlate, P.bldgTeal, P.bldgPurple][i % 4]} seed={k} litRatio={0.2} power={0.3} yaw={Math.PI} />
        );
      })}
      {/* buildings beside the bank */}
      {[-1, 1].map((s) => (
        <Building key={s} position={[s * (BANK.w / 2 / 3.5 + 2.6), 0, -2.6]} w={4.8} d={5} h={11} color={s > 0 ? P.bldgNavy : P.bldgSlate} seed={`${seed}side${s}`} litRatio={0.25} power={0.4} />
      ))}
      {[-12, 12].map((x) => (
        <Lamp key={x} position={[x, 0, 26 / 3.5]} on={false} />
      ))}
    </group>
  </group>
);

/** A soft shaft of sunlight from the sky onto a point (additive cone). */
export const SunBeam: React.FC<{ at: V3; height?: number; radius?: number; opacity?: number }> = ({ at, height = 60, radius = 5, opacity = 0.25 }) => (
  <group position={[at[0], at[1] + height / 2, at[2]]}>
    <mesh>
      <cylinderGeometry args={[radius * 1.8, radius, height, 16, 1, true]} />
      <meshBasicMaterial color="#FFE2A8" transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} fog={false} />
    </mesh>
    <mesh position={[0, -height / 2 + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[radius * 1.1, 20]} />
      <meshBasicMaterial color="#FFE2A8" transparent opacity={opacity * 1.2} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>
);

// ================================================================ the choice (night)

/** A big game-show button on a pedestal: top at y ≈ 2.4, label panel on the front. `lit` 0..1. */
export const BigButton: React.FC<{ position: V3; color: string; lines: [string, string]; lit?: number; press?: number }> = ({ position, color, lines, lit = 0.3, press = 0 }) => (
  <group position={position}>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <BoxG args={[1.3, 2.1, 1.3]} />
      <Flat color="#22283A" />
    </mesh>
    <mesh position={[0, 2.16, 0]} castShadow>
      <CylG args={[0.6, 0.62, 0.14, 16]} />
      <Flat color="#C9CED8" />
    </mesh>
    <mesh position={[0, 2.32 - press * 0.1, 0]}>
      <CylG args={[0.5, 0.5, 0.22, 16]} />
      <Glow color={new THREE.Color(color).lerp(new THREE.Color("#FFFFFF"), lit * 0.25).getStyle()} />
    </mesh>
    <Halo position={[0, 2.45, 0]} size={1.6 + lit * 1.4} color={color} opacity={0.2 + lit * 0.4} />
    {/* low and in front, so it lights the pedestal and his hands, not his whole face */}
    <pointLight position={[0, 2.5, 1.0]} color={color} intensity={2 + lit * 7} distance={4} decay={2} />
    <CanvasPanel
      position={[0, 1.15, 0.66]}
      w={1.24}
      h={1.0}
      px={512}
      draw={(ctx, W, H) => {
        ctx.fillStyle = "#14182A";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = color;
        ctx.lineWidth = 12;
        ctx.strokeRect(10, 10, W - 20, H - 20);
        fitText(ctx, lines[0], W / 2, H * 0.36, W * 0.84, H * 0.26, "#FFFFFF");
        fitText(ctx, lines[1], W / 2, H * 0.67, W * 0.84, H * 0.26, color);
      }}
    />
  </group>
);

// ================================================================ HTML overlays

/** "DAY 1" / "WEEK 2" / "MONTH 1" stamp that slams in at a chapter start (like ep. 5's DayStamp). */
export const TimeStamp: React.FC<{ label: string; n: string; lt: number }> = ({ label, n, lt }) => {
  if (lt > 1.25 || lt < 0) return null;
  const inK = clamp01(lt / 0.12);
  const out = clamp01((lt - 0.95) / 0.3);
  const scale = 1.25 - 0.25 * inK;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontFamily: FONT, opacity: inK * (1 - out), transform: `scale(${scale})`, transformOrigin: "50% 0", pointerEvents: "none" }}>
      <div style={{ display: "inline-block", padding: "8px 40px 10px", background: "rgba(8,8,14,0.72)", border: `4px solid ${P.amber}` }}>
        <div style={{ fontSize: 24, letterSpacing: "0.4em", marginRight: "-0.4em", color: "rgba(255,255,255,0.75)" }}>{label}</div>
        <div style={{ fontWeight: 700, fontSize: 110, lineHeight: 1, color: P.amber }}>{n}</div>
      </div>
    </div>
  );
};
