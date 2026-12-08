/**
 * Shots for "What If Humans Stopped Aging at 25?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * Hook: a "25" birthday cake whose flames freeze mid-flicker at midnight (not Earth from space).
 * Time-of-day arc: candlelit midnight → sunrise bedroom → bright midday → snowy afternoon → hazy summer →
 * overcast and rain → dawn in the year 500 → golden-hour sunset.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Building, CityGrid, StreetSet } from "../../slavoski/city";
import { BoxG, IcoG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { SLAVOSKI, type HeroLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Clouds, LeafyTree, Rain, Snow } from "../../slavoski/nature";
import { clamp01, ease, noise1, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { groundedBob, handPosition, headPosition, Hero, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel, fitText } from "../../slavoski/screens";
import { lerpCam, project, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { Bird } from "../../slavoski/critters";
import { House, Skyline } from "../no-work-2036/props";
import { Drones, FutureCity } from "../no-work-2036/future";
import { BigStreet as FutureStreet } from "../no-work-2036/shots";
import { SnowGround, SnowPine } from "../satellites-dark/props";
import { CITY } from "../ww3-countdown/props";
import {
  AGENT,
  AutumnTree,
  BananaPeel,
  Bench,
  BED,
  bedSitPose,
  BigButton,
  Bunting,
  Cake,
  CAKE,
  CareHome,
  Cemetery,
  Cone,
  CrowdField,
  crowdSpots,
  EstateAgent,
  FreezeRing,
  GRANDMA_OLD,
  GRANDMA_YOUNG,
  GRANDPA_OLD,
  GRANDPA_YOUNG,
  GrannyRoom,
  HeroGear,
  HoloSign,
  Hospital,
  Jar,
  JarBin,
  Kitchen,
  KITCHEN,
  PaddedBollard,
  PedLight,
  PensionOffice,
  Pharmacy,
  PHARMACY,
  Pram,
  PRAM_HANDLE,
  Puddles,
  PulseWall,
  SaleSign,
  Spade,
  Sparkles,
  TripodCamera,
  WorkOffice,
  WORKDESK,
  youngLook,
  Zebra,
  type CrowdSpot,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));

/** Kit street ×3.5 so it matches Slavoski (road |x| < 12.25, pavements to 21.35, pavement top y = 0.42). */
const BigStreet: React.FC<React.ComponentProps<typeof StreetSet> & { day?: boolean }> = ({ day = false, ...props }) => (
  <group scale={CITY}>
    <StreetSet {...props} lampsOn={day ? false : props.lampsOn} modify={day ? (sp, i) => ({ power: 0.3, ...(props.modify?.(sp, i) ?? {}) }) : props.modify} />
  </group>
);
const KERB = 0.42;

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

const CLOUD = { day: "#F4F6FA", dawn: "#E8C4C8", sunset: "#F7C0A0", overcast: "#AEB6C2", snow: "#DCE3EC" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** White flash overlay (k = opacity). */
const Flash: React.FC<{ k: number; color?: string }> = ({ k, color = "#FFFFFF" }) => (k > 0.001 ? <AbsoluteFill style={{ background: color, opacity: k, pointerEvents: "none" }} /> : null);

/** Memoised poses (reach() is a numeric search: compute each target once). */
const POSES = new Map<string, Pose>();
const memoPose = (key: string, make: () => Pose) => {
  let p = POSES.get(key);
  if (!p) {
    p = make();
    POSES.set(key, p);
  }
  return p;
};

/** Hands on a pram handle (hero root at the origin facing +Z, pram 1.9 ahead). */
const PRAM_GAP = 1.9;
const pushArms = () =>
  memoPose("push", () => {
    let p = mergePose(REST, { lean: 0.035 });
    for (const [side, sx] of [["l", 1], ["r", -1]] as const) p = reach(p, side, [sx * 0.32, PRAM_HANDLE[1], PRAM_GAP + PRAM_HANDLE[2]]).pose;
    return p;
  });
const pushPose = (phase: number): Pose => {
  const w = walkPose(phase, 0.65);
  const a = pushArms();
  return { ...w, lShoulder: a.lShoulder, rShoulder: a.rShoulder, lElbow: a.lElbow, rElbow: a.rElbow, lean: a.lean, expression: "smile" };
};

/** Sitting on a seat with shins down, feet on the floor. Returns the pose and the seat top height. */
const SIT_BASE = mergePose(REST, { lHip: [1.5, 0.08], rHip: [1.5, 0.08], lKnee: 1.5, rKnee: 1.5 });
const SIT_BOB = groundedBob(SIT_BASE);
export const SEAT_TOP = 1.55 + SIT_BOB - 0.22;
const sitPose = (over: Partial<Pose> = {}): Pose => ({ ...SIT_BASE, bob: SIT_BOB, ...over });

/** A floating "Z" (sleeping), made of three bars. */
const ZLetter: React.FC<{ position: V3; s: number; o: number }> = ({ position, s, o }) => (
  <group position={position} scale={s}>
    {[
      [0, 0.25, 0, 0.5],
      [0, -0.25, 0, 0.5],
      [0, 0, -0.785, 0.7],
    ].map(([x, y, r, w], i) => (
      <mesh key={i} position={[x, y, 0]} rotation={[0, 0, r]}>
        <boxGeometry args={[w, 0.1, 0.05]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={o} toneMapped={false} />
      </mesh>
    ))}
  </group>
);

/** HTML label pinned to a 3D point (small rounded tag). */
const Tag3: React.FC<{ at: V3; cam: CameraSpec; c: ShotCtx; text: string; appear: number; accent?: string; size?: number }> = ({ at, cam, c, text, appear, accent = P.amber, size = 25 }) => {
  const p = project(at, cam, c.width, c.height);
  const k = clamp01((c.lt - appear) / 0.15);
  if (k <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: p.x,
        top: p.y,
        transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * k})`,
        opacity: k,
        padding: "6px 14px",
        borderRadius: 10,
        background: "rgba(8,10,24,0.78)",
        border: `2px solid ${accent}`,
        color: "#FFFFFF",
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: "0.04em",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

// ---------------------------------------------------------------- cold open: the hook

const FREEZE = 0.55;
const flameT = (t: number) => Math.min(t, FREEZE);

/** 0 s: the "25" candles flickering… then frozen mid-flicker, a cold ring of light. */
const coldCake: ShotFn = (c) => {
  const [cx, cy, cz] = KITCHEN.cake;
  const top = cy + CAKE.flameY * KITCHEN.cakeScale;
  const cam = move({ position: [0.25, top + 0.05, cz + 2.7], target: [0, top - 0.25, cz] }, { position: [0.18, top + 0.02, cz + 2.25], target: [0, top - 0.24, cz] }, c);
  const ice = k01(c.lt, FREEZE, FREEZE + 0.12);
  const ring = clamp01((c.lt - FREEZE) / 0.45);
  return (
    <Shot mood="night" camera={cam} fog={false} stars={false} light={0.4} shadowSize={6} overlay={<Flash k={Math.max(0, 0.35 - Math.abs(c.lt - FREEZE) * 3) * (c.lt > FREEZE - 0.02 ? 1 : 0)} color="#CFF6FF" />}>
      <Kitchen />
      <Cake position={KITCHEN.cake} scale={KITCHEN.cakeScale} t={flameT(c.t)} ice={ice} />
      <FreezeRing position={[cx, cy + CAKE.top * KITCHEN.cakeScale + 0.02, cz]} k={ring} radius={3} />
      <pointLight position={[0, top + 0.3, cz + 0.4]} color={ice > 0.5 ? "#FFD8A8" : "#FFB45A"} intensity={6} distance={9} decay={2} />
    </Shot>
  );
};

/** "every human on Earth": a cold pulse sweeps out across the city at midnight. */
const coldCity: ShotFn = (c) => {
  const cam = move({ position: [36, 46, 62], target: [0, 0, -4] }, { position: [33, 42, 56], target: [0, 0, -4] }, c);
  const k = clamp01(c.lt / 1.15);
  return (
    <Shot mood="night" camera={cam} fog={[60, 260]} shadowSize={60} light={0.75}>
      <CityGrid seed="pulse" blocks={7} block={14} />
      <PulseWall center={[0, 0, -4]} r={3 + ease(k) * 95} h={10} opacity={0.4 * (1 - k * 0.6)} />
      <Halo position={[0, 6, -4]} size={30} color="#9FEFFF" opacity={0.5 * (1 - k)} />
    </Shot>
  );
};

/** "stops aging at twenty-five": Slavoski stares at the frozen flames; the pulse washes over him. */
const STARE_HERO: V3 = [0, 0, -1.6];
const stareArms = () =>
  memoPose("stare", () => {
    let p = mergePose(REST, { lean: 0.22, headPitch: -0.3, expression: "awe" });
    p = reach(p, "l", [0.95, KITCHEN.tableTop + 0.22, -0.55], { position: STARE_HERO }).pose;
    p = reach(p, "r", [-0.95, KITCHEN.tableTop + 0.22, -0.55], { position: STARE_HERO }).pose;
    return p;
  });
const coldStare: ShotFn = (c) => {
  const cam = move({ position: [0.6, 3.5, 6.4], target: [0, 3.45, -0.6] }, { position: [0.45, 3.45, 5.2], target: [0, 3.5, -0.6] }, c);
  const wash = clamp01(1 - Math.abs(c.lt - 0.35) / 0.3);
  const pose = { ...stareArms(), blink: c.lt > 1.6 && c.lt < 1.72 ? 1 : 0 };
  return (
    <Shot mood="night" camera={cam} fog={false} stars={false} light={0.4} shadowSize={8}>
      <Kitchen />
      <Cake position={KITCHEN.cake} scale={KITCHEN.cakeScale} t={flameT(c.t)} ice={1} />
      <Hero pose={pose} position={STARE_HERO} />
      <pointLight position={[0, 3.2, 1.2]} color="#FFB45A" intensity={7} distance={9} decay={2} />
      <pointLight position={[0, 4.5, 2.5]} color="#9FEFFF" intensity={14 * wash} distance={10} decay={2} />
      <Halo position={[0, 3.6, -1.3]} size={5} color="#9FEFFF" opacity={0.4 * wash} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 the glow-up (sunrise bedroom)

const GPA: V3 = [BED.x - 1.35, 0, BED.sitZ];
const GMA: V3 = [BED.x + 1.35, 0, BED.sitZ];
const GLOW_AT = 0.5;

const grandparents = (lt: number, at = GLOW_AT) => {
  const young = lt >= at;
  const slump = 1 - k01(lt, at, at + 0.3);
  const happy = lt > at + 0.15;
  return {
    gpa: { look: young ? GRANDPA_YOUNG : GRANDPA_OLD, pose: bedSitPose({ expression: happy ? "smile" : slump > 0.5 ? "neutral" : "awe", headYaw: happy ? 0.25 : 0 }, slump) },
    gma: { look: young ? GRANDMA_YOUNG : GRANDMA_OLD, pose: bedSitPose({ expression: happy ? "smile" : slump > 0.5 ? "neutral" : "awe", headYaw: happy ? -0.25 : 0 }, slump) },
  };
};

const c1Glow: ShotFn = (c) => {
  const cam = move({ position: [0.6, 4.7, 8.6], target: [-0.5, 2.8, -3.0] }, { position: [0.4, 4.6, 7.4], target: [-0.5, 2.9, -3.0] }, c);
  const { gpa, gma } = grandparents(c.lt);
  const sp = clamp01((c.lt - 0.15) / 0.9);
  const flash = Math.max(0, 1 - Math.abs(c.lt - GLOW_AT) / 0.12) * 0.75;
  return (
    <Shot mood="dawn" camera={cam} fog={false} light={0.95} shadowSize={10} keyDir={[0.4, 0.8, 0.7]} overlay={<Flash k={flash} color="#FFF6D8" />}>
      <GrannyRoom />
      <Hero pose={gpa.pose} position={GPA} look={gpa.look} />
      <Hero pose={gma.pose} position={GMA} look={gma.look} />
      <Sparkles center={[GPA[0], 1.0, GPA[2]]} k={sp} seed="gpa" />
      <Sparkles center={[GMA[0], 1.0, GMA[2]]} k={sp} seed="gma" color="#FFD8F0" />
      <Halo position={[GPA[0], 3.4, GPA[2] + 0.4]} size={5} color="#FFF2B0" opacity={0.55 * flash} />
      <Halo position={[GMA[0], 3.4, GMA[2] + 0.4]} size={5} color="#FFF2B0" opacity={0.55 * flash} />
      <pointLight position={[BED.x, 6, -4.2]} color="#FFC88A" intensity={10} distance={14} decay={2} />
    </Shot>
  );
};

/** Young again: both throw their arms up in a V, grinning. */
const c1Yes: ShotFn = (c) => {
  const cam = move({ position: [-1.2, 4.5, 9.6], target: [-0.5, 3.3, -3.2] }, { position: [-1.0, 4.45, 8.6], target: [-0.5, 3.35, -3.2] }, c);
  const up = k01(c.lt, 0, 0.25);
  const arms = (s: number): Partial<Pose> => ({
    lShoulder: [0.15 * up, 0.12 + (2.6 - 0.12) * up],
    rShoulder: [0.15 * up, 0.12 + (2.6 - 0.12) * up],
    lElbow: 0.5 - 0.3 * up,
    rElbow: 0.5 - 0.3 * up,
    headPitch: 0.15,
    headYaw: s * 0.2,
    expression: "smile",
  });
  return (
    <Shot mood="dawn" camera={cam} fog={false} light={0.95} shadowSize={10} keyDir={[0.4, 0.8, 0.7]}>
      <GrannyRoom />
      <Hero pose={bedSitPose(arms(1), 0)} position={GPA} look={GRANDPA_YOUNG} />
      <Hero pose={bedSitPose(arms(-1), 0)} position={GMA} look={GRANDMA_YOUNG} />
      <pointLight position={[BED.x, 6, -4.2]} color="#FFC88A" intensity={10} distance={14} decay={2} />
    </Shot>
  );
};

/** "than your parents": reaction close-up by the bedroom door. He stares at the bed, then whips round to us. */
const JAW_HERO: V3 = [6.4, 0, -0.4];
const c1Jaw: ShotFn = (c) => {
  const cam = move({ position: [-1.4, 4.25, 2.7], target: [6.3, 3.45, -0.5] }, { position: [-0.4, 4.2, 2.3], target: [6.3, 3.5, -0.5] }, c);
  const whip = k01(c.lt, 0.75, 0.9);
  const pose = mergePose(REST, {
    expression: "alarm",
    headYaw: -0.55 * (1 - whip),
    headPitch: -0.04,
    lShoulder: [0.35, 0.12 + 0.5 * whip],
    rShoulder: [0.35, 0.12 + 0.5 * whip],
    lElbow: 0.9 + 0.3 * whip,
    rElbow: 0.9 + 0.3 * whip,
  });
  return (
    <Shot mood="dawn" camera={cam} fog={false} light={0.95} shadowSize={10} keyDir={[-0.6, 0.7, 0.4]} shake={whip > 0 && whip < 1 ? 0.03 : 0}>
      <GrannyRoom />
      {/* the bedroom door and a picture on the side wall behind him */}
      <mesh position={[8.8, 2.7, -1.9]} castShadow>
        <BoxG args={[0.08, 5.4, 2.4]} />
        <Flat color="#8A5A3A" />
      </mesh>
      <mesh position={[8.72, 2.6, -1.0]}>
        <IcoG args={[0.12, 0]} />
        <Flat color="#E0B04E" />
      </mesh>
      <mesh position={[8.8, 5.4, 1.6]}>
        <BoxG args={[0.1, 1.5, 1.9]} />
        <Flat color="#6A4228" />
      </mesh>
      <mesh position={[8.74, 5.4, 1.6]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.6, 1.2]} />
        <Flat color="#8FC4E8" />
      </mesh>
      <Hero pose={pose} position={JAW_HERO} yaw={-1.25} />
      <pointLight position={[1.5, 4.5, -2.5]} color="#FFE6B0" intensity={14} distance={14} decay={2} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 day 1 (bright midday pharmacy)

const c2Shop: ShotFn = (c) => {
  const cam = move({ position: [-2.6, 6.2, 10.5], target: [1.2, 3.2, -5] }, { position: [-2.4, 6.0, 9.2], target: [1.2, 3.2, -5] }, c);
  return (
    <Shot mood="day" camera={cam} fog={false} stars={false} light={1.0} shadowSize={14}>
      <Pharmacy />
      <SaleSign position={PHARMACY.sign} yaw={-Math.PI / 2} drop={1} t={c.t} />
    </Shot>
  );
};

const c2Sale: ShotFn = (c) => {
  const z = -1.5;
  const cam = move({ position: [-2.8, 4.1, z + 6.6], target: [PHARMACY.creamFace, 3.5, z - 0.2] }, { position: [-2.6, 4.0, z + 5.6], target: [PHARMACY.creamFace, 3.5, z - 0.2] }, c);
  return (
    <Shot mood="day" camera={cam} fog={false} stars={false} light={1.0} shadowSize={8}>
      <Pharmacy />
      <SaleSign position={PHARMACY.sign} yaw={-Math.PI / 2} drop={clamp01((c.lt - 0.12) / 0.7)} t={c.t} />
    </Shot>
  );
};

/** Slavoski looks at a jar, tosses it over his shoulder into an overflowing bin, shrugs. */
const BIN_HERO: V3 = [0.6, 0, 1.4];
const BIN: V3 = [2.2, 0, -1.2];
const binHold = () =>
  memoPose("binHold", () => reach(mergePose(REST, { headPitch: -0.3, headYaw: 0.25, expression: "worried" }), "l", [BIN_HERO[0] + 0.5, 2.35, BIN_HERO[2] + 1.05], { position: BIN_HERO }).pose);
const SHRUG = mergePose(REST, { lShoulder: [0.35, 0.55], rShoulder: [0.35, 0.55], lElbow: 1.35, rElbow: 1.35, headRoll: 0.18, expression: "neutral" });
const c2Bin: ShotFn = (c) => {
  const cam = move({ position: [1.3, 3.7, 11.8], target: [0.9, 2.9, 0] }, { position: [1.2, 3.6, 10.4], target: [0.9, 2.95, 0] }, c);
  const TOSS = 0.95;
  const fly = clamp01((c.lt - TOSS) / 0.5);
  let pose: Pose;
  if (c.lt < TOSS) pose = binHold();
  else if (c.lt < TOSS + 0.3) pose = mergePose(binHold(), { lShoulder: [-0.7, 0.75], lElbow: 0.25, headYaw: -0.1, expression: "neutral" });
  else pose = SHRUG;
  const hand = handPosition(binHold(), "l", BIN_HERO);
  const start: V3 = [hand[0], hand[1] + 0.05, hand[2] + 0.22];
  const end: V3 = [BIN[0], 1.55, BIN[2]];
  const jarPos: V3 = c.lt < TOSS ? start : [start[0] + (end[0] - start[0]) * fly, start[1] + (end[1] - start[1]) * fly + Math.sin(fly * Math.PI) * 2.2, start[2] + (end[2] - start[2]) * fly];
  return (
    <Shot mood="day" camera={cam} fog={false} stars={false} light={1.0} shadowSize={10}>
      <Pharmacy />
      <SaleSign position={PHARMACY.sign} yaw={-Math.PI / 2} drop={1} t={c.t} />
      <JarBin position={BIN} />
      <Hero pose={pose} position={BIN_HERO} />
      {fly < 1 ? <Jar position={[jarPos[0], jarPos[1] - 0.2, jarPos[2]]} rotation={[fly * 6, 0, fly * 3]} /> : null}
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 year 1 (snowy afternoon)

const SnowSet: React.FC<{ t: number; seed: string }> = ({ t, seed }) => (
  <>
    <SnowGround />
    {[-26, -20, 22, 28, -34, 36].map((x, i) => (
      <SnowPine key={x} position={[x, 0, 6 + (i % 3) * 7]} scale={3.2 + (i % 2) * 0.8} />
    ))}
    <Sky t={t} tint="snow" seed={seed} y={40} />
  </>
);

/** A parent pushing a pram along +Z; pram front reaches z when `z` given. */
const PramWalker: React.FC<{ x: number; z: number; t: number; seed: number; color: string }> = ({ x, z, t, seed, color }) => (
  <group>
    <Pram position={[x, 0, z]} color={color} t={t} seed={`p${seed}`} />
    <Hero pose={pushPose(t * 1.1 + seed * 0.3)} position={[x, 0, z - PRAM_GAP]} look={youngLook(seed)} />
  </group>
);

const PRAMS: { x: number; at: number; color: string; seed: number }[] = [
  { x: -1.4, at: -0.6, color: "#2E5A6A", seed: 11 },
  { x: 1.4, at: 0.25, color: "#C8372D", seed: 23 },
  { x: -1.4, at: 1.3, color: "#5A4A78", seed: 37 },
  { x: 1.4, at: 2.1, color: "#24748F", seed: 41 },
];
const pramZ = (lt: number, at: number) => 0.6 + (lt - at) * 2.1;

const c3Hospital: ShotFn = (c) => {
  const cam = move({ position: [-12, 9.5, 48], target: [5, 9, 0] }, { position: [-11, 9.2, 44], target: [5, 9, 0] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[50, 260]} shadowSize={50}>
      <SnowSet t={c.t} seed="hosp" />
      <Hospital />
      {PRAMS.map((p) => {
        const z = pramZ(c.lt + 1.2, p.at);
        return z > -1 ? <PramWalker key={p.seed} x={p.x} z={z} t={c.t} seed={p.seed} color={p.color} /> : null;
      })}
      <Snow center={[0, 10, 18]} size={[40, 22, 26]} t={c.t} count={600} />
    </Shot>
  );
};

/** "nobody dies of old age": care home residents (all 25 now) doing star jumps in the snow. */
const STARJUMP = (k: number, over: Partial<Pose> = {}): Pose => {
  const a = (1 - Math.cos(k * Math.PI * 2)) / 2;
  return mergePose(REST, {
    lShoulder: [0.05, 0.15 + a * 2.25],
    rShoulder: [0.05, 0.15 + a * 2.25],
    lElbow: 0.1,
    rElbow: 0.1,
    lHip: [0, 0.03 + a * 0.32],
    rHip: [0, 0.03 + a * 0.32],
    bob: Math.sin(k * Math.PI * 2) > 0 ? Math.sin(k * Math.PI * 2) * 0.35 : 0,
    expression: "smile",
    ...over,
  });
};
const RESIDENTS: { p: V3; look: HeroLook; ph: number }[] = [
  { p: [-2.7, 0, 8.6], look: GRANDPA_YOUNG, ph: 0 },
  { p: [0, 0, 6.0], look: GRANDMA_YOUNG, ph: 0.33 },
  { p: [2.7, 0, 8.6], look: { ...GRANDPA_YOUNG, jacket: "#6A8A5A", jacketShade: "#587448", hair: "#1A1410" }, ph: 0.66 },
];
const c3Care: ShotFn = (c) => {
  const cam = move({ position: [1.2, 5.4, 32], target: [0, 5.2, 4] }, { position: [1.0, 5.3, 30], target: [0, 5.2, 4] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[50, 240]} shadowSize={30}>
      <SnowSet t={c.t} seed="care" />
      <CareHome />
      <CanvasSign />
      {RESIDENTS.map((r, i) => (
        <Hero key={i} pose={STARJUMP(c.t * 1.5 + r.ph)} position={r.p} look={r.look} />
      ))}
      <Snow center={[0, 8, 12]} size={[30, 18, 20]} t={c.t} count={450} />
    </Shot>
  );
};
/** The care-home name over the door (a board in front of the roof edge). */
const CanvasSign: React.FC = () => (
  <group position={[0, 10.6, 0.5]}>
    <mesh position={[0, 0, -0.1]}>
      <BoxG args={[9.4, 2.9, 0.16]} />
      <Flat color="#4A3428" />
    </mesh>
    <SignText />
  </group>
);
const SignText: React.FC = () => (
  <CanvasPanel
    position={[0, 0, 0.01]}
    w={9.0}
    h={2.5}
    px={1024}
    draw={(ctx, W, H) => {
      ctx.fillStyle = "#FFE9B0";
      ctx.fillRect(0, 0, W, H);
      fitText(ctx, "SUNNY DAYS", W / 2, H * 0.32, W * 0.9, H * 0.38, "#8A3A3A");
      fitText(ctx, "CARE HOME", W / 2, H * 0.74, W * 0.9, H * 0.3, "#5A3A2A");
    }}
  />
);

/** "But babies keep being born…": prams roll out of the maternity doors, one after another. */
const c3Prams: ShotFn = (c) => {
  const cam = move({ position: [3.6, 3.3, 20], target: [0, 3.4, 2] }, { position: [3.2, 3.2, 18], target: [0, 3.4, 2] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[40, 220]} shadowSize={24}>
      <SnowSet t={c.t} seed="prams" />
      <Hospital />
      {PRAMS.map((p) => {
        const z = pramZ(c.lt, p.at);
        return z > -0.4 ? <PramWalker key={p.seed} x={p.x} z={z} t={c.t} seed={p.seed} color={p.color} /> : null;
      })}
      <Snow center={[0, 6, 5]} size={[18, 12, 12]} t={c.t} count={280} />
    </Shot>
  );
};

/** "and nobody leaves": the cemetery gate is chained shut; the gravedigger sleeps on a bench. */
const DIGGER_SEAT: V3 = [3.4, 0, 2.5];
const DIGGER_LOOK: HeroLook = { ...youngLook(77), jacket: "#3A4A3A", jacketShade: "#2E3C2E" };
const c3Closed: ShotFn = (c) => {
  const cam = move({ position: [2.3, 4.6, 20.5], target: [2.0, 2.7, 0] }, { position: [2.2, 4.5, 18.8], target: [2.0, 2.7, 0] }, c);
  const pose = sitPose({ lean: 0.28, headPitch: -0.45, headRoll: 0.15, blink: 1, lShoulder: [0.55, 0.1], rShoulder: [0.55, 0.1], lElbow: 0.9, rElbow: 0.9 });
  const head = headPosition(pose, [DIGGER_SEAT[0], 0, DIGGER_SEAT[2]]);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 200]} shadowSize={20} light={0.9}>
      <SnowSet t={c.t} seed="cem" />
      <Cemetery />
      <Bench position={[DIGGER_SEAT[0] + 0.2, 0, DIGGER_SEAT[2] - 0.25]} seatY={SEAT_TOP} snow />
      <Hero pose={pose} position={[DIGGER_SEAT[0], 0, DIGGER_SEAT[2]]} look={DIGGER_LOOK} />
      <Spade position={[DIGGER_SEAT[0] - 1.9, 0, DIGGER_SEAT[2] + 0.3]} lean={-0.2} />
      {[0, 1, 2].map((i) => {
        const k = ((c.t * 0.5 + i / 3) % 1 + 1) % 1;
        return <ZLetter key={i} position={[head[0] - 0.2 - k * 0.7, head[1] + 0.9 + k * 1.7, head[2] + 0.3]} s={0.4 + k * 0.5} o={Math.sin(k * Math.PI)} />;
      })}
      <Bird kind="crow" position={[1.9, 3.95, 0]} yaw={-0.4} scale={1.0} headYaw={Math.sin(c.t * 2) * 0.4} />
      <Snow center={[1, 6, 3]} size={[18, 12, 10]} t={c.t} count={260} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 year 20 (hazy summer)

/** Kit-scale crowds filling every road of a CityGrid (blocks 5, block 14, roads at ±7, ±21, ±35). */
const ROADS = [-35, -21, -7, 7, 21, 35];
const GRID_CROWD: CrowdSpot[] = (() => {
  const out: CrowdSpot[] = [];
  ROADS.forEach((r, i) => {
    out.push(...crowdSpots(r - 1.7, r + 1.7, -38, 38, 0.62, `gx${i}`));
    out.push(...crowdSpots(-38, 38, r - 1.7, r + 1.7, 0.62, `gz${i}`).filter((s) => ROADS.every((q) => Math.abs(s.x - q) > 2)));
  });
  return out;
})();

const c4Aerial: ShotFn = (c) => {
  const cam = move({ position: [30, 40, 50], target: [0, 0, -2] }, { position: [27, 36, 44], target: [0, 0, -2] }, c);
  return (
    <Shot mood="day" dust={0.28} camera={cam} fog={[40, 190]} shadowSize={60}>
      <CityGrid seed="packed" blocks={5} block={14} modify={() => ({ power: 0.3 })} />
      <CrowdField spots={GRID_CROWD} t={c.t} scale={0.27} />
      <Sky t={c.t} tint="day" seed="packed" y={40} />
    </Shot>
  );
};

/** Street level: Slavoski squeezed in a solid crowd. */
const SQUEEZE: { p: V3; seed: number; yaw: number }[] = (() => {
  const out: { p: V3; seed: number; yaw: number }[] = [];
  let i = 0;
  for (let x = -6.6; x <= 6.6; x += 2.2)
    for (let z = -6; z <= 4.2; z += 2.0) {
      i++;
      const jx = x + (random(`sqx${i}`) - 0.5) * 0.4;
      const jz = z + (random(`sqz${i}`) - 0.5) * 0.3;
      if (Math.abs(jx) < 1.4 && Math.abs(jz) < 1.2) continue; // Slavoski
      if (Math.abs(jx) < 1.6 && jz > 0) continue; // keep his face clear of the camera
      out.push({ p: [jx, 0, jz], seed: 200 + i, yaw: (random(`sqy${i}`) - 0.5) * 1.4 });
    }
  return out;
})();
const BACK_CROWD = crowdSpots(-30, 30, -60, -7.5, 2.1, "back").concat(crowdSpots(-30, -8, -7, 12, 2.1, "left"), crowdSpots(8, 30, -7, 12, 2.1, "right"));
const c4Squeeze: ShotFn = (c) => {
  const cam = move({ position: [1.8, 7.6, 13.5], target: [0, 3.4, 0] }, { position: [1.6, 7.3, 11.8], target: [0, 3.5, 0] }, c);
  const jost = Math.sin(c.t * 3.1) * 0.06;
  const pose = mergePose(REST, {
    expression: "worried",
    headYaw: Math.sin(c.t * 2.3) * 0.5,
    side: jost,
    lShoulder: [0.55, -0.05],
    rShoulder: [0.55, -0.05],
    lElbow: 1.7,
    rElbow: 1.7,
  });
  return (
    <Shot mood="day" dust={0.25} camera={cam} fog={[25, 150]} shadowSize={20}>
      <BigStreet seed="packed" day cars={false} trees={false} lamps={false} />
      <Sky t={c.t} tint="day" seed="squeeze" />
      <Hero pose={pose} position={[0, 0, 0]} />
      {SQUEEZE.map((s, i) => (
        <Hero key={i} pose={mergePose(REST, { side: Math.sin(c.t * 2.6 + i) * 0.05, headYaw: Math.sin(c.t * 1.7 + i * 2) * 0.4, expression: i % 3 ? "neutral" : "worried" })} position={s.p} yaw={s.yaw} look={youngLook(s.seed)} />
      ))}
      <CrowdField spots={BACK_CROWD} t={c.t} />
    </Shot>
  );
};

const AgentStreet: React.FC = () => (
  <>
    <mesh position={[0, -0.05, 8]} receiveShadow>
      <BoxG args={[80, 0.1, 30]} />
      <Flat color={P.pavement} />
    </mesh>
    <group scale={CITY}>
      <Building position={[-7.3, 0, -1.2]} w={4.4} d={2.4} h={7} color={P.bldgPurple} seed="ag1" power={0.3} />
      <Building position={[7.3, 0, -1.2]} w={4.4} d={2.4} h={9} color={P.bldgTeal} seed="ag2" power={0.3} />
    </group>
    <EstateAgent />
  </>
);

const c4Window: ShotFn = (c) => {
  const [mx, my] = AGENT.main;
  const cam = move({ position: [0.8, my + 0.2, 13.5], target: [mx, my - 0.7, 0] }, { position: [0.5, my + 0.1, 11.5], target: [mx, my - 0.6, 0] }, c);
  return (
    <Shot mood="day" dust={0.2} camera={cam} fog={[30, 160]} shadowSize={14}>
      <AgentStreet />
    </Shot>
  );
};

const c4Price: ShotFn = (c) => {
  const cam = move({ position: [6.2, 6.6, 12.8], target: [1.2, 2.35, 0.6] }, { position: [5.9, 6.5, 11.9], target: [1.2, 2.4, 0.6] }, c);
  const turn = k01(c.lt, 0.55, 0.8);
  const pose = mergePose(REST, {
    expression: turn > 0.5 ? "alarm" : "worried",
    headYaw: -0.85 * (1 - turn) + 0.05,
    headPitch: 0.05,
    lShoulder: [0.3, 0.12 + 0.5 * turn],
    rShoulder: [0.3, 0.12 + 0.5 * turn],
    lElbow: 0.3 + 0.8 * turn,
    rElbow: 0.3 + 0.8 * turn,
  });
  return (
    <Shot mood="day" dust={0.2} camera={cam} fog={[30, 160]} shadowSize={14} shake={turn > 0 && turn < 1 ? 0.04 : 0}>
      <AgentStreet />
      <Hero pose={pose} position={[4.0, 0, 4.6]} yaw={0.4} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 year 80 (overcast, then rain)

const DECK = { top: 0.9, z: -1.4 };
const FAMILY: { p: V3; look: HeroLook; label: string; me?: boolean }[] = [
  { p: [-2.1, DECK.top, DECK.z], look: { ...youngLook(301), hair: "#5A3420" }, label: "GREAT-GREAT-GRANDMA" },
  { p: [0, DECK.top, DECK.z], look: { ...youngLook(302), hair: "#2E1E14" }, label: "GREAT-GRANDPA" },
  { p: [2.1, DECK.top, DECK.z], look: { ...youngLook(303), hair: "#3A2418" }, label: "GRANDMA" },
  { p: [-1.1, 0, 0.6], look: { ...youngLook(304), hair: "#2E1E14" }, label: "DAD" },
  { p: [1.1, 0, 0.6], look: SLAVOSKI, label: "ME?", me: true },
];
const TRIPOD: V3 = [0.5, 0, 12.5];

const Garden: React.FC<{ t: number; blink?: boolean; flash?: number; tripod?: boolean }> = ({ t, blink = false, flash = 0, tripod = true }) => (
  <>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <BoxG args={[160, 0.1, 160]} />
      <Flat color="#5E8F4A" />
    </mesh>
    <mesh position={[0, DECK.top / 2, DECK.z]} castShadow receiveShadow>
      <BoxG args={[7.4, DECK.top, 2.2]} />
      <Flat color="#8A6A4E" />
    </mesh>
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={i} position={[-3.15 + i * 1.05, DECK.top + 0.005, DECK.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.04, 2.2]} />
        <Flat color="#6A4E38" />
      </mesh>
    ))}
    <House position={[0, 0, -20]} scale={1.6} color="#E8D6B4" roof="#8A3A3A" lit={false} />
    {Array.from({ length: 30 }, (_, i) => (
      <mesh key={`f${i}`} position={[-29 + i * 2, 1.1, -12]} castShadow>
        <BoxG args={[0.25, 2.2, 0.12]} />
        <Flat color="#C9B89A" />
      </mesh>
    ))}
    <mesh position={[0, 1.6, -12]}>
      <BoxG args={[60, 0.2, 0.15]} />
      <Flat color="#C9B89A" />
    </mesh>
    <AutumnTree position={[-8.5, 0, -6]} scale={1.8} seed="a1" />
    <AutumnTree position={[8.8, 0, -7]} scale={2.0} seed="a2" />
    <AutumnTree position={[-14, 0, -2]} scale={1.6} seed="a3" />
    <AutumnTree position={[15, 0, 0]} scale={1.7} seed="a4" />
    <Bunting from={[-8.0, 6.4, -5.5]} to={[8.3, 6.6, -6.5]} count={16} sag={1.2} />
    {tripod ? <TripodCamera position={TRIPOD} yaw={Math.PI} blink={blink} flash={flash} /> : null}
    <Sky t={t} tint="overcast" seed="garden" y={35} />
  </>
);

const familyPose = (i: number, t: number, over: Partial<Pose> = {}): Pose =>
  mergePose(REST, { expression: FAMILY[i].me ? "worried" : "smile", headYaw: Math.sin(t * 0.8 + i) * 0.08, blink: (t * 0.7 + i * 0.37) % 1 < 0.04 ? 1 : 0, ...over });

const c5Garden: ShotFn = (c) => {
  const cam = move({ position: [6.5, 5.2, 17], target: [0.2, 3.6, 0] }, { position: [5.8, 5.0, 15], target: [0.2, 3.7, 0] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[40, 200]} shadowSize={24}>
      <Garden t={c.t} blink={c.t % 0.5 < 0.25} />
      {FAMILY.map((f, i) => (
        <Hero key={i} pose={familyPose(i, c.t)} position={f.p} look={f.look} />
      ))}
    </Shot>
  );
};

const PHOTO_CAM = (c: ShotCtx) => move({ position: [0.5, 4.1, 16.5], target: [0, 3.95, -0.4] }, { position: [0.45, 4.1, 15.2], target: [0, 3.95, -0.4] }, c);
const Viewfinder: React.FC = () => {
  const L = 70;
  const box = (style: React.CSSProperties, key: string) => <div key={key} style={{ position: "absolute", width: L, height: L, ...style }} />;
  const b = "5px solid rgba(255,255,255,0.85)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {box({ left: 110, top: 330, borderLeft: b, borderTop: b }, "tl")}
      {box({ right: 110, top: 330, borderRight: b, borderTop: b }, "tr")}
      {box({ left: 110, bottom: 330, borderLeft: b, borderBottom: b }, "bl")}
      {box({ right: 110, bottom: 330, borderRight: b, borderBottom: b }, "br")}
    </AbsoluteFill>
  );
};
const c5Photo: ShotFn = (c) => {
  const cam = PHOTO_CAM(c);
  return (
    <Shot
      mood="overcast"
      camera={cam}
      fog={[40, 200]}
      shadowSize={24}
      overlay={
        <>
          <Viewfinder />
          {FAMILY.map((f, i) => {
            const at: V3 = i < 3 ? [f.p[0], f.p[1] + (i === 1 ? 5.75 : 5.0), f.p[2]] : [f.p[0], f.p[1] + 2.35, f.p[2] + 0.5];
            return <Tag3 key={i} at={at} cam={cam} c={c} text={f.label} appear={0.1 + i * 0.16} accent={f.me ? P.amber : "rgba(255,255,255,0.7)"} size={i < 3 ? 24 : 28} />;
          })}
        </>
      }
    >
      <Garden t={c.t} tripod={false} />
      {FAMILY.map((f, i) => (
        <Hero key={i} pose={familyPose(i, c.t)} position={f.p} look={f.look} />
      ))}
    </Shot>
  );
};

/** Flash! Then Slavoski looks left and right: which one is great-grandpa? */
const c5Confused: ShotFn = (c) => {
  const me = FAMILY[4].p;
  const cam = move({ position: [2.4, 4.6, 11.6], target: [0.6, 3.7, 0] }, { position: [2.3, 4.55, 10.4], target: [0.6, 3.75, 0] }, c);
  const look = Math.sin(Math.max(0, c.lt - 0.3) * 4.2) * 0.75;
  const head = headPosition(familyPose(4, c.t), me);
  const qp = project([head[0], head[1] + 1.25, head[2]], cam, c.width, c.height);
  return (
    <Shot
      mood="overcast"
      camera={cam}
      fog={[40, 200]}
      shadowSize={14}
      overlay={
        <>
          <Flash k={Math.max(0, 1 - c.lt / 0.3)} />
          {c.lt > 0.35
            ? [-1, 1].map((s, i) => (
                <div
                  key={s}
                  style={{
                    position: "absolute",
                    left: qp.x + s * 70,
                    top: qp.y - 20 * i + Math.sin(c.t * 5 + i) * 8,
                    transform: `translate(-50%, -50%) rotate(${s * 12}deg)`,
                    fontFamily: FONT,
                    fontWeight: 700,
                    fontSize: 96 - i * 16,
                    color: P.amber,
                    textShadow: "0 0 0 #000, 0 6px 14px rgba(0,0,0,0.6), 3px 3px 0 #0B0B14, -3px -3px 0 #0B0B14, 3px -3px 0 #0B0B14, -3px 3px 0 #0B0B14",
                  }}
                >
                  ?
                </div>
              ))
            : null}
        </>
      }
    >
      <Garden t={c.t} />
      {FAMILY.map((f, i) => (
        <Hero key={i} pose={f.me ? familyPose(i, c.t, { headYaw: look, expression: "worried" }) : familyPose(i, c.t)} position={f.p} look={f.look} />
      ))}
    </Shot>
  );
};

const RainStreet: React.FC = () => (
  <>
    <mesh position={[0, -0.05, 10]} receiveShadow>
      <BoxG args={[120, 0.1, 40]} />
      <Flat color="#4A5060" />
    </mesh>
    <mesh position={[0, -0.03, 22]} receiveShadow>
      <BoxG args={[120, 0.1, 10]} />
      <Flat color={P.road} />
    </mesh>
    <group scale={CITY}>
      <Building position={[-6.4, 0, -1.4]} w={3.4} d={2.8} h={8} color={P.bldgSlate} seed="po1" power={0.4} />
      <Building position={[6.4, 0, -1.4]} w={3.4} d={2.8} h={10} color={P.bldgNavy} seed="po2" power={0.4} />
    </group>
  </>
);
const c5Pension: ShotFn = (c) => {
  const cam = move({ position: [2.2, 2.6, 22], target: [0, 5.2, 0] }, { position: [2.0, 2.5, 19.5], target: [0, 5.3, 0] }, c);
  const board = clamp01((c.lt - 0.12) / 0.4);
  return (
    <Shot mood="overcast" camera={cam} fog={[25, 160]} shadowSize={24} light={0.85} shake={board > 0.95 && board < 1 ? 0.06 : c.lt > 0.5 && c.lt < 0.62 ? 0.05 : 0}>
      <RainStreet />
      <PensionOffice board={board} />
      <Puddles area={[-9, 9, 4, 14]} count={9} seed="po" />
      <Rain center={[0, 8, 12]} size={[24, 16, 20]} t={c.t} count={700} />
    </Shot>
  );
};

/** "because nobody ever retires": Slavoski at his desk, 80 years in. */
const c5Desk: ShotFn = (c) => {
  const cam = move({ position: [0.7, 4.0, 10.2], target: [0.3, 3.4, -1.2] }, { position: [0.6, 3.95, 8.9], target: [0.3, 3.45, -1.2] }, c);
  const pose = sitPose({
    expression: "worried",
    blink: 0.45 + (c.lt % 1.4 < 0.1 ? 0.55 : 0),
    headPitch: -0.12,
    headRoll: 0.08,
    lean: 0.12,
    lShoulder: [0.95, 0.15],
    rShoulder: [0.95, 0.15],
    lElbow: 0.75,
    rElbow: 0.75,
  });
  return (
    <Shot mood="overcast" camera={cam} fog={false} stars={false} light={0.85} shadowSize={10}>
      <WorkOffice t={c.t} seatTop={SEAT_TOP} />
      <Hero pose={pose} position={WORKDESK.chair} />
      <Rain center={[-5.2, 5, -9]} size={[8, 10, 8]} t={c.t} count={200} />
      <pointLight position={[0, 6, 4]} color="#E8EEF5" intensity={5} distance={16} decay={2} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 year 500 (dawn, the future)

const c6Future: ShotFn = (c) => {
  const cam = move({ position: [62, 58, 92], target: [0, 12, 0] }, { position: [56, 52, 82], target: [0, 12, 0] }, c);
  return (
    <Shot mood="dawn" camera={cam} fog={[90, 420]} shadowSize={90}>
      <FutureCity seed="y500" blocks={6} t={c.t} power={0.5} />
      <Drones count={24} t={c.t} style="bright" radius={50} y={[30, 60]} seed="y500d" />
      <Sky t={c.t} tint="dawn" seed="y500" y={70} radius={300} />
    </Shot>
  );
};

/** Everything padded: foam bollards, helmets, a coned-off banana peel, a holo SAFETY FIRST sign. */
const SAFE_LOOKS = [youngLook(501), youngLook(502), youngLook(503)];
const c6Padded: ShotFn = (c) => {
  const cam = move({ position: [9.8, 5.6, 17], target: [16.2, 3.0, -1.5] }, { position: [10.2, 5.4, 15.2], target: [16.2, 3.0, -1.5] }, c);
  const w1z = -9 + c.lt * 0.7;
  const w2z = 5 - c.lt * 0.6;
  const tip = mergePose(walkPose(c.lt * 0.35, 0.5), { lShoulder: [0.1, 1.45], rShoulder: [0.1, 1.45], lElbow: 0.1, rElbow: 0.1, expression: "worried", headPitch: -0.35, side: Math.sin(c.t * 3) * 0.08 });
  return (
    <Shot mood="dawn" light={1.35} keyDir={[-0.55, 0.6, 0.6]} camera={cam} fog={[40, 260]} shadowSize={26}>
      <FutureStreet seed="padded" t={c.t} day cars={false} trees={false} lamps={false} />
      <Sky t={c.t} tint="dawn" seed="padded" />
      {[-20, -12, -4].map((z) => (
        <PaddedBollard key={z} position={[13.0, KERB, z]} />
      ))}
      <HoloSign position={[17.2, 7.4, -12]} yaw={-0.35} w={6} h={1.7} text="SAFETY FIRST" t={c.t} />
      <HoloSign position={[21, 6.4, -16]} yaw={-0.5} w={4.2} h={1.3} text="SLOW · CAREFUL" t={c.t + 1} color="#7FE8FF" />
      <BananaPeel position={[14.2, KERB, 3.0]} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        return <Cone key={i} position={[14.2 + Math.cos(a) * 1.1, KERB, 3.0 + Math.sin(a) * 1.1]} scale={0.8} />;
      })}
      {[
        { x: 19.2, z: w1z, yaw: 0, look: SAFE_LOOKS[0], helmet: "#F2C230", pose: walkPose(c.lt * 0.6, 0.45) },
        { x: 17.2, z: w2z - 6.5, yaw: Math.PI, look: SAFE_LOOKS[1], helmet: "#7FE8FF", pose: walkPose(c.lt * 0.55 + 0.4, 0.45) },
        { x: 15.9, z: 3.5 - c.lt * 0.25, yaw: Math.PI - 0.3, look: SAFE_LOOKS[2], helmet: "#FF6FB0", pose: tip },
      ].map((w, i) => (
        <group key={i}>
          <Hero pose={w.pose} position={[w.x, KERB, w.z]} yaw={w.yaw} look={{ ...w.look, hairTop: 0 }} />
          <HeroGear pose={w.pose} position={[w.x, KERB, w.z]} yaw={w.yaw} look={{ ...w.look, hairTop: 0 }} helmet={w.helmet} />
        </group>
      ))}
    </Shot>
  );
};

/** Under a helmet the hair cap is left out (it would poke through); the back and sides stay. */
const HELMETED: HeroLook = { ...SLAVOSKI, hairTop: 0 };

/** Slavoski in bubble wrap and a helmet at the kerb, shaking; the red man glows. */
const KERB_HERO: V3 = [13.8, KERB, 0];
const shiver = (t: number, amt = 1): Partial<Pose> => ({
  side: noise1("shs", t * 22) * 0.05 * amt,
  headRoll: noise1("shr", t * 25) * 0.06 * amt,
  lShoulder: [0.3, 0.45 + noise1("shl", t * 24) * 0.08 * amt],
  rShoulder: [0.3, 0.45 + noise1("shr2", t * 24) * 0.08 * amt],
  lElbow: 1.1,
  rElbow: 1.1,
  lKnee: 0.22,
  rKnee: 0.22,
  lHip: [0.18, 0.06],
  rHip: [0.18, 0.06],
});
const c6Kerb: ShotFn = (c) => {
  const cam = move({ position: [4.6, 5.0, 12.0], target: [13.2, 4.0, -0.7] }, { position: [5.5, 4.9, 10.9], target: [13.2, 4.05, -0.7] }, c);
  const base = mergePose(REST, { expression: "alarm", headYaw: -0.15, ...shiver(c.t) });
  const pose = { ...base, bob: groundedBob(base) };
  const jit: V3 = [KERB_HERO[0] + noise1("jx", c.t * 20) * 0.03, KERB_HERO[1], KERB_HERO[2] + noise1("jz", c.t * 20) * 0.03];
  return (
    <Shot mood="dawn" light={1.35} keyDir={[-0.55, 0.6, 0.6]} camera={cam} fog={[40, 260]} shadowSize={20}>
      <FutureStreet seed="crossing" t={c.t} day cars={false} trees={false} lamps={false} />
      <Sky t={c.t} tint="dawn" seed="crossing" />
      <Zebra z0={0} />
      <PedLight position={[12.9, KERB, -1.9]} yaw={-0.9} green={false} />
      <PaddedBollard position={[13.0, KERB, 4.5]} />
      <Hero pose={pose} position={jit} yaw={-Math.PI / 2 + 0.25} look={HELMETED} />
      <HeroGear pose={pose} position={jit} yaw={-Math.PI / 2 + 0.25} look={HELMETED} helmet="#F2C230" bubble />
    </Shot>
  );
};

/** Top-down: the light turns green, he steps out with arms spread like a skydiver; wind streaks rush up. */
const c6Sky: ShotFn = (c) => {
  const x = 12.4 - c.lt * 0.9;
  const alt = 17 - ease(clamp01(c.lt / 2)) * 6;
  const a = c.lt * 0.18;
  const cam: CameraSpec = { position: [x - 1.2, alt, 0.3], target: [x - 1.2, 0, 0], up: [-Math.cos(a), 0, Math.sin(a)], fov: 42 };
  const pose = mergePose(walkPose(c.lt * 0.5 + 0.25, 0.6), {
    lShoulder: [0.25, 1.4 + Math.sin(c.t * 9) * 0.06],
    rShoulder: [0.25, 1.4 + Math.sin(c.t * 9 + 1) * 0.06],
    lElbow: 0.2,
    rElbow: 0.2,
    lean: 0.18,
    headPitch: 0.35,
    expression: "alarm",
  });
  const pos: V3 = [x, x > 12.25 ? KERB : 0, 0];
  return (
    <Shot mood="dawn" light={1.35} keyDir={[-0.55, 0.6, 0.6]} camera={cam} fog={[30, 200]} shadowSize={16} shake={0.05}>
      <FutureStreet seed="crossing" t={c.t} day cars={false} trees={false} lamps={false} />
      <Zebra z0={0} />
      <PedLight position={[12.9, KERB, -1.9]} yaw={-0.9} green />
      <Hero pose={pose} position={pos} yaw={-Math.PI / 2} look={HELMETED} />
      <HeroGear pose={pose} position={pos} yaw={-Math.PI / 2} look={HELMETED} helmet="#F2C230" bubble goggles />
      {Array.from({ length: 40 }, (_, i) => {
        const k = ((c.t * 1.6 + random(`wk${i}`)) % 1 + 1) % 1;
        const r = 2.5 + random(`wr${i}`) * 6;
        const th = random(`wa${i}`) * Math.PI * 2;
        return (
          <mesh key={i} position={[x - 1.2 + Math.cos(th) * r * 0.6, 2 + k * (alt - 4), Math.sin(th) * r]}>
            <boxGeometry args={[0.04, 3.5, 0.04]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.55 * Math.sin(k * Math.PI)} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </Shot>
  );
};

// ---------------------------------------------------------------- 07 your choice (golden hour)

const BTN_L: V3 = [-2.4, 0, 0];
const BTN_R: V3 = [2.4, 0, 0];
const CHOICE_HERO: V3 = [0, 0, 1.4];
const ChoiceSet: React.FC<{ t: number }> = ({ t }) => (
  <>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <BoxG args={[400, 0.1, 400]} />
      <Flat color="#6A8F4A" />
    </mesh>
    <Skyline radius={140} count={30} seed="choice" arc={[Math.PI * 0.7, Math.PI * 1.3]} power={0.6} />
    {[-14, -9, 10, 15, -20, 21].map((x, i) => (
      <LeafyTree key={x} position={[x, 0, -8 - (i % 3) * 5]} scale={2.4 + (i % 2) * 0.6} seed={`ct${i}`} />
    ))}
    <BigButton position={BTN_L} color="#45E08A" label="STOP AT 25" t={t} signY={5.8} />
    <BigButton position={BTN_R} color="#E8543A" label="KEEP AGING" t={t + 0.5} signY={5.8} />
    <Sky t={t} tint="sunset" seed="choice" y={50} />
    <mesh position={[60, 30, -250]}>
      <circleGeometry args={[14, 24]} />
      <Glow color="#FFE2A8" fog={false} />
    </mesh>
    <Halo position={[60, 30, -248]} size={120} color="#FFB27A" opacity={0.5} />
  </>
);

const c7Stop: ShotFn = (c) => {
  const cam = move({ position: [0.4, 4.4, 22], target: [0, 3.9, 0] }, { position: [0.3, 4.3, 19.5], target: [0, 3.9, 0] }, c);
  const k = k01(c.lt, 0.5, 0.9);
  const pose = mergePose(REST, { headYaw: -0.75 * k, twist: -0.15 * k, expression: "awe", rShoulder: [0.2 + 0.7 * k, 0.12 + 0.75 * k], rElbow: 0.3 });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={20}>
      <ChoiceSet t={c.t} />
      <Hero pose={pose} position={CHOICE_HERO} />
    </Shot>
  );
};

const c7Keep: ShotFn = (c) => {
  const cam = move({ position: [1.8, 4.5, 14.5], target: [1.0, 3.8, 0.5] }, { position: [1.7, 4.45, 13.2], target: [1.0, 3.8, 0.5] }, c);
  const k = k01(c.lt, 0.1, 0.45);
  const pose = mergePose(REST, { headYaw: 0.75 * k, twist: 0.15 * k, expression: "worried", lShoulder: [0.2 + 0.7 * k, 0.12 + 0.75 * k], lElbow: 0.3 });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={16}>
      <ChoiceSet t={c.t} />
      <Hero pose={pose} position={CHOICE_HERO} />
    </Shot>
  );
};

const c7Ask: ShotFn = (c) => {
  const cam = move({ position: [0, 4.5, 18], target: [0, 3.9, 0] }, { position: [0, 4.7, 21.5], target: [0, 3.9, 0] }, c);
  const k = k01(c.lt, 0.05, 0.35);
  const pose = mergePose(REST, { expression: "smile", lShoulder: [1.45 * k, 0.12], rShoulder: [0.05, 0.12], lElbow: 0.1, headPitch: 0.05 });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={20}>
      <ChoiceSet t={c.t} />
      <Hero pose={pose} position={CHOICE_HERO} />
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldCake },
    { cue: "every human", fn: coldCity },
    { cue: "stops aging", fn: coldStare },
  ],
  c1: [
    { cue: null, fn: c1Glow },
    { cue: "looking younger", fn: c1Yes },
    { cue: "than your parents", fn: c1Jaw },
  ],
  c2: [
    { cue: null, fn: c2Shop },
    { cue: "anti-aging", fn: c2Sale },
    { cue: "useless", fn: c2Bin },
  ],
  c3: [
    { cue: null, fn: c3Hospital },
    { cue: "nobody dies", fn: c3Care },
    { cue: "But babies", fn: c3Prams },
    { cue: "and nobody leaves", fn: c3Closed },
  ],
  c4: [
    { cue: null, fn: c4Aerial },
    { cue: "the planet", fn: c4Squeeze },
    { cue: "A one-bed", fn: c4Window },
    { cue: "four million", fn: c4Price },
  ],
  c5: [
    { cue: null, fn: c5Garden },
    { cue: "five generations", fn: c5Photo },
    { cue: "all twenty-five", fn: c5Confused },
    { cue: "Pensions", fn: c5Pension },
    { cue: "because", fn: c5Desk },
  ],
  c6: [
    { cue: null, fn: c6Future },
    { cue: "the only way", fn: c6Padded },
    { cue: "So crossing", fn: c6Kerb },
    { cue: "feels like", fn: c6Sky },
  ],
  c7: [
    { cue: null, fn: c7Stop },
    { cue: "or keep", fn: c7Keep },
    { cue: "Tell me", fn: c7Ask },
  ],
};

/** Thumbnail key shot: Slavoski in bubble wrap and a helmet at the crossing. */
export const thumbShot: ShotFn = (c) => c6Kerb({ ...c, lt: 0.6, t: 38.7, dur: 1.2 });
