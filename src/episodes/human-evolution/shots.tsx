/**
 * Shots for "What Will Humans Look Like in a Million Years?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * Hook: Slavoski's reflection in his bedroom mirror evolving while he doesn't (not Earth from space).
 * Arc: morning bedroom → sunny street → desert noon → snowy heights → Mars day → Mars night → space →
 * far-future museum → sunset cliff over a city of the future.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Ground, StreetSet } from "../../slavoski/city";
import { BoxG, CylG, IcoG } from "../../slavoski/detail";
import { crowdLook, SLAVOSKI, type HeroLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Bush, Clouds, GrassTufts, Snow } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { CardLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import { groundedBob, handPosition, headPosition, Hero, lerpShape, mergePose, reach, REST, walkPose, type BodyShape, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel, fitText } from "../../slavoski/screens";
import { FacetedEarth, OrbitPath } from "../../slavoski/space";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { PalmTree } from "../gta-24h/props";
import { FutureCity, FutureSkyline } from "../no-work-2036/future";
import { HillRing } from "../no-work-2036/props";
import { Cabin, Helmet, Mountain, SnowGround, SnowPine, SPACESUIT } from "../satellites-dark/props";
import { CITY, Phone3D, PHONE } from "../ww3-countdown/props";
import {
  altLook,
  BEING,
  BrainHolo,
  Breath,
  CASE,
  Cliff,
  Desert,
  DIORAMA,
  Dna,
  Dome,
  drawHeightChart,
  drawPlaque,
  drawPortrait,
  EARLY,
  FacetedPlanet,
  FlagLine,
  futureLook,
  FutureMuseum,
  GlassCase,
  heatLook,
  MarsColony,
  MarsGround,
  marsLook,
  MirrorRoom,
  OldMuseum,
  shapedBob,
  shapedPart,
  SHAPES,
  SpeedDial,
  Sweat,
  TinyPlanet,
  TreeOfLife,
  UNIT_M,
  VisitingRoom,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const startFrame = (c: ShotCtx) => Math.round((c.t - c.lt) * 30);

/** Kit street ×3.5 so it matches Slavoski (road |x| < 12.25, pavements to 21.35). `day` dims practicals. */
const BigStreet: React.FC<React.ComponentProps<typeof StreetSet> & { day?: boolean }> = ({ day = false, ...props }) => (
  <group scale={CITY}>
    <StreetSet {...props} lampsOn={day ? false : props.lampsOn} modify={day ? (sp, i) => ({ power: 0.35, ...(props.modify?.(sp, i) ?? {}) }) : props.modify} />
  </group>
);

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

const CLOUD = { day: "#F4F6FA", sunset: "#F7C0A0", snow: "#DCE3EC", heat: "#FFF8EC", mars: "#E8C4A0" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string; speed?: number }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky", speed = 1 }) => (
  <Clouds t={t * speed} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** A low sun: a disc plus a big soft halo. */
const Sun: React.FC<{ position: V3; size?: number; color?: string; halo?: string }> = ({ position, size = 6, color = "#FFF4E0", halo = "#FFD8A8" }) => (
  <group>
    <mesh position={position}>
      <circleGeometry args={[size, 14]} />
      <Glow color={color} fog={false} />
    </mesh>
    <Halo position={[position[0], position[1], position[2] + 1]} size={size * 9} color={halo} opacity={0.55} />
  </group>
);

/** Shimmering white-hot band over the desert horizon. */
const HeatHaze: React.FC<{ t: number; y?: number }> = ({ t, y = 0.47 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div
      style={{
        position: "absolute",
        left: -40,
        right: -40,
        top: `${(y - 0.06) * 100}%`,
        height: "12%",
        background: "linear-gradient(180deg, rgba(255,246,226,0) 0%, rgba(255,246,226,0.45) 50%, rgba(255,246,226,0) 100%)",
        transform: `translateX(${Math.sin(t * 7) * 6}px) skewX(${Math.sin(t * 5.3) * 2}deg)`,
      }}
    />
  </AbsoluteFill>
);

/** Slavoski standing, holding a phone in his right hand in front of his chest (screen toward him). */
const phoneStance = (hero: V3, over: Partial<Pose> = {}) => {
  const base = mergePose(REST, { headPitch: -0.35, ...over });
  const pose = reach(base, "r", [hero[0] - 0.3, hero[1] + 1.9, hero[2] + 1.05], { position: hero }).pose;
  const fist = handPosition(pose, "r", hero);
  const phone: V3 = [fist[0] + 0.02, fist[1] + 0.22 + PHONE.h / 2 - 0.14, fist[2] + 0.05];
  return { pose, phone };
};

const ID: BodyShape = {};

// ---------------------------------------------------------------- cold open: the mirror

/** Slavoski in front of the mirror (his back to us); his reflection faces the camera. */
const M_HERO: V3 = [-1.3, 0, 2.4];
/** "Longer limbs": the reflection stretched tall and lanky. */
const LONG: BodyShape = { legs: 1.8, arms: 2.1, torso: [0.78, 1.25, 0.76], limbs: 0.6, head: [1.12, 1.22, 1.12], eyes: 1.25, neck: 0.2 };

const MirrorShot: React.FC<{
  c: ShotCtx;
  cam: CameraSpec;
  pose: Pose;
  rPose: Pose;
  rShape?: BodyShape;
  rLook?: HeroLook;
  rGlow?: number;
  glow?: number;
  shake?: number;
}> = ({ c, cam, pose, rPose, rShape, rLook, rGlow = 0, glow = 0, shake = 0 }) => {
  const rb = rShape ? shapedBob(rPose, rShape) : 0;
  return (
    <Shot mood="day" camera={cam} fog={false} stars={false} shadowSize={14} light={0.95} keyDir={[0.9, 0.75, 0.35]} shake={shake}>
      <MirrorRoom
        t={c.t}
        glow={glow}
        reflection={
          <>
            <Hero pose={{ ...rPose, bob: Math.max(rPose.bob, rb) }} position={M_HERO} yaw={Math.PI} shape={rShape} look={rLook} glow={rGlow} glowColor="#7FE0FF" />
            {rGlow > 0 ? <Halo position={[M_HERO[0], 4.5, M_HERO[2]]} size={9} color="#9FEFFF" opacity={0.35 * rGlow} /> : null}
          </>
        }
      >
        <Hero pose={pose} position={M_HERO} yaw={Math.PI} />
      </MirrorRoom>
    </Shot>
  );
};

/** 0 s: an ordinary morning in front of the mirror… then the reflection's head starts to swell. */
const coldMirror: ShotFn = (c) => {
  const cam = move({ position: [2.9, 4.3, 9.6], target: [-0.9, 3.8, -2.4] }, { position: [2.6, 4.2, 8.6], target: [-0.95, 3.85, -2.4] }, c);
  const k = k01(c.lt, 0.85, 1.6) * 0.3;
  const pose = mergePose(REST, { headYaw: 0.05 + Math.sin(c.t * 2) * 0.04 });
  return <MirrorShot c={c} cam={cam} pose={pose} rPose={mergePose(pose, { expression: k > 0.05 ? "awe" : "neutral" })} rShape={lerpShape(ID, SHAPES.brain, k)} />;
};

/** The road into the future at sunset: Slavoski (his back to us) looks down a glowing path lined with ever stranger descendants. */
const ROAD: { shape: BodyShape; look: HeroLook; glow?: number; at: V3 }[] = [
  { shape: SHAPES.heat, look: heatLook(8), at: [1.7, 0, -4] },
  { shape: SHAPES.mars, look: marsLook(5), at: [-2.0, 0, -11] },
  { shape: SHAPES.brain, look: futureLook(3), at: [2.7, 0, -18] },
  { shape: SHAPES.being, look: BEING, glow: 0.8, at: [0.2, 0.5, -30] },
];
const coldMarch: ShotFn = (c) => {
  const cam = move({ position: [0.3, 3.9, 13], target: [0.2, 4.6, -20] }, { position: [0.3, 3.85, 11.6], target: [0.2, 4.7, -20] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 520]} shadowSize={40} light={0.9} keyDir={[0.2, 0.3, -0.9]}>
      <Ground color="#7A6A4A" />
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 0.01, -60]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 140]} />
          <Glow color={P.amber} opacity={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.005, -60]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.2, 140]} />
        <Flat color="#5E4E3A" />
      </mesh>
      <HillRing color="#4A3E44" radius={260} />
      <Sky t={c.t} tint="sunset" seed="march" y={55} radius={300} />
      <Sun position={[0, 18, -460]} size={13} />
      <GrassTufts area={[-14, 14, -40, 10]} count={320} growth={1} height={0.9} seed="mg" />
      {ROAD.map((m, i) => {
        const float = m.glow ? Math.sin(c.t * 2.2) * 0.12 : 0;
        const pose = m.glow
          ? mergePose(REST, { lShoulder: [0.1, 0.5], rShoulder: [0.1, 0.5], expression: "smile" })
          : mergePose(walkPose(c.lt * 0.9 + i * 0.27, 0.55), { expression: "smile" });
        const p: V3 = [m.at[0], m.at[1] + float, m.at[2] + (m.glow ? 0 : c.lt * 0.9)];
        return (
          <React.Fragment key={i}>
            <Hero pose={m.glow ? pose : { ...pose, bob: Math.max(pose.bob, shapedBob(pose, m.shape)) }} position={p} yaw={m.at[0] > 0 ? -0.15 : 0.15} shape={m.shape} look={m.look} glow={m.glow} glowColor="#7FE0FF" />
            {m.glow ? <Halo position={[p[0], p[1] + 4.6, p[2]]} size={13} color="#9FEFFF" opacity={0.5} /> : null}
          </React.Fragment>
        );
      })}
      <Hero pose={mergePose(REST, { headPitch: 0.08, headYaw: 0.25 })} position={[-1.55, 0, 3.6]} yaw={Math.PI} />
    </Shot>
  );
};

/** "Enormous brains": the reflection's head balloons into a dome; the real Slavoski leans back. */
const coldBrains: ShotFn = (c) => {
  const cam = move({ position: [2.5, 4.6, 7.8], target: [-1.1, 4.3, -2.4] }, { position: [2.3, 4.7, 7.1], target: [-1.1, 4.45, -2.4] }, c);
  const k = 0.3 + k01(c.lt, 0, 0.75) * 0.7;
  const pose = mergePose(REST, { expression: "alarm", lean: -0.08, headPitch: 0.06 });
  return <MirrorShot c={c} cam={cam} pose={pose} rPose={mergePose(REST, { expression: "smile", headPitch: 0.05, lean: -0.08 })} rShape={lerpShape(ID, SHAPES.brain, k)} />;
};

/** "Longer limbs": the reflection stretches tall and lanky and waves a very long arm. */
const coldLimbs: ShotFn = (c) => {
  const cam = move({ position: [3.7, 4.3, 11.8], target: [-0.9, 4.3, -2.4] }, { position: [3.5, 4.35, 11.0], target: [-0.9, 4.4, -2.4] }, c);
  const k = k01(c.lt, 0, 0.6);
  const wave = Math.sin(c.lt * 9) * 0.35;
  const pose = mergePose(REST, { expression: "alarm", lean: -0.1, lShoulder: [0.3, 0.7], rShoulder: [0.3, 0.7], lElbow: 0.9, rElbow: 0.9 });
  const rPose = mergePose(REST, { expression: "smile", lShoulder: [0.2, 2.55 + wave], lElbow: 0.2, rShoulder: [0.05, 0.2], headRoll: 0.08 });
  return <MirrorShot c={c} cam={cam} pose={pose} rPose={rPose} rShape={lerpShape(SHAPES.brain, LONG, k)} />;
};

/** "Or look nothing like humans at all": the reflection becomes a luminous being and the mirror glows. */
const coldNothing: ShotFn = (c) => {
  const cam = move({ position: [3.1, 4.4, 9.8], target: [-1.0, 4.5, -2.4] }, { position: [2.9, 4.4, 9.1], target: [-1.0, 4.6, -2.4] }, c);
  const k = k01(c.lt, 0, 0.5);
  const pose = mergePose(REST, { expression: "alarm", lean: -0.14, lShoulder: [1.2, 0.5], rShoulder: [1.2, 0.5], lElbow: 1.5, rElbow: 1.5 });
  const rPose = mergePose(REST, { lShoulder: [0.1, 0.5], rShoulder: [0.1, 0.5], expression: "neutral", bob: 0.3 + Math.sin(c.t * 2.4) * 0.1 });
  return <MirrorShot c={c} cam={cam} pose={pose} rPose={rPose} rShape={lerpShape(LONG, SHAPES.being, k)} rLook={k > 0.4 ? BEING : SLAVOSKI} rGlow={k * 0.8} glow={k} shake={c.lt < 0.25 ? 0.03 : 0} />;
};

/** His face, seen from behind the glass: wide eyes, lit cyan by the mirror. */
const coldFace: ShotFn = (c) => {
  const cam = move({ position: [-1.25, 3.8, -4.6], target: [-1.3, 3.55, 2.4] }, { position: [-1.25, 3.78, -4.0], target: [-1.3, 3.55, 2.4] }, c);
  const pose = mergePose(REST, { expression: "alarm", lean: -0.06, headPitch: 0.04 + Math.sin(c.t * 18) * 0.01, blink: c.lt > 1.05 && c.lt < 1.12 ? 1 : 0 });
  return (
    <Shot mood="day" camera={cam} fog={false} stars={false} shadowSize={12} light={0.8} keyDir={[0.9, 0.75, 0.35]}>
      <MirrorRoom t={c.t} glow={1}>
        <Hero pose={pose} position={M_HERO} yaw={Math.PI} />
      </MirrorRoom>
      <pointLight position={[0.6, 4.4, 0.8]} color="#7FE0FF" intensity={3} distance={4} decay={2} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 still evolving (sunny morning)

const c1Street: ShotFn = (c) => {
  const hero: V3 = [16.4, 0, 6 + c.lt * 1.5];
  const cam = move({ position: [13.4, 4.6, 27], target: [16.4, 3.5, 7] }, { position: [13.6, 4.5, 26], target: [16.4, 3.6, 9] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 300]} shadowSize={24} keyDir={[0.85, 0.5, 0.45]}>
      <BigStreet seed="morning" day />
      <Sky t={c.t} tint="day" seed="morning" />
      <Hero pose={mergePose(walkPose(c.lt * 1.25, 0.9), { expression: "smile" })} position={hero} />
      {[0, 1, 2].map((i) => (
        <Hero key={i} pose={walkPose(c.lt * 1.3 + i * 0.4, 0.8)} position={[[-16, 18.5, -15.6][i], 0, [-12, -14, -30][i] + c.lt * 1.4]} look={crowdLook(11 + i)} />
      ))}
    </Shot>
  );
};

const c1Dna: ShotFn = (c) => {
  const cam = move({ position: [0.6, 4.6, 15], target: [0, 4.5, 0] }, { position: [0.3, 4.6, 13.4], target: [0, 4.6, 0] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadows={false} light={0.9} keyDir={[0.6, 0.6, 0.6]} overlay={<CardLine text="STILL EVOLVING" sub="ADULT MILK TOLERANCE SPREAD IN ~7,500 YEARS" y={430} appearFrame={startFrame(c) + 6} />}>
      <Dna position={[0, -0.2, 0]} rotation={[0, 0, 0.32]} spin={c.t * 1.1} height={9.5} />
      <Halo position={[0, 4.5, -3]} size={16} color="#4F9BFF" opacity={0.25} />
    </Shot>
  );
};

/** Evolution speeding up: the dial swings to ×1,000, clouds race, the sun sweeps, people blur past. */
const ACCEL_AT = 12.6;
export const accelK = (t: number) => ease(clamp01((t - ACCEL_AT) / 1.1));
const c1Accel: ShotFn = (c) => {
  const k = accelK(c.t);
  const fast = 1 + k * 60;
  const hero: V3 = [16.4, 0, 6];
  const cam = move({ position: [12.6, 4.3, 19.5], target: [16.4, 3.9, 5] }, { position: [12.9, 4.2, 17.8], target: [16.4, 4.0, 5] }, c);
  const sun = k * c.lt * 2.2;
  return (
    <Shot mood="day" camera={cam} fog={[60, 300]} shadowSize={20} keyDir={[Math.cos(sun) * 0.9, 0.7, Math.sin(sun) * 0.9]} shake={k * 0.03} overlay={<SpeedDial k={k} />}>
      <BigStreet seed="morning" day />
      <Sky t={c.t * fast} tint="day" seed="morning2" />
      <Hero pose={mergePose(REST, { expression: k > 0.3 ? "alarm" : "awe", headPitch: 0.25, headYaw: Math.sin(c.t * 3) * 0.3 })} position={hero} yaw={-0.25} />
      {[0, 1, 2, 3].map((i) => {
        const z = ((-30 + i * 11 + c.lt * (1.4 + k * 30)) % 50) - 10;
        return <Hero key={i} pose={walkPose(c.lt * (1.3 + k * 8) + i * 0.3, 0.8)} position={[[19.5, 13.5, 19.8, 13.2][i], 0, z]} look={crowdLook(21 + i)} />;
      })}
    </Shot>
  );
};

/** Generations flip past like a flipbook: each one a little different, with a running generation count. */
const GenCard: React.FC<{ n: number }> = ({ n }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 430, textAlign: "center", fontFamily: "Slavoski Sans, DejaVu Sans, sans-serif" }}>
    <div style={{ display: "inline-block", padding: "16px 30px", borderRadius: 18, background: "rgba(8,10,24,0.66)", border: `2px solid ${P.amber}` }}>
      <div style={{ fontSize: 20, letterSpacing: "0.18em", color: "rgba(255,255,255,0.7)" }}>GENERATION</div>
      <div style={{ marginTop: 6, fontSize: 64, fontWeight: 700, color: P.amber, fontVariantNumeric: "tabular-nums" }}>{n.toLocaleString("en-US")}</div>
    </div>
  </div>
);
const c1Gens: ShotFn = (c) => {
  const step = 0.14;
  const i = Math.floor(c.lt / step);
  const flash = 1 - (c.lt - i * step) / step;
  const k = clamp01(i / 11);
  const shape = lerpShape(ID, SHAPES.brain, k * 0.6);
  const look = i === 0 ? SLAVOSKI : crowdLook(31 + i);
  const pose = mergePose(REST, { expression: i % 3 ? "smile" : "neutral", headYaw: Math.sin(i * 1.7) * 0.2 });
  const cam = move({ position: [0.3, 4.6, 13], target: [0, 4.4, 0] }, { position: [0.3, 4.7, 11.8], target: [0, 4.5, 0] }, c);
  const gen = Math.round(1 + (i * i * 40 + i * 60));
  return (
    <Shot mood="day" camera={cam} fog={[50, 260]} shadowSize={14} keyDir={[0.6, 0.8, 0.5]} overlay={<GenCard n={gen} />}>
      <Ground color={P.grass} />
      <HillRing color="#4F7A5A" radius={200} />
      <Sky t={c.t * 40} tint="day" seed="gens" />
      {[-14, -8, 9, 15].map((x, j) => (
        <Bush key={x} position={[x, 0, -16 - j * 5]} size={3 + j} seed={`gb${j}`} />
      ))}
      <Hero pose={{ ...pose, bob: shapedBob(pose, shape) }} shape={i ? shape : undefined} look={look} />
      {i > 0 ? <Halo position={[0, 3.5, 0.6]} size={9} color="#FFFFFF" opacity={0.55 * flash} /> : null}
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 built for extremes

const c2Desert: ShotFn = (c) => {
  const cam = move({ position: [34, 15, 44], target: [0, 7, -40] }, { position: [31, 14, 40], target: [0, 7, -40] }, c);
  return (
    <Shot mood="heat" camera={cam} fog={[80, 520]} shadowSize={70} overlay={<HeatHaze t={c.t} y={0.5} />}>
      <Desert />
      <Sun position={[-70, 120, -260]} size={10} color="#FFFFFF" halo="#FFF0C8" />
      {[[-24, -20], [16, -28], [-8, -24], [34, -40], [-36, -46]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} scale={2}>
          <PalmTree position={[0, 0, 0]} height={6 + (i % 2)} seed={`dp${i}`} sway={Math.sin(c.t + i) * 0.5} />
        </group>
      ))}
      {[0, 1, 2].map((i) => (
        <Hero key={i} pose={walkPose(c.lt * 1.1 + i * 0.3, 0.8)} position={[-6 + i * 3.2, 0, -16 + i * 2 + c.lt * 1.2]} yaw={0.2} shape={SHAPES.heat} look={heatLook(50 + i)} />
      ))}
    </Shot>
  );
};

const c2Walker: ShotFn = (c) => {
  const p: V3 = [0, 0, 4 + c.lt * 1.3];
  const cam = move({ position: [2.6, 3.0, 20], target: [0, 5.4, 2] }, { position: [2.2, 3.1, 18.8], target: [0, 5.6, 3] }, c);
  const pose = mergePose(walkPose(c.lt * 1.0, 0.8), { expression: "smile", headYaw: 0.1 });
  return (
    <Shot mood="heat" camera={cam} fog={[60, 480]} shadowSize={22} overlay={<HeatHaze t={c.t} y={0.56} />}>
      <Desert />
      <Sun position={[-40, 90, -190]} size={8} color="#FFFFFF" halo="#FFF0C8" />
      <Hero pose={{ ...pose, bob: Math.max(pose.bob, shapedBob(pose, SHAPES.heat)) }} position={p} shape={SHAPES.heat} look={heatLook(52)} />
      <Hero pose={walkPose(c.lt * 1.0 + 0.4, 0.8)} position={[-5, 0, -8 + c.lt * 1.3]} yaw={0.1} shape={SHAPES.heat} look={heatLook(57)} />
      <group position={[8, 0, -6]} scale={2}>
        <PalmTree position={[0, 0, 0]} height={6} seed="wp" sway={Math.sin(c.t) * 0.5} />
      </group>
    </Shot>
  );
};

const c2Cool: ShotFn = (c) => {
  const cam = move({ position: [0.4, 4.3, 16], target: [0.2, 4.0, 0] }, { position: [0.3, 4.3, 14.8], target: [0.2, 4.0, 0] }, c);
  const fan = Math.sin(c.t * 14) * 0.35;
  const sPose = mergePose(REST, { expression: "worried", rShoulder: [2.1, 0.5 + fan], rElbow: 1.7, headPitch: 0.1, lean: 0.06 });
  const sPos: V3 = [1.9, 0, 0.6];
  const hPose = mergePose(REST, { expression: "smile", headYaw: 0.35, lShoulder: [0.05, 0.25], rShoulder: [0.05, 0.25] });
  return (
    <Shot mood="heat" camera={cam} fog={[60, 480]} shadowSize={16} overlay={<CardLine text="LONG LIMBS SHED HEAT" sub="MORE SKIN, LESS BULK = FASTER COOLING" y={430} appearFrame={startFrame(c) + 6} />}>
      <Desert />
      <Sun position={[-40, 90, -190]} size={8} color="#FFFFFF" halo="#FFF0C8" />
      <Hero pose={hPose} position={[-1.4, 0, 0]} yaw={0.3} shape={SHAPES.heat} look={heatLook(52)} />
      <Hero pose={sPose} position={sPos} yaw={-0.35} />
      <Sweat head={headPosition(sPose, sPos, -0.35)} t={c.t} />
    </Shot>
  );
};

/** High altitude: a snowy mountain village. */
const Heights: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <SnowGround />
    <Mountain position={[-60, 0, -220]} h={150} r={90} seed="h1" />
    <Mountain position={[70, 0, -260]} h={170} r={100} seed="h2" />
    <Mountain position={[0, 0, -320]} h={200} r={120} seed="h3" />
    <Cabin position={[-14, 0, -18]} yaw={0.4} dish={false} color="#8A4A3A" />
    <Cabin position={[12, 0, -26]} yaw={-0.3} dish={false} />
    <Cabin position={[-30, 0, -40]} yaw={0.6} dish={false} color="#5A4A78" />
    <Cabin position={[28, 0, -46]} yaw={-0.5} dish={false} color="#2E5A6A" />
    {[[-24, -8], [22, -12], [-6, -40], [36, -20], [-40, -22], [6, -54]].map(([x, z], i) => (
      <SnowPine key={i} position={[x, 0, z]} scale={2.4 + (i % 3) * 0.5} />
    ))}
    <FlagLine a={[-9, 9.6, -15]} b={[8, 9.2, -24]} t={t} />
  </group>
);

const c2Village: ShotFn = (c) => {
  const cam = move({ position: [18, 9, 44], target: [0, 10, -30] }, { position: [16.5, 8.6, 40], target: [0, 10.5, -30] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[60, 420]} shadowSize={60} light={0.95}>
      <Heights t={c.t} />
      <Snow center={[4, 9, -6]} size={[40, 18, 30]} t={c.t} count={360} />
      {[0, 1].map((i) => (
        <Hero key={i} pose={walkPose(c.lt * 1.1 + i * 0.5, 0.75)} position={[-3 + i * 4, 0, 4 + c.lt * 1.1]} yaw={0.25} shape={SHAPES.altitude} look={altLook(60 + i)} />
      ))}
    </Shot>
  );
};

/** A barrel-chested local strides on with a heavy pack; Slavoski trails behind, gasping. */
const c2Climb: ShotFn = (c) => {
  const cam = move({ position: [0.4, 4.5, 18], target: [0, 3.9, -2] }, { position: [0.3, 4.4, 16.8], target: [0, 3.9, -1.5] }, c);
  const lp: V3 = [-1.7 - c.lt * 0.2, 0, 2 + c.lt * 1.2];
  const lPose = mergePose(walkPose(c.lt * 1.1, 0.85), { expression: "smile", lean: 0.12 });
  const sp: V3 = [1.9 - c.lt * 0.1, 0, -5 + c.lt * 0.55];
  const sBase = mergePose(walkPose(c.lt * 0.6, 0.45), { expression: "worried", lean: 0.4, headPitch: 0.2 });
  const sPose = { ...sBase, bob: groundedBob(sBase) };
  const head = headPosition(sPose, sp, -0.15);
  return (
    <Shot mood="snow" camera={cam} fog={[40, 380]} shadowSize={24} light={0.95}>
      <Heights t={c.t} />
      <Snow center={[0, 8, -14]} size={[30, 16, 20]} t={c.t} count={300} />
      <Hero pose={{ ...lPose, bob: Math.max(lPose.bob, shapedBob(lPose, SHAPES.altitude)) }} position={lp} yaw={0.2} shape={SHAPES.altitude} look={altLook(61)} />
      {/* backpack */}
      <group position={lp} rotation={[0, 0.2, 0]}>
        <mesh position={[0, 3.0, -1.35]} castShadow>
          <BoxG args={[1.3, 1.9, 0.9]} />
          <Flat color="#C8A040" />
        </mesh>
        <mesh position={[0, 4.1, -1.35]} rotation={[0, 0, Math.PI / 2]}>
          <CylG args={[0.3, 0.3, 1.5, 8]} />
          <Flat color="#4A6A8A" />
        </mesh>
      </group>
      <Hero pose={sPose} position={sp} yaw={-0.15} />
      <Breath mouth={[head[0] - 0.1, head[1] - 0.3, head[2] + 0.6]} dir={[-0.15, 0, 1]} t={c.t} rate={2.4} />
    </Shot>
  );
};

const c2Gasp: ShotFn = (c) => {
  const sp: V3 = [2.0, 0, -2.4];
  const sBase = mergePose(REST, { expression: "alarm", lean: 0.25, headPitch: 0.15, lShoulder: [0.6, 0.3], rShoulder: [0.6, 0.3], lElbow: 0.8, rElbow: 0.8 });
  const sPose = { ...sBase, bob: groundedBob(sBase) };
  const head = headPosition(sPose, sp, -0.3);
  const cam = move({ position: [4.2, 4.3, 7.8], target: [2.0, 3.5, -2.4] }, { position: [4.0, 4.25, 7.0], target: [2.0, 3.5, -2.4] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 380]} shadowSize={12} light={0.95} overlay={<CardLine text="≈ HALF THE OXYGEN" sub="IN EVERY BREATH AT 5,000 METRES" y={430} appearFrame={startFrame(c) + 4} />}>
      <Heights t={c.t} />
      <Snow center={[0, 6, -12]} size={[24, 12, 12]} t={c.t} count={200} />
      <Hero pose={sPose} position={sp} yaw={-0.3} />
      <Breath mouth={[head[0] - 0.15, head[1] - 0.32, head[2] + 0.6]} dir={[-0.25, 0, 0.95]} t={c.t} rate={2.8} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 martians

const MarsSun: React.FC = () => <Sun position={[-90, 70, -300]} size={4.5} color="#FFF8F0" halo="#F8E0C8" />;

const c3Colony: ShotFn = (c) => {
  const cam = move({ position: [44, 17, 66], target: [0, 8, -30] }, { position: [39, 15.5, 59], target: [0, 8.5, -30] }, c);
  return (
    <Shot mood="mars" camera={cam} fog={[90, 520]} shadowSize={80}>
      <MarsGround />
      <MarsColony t={c.t} />
      <MarsSun />
      <Sky t={c.t} tint="mars" seed="mars" y={70} radius={300} count={8} />
    </Shot>
  );
};

/** Low gravity: Slavoski in his suit makes one huge, slow leap. */
const c3Jump: ShotFn = (c) => {
  const T = 1.5;
  const k = clamp01((c.lt - 0.1) / T);
  const y = Math.sin(k * Math.PI) * 5.5;
  const pos: V3 = [-2 + k * 5, y, 0];
  const air = k > 0 && k < 1;
  const pose = air
    ? mergePose(REST, { expression: "awe", lShoulder: [0.3, 2.2], rShoulder: [0.3, 2.2], lElbow: 0.3, rElbow: 0.3, lHip: [0.6, 0.12], rHip: [-0.2, 0.12], lKnee: 1.0, rKnee: 0.5 })
    : mergePose(REST, { expression: "smile", lHip: [0.35, 0.05], rHip: [0.35, 0.05], lKnee: 0.7, rKnee: 0.7, lean: 0.2 });
  const p = air ? pose : { ...pose, bob: groundedBob(pose) };
  const cam = move({ position: [6, 4.6, 19], target: [0.5, 5.2, 0] }, { position: [6.4, 5.2, 18], target: [1, 6, 0] }, c);
  return (
    <Shot mood="mars" camera={cam} fog={[60, 520]} shadowSize={26} overlay={<CardLine text="GRAVITY: 38%" sub="YOU'D WEIGH LESS THAN HALF" y={430} appearFrame={startFrame(c) + 6} />}>
      <MarsGround seed="jump" />
      <group position={[0, 0, -40]} scale={0.8}>
        <MarsColony t={c.t} />
      </group>
      <MarsSun />
      <Hero pose={p} position={pos} yaw={0.6} look={SPACESUIT} />
      <Helmet head={headPosition(p, pos, 0.6)} />
      {k < 0.25 ? <mesh position={[-2, 0.4, 0]} scale={1 + k * 6}>
        <IcoG args={[0.6, 1]} />
        <meshLambertMaterial color="#C8784A" flatShading transparent opacity={0.6 * (1 - k * 4)} depthWrite={false} />
      </mesh> : null}
    </Shot>
  );
};

/** Inside the dome: a Mars-born colonist stands next to the height chart; Slavoski looks way up. */
const DomeInside: React.FC<{ t: number; lit?: number; night?: boolean }> = ({ t, lit = 0.4, night = false }) => (
  <group>
    <MarsGround seed="dome" />
    <Dome position={[0, 0, 0]} r={18} lit={lit} plants={false} />
    <mesh position={[0, 1.22, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[17.6, 20]} />
      <Flat color="#6A7484" />
    </mesh>
    {[[-9, -6], [-6, -11], [8, -9], [11, -3], [-12, 2]].map(([x, z], i) => (
      <group key={i} position={[x, 1.2, z]}>
        <mesh position={[0, 0.6, 0]} castShadow>
          <BoxG args={[3.2, 1.2, 2]} />
          <Flat color="#D8DCE4" />
        </mesh>
        <Bush position={[0, 1.2, 0]} size={1.6} seed={`pb${i}`} />
      </group>
    ))}
    <group position={[0, 0, -120]} scale={0.9}>
      <MarsColony t={t} lit={night ? 1 : 0.4} />
    </group>
    {night ? (
      <>
        <Halo position={[60, 90, -260]} size={14} color="#6FB0FF" opacity={0.9} />
        <mesh position={[60, 90, -262]}>
          <circleGeometry args={[0.9, 8]} />
          <Glow color="#BFE0FF" fog={false} />
        </mesh>
      </>
    ) : (
      <MarsSun />
    )}
  </group>
);
const CHART = { x: 0.2, z: -1.4, w: 1.4, h: 3.2 / UNIT_M };
const c3Chart: ShotFn = (c) => {
  const cam = move({ position: [0.7, 4.8, 15.5], target: [0.2, 4.6, 0] }, { position: [0.6, 4.9, 14.4], target: [0.2, 4.8, 0] }, c);
  const mPose = mergePose(REST, { expression: "smile", headPitch: -0.28, headYaw: 0.3, lShoulder: [0.05, 0.2], rShoulder: [0.05, 0.2] });
  const sPose = mergePose(REST, { expression: "awe", headPitch: 0.55, headYaw: -0.35 });
  return (
    <Shot mood="mars" camera={cam} fog={[60, 520]} shadowSize={18} light={0.95}>
      <DomeInside t={c.t} />
      <group position={[0, 1.2, 0]}>
        <mesh position={[CHART.x, CHART.h / 2, CHART.z - 0.08]} castShadow>
          <BoxG args={[CHART.w + 0.2, CHART.h + 0.2, 0.12]} />
          <Flat color="#B8C2CE" />
        </mesh>
        <CanvasPanel position={[CHART.x, CHART.h / 2, CHART.z]} w={CHART.w} h={CHART.h} px={200} draw={drawHeightChart} />
        <Hero pose={{ ...mPose, bob: Math.max(0, shapedBob(mPose, SHAPES.mars)) }} position={[-1.7, 0, 0]} yaw={0.25} shape={SHAPES.mars} look={marsLook(70)} />
        <Hero pose={sPose} position={[2.1, 0, 0.3]} yaw={-0.4} look={SPACESUIT} />
        <Hero pose={walkPose(c.lt * 0.9, 0.6)} position={[-8 + c.lt * 0.8, 0, -8]} yaw={1.3} shape={SHAPES.mars} look={marsLook(71)} />
      </group>
    </Shot>
  );
};

/** Generations on Mars: each one taller and slimmer than the last. */
const c3Gens: ShotFn = (c) => {
  const cam = move({ position: [0.2, 4.4, 17], target: [0, 4.8, -4] }, { position: [0.2, 4.5, 15.8], target: [0, 4.9, -4] }, c);
  return (
    <Shot mood="mars" camera={cam} fog={[60, 520]} shadowSize={40}>
      <MarsGround seed="gens" />
      <group position={[30, 0, -70]} scale={0.8}>
        <MarsColony t={c.t} />
      </group>
      <MarsSun />
      {Array.from({ length: 6 }, (_, i) => {
        const shape = lerpShape(ID, SHAPES.mars, i / 5);
        const s = ease(clamp01((c.lt - i * 0.12) / 0.2));
        if (s <= 0) return null;
        const pose = mergePose(REST, { expression: "smile", headYaw: -0.3 });
        return (
          <group key={i} position={[-3.3 + i * 1.05, 0, -12 + i * 2.8]} scale={[1, s, 1]}>
            <Hero pose={{ ...pose, bob: shapedBob(pose, shape) }} yaw={-0.35} shape={shape} look={i ? marsLook(80 + i) : SPACESUIT} />
          </group>
        );
      })}
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 new species

/** Mars at night: Slavoski inside the dome turns to us with a grin. Earth is the blue star. */
const c4Grin: ShotFn = (c) => {
  const cam = move({ position: [1.2, 4.6, 7.6], target: [0.2, 4.3, 0] }, { position: [1.0, 4.6, 6.6], target: [0.2, 4.35, 0] }, c);
  const turn = k01(c.lt, 0.1, 0.6);
  const pose = mergePose(REST, { expression: turn > 0.5 ? "smile" : "neutral", headYaw: -0.7 * (1 - turn), headPitch: 0.04, rShoulder: [1.1 * turn, 0.25], rElbow: 1.6 * turn });
  return (
    <Shot mood="night" camera={cam} fog={[60, 520]} shadowSize={14} light={0.8}>
      <DomeInside t={c.t} lit={1} night />
      <Hero pose={pose} position={[0, 1.2, 0]} look={SPACESUIT} />
    </Shot>
  );
};

/** Earth below, Mars above: the traffic between them stops and the link fades. */
const c4Split: ShotFn = (c) => {
  const cam = move({ position: [0, 0.6, 29], target: [0, 0.6, 0] }, { position: [0, 0.6, 27], target: [0, 0.6, 0] }, c);
  const cut = k01(c.lt, 1.1, 1.9);
  const pts: V3[] = Array.from({ length: 30 }, (_, i) => {
    const k = i / 29;
    return [Math.sin(k * Math.PI) * 1.6, -2.2 + k * 6.6, 0];
  });
  const visible = pts.filter((_, i) => Math.abs(i / 29 - 0.5) > cut * 0.5);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.9, 0.3, 0.5]} overlay={<CardLine text="225 MILLION KM APART" sub="ON AVERAGE" y={880} appearFrame={startFrame(c) + 30} />}>
      <FacetedPlanet radius={1.9} position={[0, 6.6, 0]} base={P.marsGround} dark={P.marsRock} patch="#C8784A" rotation={[0.3, c.t * 0.1, 0]} seed="mars" />
      <FacetedEarth radius={3} position={[0, -5.6, 0]} rotation={[0.4, 2 + c.t * 0.06, 0]} />
      {visible.length > 1 ? <OrbitPath points={visible} color={P.amber} /> : null}
      {[0, 1, 2].map((i) => {
        const k = ((c.t * 0.25 + i / 3) % 1 + 1) % 1;
        if (cut > 0.3) return null;
        const q = pts[Math.floor(k * 29)];
        return <Halo key={i} position={q} size={1.4} color="#FFFFFF" opacity={0.9} />;
      })}
    </Shot>
  );
};

/** The family tree splits into new species. */
const c4Tree: ShotFn = (c) => {
  const cam = move({ position: [0, 9.4, 37], target: [0, 9.4, 0] }, { position: [0, 9.6, 34.5], target: [0, 9.6, 0] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadows={false} light={1.0}>
      <TreeOfLife grow={clamp01(c.lt / 2.4)} t={c.t} />
      <CanvasPanel position={[0, -0.6, 0.8]} w={7} h={1.2} px={600} draw={(ctx, W, H) => fitText(ctx, "HOMO SAPIENS", W / 2, H / 2, W * 0.9, H * 0.7, P.amber)} />
    </Shot>
  );
};

/** Earth-born and Mars-born, hands on either side of the glass. */
const handTo = (pose: Pose, shape: BodyShape | undefined, look: HeroLook, yaw: number, side: "l" | "r", glassX: number, dir: 1 | -1) => {
  const h = shapedPart(`${side}Fist`, pose, look, shape, [0, 0, 0], yaw);
  return { x: glassX - dir * (0.08 + 0.22) - h[0], z: -h[2] };
};
const c4Glass: ShotFn = (c) => {
  const cam = move({ position: [-2.2, 4.9, 16.5], target: [0.1, 4.6, 0] }, { position: [-2.0, 5.0, 15.2], target: [0.1, 4.7, 0] }, c);
  const eLook = crowdLook(91);
  const ePose = mergePose(REST, { expression: "worried", rShoulder: [1.45, 0.05], rElbow: 0.35, headYaw: 0.1 });
  const mPose = mergePose(REST, { expression: "worried", lShoulder: [1.45, 0.05], lElbow: 0.35, headPitch: -0.12 });
  const eAt = handTo(ePose, undefined, eLook, Math.PI / 2, "r", 0, 1);
  const mAt = handTo(mPose, SHAPES.mars, marsLook(92), -Math.PI / 2, "l", 0, -1);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={14} light={1.1} keyDir={[0.2, 0.9, 0.6]}>
      <VisitingRoom />
      <CanvasPanel position={[-2.4, 11.8, -7.75]} w={3.6} h={0.7} px={600} draw={(ctx, W, H) => fitText(ctx, "EARTH-BORN", W / 2, H / 2, W * 0.9, H * 0.7, "#BFE8FF")} />
      <CanvasPanel position={[2.4, 11.8, -7.75]} w={3.6} h={0.7} px={600} draw={(ctx, W, H) => fitText(ctx, "MARS-BORN", W / 2, H / 2, W * 0.9, H * 0.7, "#FFC8A8")} />
      <Hero pose={ePose} position={[eAt.x, 0, eAt.z + 0.4]} yaw={Math.PI / 2} look={eLook} />
      <Hero pose={{ ...mPose, bob: shapedBob(mPose, SHAPES.mars) }} position={[mAt.x, 0, mAt.z + 0.4]} yaw={-Math.PI / 2} shape={SHAPES.mars} look={marsLook(92)} />
    </Shot>
  );
};

/** Two genomes that no longer fit together. */
const MARS_BASES = ["#C9A8FF", "#FF8A6A", "#7FE8A8", "#3A8BFF"];
const c4Dna: ShotFn = (c) => {
  const k = k01(c.lt, 0, 0.7);
  const bump = c.lt > 0.7 ? Math.sin(Math.min(1, (c.lt - 0.7) / 0.3) * Math.PI) * 0.4 : 0;
  const cam = move({ position: [0, 4.0, 23], target: [0, 3.6, 0] }, { position: [0, 4.0, 21.5], target: [0, 3.6, 0] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadows={false} keyDir={[0.6, 0.6, 0.6]} shake={c.lt > 0.7 && c.lt < 0.9 ? 0.05 : 0} overlay={<CardLine text="INCOMPATIBLE" accent="#FF5A4A" y={430} appearFrame={startFrame(c) + 20} />}>
      <Dna position={[-3.4 + k * 1.3 - bump, 0, 0]} spin={c.t * 1.1} height={8.5} scale={0.85} seed="earth" />
      <Dna position={[3.4 - k * 1.3 + bump, 0, 0]} spin={-c.t * 1.1} height={8.5} scale={0.85} palette={MARS_BASES} strand="#FFD8C8" seed="marsdna" />
      {c.lt > 0.7 ? <Halo position={[0, 4, 1]} size={10} color="#FF5A4A" opacity={0.5 * clamp01(1 - (c.lt - 0.7) / 0.5)} /> : null}
    </Shot>
  );
};

/** Humans born on other planets: tiny worlds, each with its own kind of person. */
const c4Planets: ShotFn = (c) => {
  const cam = move({ position: [0.5, 1.2, 35], target: [0, 1.4, 0] }, { position: [0.3, 1.2, 32.5], target: [0, 1.5, 0] }, c);
  const fig = (shape: BodyShape, look: HeroLook, r: number) => {
    const pose = mergePose(REST, { expression: "smile", rShoulder: [0.2, 2.2 + Math.sin(c.t * 8) * 0.3], rElbow: 0.3 });
    return (
      <group position={[0, r - 0.05, 0]} scale={0.62}>
        <Hero pose={{ ...pose, bob: shapedBob(pose, shape) }} shape={shape} look={look} yaw={0.2} />
      </group>
    );
  };
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.9} keyDir={[0.8, 0.5, 0.6]}>
      <TinyPlanet position={[1.6, 7.0, 0]} r={2.1} base={P.marsGround} dark={P.marsRock} spin={c.t * 0.3} seed="tp1">
        {fig(SHAPES.mars, marsLook(101), 2.1)}
      </TinyPlanet>
      <TinyPlanet position={[-1.9, 1.3, -2]} r={2.5} base="#A8D8F0" dark="#5A8AB8" patch="#F2F6FA" spin={-c.t * 0.25} seed="tp2">
        {fig(SHAPES.altitude, altLook(102), 2.5)}
      </TinyPlanet>
      <TinyPlanet position={[1.7, -5.0, 0]} r={2.3} base="#8A6AC8" dark="#4A3A78" patch="#C9A8FF" ring="#E8C88A" spin={c.t * 0.2} seed="tp3">
        {fig(SHAPES.brain, futureLook(103), 2.3)}
      </TinyPlanet>
    </Shot>
  );
};

/** A lineup of new humans in front of a height wall. */
const drawLineupWall = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#2A3046";
  ctx.fillRect(0, 0, W, H);
  const unitsTall = 10;
  for (let m = 0.5; m <= unitsTall * UNIT_M; m += 0.5) {
    const y = H - (m / UNIT_M / unitsTall) * H;
    ctx.fillStyle = Math.round(m * 2) % 2 === 0 ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.3)";
    ctx.fillRect(0, y - 2, W, 4);
    if (Math.round(m * 2) % 2 === 0) {
      ctx.font = "700 40px 'Slavoski Sans', 'DejaVu Sans', sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.textBaseline = "bottom";
      for (let x = 20; x < W; x += 600) ctx.fillText(`${m} M`, x, y - 6);
    }
  }
};
const LINEUP: { shape?: BodyShape; look: HeroLook; glow?: number }[] = [
  { look: SLAVOSKI },
  { shape: SHAPES.heat, look: heatLook(111) },
  { shape: SHAPES.altitude, look: altLook(112) },
  { shape: SHAPES.mars, look: marsLook(113) },
  { shape: SHAPES.brain, look: futureLook(114) },
  { shape: SHAPES.being, look: BEING, glow: 0.7 },
];
const c4Lineup: ShotFn = (c) => {
  const cam = move({ position: [14, 5.2, 19], target: [-3.5, 4.4, -1] }, { position: [12.5, 5.2, 18], target: [-4.5, 4.5, -1] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={30} light={1.7} keyDir={[0.3, 0.9, 0.6]}>
      <mesh position={[0, -0.05, 2]} receiveShadow>
        <BoxG args={[60, 0.1, 20]} />
        <Flat color="#3A4258" />
      </mesh>
      <CanvasPanel position={[-6, 5, -1.6]} w={40} h={10} px={2048} draw={drawLineupWall} />
      {LINEUP.map((m, i) => {
        const pose = mergePose(REST, { expression: i === 0 ? "worried" : "neutral", headYaw: i === 0 ? 0.5 : 0, blink: (c.t * 0.7 + i * 0.3) % 1 < 0.05 ? 1 : 0 });
        return (
          <React.Fragment key={i}>
            <Hero pose={m.shape ? { ...pose, bob: shapedBob(pose, m.shape) } : pose} position={[4 - i * 3.5, 0, 0]} shape={m.shape} look={m.look} glow={m.glow} glowColor="#7FE0FF" />
            {m.glow ? <Halo position={[4 - i * 3.5, 4.5, 0.2]} size={9} color="#9FEFFF" opacity={0.35} /> : null}
          </React.Fragment>
        );
      })}
    </Shot>
  );
};

/** Different abilities: night-adapted eyes glowing in a dark forest. */
const NIGHT_SHAPE: BodyShape = { ...SHAPES.brain, eyes: 1.9, head: [1.2, 1.3, 1.2] };
const NIGHT_LOOK: HeroLook = { ...futureLook(121), eyeWhite: "#B8FFE8" };
const c4Eyes: ShotFn = (c) => {
  const cam = move({ position: [0.9, 5.0, 8.2], target: [0, 4.9, 0] }, { position: [0.8, 5.0, 7.4], target: [0, 5.0, 0] }, c);
  const pose = mergePose(REST, { headYaw: Math.sin(c.t * 1.6) * 0.35, expression: "neutral" });
  const eyeL = shapedPart("lEye", pose, NIGHT_LOOK, NIGHT_SHAPE);
  const eyeR = shapedPart("rEye", pose, NIGHT_LOOK, NIGHT_SHAPE);
  return (
    <Shot mood="night" camera={cam} fog={[10, 80]} shadowSize={12} light={0.45}>
      <Ground color="#1E2A26" />
      {Array.from({ length: 16 }, (_, i) => (
        <group key={`t${i}`} position={[(random(`ep${i}`) - 0.5) * 50, 0, -8 - random(`epz${i}`) * 40]} scale={3 + random(`eps${i}`) * 2}>
          <mesh position={[0, 0.5, 0]}>
            <BoxG args={[0.3, 1, 0.3]} />
            <Flat color={P.trunk} />
          </mesh>
          {[0, 1, 2].map((j) => (
            <mesh key={j} position={[0, 1.5 + j * 0.95, 0]}>
              <coneGeometry args={[1.25 - j * 0.3, 1.9 - j * 0.2, 7]} />
              <Flat color="#173A36" />
            </mesh>
          ))}
        </group>
      ))}
      <Hero pose={pose} shape={NIGHT_SHAPE} look={NIGHT_LOOK} />
      {[eyeL, eyeR].map((e, i) => (
        <React.Fragment key={i}>
          <Halo position={[e[0], e[1], e[2] + 0.1]} size={1.3} color="#7FFFD0" opacity={0.9} />
          <pointLight position={[e[0], e[1], e[2] + 0.5]} color="#7FFFD0" intensity={2} distance={4} decay={2} />
        </React.Fragment>
      ))}
    </Shot>
  );
};

/** Different ways of thinking: two big-brained descendants sharing thoughts as shapes. */
const c4Think: ShotFn = (c) => {
  const cam = move({ position: [0.4, 5.4, 19.5], target: [0, 5.6, 0] }, { position: [0.3, 5.5, 18.2], target: [0, 5.7, 0] }, c);
  const a = mergePose(REST, { expression: "smile", headYaw: 0.1, headPitch: 0.15 });
  const b = mergePose(REST, { expression: "awe", headYaw: -0.1, headPitch: 0.15 });
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={16} light={1.0} keyDir={[0.2, 0.8, 0.7]}>
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <BoxG args={[60, 0.1, 40]} />
        <Flat color="#2A2446" />
      </mesh>
      <mesh position={[0, 12, -10]}>
        <BoxG args={[60, 24, 0.4]} />
        <Flat color="#241E3E" />
      </mesh>
      {[-8, 8].map((x) => (
        <mesh key={x} position={[x, 0.02, -2]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.6, 2.9, 24]} />
          <Glow color="#C9A8FF" opacity={0.6} />
        </mesh>
      ))}
      <Hero pose={a} position={[-2.2, 0, 0]} yaw={0.8} shape={SHAPES.brain} look={futureLook(131)} />
      <Hero pose={b} position={[2.2, 0, 0]} yaw={-0.8} shape={SHAPES.brain} look={futureLook(132)} />
      <BrainHolo position={[0, 7.9, 0]} t={c.t} scale={0.85} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 the new ancestors

const c5Hall: ShotFn = (c) => {
  const cam = move({ position: [9, 7.5, 30], target: [0, 7.5, -6] }, { position: [8, 7.2, 27.5], target: [0, 7.6, -6] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[30, 160]} shadowSize={34} light={1.6} keyDir={[0.2, 1, 0.4]}>
      <FutureMuseum t={c.t} />
      {[0, 1, 2, 3].map((i) => {
        const pose = walkPose(c.lt * 1.0 + i * 0.27, 0.75);
        return <Hero key={i} pose={{ ...pose, bob: Math.max(pose.bob, shapedBob(pose, SHAPES.brain)) }} position={[-5 + i * 3.4, 0, -6 + (i % 2) * 5 + c.lt * 1.2]} yaw={0.25} shape={SHAPES.brain} look={futureLook(141 + i)} scale={i === 3 ? 0.65 : 1} />;
      })}
    </Shot>
  );
};

/** A photograph of us, studied like a fossil. */
const PHOTO: V3 = [0, 5.2, 0];
const PhotoStand: React.FC = () => (
  <group>
    <mesh position={[0, 1.7, 0]} castShadow>
      <CylG args={[0.35, 0.6, 3.4, 8]} />
      <Flat color="#2C3550" />
    </mesh>
    <mesh position={[0, 3.45, 0]}>
      <CylG args={[0.8, 0.8, 0.12, 10]} />
      <Glow color="#7FE8FF" />
    </mesh>
    <mesh position={[PHOTO[0], PHOTO[1], PHOTO[2] - 0.06]} rotation={[-0.12, 0, 0]}>
      <BoxG args={[2.7, 3.3, 0.08]} />
      <Glow color="#7FE8FF" />
    </mesh>
    <CanvasPanel position={PHOTO} rotation={[-0.12, 0, 0]} w={2.5} h={3.1} px={400} draw={drawPortrait} />
    <CanvasPanel position={[0, 3.0, 0.66]} rotation={[-0.3, 0, 0]} w={2.2} h={0.6} px={440} draw={drawPlaque("HOMO SAPIENS", "PHOTOGRAPH · 21ST CENTURY")} />
    <Halo position={[0, 5.2, 0.4]} size={6} color="#7FE8FF" opacity={0.2} />
  </group>
);
const c5Photo: ShotFn = (c) => {
  const cam = move({ position: [3.2, 5.6, 10.4], target: [-0.7, 5.1, 0] }, { position: [2.9, 5.6, 9.6], target: [-0.7, 5.1, 0] }, c);
  const pose = mergePose(REST, { expression: "awe", lean: 0.12, headPitch: -0.05, headYaw: 0.15 });
  return (
    <Shot mood="night" camera={cam} fog={[20, 140]} shadowSize={14} light={1.5} keyDir={[0.2, 1, 0.4]}>
      <FutureMuseum t={c.t} />
      <PhotoStand />
      <Hero pose={{ ...pose, bob: shapedBob(pose, SHAPES.brain) }} position={[-1.9, 0, 3.1]} yaw={2.6} shape={SHAPES.brain} look={futureLook(151)} />
    </Shot>
  );
};

/** Today: Slavoski in a natural history museum, in front of a million-year-old ancestor. */
const EARLY_POS: V3 = [-2.4, DIORAMA.floorY, -7.2];
const earlyPose = (t: number): Pose => mergePose(REST, { lean: 0.18, lKnee: 0.15, rKnee: 0.15, lHip: [0.1, 0.05], rHip: [0.1, 0.05], rShoulder: [0.9, 0.2], rElbow: 0.9, headYaw: 0.3 + Math.sin(t * 0.2) * 0.02, expression: "neutral" });
const EarlyFigure: React.FC<{ t: number }> = ({ t }) => {
  const pose = earlyPose(t);
  const bob = shapedBob(pose, SHAPES.early);
  const hand = shapedPart("rFist", { ...pose, bob }, EARLY, SHAPES.early, EARLY_POS, 0.5);
  return (
    <group>
      <Hero pose={{ ...pose, bob }} position={EARLY_POS} yaw={0.5} shape={SHAPES.early} look={EARLY} />
      {/* a stone tool in the hand */}
      <mesh position={[hand[0], hand[1] + 0.05, hand[2] + 0.24]} rotation={[0.4, 0.3, 0]}>
        <IcoG args={[0.26, 0]} />
        <Flat color="#8A8070" />
      </mesh>
    </group>
  );
};
const c5Museum: ShotFn = (c) => {
  const cam = move({ position: [7.2, 5.6, 9.5], target: [-1.4, 4.0, -6.5] }, { position: [6.8, 5.5, 8.6], target: [-1.5, 4.0, -6.5] }, c);
  const pose = mergePose(REST, { headPitch: 0.04, headYaw: -0.25, expression: "smile", lShoulder: [0.05, 0.12], rShoulder: [0.05, 0.12] });
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={18} light={1.0} keyDir={[0.3, 1, 0.4]}>
      <OldMuseum t={c.t} />
      <EarlyFigure t={c.t} />
      <Hero pose={pose} position={[3.0, 0, 0.6]} yaw={Math.PI + 0.35} />
    </Shot>
  );
};
const c5Early: ShotFn = (c) => {
  const cam = move({ position: [1.4, 4.9, 1.2], target: [-2.0, 3.6, -7.2] }, { position: [1.2, 4.8, 0.4], target: [-2.1, 3.6, -7.2] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={12} light={1.0} keyDir={[0.3, 1, 0.4]}>
      <OldMuseum t={c.t} />
      <EarlyFigure t={c.t} />
    </Shot>
  );
};

/** "Primitive creatures": Slavoski himself, frozen in a glass case with his phone; descendants peer in. */
const c5Exhibit: ShotFn = (c) => {
  const cam = move({ position: [4.6, 6.4, 17], target: [0, 5.0, 0] }, { position: [4.2, 6.3, 15.8], target: [0, 5.1, 0] }, c);
  const hero: V3 = [0, CASE.top, 0];
  const glance = c.lt > 1.6 ? k01(c.lt, 1.6, 1.9) : 0;
  const { pose, phone } = phoneStance(hero, { headYaw: 0.35 * glance, expression: glance > 0.5 ? "worried" : "neutral", blink: c.lt > 2.2 && c.lt < 2.3 ? 1 : 0 });
  const kidPose = mergePose(REST, { expression: "smile", headPitch: 0.3, rShoulder: [2.0, 0.3], rElbow: 0.2 });
  return (
    <Shot mood="night" camera={cam} fog={[20, 130]} shadowSize={16} light={1.0} keyDir={[0.2, 1, 0.5]}>
      <FutureMuseum t={c.t} />
      <GlassCase position={[0, 0, 0]} />
      <Hero pose={pose} position={hero} />
      <Phone3D position={phone} rotation={[-0.75, Math.PI, 0]} glow="#8FB3D9" />
      <CanvasPanel position={[0, 0.9, CASE.d / 2 + 0.31]} w={4.4} h={1.0} px={500} draw={drawPlaque("HOMO SAPIENS", "21ST CENTURY")} />
      <Hero pose={{ ...REST, expression: "awe", headPitch: 0.15, bob: shapedBob(REST, SHAPES.brain) }} position={[-2.6, 0, 5.4]} yaw={Math.PI - 0.3} shape={SHAPES.brain} look={futureLook(161)} />
      <Hero pose={{ ...kidPose, bob: shapedBob(kidPose, SHAPES.brain) }} position={[1.6, 0, 4.6]} yaw={Math.PI + 0.25} shape={SHAPES.brain} look={futureLook(162)} scale={0.62} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 beyond human (sunset cliff)

const Valley: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <group position={[0, -46, -170]} scale={0.9}>
      <FutureCity seed="beyond" t={t} blocks={6} block={18} power={0.9} drones={18} />
    </group>
    <FutureSkyline t={t} radius={340} count={18} seed="bsky" y={-46} arc={[Math.PI * 0.75, Math.PI * 1.25]} power={0.9} />
    <HillRing color="#3E3448" radius={420} y={-40} />
    <Sky t={t} tint="sunset" seed="beyond" y={30} radius={300} />
    <Sun position={[-60, 6, -520]} size={14} />
  </group>
);

const c6Awe: ShotFn = (c) => {
  const cam = move({ position: [0.9, 4.0, 11.5], target: [0, 4.2, 0] }, { position: [0.8, 4.0, 10.2], target: [0, 4.25, 0] }, c);
  const hands = k01(c.lt, 0.5, 1.1);
  const pose = mergePose(REST, { expression: "awe", headPitch: 0.06, lShoulder: [2.0 * hands + 0.05, 0.55], rShoulder: [2.0 * hands + 0.05, 0.55], lElbow: 2.0 * hands + 0.15, rElbow: 2.0 * hands + 0.15 });
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 900]} shadowSize={14} light={0.9} keyDir={[-0.3, 0.3, -0.9]}>
      <Cliff />
      <Valley t={c.t} />
      <Hero pose={pose} position={[0, 0, 1]} />
    </Shot>
  );
};

/** A terrace over the city of the future at dusk: every kind of descendant, side by side. */
const TERRACE: { shape?: BodyShape; look: HeroLook; glow?: number; x: number; z: number; s?: number }[] = [
  { shape: SHAPES.heat, look: heatLook(171), x: -7, z: 0 },
  { shape: SHAPES.mars, look: marsLook(172), x: -3, z: 1.5 },
  { shape: SHAPES.brain, look: futureLook(173), x: 1.5, z: 0.4 },
  { shape: SHAPES.being, look: BEING, glow: 0.7, x: 5.6, z: 1.2 },
  { shape: SHAPES.altitude, look: altLook(174), x: 9.4, z: 0.2 },
  { shape: SHAPES.brain, look: futureLook(175), x: -0.6, z: 3, s: 0.6 },
];
const c6City: ShotFn = (c) => {
  const cam = move({ position: [1.5, 6.4, 15.5], target: [0, 2.5, -60] }, { position: [1.3, 6.9, 14.2], target: [0, 2.2, -60] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 900]} shadowSize={20} light={0.95} keyDir={[-0.3, 0.3, -0.9]}>
      <group position={[0, 0, 0]}>
        <mesh position={[0, -0.6, 6]} receiveShadow>
          <BoxG args={[40, 1.2, 14]} />
          <Flat color="#4A4458" />
        </mesh>
        <mesh position={[0, 1.6, -0.9]}>
          <BoxG args={[40, 0.16, 0.16]} />
          <Glow color="#7FE8FF" />
        </mesh>
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[-20 + i * 4, 0.8, -0.9]}>
            <BoxG args={[0.12, 1.6, 0.12]} />
            <Flat color="#C9D2DE" />
          </mesh>
        ))}
      </group>
      <Valley t={c.t} />
      {TERRACE.map((m, i) => {
        const pose = mergePose(REST, { headPitch: -0.05, headYaw: Math.sin(c.t * 0.6 + i) * 0.2 });
        return (
          <React.Fragment key={i}>
            <Hero pose={m.shape && !m.glow ? { ...pose, bob: shapedBob(pose, m.shape) } : { ...pose, bob: m.glow ? 0.3 + Math.sin(c.t * 2) * 0.1 : 0 }} position={[m.x, 0, m.z]} yaw={Math.PI + (i % 2 ? 0.15 : -0.15)} shape={m.shape} look={m.look} glow={m.glow} glowColor="#7FE0FF" scale={m.s ?? 1} />
            {m.glow ? <Halo position={[m.x, 4.6, m.z]} size={10} color="#9FEFFF" opacity={0.4} /> : null}
          </React.Fragment>
        );
      })}
    </Shot>
  );
};

/** The luminous being rises over the cliff edge and looks at Slavoski. */
const BEING_AT: V3 = [1.4, 0, -2.6];
const c6Being: ShotFn = (c) => {
  const rise = k01(c.lt, 0, 1.4);
  const cam = move({ position: [-4.2, 3.7, 10.5], target: [1.2, 5.2, -2.6] }, { position: [-3.9, 3.8, 9.6], target: [1.2, 5.6, -2.6] }, c);
  const bp: V3 = [BEING_AT[0], -3 + rise * 4 + Math.sin(c.t * 2) * 0.12, BEING_AT[2]];
  const sPose = mergePose(REST, { expression: "awe", headPitch: 0.25, headYaw: 0.15 });
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 900]} shadowSize={14} light={0.85} keyDir={[-0.3, 0.3, -0.9]}>
      <Cliff />
      <Valley t={c.t} />
      <Hero pose={mergePose(REST, { lShoulder: [0.15, 0.55], rShoulder: [0.15, 0.55], expression: "smile", headPitch: -0.1 })} position={bp} shape={SHAPES.being} look={BEING} glow={0.8} glowColor="#7FE0FF" />
      <Halo position={[bp[0], bp[1] + 4.4, bp[2]]} size={13} color="#9FEFFF" opacity={0.45} />
      <pointLight position={[bp[0], bp[1] + 4, bp[2] + 2]} color="#9FEFFF" intensity={12} distance={10} decay={2} />
      <Hero pose={sPose} position={[-2.3, 0, 3.6]} yaw={Math.PI - 0.45} />
    </Shot>
  );
};

/** Pull back: Slavoski and the being, hands reaching toward each other against the sunset. */
const c6Hands: ShotFn = (c) => {
  const cam = move({ position: [0.4, 4.6, 14], target: [0, 4.4, 0] }, { position: [0.4, 6.4, 22], target: [0, 4.8, 0] }, { ...c, dur: 4 });
  const reachK = k01(c.lt, 0.2, 1.4);
  const sPos: V3 = [-2.0, 0, 0.6];
  const sYaw = 1.05;
  const target: V3 = [-0.25, 3.4, 0.5];
  const base = mergePose(REST, { expression: "smile", headYaw: 0.15, headPitch: 0.15 });
  const reached = reach(base, "l", target, { position: sPos, yaw: sYaw }).pose;
  const sPose: Pose = { ...base, lShoulder: [reached.lShoulder[0] * reachK + base.lShoulder[0] * (1 - reachK), reached.lShoulder[1] * reachK + base.lShoulder[1] * (1 - reachK)], lElbow: reached.lElbow * reachK + base.lElbow * (1 - reachK) };
  const bPose = mergePose(REST, { expression: "smile", rShoulder: [1.25 * reachK + 0.1, 0.1], rElbow: 0.2, lShoulder: [0.1, 0.5], headPitch: -0.12 });
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 900]} shadowSize={16} light={0.8} keyDir={[-0.3, 0.3, -0.9]}>
      <Cliff />
      <Valley t={c.t} />
      <Hero pose={sPose} position={sPos} yaw={sYaw} />
      <Hero pose={bPose} position={[2.3, 0.5 + Math.sin(c.t * 2) * 0.1, 0.2]} yaw={-1.15} shape={SHAPES.being} look={BEING} glow={0.8} glowColor="#7FE0FF" />
      <Halo position={[2.3, 5.2, 0.2]} size={12} color="#9FEFFF" opacity={0.4} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Shorts cover: Slavoski in front of his mirror, his reflection a big-brained descendant. */
export const thumbShot: ShotFn = (c) => {
  const cam: CameraSpec = { position: [2.8, 3.8, 10.8], target: [-0.8, 4.4, -2.4] };
  const pose = mergePose(REST, { expression: "alarm", lean: -0.1, lShoulder: [0.4, 0.8], rShoulder: [0.4, 0.8], lElbow: 1.0, rElbow: 1.0 });
  return <MirrorShot c={c} cam={cam} pose={pose} rPose={mergePose(REST, { expression: "smile", headPitch: 0.05, rShoulder: [0.2, 2.3], rElbow: 0.3 })} rShape={SHAPES.brain} rLook={futureLook(3)} />;
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldMirror },
    { cue: "a million", fn: coldMarch },
    { cue: "enormous brains", fn: coldBrains },
    { cue: "longer limbs", fn: coldLimbs },
    { cue: "or look nothing", fn: coldNothing },
    { cue: "humans at all", fn: coldFace },
  ],
  c1: [
    { cue: null, fn: c1Street },
    { cue: "never stopped", fn: c1Dna },
    { cue: "But imagine", fn: c1Accel },
    { cue: "a thousand times", fn: c1Gens },
  ],
  c2: [
    { cue: null, fn: c2Desert },
    { cue: "humans living", fn: c2Walker },
    { cue: "better suited", fn: c2Cool },
    { cue: "Those living", fn: c2Village },
    { cue: "increasingly", fn: c2Climb },
    { cue: "less oxygen", fn: c2Gasp },
  ],
  c3: [
    { cue: null, fn: c3Colony },
    { cue: "weaker gravity", fn: c3Jump },
    { cue: "entirely different", fn: c3Chart },
    { cue: "over generations", fn: c3Gens },
  ],
  c4: [
    { cue: null, fn: c4Grin },
    { cue: "If populations", fn: c4Split },
    { cue: "they could evolve", fn: c4Tree },
    { cue: "Humans on Earth", fn: c4Glass },
    { cue: "incompatible", fn: c4Dna },
    { cue: "born on", fn: c4Planets },
    { cue: "We could develop", fn: c4Lineup },
    { cue: "different abilities", fn: c4Eyes },
    { cue: "and potentially", fn: c4Think },
  ],
  c5: [
    { cue: null, fn: c5Hall },
    { cue: "might look at", fn: c5Photo },
    { cue: "the same way", fn: c5Museum },
    { cue: "ancient human", fn: c5Early },
    { cue: "primitive", fn: c5Exhibit },
  ],
  c6: [
    { cue: null, fn: c6Awe },
    { cue: "Humanity might", fn: c6City },
    { cue: "We might simply", fn: c6Being },
    { cue: "can no longer", fn: c6Hands },
  ],
};
