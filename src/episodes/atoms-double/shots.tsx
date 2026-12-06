/**
 * Shots for "What If Every Atom on Earth Doubled in Size?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook opens on Slavoski's breakfast mug popping to double size, not on Earth from space.
 * Time arc: golden morning → bright noon → endless golden afternoon → thin violet day → orbit → strange dusk.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { Ground } from "../../slavoski/city";
import { BoxG, IcoG } from "../../slavoski/detail";
import { Debris } from "../../slavoski/fx";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Bush, Clouds, LeafyTree } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { groundedBob, heroParts, Hero, mergePose, reach, REST, type Pose } from "../../slavoski/rig/Hero";
import { FacetedEarth, FacetedMoon, OrbitPath } from "../../slavoski/space";
import { lerpCam, project, Stage, Stars, type CameraSpec } from "../../slavoski/Stage";
import { CanvasPanel, fitText } from "../../slavoski/screens";
import { type CuedShot } from "../../slavoski/timeline";
import { Balance, House } from "../no-work-2036/props";
import { Lighthouse, Satellite, Sea, Waves } from "../satellites-dark/props";
import { PHONE, Phone3D } from "../ww3-countdown/props";
import {
  AirColumn,
  Atom,
  AtomizingHero,
  BathroomScale,
  ChipBag,
  CrustSection,
  GravityArrows,
  Grow,
  Molecule,
  Mug,
  Peaks,
  pop2,
  PorchTable,
  SCALE_TOP,
  SignPost,
  SpaceStation,
  Suburb,
  SUBURB_LOTS,
  Sun,
  TABLE_TOP,
  TownClock,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode; filter?: string } & React.ComponentProps<typeof Stage>> = ({ children, overlay, filter, ...stage }) => (
  <AbsoluteFill style={filter ? { filter } : undefined}>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

/** Skies: golden morning, and the thin-air sky (deep violet overhead, so thin you see stars by day). */
const GOLD = { sky: "#4D86C8", glow: "#F8CB8C" };
const THIN = { sky: "#141A55", glow: "#8A98E6" };
const CLOUD = { day: "#F4F6FA", gold: "#FBE3C4", sunset: "#F7C0A0", thin: "#C8CCF0", dusk: "#9A7A9A" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** Sitting on a bench (seat top 0.72 at the hero root), hands resting on the thighs. */
const benchPose = (over: Partial<Pose> = {}): Pose => {
  const p = mergePose(REST, { lHip: [1.5, 0.1], rHip: [1.5, 0.1], lKnee: 1.45, rKnee: 1.45, lShoulder: [0.35, 0.05], rShoulder: [0.35, 0.05], lElbow: 0.9, rElbow: 0.9, ...over });
  return { ...p, bob: groundedBob(p) };
};

const Bench: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.64, 0.2]} castShadow receiveShadow>
      <BoxG args={[4.4, 0.16, 1.1]} />
      <Flat color="#8A5A3A" />
    </mesh>
    <mesh position={[0, 1.5, -0.42]} rotation={[-0.12, 0, 0]} castShadow>
      <BoxG args={[4.4, 1.1, 0.14]} />
      <Flat color="#8A5A3A" />
    </mesh>
    {[-1.8, 1.8].map((x) => (
      <mesh key={x} position={[x, 0.3, 0.1]} castShadow>
        <BoxG args={[0.16, 0.6, 1.2]} />
        <Flat color="#2B2F3E" />
      </mesh>
    ))}
  </group>
);

/** A sunny park: lawn, a gravel path, leafy trees, hedges, a ring of houses and hills behind. */
const PARK_TREES: V3[] = [
  [-14, 0, -6],
  [12, 0, -10],
  [-22, 0, -26],
  [24, 0, -30],
  [-6, 0, -34],
  [8, 0, -48],
  [-30, 0, -8],
  [30, 0, -4],
];
const Park: React.FC<{ t: number; tint?: keyof typeof CLOUD }> = ({ t, tint = "day" }) => (
  <group>
    <Ground color="#6AA857" />
    <mesh position={[0, 0.02, -20]} rotation={[-Math.PI / 2, 0, 0.3]}>
      <planeGeometry args={[4.5, 140]} />
      <Flat color="#D8CBA8" />
    </mesh>
    {PARK_TREES.map((p, i) => (
      <LeafyTree key={i} position={p} scale={2.2 + (i % 3) * 0.3} seed={`park${i}`} />
    ))}
    {[-18, -9, 9, 18].map((x, i) => (
      <Bush key={x} position={[x, 0, -16 - (i % 2) * 6]} size={1.6} seed={`pb${i}`} />
    ))}
    {Array.from({ length: 12 }, (_, i) => {
      const a = Math.PI * 0.62 + (i / 11) * Math.PI * 0.76;
      return <House key={i} position={[Math.cos(a) * 70, 0, -Math.sin(a) * 70 - 6]} yaw={-a + Math.PI / 2 + Math.PI} color={["#E8DCC4", "#9FC2D6", "#E6B7A0", "#C9D6A8"][i % 4]} roof={["#C8372D", "#566270", "#5A4A78"][i % 3]} lit={false} />;
    })}
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={`h${i}`} position={[-150 + i * 42, -6, -200 - (i % 3) * 20]} scale={[1, 0.45, 1]}>
        <IcoG args={[40 + (i % 4) * 6, 1]} />
        <Flat color={i % 2 ? "#4E8A55" : "#5E9A60"} />
      </mesh>
    ))}
    <Sky t={t} tint={tint} seed="park" y={50} radius={220} />
  </group>
);

/** A rocky summit for the thin-air chapter: grey rock, scattered boulders, a ring of distant peaks. */
const Summit: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Ground color="#7A7C86" />
    {Array.from({ length: 14 }, (_, i) => (
      <mesh key={i} position={[(random(`bo${i}x`) - 0.5) * 50, 0.4, -6 - random(`bo${i}z`) * 40]} rotation={[i, i * 2, 0]} castShadow>
        <IcoG args={[0.8 + random(`bo${i}s`) * 1.6, 0]} />
        <Flat color={i % 3 ? "#8E909A" : "#6E707A"} />
      </mesh>
    ))}
    <group position={[0, -30, -60]} scale={1.3}>
      <Peaks crumble={0} t={t} tint="#5A6280" snow="#E8ECF8" />
    </group>
    <Stars opacity={0.35} count={500} />
    <Sky t={t} tint="thin" seed="sum" y={-12} radius={240} count={10} />
  </group>
);

/** Slavoski's breakfast porch, on the lawn at the top of his street (the street recedes behind him along -Z). */
const PORCH: V3 = [-9.6, 0, 24];
const MUG_AT: V3 = [PORCH[0] + 0.75, TABLE_TOP, PORCH[2] + 0.35];
const PHONE_AT: V3 = [PORCH[0] - 0.55, TABLE_TOP + PHONE.d / 2, PORCH[2] + 0.2];

// ---------------------------------------------------------------- cold open: the hook

/** 0 s: breakfast on the porch… and the mug pops to double size. */
const coldMug: ShotFn = (c) => {
  const cam = move({ position: [PORCH[0] + 1.3, 2.5, PORCH[2] + 10.5], target: [PORCH[0] + 0.25, 2.55, PORCH[2] - 0.5] }, { position: [PORCH[0] + 1.2, 2.5, PORCH[2] + 9.4], target: [PORCH[0] + 0.25, 2.6, PORCH[2] - 0.5] }, c);
  const s = pop2(c.lt, 0.5, 0.38);
  const hero: V3 = [PORCH[0] - 0.1, 0, PORCH[2] - 1.5];
  const shock = c.lt > 0.62;
  const pose = mergePose(REST, { headPitch: -0.45 + (shock ? 0.1 : 0), headYaw: 0.15, lean: 0.05, expression: shock ? "alarm" : "neutral", lShoulder: [0.2, 0.18], rShoulder: [0.2, 0.18], blink: c.lt > 0.25 && c.lt < 0.32 ? 1 : 0 });
  return (
    <Shot mood="dawn" skyColors={GOLD} camera={cam} fog={[40, 260]} shadowSize={12} light={1.05} keyDir={[0.8, 0.45, -0.4]}>
      <Suburb />
      <PorchTable position={PORCH} />
      <Grow s={s} at={MUG_AT}>
        <Mug position={MUG_AT} yaw={-0.4} />
      </Grow>
      <Phone3D position={PHONE_AT} rotation={[-Math.PI / 2, 0, 0.3]} glow="#22304F" />
      <Hero pose={pose} position={hero} />
      <Sky t={c.t} tint="gold" seed="porch" />
    </Shot>
  );
};

/** The street: a doubling wave rolls toward us, house by house; Slavoski pops last. */
const coldStreet: ShotFn = (c) => {
  const cam = move({ position: [2.5, 3.0, 46], target: [-1, 7.5, -20] }, { position: [2.5, 3.2, 48], target: [-1, 8.5, -20] }, c);
  // far houses first, the wave reaching the nearest ones about half a second later
  const grow = (_i: number, l: (typeof SUBURB_LOTS)[number]) => pop2(c.lt, 0.04 + 0.5 * clamp01((l.z + 80) / 90), 0.3);
  const hero: V3 = [-0.5, 0, 27];
  const hs = pop2(c.lt, 0.72, 0.28);
  const pose = mergePose(REST, { headPitch: 0.35, headYaw: -0.2, expression: "alarm", lShoulder: [0.1, 0.55], rShoulder: [0.1, 0.55], lElbow: 0.4, rElbow: 0.4 });
  return (
    <Shot mood="dawn" skyColors={GOLD} camera={cam} fog={[60, 320]} shadowSize={40} light={1.05} keyDir={[0.8, 0.45, -0.4]}>
      <Suburb grow={grow} />
      <Hero pose={pose} position={hero} yaw={Math.PI + 0.25} scale={hs} />
      <Sky t={c.t} tint="gold" seed="street" />
    </Shot>
  );
};

/** One atom, up close: its electron cloud swells to twice the size. */
const coldAtom: ShotFn = (c) => {
  const size = pop2(c.lt, 0.62, 0.45);
  const cam = move({ position: [0, 0.6, 11], target: [0, 0, 0] }, { position: [0, 0.9, 15], target: [0, 0.2, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8}>
      <Atom t={c.t} size={size} rotation={[0.25, c.t * 0.3, 0]} cloud={0.08} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 everything grows (golden morning)

/** Aerial: a ring of doubling sweeps across the town. */
const c1Wave: ShotFn = (c) => {
  const cam = move({ position: [30, 150, 50], target: [0, 0, -34] }, { position: [28, 140, 46], target: [0, 0, -35] }, c);
  const center: V3 = [0, 0, -34];
  const r = 4 + c.lt * 72;
  const grow = (_i: number, l: (typeof SUBURB_LOTS)[number]) => pop2(r, Math.hypot(l.x - center[0], l.z - center[2]) - 4, 22);
  return (
    <Shot mood="dawn" skyColors={GOLD} camera={cam} fog={[80, 360]} shadowSize={90} light={1.05} keyDir={[0.8, 0.45, -0.4]}>
      <Suburb grow={grow} />
      {r < 140 ? (
        <group position={center}>
          <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[Math.max(0.1, r - 6), r, 72]} />
            <meshBasicMaterial color={P.cream} transparent opacity={0.85 * (1 - r / 150)} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 6, 0]}>
            <cylinderGeometry args={[r, r, 12, 72, 1, true]} />
            <meshBasicMaterial color={P.amber} transparent opacity={0.28 * (1 - r / 150)} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      ) : null}
      <Sky t={c.t} tint="gold" seed="wave" y={60} />
    </Shot>
  );
};

/** A calm lock screen: the time and the date (no buzzing, no shaking). */
const drawLock = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#2E3A78");
  g.addColorStop(1, "#E8A86A");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  fitText(ctx, "8:00", W / 2, H * 0.24, W * 0.8, H * 0.13, "#FFFFFF");
  fitText(ctx, "SATURDAY", W / 2, H * 0.34, W * 0.6, H * 0.035, "#F6EBC4", false);
};

/** Your phone (on the porch table) pops. */
const c1Phone: ShotFn = (c) => {
  const cam = move({ position: [PHONE_AT[0] + 0.9, 5.0, PHONE_AT[2] + 4.4], target: [PHONE_AT[0] + 0.35, TABLE_TOP + 0.2, PHONE_AT[2] - 0.3] }, { position: [PHONE_AT[0] + 0.8, 4.7, PHONE_AT[2] + 3.9], target: [PHONE_AT[0] + 0.35, TABLE_TOP + 0.2, PHONE_AT[2] - 0.3] }, c);
  const s = pop2(c.lt, 0.18, 0.32);
  return (
    <Shot mood="dawn" skyColors={GOLD} camera={cam} fog={[30, 200]} shadowSize={6} light={1.05} keyDir={[0.8, 0.45, -0.4]}>
      <Suburb />
      <PorchTable position={PORCH} />
      <Mug position={MUG_AT} yaw={-0.4} />
      <Grow s={s} at={[PHONE_AT[0], TABLE_TOP, PHONE_AT[2]]}>
        <Phone3D position={PHONE_AT} rotation={[-Math.PI / 2, 0, 0.3]} glow="#22304F" />
        <CanvasPanel position={[PHONE_AT[0], PHONE_AT[1] + PHONE.d / 2 + 0.006, PHONE_AT[2]]} rotation={[-Math.PI / 2, 0, 0.3]} w={PHONE.screenW} h={PHONE.screenH} px={360} draw={drawLock} fog={false} />
      </Grow>
    </Shot>
  );
};

/** Your house: Slavoski on the lawn as his house shoots up to twice the size. */
const c1House: ShotFn = (c) => {
  const cam = move({ position: [3.5, 2.6, 34], target: [-10, 7.5, 9] }, { position: [7, 3.0, 47], target: [-10, 11.5, 7] }, c);
  const s = pop2(c.lt, 0.15, 0.4);
  const hero: V3 = [-4.6, 0, 22];
  const pose = mergePose(REST, { headPitch: 0.25 + 0.4 * k01(c.lt, 0.15, 0.5), expression: c.lt > 0.25 ? "awe" : "neutral", lShoulder: [0.05, 0.4], rShoulder: [0.05, 0.4], lean: -0.05 });
  return (
    <Shot mood="dawn" skyColors={GOLD} camera={cam} fog={[60, 300]} shadowSize={30} light={1.05} keyDir={[0.8, 0.45, -0.4]}>
      <Suburb grow={(i) => (i === 0 ? s : 1)} />
      <Hero pose={pose} position={hero} yaw={-2.3} />
      <Sky t={c.t} tint="gold" seed="house" />
    </Shot>
  );
};

/** The oceans: the bay's waves and the lighthouse double. */
const c1Ocean: ShotFn = (c) => {
  const cam = move({ position: [-6, 6, 34], target: [4, 8, -40] }, { position: [-5, 6.5, 31], target: [4, 9, -40] }, c);
  const w = pop2(c.lt, 0.12, 0.45);
  const lh = pop2(c.lt, 0.32, 0.4);
  return (
    <Shot mood="dawn" skyColors={GOLD} camera={cam} fog={[80, 420]} shadowSize={60} light={1.05} keyDir={[0.8, 0.45, -0.4]}>
      <Sea t={c.t} color="#2A5A7E" />
      <group scale={[1, w, 1]}>
        <Waves t={c.t} z0={-6} rows={12} color="#2E5A76" />
      </group>
      <Grow s={lh} at={[7, 0, -52]}>
        <Lighthouse position={[7, 0, -52]} t={c.t} h={16} />
      </Grow>
      {/* rocky shore in front */}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[-16 + i * 4.5, 0.2, 18 + (i % 3) * 2]} rotation={[i, i * 2, 0]} castShadow>
          <IcoG args={[1.6 + (i % 3) * 0.8, 0]} />
          <Flat color={i % 2 ? "#6E6A66" : "#857C6A"} />
        </mesh>
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={`isl${i}`} position={[-120 + i * 60, -4, -240 - (i % 2) * 30]} scale={[1, 0.35, 1]}>
          <IcoG args={[30, 1]} />
          <Flat color="#4E7A5A" />
        </mesh>
      ))}
      <Sun position={[-30, 40, -300]} r={9} />
      <Sky t={c.t} tint="gold" seed="ocean" y={40} />
    </Shot>
  );
};

const circle = (r: number, n = 64, y = 0, z = 0): V3[] => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r + y, z]);

/** The whole planet swells to twice its diameter (the Moon stays the same; a dashed ring keeps the old size). */
const c1Planet: ShotFn = (c) => {
  const k = k01(c.lt, 1.2, 2.1);
  const r = 3 * (1 + k);
  const cam = move({ position: [0, 0.5, 26], target: [0, 1.2, 0] }, { position: [0, 0.5, 32], target: [0, 1.6, 0] }, { ...c, dur: 3.2 });
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.8, 0.3, 0.5]}>
      <FacetedEarth radius={r} position={[0, -1, 0]} rotation={[0.35, 1.2 + c.t * 0.05, 0]} />
      {k > 0.02 ? (
        <group position={[0, -1, r + 0.2]}>
          <OrbitPath points={circle(3, 64)} color={P.cream} dotRadius={0.07} spacing={0.32} fade={false} />
        </group>
      ) : null}
      <FacetedMoon radius={0.9} position={[3.2, 9.8, -6]} fog={false} />
    </Shot>
  );
};

/** …but its mass stays exactly the same: a cosmic balance, old Earth vs doubled Earth, level. */
const c1Balance: ShotFn = (c) => {
  const cam = move({ position: [9, 10, 37], target: [0.6, 7.2, 0] }, { position: [8, 9.6, 34], target: [0.6, 7.4, 0] }, c);
  const tilt = 0.22 * Math.sin(c.lt * 5.5) * Math.exp(-c.lt * 1.8);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.9} keyDir={[0.6, 0.6, 0.6]}>
      <BalanceScale tilt={tilt} />
    </Shot>
  );
};

// The Balance prop from ep. 6 with two Earths on the pans.
const BalanceScale: React.FC<{ tilt: number }> = ({ tilt }) => (
  <Balance
    tilt={tilt}
    left={<FacetedEarth radius={1.0} position={[0, 1.0, 0]} rotation={[0.3, 1, 0]} detail={4} clouds={false} />}
    right={<FacetedEarth radius={2.0} position={[0, 2.0, 0]} rotation={[0.3, 1, 0]} detail={4} clouds={false} />}
  />
);

// ---------------------------------------------------------------- 02 featherweight (noon → endless afternoon)

/** Gravity arrows around the doubled Earth shrink to a quarter. */
const c2Arrows: ShotFn = (c) => {
  const len = 2.6 * (1 - 0.75 * k01(c.lt, 0.35, 1.3));
  const cam = move({ position: [0, 0, 27], target: [0, 0.4, 0] }, { position: [0, 0, 25], target: [0, 0.4, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.8, 0.3, 0.5]}>
      <FacetedEarth radius={4} rotation={[0.35, 1.6 + c.t * 0.05, 0]} />
      <GravityArrows r={4.2} len={len} count={10} spin={0.15} />
    </Shot>
  );
};

/** Noon in the park: Slavoski jumps… and keeps going up. */
const JUMP: V3 = [0, 0, 0];
const c2Jump: ShotFn = (c) => {
  const cam = move({ position: [2.2, 2.4, 17], target: [0, 5.2, 0] }, { position: [2.0, 2.6, 16.5], target: [0, 7.6, 0] }, c);
  const crouch = c.lt < 0.28 ? k01(c.lt, 0, 0.18) : 0;
  const air = clamp01((c.lt - 0.28) / 2.6);
  const y = 9 * Math.sin(air * Math.PI * 0.5) ** 0.9;
  let pose: Pose;
  if (c.lt < 0.28) {
    const p = mergePose(REST, { lHip: [0.9 * crouch, 0.05], rHip: [0.9 * crouch, 0.05], lKnee: 1.4 * crouch, rKnee: 1.4 * crouch, lean: 0.35 * crouch, lShoulder: [-0.5 * crouch, 0.2], rShoulder: [-0.5 * crouch, 0.2], expression: "smile" });
    pose = { ...p, bob: groundedBob(p) };
  } else {
    pose = mergePose(REST, { lShoulder: [0.2, 2.35], rShoulder: [0.2, 2.35], lElbow: 0.25, rElbow: 0.25, lHip: [0.55, 0.12], rHip: [0.15, 0.12], lKnee: 0.9, rKnee: 0.45, expression: "smile", headPitch: 0.15 });
  }
  return (
    <Shot mood="day" camera={cam} fog={[60, 320]} shadowSize={20} light={1.0}>
      <Park t={c.t} />
      <Hero pose={pose} position={[JUMP[0], JUMP[1] + y, JUMP[2]]} />
      {/* his shadow-spot stays on the lawn */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.0 * (1 - air * 0.4), 14]} />
        <meshBasicMaterial color="#2A4A2A" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </Shot>
  );
};

/** On a bathroom scale in the park: 80 kg… 20 kg. */
const SCALE_AT: V3 = [0, 0, 6];
const c2Scale: ShotFn = (c) => {
  const kg = 80 - 60 * k01(c.lt, 0.35, 1.25);
  const hero: V3 = [SCALE_AT[0], SCALE_TOP, SCALE_AT[2] - 0.35];
  const pose = mergePose(REST, { headPitch: -0.55, expression: c.lt > 1.1 ? "smile" : "awe", lShoulder: [0.1, 0.3], rShoulder: [0.1, 0.3] });
  const cam = move({ position: [0.8, 6.2, SCALE_AT[2] + 9.2], target: [0, 2.1, SCALE_AT[2]] }, { position: [0.7, 6.0, SCALE_AT[2] + 8.4], target: [0, 2.1, SCALE_AT[2]] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[40, 260]} shadowSize={8} light={1.0}>
      <Park t={c.t} />
      <BathroomScale position={SCALE_AT} kg={kg} />
      <Hero pose={pose} position={hero} />
    </Shot>
  );
};

/** Angular momentum: the bigger Earth's spin slows (a curved arrow eases off). */
const spinAngle = (lt: number) => {
  let a = 0;
  const n = 30;
  for (let i = 0; i < n; i++) {
    const tt = (lt * (i + 0.5)) / n;
    a += (2.4 - 1.9 * k01(tt, 0.3, 1.5)) * (lt / n);
  }
  return a;
};
const c2Spin: ShotFn = (c) => {
  const a = spinAngle(c.lt);
  const cam = move({ position: [0, 2.5, 24], target: [0, 0.6, 0] }, { position: [0, 2.2, 22], target: [0, 0.6, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.45} keyDir={[1, 0.25, 0.25]}>
      <FacetedEarth radius={3.2} rotation={[0.38, 1.0 + a, 0]} cityLights={0.55} />
      <group rotation={[0.38, 0, 0]}>
        <group rotation={[0, a, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[4.3, 0.09, 4, 64, Math.PI * 0.9]} />
            <Glow color={P.amber} fog={false} />
          </mesh>
          <mesh position={[Math.cos(Math.PI * 0.9) * 4.3, 0, -Math.sin(Math.PI * 0.9) * 4.3]} rotation={[0, Math.PI * 0.9, Math.PI / 2]}>
            <coneGeometry args={[0.3, 0.7, 6]} />
            <Glow color={P.amber} fog={false} />
          </mesh>
        </group>
      </group>
      <Sun position={[60, 8, 10]} r={3} haloSize={30} />
    </Shot>
  );
};

/** Golden afternoon: the park clock spins round and round while the sun barely moves. */
const CLOCK_AT: V3 = [5, 0, 2];
const c2Clock: ShotFn = (c) => {
  const cam = move({ position: [9, 3.2, 20], target: [2.5, 9.5, 0] }, { position: [8.6, 3.4, 18.5], target: [2.5, 10, 0] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={24} light={1.0} keyDir={[-0.85, 0.28, -0.45]}>
      <Park t={c.t} tint="sunset" />
      <TownClock position={CLOCK_AT} hours={3 + c.lt * 6} yaw={-0.3} />
      <Sun position={[-70, 30 - c.lt * 0.3, -160]} r={6} color="#FFE8C0" halo="#FFB070" />
    </Shot>
  );
};

/** Slavoski on a bench, waiting for a sunset that won't come. */
const BENCH_AT: V3 = [-2, 0, 4];
const c2Bench: ShotFn = (c) => {
  const cam = move({ position: [5.5, 3.4, 16], target: [-1.8, 3.0, 4] }, { position: [5.0, 3.3, 14.5], target: [-1.8, 3.0, 4] }, c);
  const yawn = k01(c.lt, 0.5, 1.0) * (1 - k01(c.lt, 1.3, 1.6));
  const pose = benchPose({ headRoll: 0.12 + 0.1 * yawn, headPitch: 0.1 + yawn * 0.25, expression: yawn > 0.3 ? "awe" : "worried", blink: 0.35 + yawn * 0.6, rShoulder: [0.35 + yawn * 0.2, 0.05 + yawn * 2.1], rElbow: 0.9 - yawn * 0.6 });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={14} light={1.0} keyDir={[-0.85, 0.24, -0.45]}>
      <Park t={c.t} tint="sunset" />
      <Bench position={BENCH_AT} />
      <Hero pose={pose} position={[BENCH_AT[0], 0, BENCH_AT[2] + 0.1]} />
      <TownClock position={[CLOCK_AT[0] + 4, 0, CLOCK_AT[2] - 6]} hours={9 + c.lt * 6} yaw={-0.4} />
      <Sun position={[-90, 16, -170]} r={6} color="#FFE8C0" halo="#FFB070" />
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 thin air (deep violet day)

/** From orbit: the blue skin of air puffs up four times thicker. */
const AtmoShell: React.FC<{ r: number; thick: number; y: number }> = ({ r, thick, y }) => (
  <group position={[0, y, -10]}>
    <mesh>
      <sphereGeometry args={[r + thick, 96, 48]} />
      <meshBasicMaterial color="#6FB4FF" transparent opacity={0.24} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
    <mesh>
      <sphereGeometry args={[r + thick * 0.5, 96, 48]} />
      <meshBasicMaterial color="#8FD3FF" transparent opacity={0.16} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  </group>
);
const c3Atmos: ShotFn = (c) => {
  const thick = 1.5 * (1 + 3 * k01(c.lt, 0.8, 2.0));
  const cam = move({ position: [0, 1.5, 16], target: [0, -2.4, 0] }, { position: [0, 2.4, 18], target: [0, -1.4, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.6, 0.5, 0.6]}>
      <FacetedEarth radius={60} position={[0, -68, -10]} rotation={[1.45, 0.3, 0.2]} />
      <AtmoShell r={60} thick={thick} y={-68} />
      <Sun position={[40, 6, -260]} r={6} haloSize={90} />
    </Shot>
  );
};

/** The same air over four times the ground: a column of air stretches and the molecules thin out. */
const c3Column: ShotFn = (c) => {
  const k = k01(c.lt, 0.25, 2.5);
  const cam = move({ position: [10, 7, 15], target: [0, 4, 0] }, { position: [20, 16, 32], target: [0, 12, 0] }, { ...c, dur: 3.0 });
  return (
    <Shot mood="day" skyColors={THIN} camera={cam} fog={false} shadowSize={20} light={1.0}>
      <AirColumn k={k} t={c.t} />
      <Stars opacity={0.35} count={500} />
    </Shot>
  );
};

/** On a summit, Slavoski's snack bag puffs up… and pops. */
const BAG_HERO: V3 = [0, 0, 0];
const bagStance = (lt: number) => {
  const flinch = lt > 2.0;
  const base = mergePose(REST, { headPitch: -0.2, expression: flinch ? "alarm" : lt > 0.9 ? "awe" : "neutral", lShoulder: [0.3, 0.45], lElbow: 0.6, lean: flinch ? -0.12 : 0 });
  const r = reach(base, "r", [BAG_HERO[0] + 0.1, BAG_HERO[1] + 2.75, BAG_HERO[2] + 1.35], { position: BAG_HERO });
  return r.pose;
};
const c3Bag: ShotFn = (c) => {
  const pose = bagStance(c.lt);
  const hand = (() => {
    const h = heroParts(pose).find((p) => p.name === "rFist");
    const v = new THREE.Vector3().setFromMatrixPosition(h!.matrix);
    return [v.x + BAG_HERO[0], v.y + BAG_HERO[1], v.z + BAG_HERO[2]] as V3;
  })();
  const puff = k01(c.lt, 0.15, 1.85);
  const burstT = c.lt - 2.0;
  const burst = burstT > 0 ? burstT : 0;
  const bagC: V3 = [hand[0], hand[1] - 0.22 - 0.12 - 0.82, hand[2] + 0.05];
  const cam = move({ position: [1.4, 3.3, 8.6], target: [0, 2.6, 0] }, { position: [1.2, 3.2, 7.4], target: [0, 2.6, 0] }, c);
  return (
    <Shot mood="day" skyColors={THIN} camera={cam} fog={[60, 400]} shadowSize={10} light={1.0} shake={burst > 0 && burst < 0.25 ? 0.06 : 0}>
      <Summit t={c.t} />
      <Hero pose={pose} position={BAG_HERO} />
      <ChipBag position={bagC} puff={puff} burst={burst} />
      {burst > 0 ? <Debris origin={bagC} t={burst} count={18} speed={4} seed="chips" color="#E8C23A" /> : null}
      {burst > 0 && burst < 0.2 ? <Halo position={bagC} size={4} color="#FFF4D0" opacity={0.8 * (1 - burst / 0.2)} /> : null}
    </Shot>
  );
};

/** Wide on the summit: the sky is so thin it's violet, with stars by day. Slavoski gasps. */
const c3Gasp: ShotFn = (c) => {
  const cam = move({ position: [-7, 3.4, 16], target: [0, 4.2, 0] }, { position: [-6.4, 3.4, 14.6], target: [0, 4.4, 0] }, c);
  const heave = Math.sin(c.lt * 9) * 0.04;
  const pose = mergePose(REST, { expression: "alarm", lean: 0.15 + heave, headPitch: 0.15, lShoulder: [0.5, 0.35], rShoulder: [0.5, 0.35], lElbow: 1.1, rElbow: 1.1, lKnee: 0.15, rKnee: 0.15 });
  return (
    <Shot mood="day" skyColors={THIN} camera={cam} fog={[60, 400]} shadowSize={14} light={1.0}>
      <Summit t={c.t} />
      <Hero pose={{ ...pose, bob: groundedBob(pose) }} position={[0, 0, 0]} yaw={-0.35} />
    </Shot>
  );
};

/** Close-up: tongue out, the spit on it fizzing into bubbles. */
const TONGUE_HERO: V3 = [0, 0, 0];
const Tongue: React.FC<{ pose: Pose; at: V3; t: number; fizz: number }> = ({ pose, at, t, fizz }) => {
  const head = heroParts(pose).find((p) => p.name === "head")!.matrix;
  const base = new THREE.Matrix4().makeTranslation(...at).multiply(head);
  const tongue = base.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.4, 0.68)).multiply(new THREE.Matrix4().makeRotationX(0.35));
  const pt = (x: number, y: number, z: number): V3 => {
    const v = new THREE.Vector3(x, y, z).applyMatrix4(tongue);
    return [v.x, v.y, v.z];
  };
  return (
    <group>
      <mesh matrix={tongue} matrixAutoUpdate={false}>
        <BoxG args={[0.2, 0.06, 0.3]} />
        <Flat color="#E06A7A" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const cyc = (t * (1.4 + random(`bub${i}`)) + random(`bp${i}`)) % 1;
        const s = (0.02 + random(`bs${i}`) * 0.035) * (0.4 + cyc) * fizz;
        if (s <= 0.004) return null;
        return (
          <mesh key={i} position={pt((random(`bx${i}`) - 0.5) * 0.16, 0.04 + cyc * 0.22, (random(`bz${i}`) - 0.5) * 0.24)}>
            <IcoG args={[s, 1]} />
            <meshBasicMaterial color="#F4FAFF" transparent opacity={0.85 * (1 - cyc * 0.6)} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};
const c3Tongue: ShotFn = (c) => {
  const pose = mergePose(REST, { expression: "alarm", headPitch: 0.05, lShoulder: [0.2, 0.2], rShoulder: [0.2, 0.2] });
  const head = heroParts(pose).find((p) => p.name === "head")!.matrix;
  const hp = new THREE.Vector3().setFromMatrixPosition(head);
  const H: V3 = [TONGUE_HERO[0] + hp.x, TONGUE_HERO[1] + hp.y, TONGUE_HERO[2] + hp.z];
  const cam = move({ position: [H[0] + 1.0, H[1] + 0.1, H[2] + 5.0], target: [H[0], H[1] - 0.45, H[2]] }, { position: [H[0] + 0.8, H[1] + 0.05, H[2] + 4.3], target: [H[0], H[1] - 0.45, H[2]] }, c);
  return (
    <Shot mood="day" skyColors={THIN} camera={cam} fog={[60, 400]} shadowSize={6} light={1.0}>
      <Summit t={c.t} />
      <Hero pose={pose} position={TONGUE_HERO} />
      <Tongue pose={pose} at={TONGUE_HERO} t={c.t} fizz={k01(c.lt, 0.1, 0.6)} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 buried satellites (orbit)

/** The station in orbit, Earth's limb below, satellites drifting: nothing up here changed. */
const c4Orbit: ShotFn = (c) => {
  const cam = move({ position: [10, 3.5, 24], target: [0, -1.2, 0] }, { position: [8.5, 3.0, 21.5], target: [0, -1.2, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.7, 0.5, 0.6]}>
      <FacetedEarth radius={70} position={[0, -82, -20]} rotation={[1.45, 0.6 + c.t * 0.01, 0.2]} />
      <SpaceStation position={[0, 0, 0]} rotation={[0.25, -0.5 + c.t * 0.02, 0.08]} scale={0.55} t={c.t} />
      <Satellite kind="comms" position={[-7, 4, -16]} rotation={[0.3, 0.8 + c.t * 0.05, 0]} scale={0.6} t={c.t} />
      <Satellite kind="gps" position={[8, 6, -26]} rotation={[0.6, -0.4, 0.2]} scale={0.6} t={c.t} />
      <Sun position={[-70, 6, -200]} r={5} haloSize={70} />
    </Shot>
  );
};

/** The planet swells past the station's orbit and swallows it; a high orbit stays clear. */
const LOW = Array.from({ length: 26 }, (_, i) => ({ a: random(`lo${i}`) * Math.PI * 2, tilt: random(`lt${i}`) * 1.4 - 0.7, r: 3.25 + random(`lr${i}`) * 0.35, w: 0.25 + random(`lw${i}`) * 0.2 }));
const c4Rise: ShotFn = (c) => {
  const k = k01(c.lt, 0.15, 1.5);
  const R = 3 * (1 + k);
  const cam = move({ position: [0, 3.5, 30], target: [0, 0.3, 0] }, { position: [0, 4.5, 36], target: [0, 0.5, 0] }, c);
  const stA = 0.9 + c.t * 0.35;
  const st: V3 = [Math.cos(stA) * 3.35, Math.sin(stA) * 3.35 * 0.35, Math.sin(stA) * 3.35];
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.7, 0.5, 0.6]}>
      <FacetedEarth radius={R} rotation={[0.35, 2.0 + c.t * 0.05, 0]} />
      <group rotation={[0.35, 0, 0]}>
        <OrbitPath points={Array.from({ length: 65 }, (_, i) => [Math.cos((i / 64) * Math.PI * 2) * 3.35, 0, Math.sin((i / 64) * Math.PI * 2) * 3.35] as V3)} color="#FF8A5A" dotRadius={0.05} spacing={0.25} fade={false} />
        <OrbitPath points={Array.from({ length: 97 }, (_, i) => [Math.cos((i / 96) * Math.PI * 2) * 9.5, 0, Math.sin((i / 96) * Math.PI * 2) * 9.5] as V3)} color={P.orbitDots} dotRadius={0.06} spacing={0.4} fade={false} />
      </group>
      <group rotation={[0.35, 0, 0]}>
        {LOW.map((s, i) => {
          const a = s.a + c.t * s.w;
          return (
            <mesh key={i} position={[Math.cos(a) * s.r, Math.sin(s.tilt) * Math.sin(a) * s.r * 0.4, Math.sin(a) * s.r]}>
              <boxGeometry args={[0.09, 0.09, 0.09]} />
              <meshBasicMaterial color="#E8ECF4" toneMapped={false} />
            </mesh>
          );
        })}
        {[0, 1, 2, 3].map((i) => {
          const a = i * 1.6 + c.t * 0.08;
          return (
            <mesh key={`hi${i}`} position={[Math.cos(a) * 9.5, 0, Math.sin(a) * 9.5]}>
              <boxGeometry args={[0.16, 0.16, 0.16]} />
              <meshBasicMaterial color="#E8ECF4" toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <group rotation={[0.35, 0, 0]}>
        <group position={[st[0], 0, st[2]]}>
          <SpaceStation scale={0.035} rotation={[0, -stA, 0]} t={c.t} />
          <Halo position={[0, 0, 0]} size={1.2} color="#FF8A5A" opacity={0.7} />
        </group>
      </group>
      <Sun position={[70, 10, -120]} r={3} haloSize={36} />
    </Shot>
  );
};

/** Cutaway: down through the rock to the station, 6,000 km below the new surface. */
const STATION_DEPTH = -40;
const c4Section: ShotFn = (c) => {
  const k = k01(c.lt, 0.05, 1.45);
  const cam = lerpCam({ position: [6, 6, 38], target: [0, 0.5, 0] }, { position: [4, STATION_DEPTH + 7, 34], target: [0, STATION_DEPTH + 1, 0] }, k);
  const P0 = project([0.8, STATION_DEPTH + 9, 0.2], cam, c.width, c.height);
  return (
    <Shot
      mood="day"
      skyColors={THIN}
      camera={cam}
      fog={false}
      shadowSize={50}
      light={1.0}
      overlay={
        k > 0.55 ? (
          <div style={{ position: "absolute", left: P0.x + 10, top: P0.y - 30, fontFamily: "DejaVu Sans, sans-serif", fontWeight: 700, fontSize: 46, color: P.amber, textShadow: "0 3px 10px rgba(0,0,0,0.6)", opacity: k01(c.lt, 0.9, 1.2), whiteSpace: "nowrap" }}>
            ≈ 6,000 KM
          </div>
        ) : null
      }
    >
      <CrustSection />
      {/* the surface: a few houses and trees */}
      {[-18, -6, 14].map((x, i) => (
        <House key={x} position={[x, 0, -8 - (i % 2) * 6]} color={["#E8DCC4", "#9FC2D6", "#E6B7A0"][i]} lit={false} scale={0.8} />
      ))}
      {[-24, 4, 22].map((x, i) => (
        <LeafyTree key={x} position={[x, 0, -4 - i * 3]} scale={1.8} seed={`sec${i}`} />
      ))}
      {/* the station in its rock pocket */}
      <mesh position={[0, STATION_DEPTH, 0.06]} scale={[1.6, 1, 1]}>
        <circleGeometry args={[4.2, 12]} />
        <Flat color="#2A1A14" />
      </mesh>
      <SpaceStation position={[0, STATION_DEPTH, 0.4]} rotation={[0.1, 0, 0]} scale={0.38} t={c.t} />
      {/* dashed depth line */}
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} position={[0, -1.8 - i * 2.2, 0.12]}>
          <planeGeometry args={[0.34, 1.2]} />
          <Glow color={P.amber} fog={false} />
        </mesh>
      ))}
      <Stars opacity={0.3} count={400} />
    </Shot>
  );
};

/** Slavoski at a sign on the lawn, staring at the ground: the station is somewhere under his feet. */
const SIGN_AT: V3 = [1.6, 0, -1.5];
const c4Sign: ShotFn = (c) => {
  const cam = move({ position: [-0.8, 3.8, 25.5], target: [0.4, 4.4, 0] }, { position: [-0.6, 3.6, 24], target: [0.4, 4.2, 0] }, c);
  const pose = mergePose(REST, { headPitch: -0.75 + 0.12 * Math.sin(c.lt * 2), headYaw: 0.2, expression: "worried", lShoulder: [0.15, 0.35], rShoulder: [0.15, 0.35], lElbow: 0.5, rElbow: 0.5 });
  return (
    <Shot mood="day" skyColors={THIN} camera={cam} fog={[60, 360]} shadowSize={14} light={1.0}>
      <Ground color="#6AA857" />
      <SignPost position={SIGN_AT} yaw={-0.25} lines={[{ text: "SPACE STATION", color: "#FFFFFF", size: 0.55 }, { text: "↓  6,000 KM", color: P.amber, size: 0.7 }]} w={4.2} h={2.6} />
      <Hero pose={pose} position={[-2.5, 0, 1]} yaw={0.3} />
      {[-16, 18, -30, 28].map((x, i) => (
        <LeafyTree key={x} position={[x, 0, -14 - i * 6]} scale={2.2} seed={`sg${i}`} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <House key={`hs${i}`} position={[-55 + i * 22, 0, -60 - (i % 2) * 10]} color={["#E8DCC4", "#9FC2D6", "#E6B7A0"][i % 3]} lit={false} />
      ))}
      <Stars opacity={0.3} count={400} />
      <Sky t={c.t} tint="thin" seed="sign" y={40} count={10} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 the real twist (strange dusk → night)

/** Close on Slavoski as the camera twists around him. */
const c5Twist: ShotFn = (c) => {
  const hero: V3 = [-5.5, 0, 20];
  const k = k01(c.lt, 0, 1.6);
  const a = -0.5 + k * 0.9;
  const roll = 0.18 * k;
  const head: V3 = [hero[0], 3.5, hero[2]];
  const cam: CameraSpec = {
    position: [head[0] + Math.sin(a) * 6.5, head[1] + 0.2, head[2] + Math.cos(a) * 6.5],
    target: [head[0], head[1] - 0.4, head[2]],
    up: [Math.sin(roll) * Math.cos(a), Math.cos(roll), -Math.sin(roll) * Math.sin(a)],
  };
  const pose = mergePose(REST, { expression: c.lt > 0.5 ? "awe" : "neutral", headYaw: -0.2 + k * 0.35, headPitch: 0.05 });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 300]} shadowSize={12} light={0.9}>
      <Suburb lit />
      <Hero pose={pose} position={hero} yaw={0.2} />
      <Sky t={c.t} tint="dusk" seed="twist" />
    </Shot>
  );
};

/** Atoms are this size because of nature's constants: the atom with a measuring caliper. */
const Caliper: React.FC<{ r: number; k: number }> = ({ r, k }) => {
  if (k <= 0) return null;
  const y = r + 0.5;
  return (
    <group>
      <mesh position={[0, y, 0]} scale={[k, 1, 1]}>
        <boxGeometry args={[r * 2, 0.08, 0.08]} />
        <Glow color={P.amber} fog={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * r * k, y - 0.35, 0]}>
          <boxGeometry args={[0.08, 0.8, 0.08]} />
          <Glow color={P.amber} fog={false} />
        </mesh>
      ))}
    </group>
  );
};
const c5Atom: ShotFn = (c) => {
  const cam = move({ position: [1.5, 1.4, 13], target: [0, 0.7, 0] }, { position: [-1.2, 1.2, 12], target: [0, 0.7, 0] }, { ...c, dur: 3.0 });
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8}>
      <Atom t={c.t} size={1} rotation={[0.25, c.t * 0.3, 0]} cloud={0.08} electron="#B89BFF" />
      <Caliper r={2.3} k={k01(c.lt, 0.6, 1.3)} />
    </Shot>
  );
};

/** To double them, the electric hold must weaken: the tethers thin and the atom swells. */
const c5Tether: ShotFn = (c) => {
  const thin = k01(c.lt, 0.4, 1.7);
  const size = 1 + thin;
  const cam = move({ position: [0, 0.5, 12], target: [0, 0, 0] }, { position: [0, 0.6, 17], target: [0, 0, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8}>
      <Atom t={c.t} size={size} rotation={[0.25, c.t * 0.3, 0]} cloud={0.06} electron="#B89BFF" tether={1} tetherThin={thin} />
    </Shot>
  );
};

/** Close on one electron: its glowing tether flickers and stretches as it drifts out. */
const c5Hold: ShotFn = (c) => {
  const size = 2 + 0.25 * k01(c.lt, 0.2, 2.0);
  const rot = new THREE.Euler(0.25, (c.t) * 0.3, 0);
  const tilt = new THREE.Euler(1.25, 0, 0.35);
  const a = 0 + c.t * 1.7;
  const e = new THREE.Vector3(Math.cos(a) * 2.2 * size, Math.sin(a) * 2.2 * size, 0).applyEuler(tilt).applyEuler(rot);
  const flicker = 0.75 + 0.25 * Math.sin(c.t * 40) * Math.sin(c.t * 13);
  const cam: CameraSpec = { position: [e.x * 0.55 + 1.5, e.y * 0.55 + 1.2, e.z * 0.55 + 7.5], target: [e.x * 0.6, e.y * 0.6, e.z * 0.6] };
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8}>
      <Atom t={c.t} size={size} rotation={[0.25, c.t * 0.3, 0]} cloud={0.04} electron="#B89BFF" tether={flicker} tetherThin={0.85} />
    </Shot>
  );
};

/** Bonds loosen: a water molecule's bonds stretch, thin and fade. */
const c5Bonds: ShotFn = (c) => {
  const cam = move({ position: [0, 0.4, 10], target: [0, -1.0, 0] }, { position: [0, 0.4, 11.5], target: [0, -1.2, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.9} keyDir={[0.5, 0.7, 0.6]}>
      <Molecule loose={k01(c.lt, 0.1, 1.1)} t={c.t} rotation={[0, Math.sin(c.t) * 0.3, 0]} />
    </Shot>
  );
};

/** Colours shift: the dusk street drifts into strange hues. */
const c5Colors: ShotFn = (c) => {
  const k = k01(c.lt, 0.05, 1.0);
  const cam = move({ position: [6, 9, 44], target: [-3, 4, 0] }, { position: [4, 8.5, 40], target: [-3, 4, 0] }, c);
  const pose = mergePose(REST, { headPitch: 0.3, headYaw: 0.3, expression: "awe", lShoulder: [0.1, 0.5], rShoulder: [0.1, 0.5] });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 300]} shadowSize={30} light={0.9} filter={`hue-rotate(${Math.round(k * 150)}deg) saturate(${(1 + k * 0.6).toFixed(2)})`}>
      <Suburb lit />
      <Hero pose={pose} position={[1.2, 0, 22]} yaw={0.35} />
      <Sky t={c.t} tint="dusk" seed="colors" />
    </Shot>
  );
};

/** Mountains crumble at dusk: peaks sag, boulders roll, dust rises. */
const c5Peaks: ShotFn = (c) => {
  const k = k01(c.lt, 0.05, 1.4);
  const cam = move({ position: [8, 12, 80], target: [0, 30, -60] }, { position: [7, 11, 74], target: [0, 26, -60] }, c);
  return (
    <Shot mood="sunset" dust={0.2} camera={cam} fog={[120, 600]} shadowSize={120} light={1.05} keyDir={[0.35, 0.55, 0.85]} shake={0.08 + k * 0.12}>
      <Ground color="#4A5A48" />
      <Peaks crumble={k} t={c.t} tint="#7A7088" snow="#FFF4F0" />
      {[-30, -12, 10, 30].map((x, i) => (
        <LeafyTree key={x} position={[x, 0, 30 + (i % 2) * 8]} scale={2.4} seed={`mt${i}`} />
      ))}
      <Sun position={[-120, 20, -320]} r={10} color="#FFE0B0" halo="#FF9A60" />
    </Shot>
  );
};

/** And the chemistry keeping you alive: Slavoski looks at his hands as they start to come apart. */
const HANDS_HERO: V3 = [5.5, 0, -20];
const handsPose = (lt: number) => {
  const base = mergePose(REST, { headPitch: -0.3, expression: "worried", blink: 0 });
  const l = reach(base, "l", [HANDS_HERO[0] + 0.45, HANDS_HERO[1] + 2.75, HANDS_HERO[2] + 1.15], { position: HANDS_HERO }).pose;
  const r = reach(l, "r", [HANDS_HERO[0] - 0.45, HANDS_HERO[1] + 2.75 + Math.sin(lt * 3) * 0.04, HANDS_HERO[2] + 1.15], { position: HANDS_HERO }).pose;
  return r;
};
const c5Hands: ShotFn = (c) => {
  const pose = handsPose(c.lt);
  const H = HANDS_HERO;
  const cam = move({ position: [H[0] - 1.4, 3.6, H[2] + 8.6], target: [H[0], 3.0, H[2]] }, { position: [H[0] - 1.1, 3.5, H[2] + 7.6], target: [H[0], 3.0, H[2]] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[40, 260]} shadowSize={10} light={0.95}>
      <Suburb lit />
      <AtomizingHero pose={pose} position={H} k={0.12 * k01(c.lt, 0.3, 1.8)} t={c.t} />
    </Shot>
  );
};

/** …it might simply stop working: Slavoski drifts apart into atoms under the night sky. */
const c5Dissolve: ShotFn = (c) => {
  const pose = mergePose(handsPose(1.8), { expression: "awe", headPitch: 0.1 });
  const k = 0.12 + 0.88 * k01(c.lt, 0.25, 2.3);
  const H = HANDS_HERO;
  const cam = move({ position: [H[0] - 1.1, 3.5, H[2] + 7.6], target: [H[0], 3.0, H[2]] }, { position: [H[0] - 1.8, 4.4, H[2] + 13], target: [H[0], 3.6, H[2]] }, { ...c, dur: 3.4 });
  return (
    <Shot mood="night" camera={cam} fog={[40, 260]} shadowSize={10} light={0.95}>
      <Suburb lit />
      <AtomizingHero pose={pose} position={H} k={k} t={c.t} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Shorts cover: Slavoski in his golden street, staring up at one giant atom hanging over the rooftops. */
export const thumbShot: ShotFn = () => {
  const hero: V3 = [0, 0, 19];
  const pose = mergePose(REST, { headPitch: 0.55, expression: "awe", lShoulder: [0.2, 0.75], rShoulder: [0.2, 0.75], lElbow: 0.45, rElbow: 0.45 });
  const cam: CameraSpec = { position: [1.2, 1.6, 41], target: [0, 9.6, 0] };
  return (
    <Shot mood="dawn" skyColors={GOLD} camera={cam} fog={[60, 320]} shadowSize={40} light={1.1} keyDir={[0.6, 0.5, 0.6]}>
      <Suburb />
      <Hero pose={pose} position={hero} yaw={0.1} />
      <Atom t={0.6} size={1} position={[0, 11.6, -8]} scale={3.0} rotation={[0.25, 0.4, 0]} cloud={0.12} />
      <Halo position={[0, 11.6, -8.5]} size={26} color="#FFE6B0" opacity={0.35} />
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldMug },
    { cue: "on Earth", fn: coldStreet },
    { cue: "doubled in size", fn: coldAtom },
  ],
  c1: [
    { cue: null, fn: c1Wave },
    { cue: "your phone", fn: c1Phone },
    { cue: "your house", fn: c1House },
    { cue: "the oceans", fn: c1Ocean },
    { cue: "the whole planet", fn: c1Planet },
    { cue: "But Earth's", fn: c1Balance },
  ],
  c2: [
    { cue: null, fn: c2Arrows },
    { cue: "four times weaker", fn: c2Jump },
    { cue: "You'd weigh", fn: c2Scale },
    { cue: "and a bigger", fn: c2Spin },
    { cue: "One day", fn: c2Clock },
    { cue: "ninety-six", fn: c2Bench },
  ],
  c3: [
    { cue: null, fn: c3Atmos },
    { cue: "but the same", fn: c3Column },
    { cue: "Air pressure", fn: c3Bag },
    { cue: "almost thin", fn: c3Gasp },
    { cue: "spit", fn: c3Tongue },
  ],
  c4: [
    { cue: null, fn: c4Orbit },
    { cue: "The ground", fn: c4Rise },
    { cue: "The space station", fn: c4Section },
    { cue: "six thousand", fn: c4Sign },
  ],
  c5: [
    { cue: null, fn: c5Twist },
    { cue: "Atoms are", fn: c5Atom },
    { cue: "To double", fn: c5Tether },
    { cue: "force holding", fn: c5Hold },
    { cue: "Bonds", fn: c5Bonds },
    { cue: "colors shift", fn: c5Colors },
    { cue: "mountains", fn: c5Peaks },
    { cue: "and the chemistry", fn: c5Hands },
    { cue: "it might", fn: c5Dissolve },
  ],
};
