/**
 * Shots for "What If Every Mosquito Exploded at Once?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook is personal and concrete: a mosquito lands on Slavoski's hand at a sunset swamp, he winds up
 * to slap it… and it pops by itself a split second before his hand lands. Then the whole swamp sparkles.
 * Time-of-day arc: sunset swamp → dusk → misty morning → bright village midday → grey pond afternoon →
 * a summer morning time-lapse → golden backyard evening → 3 a.m. bedroom → fireworks over the night lake.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill } from "remotion";
import { Ground } from "../../slavoski/city";
import { BoxG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { crowdLook } from "../../slavoski/hero";
import { Bird } from "../../slavoski/critters";
import { Flat, Halo } from "../../slavoski/materials";
import { Bush, Clouds, GrassTufts, LeafyTree } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { CardLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import { DIM, groundedBob, handPosition, headPosition, Hero, lerpPose, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { sittingPose } from "../../slavoski/room";
import { FacetedEarth } from "../../slavoski/space";
import { lerpCam, project, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { HillRing, House } from "../no-work-2036/props";
import { Bedroom, BED, Fence } from "../smart-animals/props";
import {
  arcPoint,
  BedsideClock,
  CerealBowl,
  DashedArc,
  DOCK,
  Dragonfly,
  Firework,
  Fish,
  Frog,
  frogTongueTip,
  Germ,
  Grill,
  LawnChair,
  LilyPad,
  Mosquito,
  Orchid,
  PicnicTable,
  PopBurst,
  Reeds,
  Remains,
  Spider,
  SprayCan,
  StringLights,
  Swamp,
  Swarm,
  Swatter,
  TABLE,
  TrashBin,
  Web,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const startFrame = (c: ShotCtx) => Math.round((c.t - c.lt) * 30);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

const CLOUD = { day: "#F4F6FA", dawn: "#F2C8B0", sunset: "#F7B890", overcast: "#AEB6C2" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string; speed?: number }> = ({
  t,
  tint,
  y = 40,
  radius = 200,
  count = 16,
  seed = "sky",
  speed = 1,
}) => <Clouds t={t * speed} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />;

/** Sunset sun, low behind the swamp (behind the hero when the camera looks toward -z). */
const SUN: V3 = [-30, 52, -280];
const SUNSET_WATER = "#4A3E5C";
const DUSK_WATER = "#2E2E4C";

// ---------------------------------------------------------------- the hook (sunset swamp, on the dock)

/** Slavoski at the end of the dock, facing the shore (+z); the open swamp and the sun are behind him. */
const HERO: V3 = [0, DOCK.top, 0];
/** Inspecting a mosquito on his left fist, held in front of his chest. */
const HOOK_BASE = mergePose(REST, { headPitch: -0.32, headYaw: 0.12, blink: 0.3 });
const HOOK_L = reach(HOOK_BASE, "l", add(HERO, [0.42, 2.55, 0.95]), { position: HERO }).pose;
/** Right hand wound up beside his head, ready to slap. */
const WINDUP: Pose = mergePose(HOOK_L, { rShoulder: [1.0, 1.75], rElbow: 1.55 });
const LFIST = handPosition(HOOK_L, "l", HERO);
/** The slapping fist ends exactly on top of the left fist (two fist radii apart). */
const SLAP: Pose = reach(WINDUP, "r", add(LFIST, [0, 2 * DIM.fistR + 0.01, 0]), { position: HERO }).pose;
const BUG_SCALE = 0.3;
/** The mosquito stands on the top of the left fist (feet reach 0.35 × scale below its body). */
const BUG_ON_HAND = add(LFIST, [0, DIM.fistR + 0.35 * BUG_SCALE, 0]);

/** 0 s: extreme close-up: a mosquito flies in and lands on the back of his hand. */
const coldLand: ShotFn = (c) => {
  // From his left side (+x): the fist in profile against the sunset swamp; screen-left is +z.
  const cam = move({ position: add(LFIST, [1.55, 0.42, 0.2]), target: add(LFIST, [0, 0.24, 0.02]) }, { position: add(LFIST, [1.3, 0.4, 0.17]), target: add(LFIST, [0, 0.25, 0.02]) }, c);
  const k = k01(c.lt, 0, 0.6);
  const from = add(BUG_ON_HAND, [0, 0.5, 0.75]);
  const wob = (1 - k) * Math.sin(c.lt * 13) * 0.06;
  const p: V3 = [from[0] + (BUG_ON_HAND[0] - from[0]) * k, from[1] + (BUG_ON_HAND[1] - from[1]) * k + wob, from[2] + (BUG_ON_HAND[2] - from[2]) * k];
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 300]} shadowSize={6} keyDir={[0.5, 0.5, 0.75]}>
      <Swamp t={c.t} water={SUNSET_WATER} sun={SUN} />
      <Hero pose={HOOK_L} position={HERO} />
      <Mosquito position={p} yaw={Math.PI} pitch={k < 1 ? -0.15 : 0} scale={BUG_SCALE} t={c.t} landed={c.lt > 0.6} />
    </Shot>
  );
};

/** His face, eyes narrowing, the right hand winding up beside his head. The title comes in here. */
const coldWind: ShotFn = (c) => {
  const head = headPosition(WINDUP, HERO);
  const cam = move({ position: add(head, [0.6, 0.1, 7.2]), target: add(head, [0.15, -0.35, 0]) }, { position: add(head, [0.5, 0.05, 6.4]), target: add(head, [0.15, -0.32, 0]) }, c);
  const pose = lerpPose(HOOK_L, WINDUP, k01(c.lt, 0, 0.45));
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 300]} shadowSize={8} keyDir={[0.5, 0.5, 0.75]}>
      <Swamp t={c.t} water={SUNSET_WATER} sun={SUN} />
      <Hero pose={{ ...pose, blink: 0.45 }} position={HERO} />
      <Mosquito position={BUG_ON_HAND} yaw={Math.PI} scale={BUG_SCALE} t={c.t} landed />
    </Shot>
  );
};

/** "exploded": the slap comes down… and the mosquito pops a split second before the hand lands. */
const POP_AT = 0.26;
const CONTACT_AT = 0.38;
const coldSlap: ShotFn = (c) => {
  // The same side angle as the landing, a little wider: the right fist swoops in from the top of the frame.
  const cam = move({ position: add(LFIST, [1.95, 0.55, 0.22]), target: add(LFIST, [0, 0.12, 0]) }, { position: add(LFIST, [1.8, 0.52, 0.2]), target: add(LFIST, [0, 0.12, 0]) }, c);
  const down = k01(c.lt, 0.02, CONTACT_AT);
  const lift = k01(c.lt, 0.7, 1.0) * 0.45;
  const pose = lerpPose(WINDUP, SLAP, down * (1 - lift));
  const popped = c.lt >= POP_AT;
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 300]} shadowSize={6} keyDir={[0.5, 0.5, 0.75]} shake={c.lt > CONTACT_AT && c.lt < CONTACT_AT + 0.12 ? 0.03 : 0}>
      <Swamp t={c.t} water={SUNSET_WATER} sun={SUN} />
      <Hero pose={{ ...pose, expression: c.lt > 0.6 ? "awe" : "neutral", blink: c.lt > 0.6 ? 0 : 0.45 }} position={HERO} />
      {!popped ? <Mosquito position={BUG_ON_HAND} yaw={Math.PI} scale={BUG_SCALE} t={c.t} landed /> : null}
      <PopBurst position={BUG_ON_HAND} k={c.lt - POP_AT} scale={BUG_SCALE * 1.6} seed="hookpop" floor={LFIST[1] + DIM.fistR * 0.6} />
    </Shot>
  );
};

/** "at the exact same time?": wide, the whole swamp sparkles as every swarm pops at once. */
const HOOK_SWARMS: { c: V3; s: V3; n: number }[] = [
  { c: [-3.5, 5, -14], s: [3, 2.2, 3], n: 400 },
  { c: [3, 6.5, -24], s: [4, 2.6, 4], n: 600 },
  { c: [-5, 8, -36], s: [5, 3, 5], n: 700 },
  { c: [2, 9.5, -50], s: [6, 3.5, 6], n: 800 },
  { c: [1.5, 4, -8], s: [1.8, 1.4, 1.8], n: 180 },
];
const coldWide: ShotFn = (c) => {
  const cam = move({ position: add(HERO, [5, 2.6, 17]), target: add(HERO, [-1.5, 4.5, -20]) }, { position: add(HERO, [4.2, 2.8, 15]), target: add(HERO, [-1.5, 4.8, -20]) }, c);
  const t0 = c.t - c.lt;
  const pose = mergePose(REST, { expression: "awe", headPitch: 0.3, headYaw: 0.4 - k01(c.lt, 0.3, 1.6) * 0.8, lShoulder: [0.3, 0.75], rShoulder: [0.3, 0.75], lElbow: 0.5, rElbow: 0.5 });
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 300]} shadowSize={20}>
      <Swamp t={c.t} water={SUNSET_WATER} sun={SUN} />
      <Hero pose={pose} position={HERO} yaw={Math.PI} />
      {HOOK_SWARMS.map((s, i) => (
        <Swarm key={i} center={s.c} size={s.s} count={s.n} t={c.t} popAt={t0 + 0.1 + i * 0.04} popSpread={1.1} seed={`hk${i}`} />
      ))}
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 trillions (sunset → dusk)

const BIG_SWARMS: { c: V3; s: V3; n: number }[] = [
  { c: [-6, 5, -18], s: [5, 3, 5], n: 900 },
  { c: [8, 6.5, -30], s: [6, 3.5, 6], n: 1000 },
  { c: [-14, 8, -44], s: [7, 4, 7], n: 1100 },
  { c: [18, 9, -55], s: [8, 4.5, 8], n: 1000 },
  { c: [3, 4, -9], s: [2.5, 2, 2.5], n: 300 },
];

/** "There are potentially trillions…": from behind Slavoski on the dock, dark clouds of mosquitoes over the swamp. */
const c1Clouds: ShotFn = (c) => {
  const cam = move({ position: add(HERO, [3.6, 3.2, 15]), target: [-2, 5.5, -26] }, { position: add(HERO, [3.2, 3.3, 13.5]), target: [-2, 6, -26] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 280]} shadowSize={20}>
      <Swamp t={c.t} water={SUNSET_WATER} sun={SUN} />
      <Hero pose={mergePose(REST, { headPitch: 0.25, headYaw: -0.2, expression: "worried" })} position={HERO} yaw={Math.PI} />
      {BIG_SWARMS.map((s, i) => (
        <Swarm key={i} center={s.c} size={s.s} count={s.n} t={c.t} seed={`bs${i}`} />
      ))}
    </Shot>
  );
};

/** "on our planet": the globe, amber specks of mosquito life on every continent. */
const c1Planet: ShotFn = (c) => {
  const cam = move({ position: [0, 1.2, 21], target: [0, -0.3, 0] }, { position: [0, 1.0, 19.5], target: [0, -0.3, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.9} keyDir={[0.8, 0.4, 0.6]}>
      <FacetedEarth radius={3} rotation={[0.35, 1.2 + c.t * 0.05, 0]} />
      <Swarm center={[0, 0, 0]} size={[3.3, 3.1, 3.3]} count={2600} t={c.t} body={0.07} color={P.amber} seed="planet" />
    </Shot>
  );
};

/** "within a single second": one mosquito in flight, close, against the sunset; a stopwatch card. */
const c1Second: ShotFn = (c) => {
  const cam = move({ position: [0.6, 0.35, 3.4], target: [0, 0, 0] }, { position: [0.45, 0.3, 2.9], target: [0, 0.02, 0] }, c);
  const secs = clamp01((c.lt - 0.1) / 1.4);
  return (
    <Shot
      mood="sunset"
      camera={cam}
      fog={false}
      shadows={false}
      keyDir={[0.4, 0.6, 0.8]}
      overlay={<CardLine text={`${secs.toFixed(2)} S`} sub="ONE SECOND" y={330} appearFrame={startFrame(c) + 3} />}
    >
      <group position={[0, -2, -40]}>
        <Swamp t={c.t} water={SUNSET_WATER} sun={SUN} dock={false} />
      </group>
      <Mosquito position={[Math.sin(c.lt * 2) * 0.05, Math.sin(c.lt * 5) * 0.04, 0]} yaw={Math.PI / 2 + 0.35} pitch={-0.08} scale={1} t={c.t} />
    </Shot>
  );
};

/** "every single one would burst": aerial over the swamp; a wave of pops runs through every swarm. */
const c1Wave: ShotFn = (c) => {
  const cam = move({ position: [9, 8, 20], target: [-1, 5.5, -30] }, { position: [8, 7.6, 17.5], target: [-1, 5.8, -30] }, c);
  const burst = c.t - c.lt + 1.3;
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 300]} shadowSize={40} light={0.9}>
      <Swamp t={c.t} water={SUNSET_WATER} sun={SUN} />
      <Hero pose={mergePose(REST, { headPitch: 0.4, expression: "alarm" })} position={HERO} yaw={Math.PI} />
      {BIG_SWARMS.map((s, i) => (
        <Swarm key={i} center={s.c} size={s.s} count={s.n} t={c.t} popAt={burst + Math.hypot(s.c[0], s.c[2]) * 0.006} popSpread={0.35} seed={`bs${i}`} />
      ))}
    </Shot>
  );
};

/** "into tiny pieces": the close-up mosquito bursts, in slow motion. */
const c1Pieces: ShotFn = (c) => {
  const cam = move({ position: [0.7, 0.45, 3.6], target: [0, 0, 0] }, { position: [0.8, 0.5, 4.4], target: [0, 0, 0] }, c);
  const popT = 0.12;
  return (
    <Shot mood="sunset" camera={cam} fog={false} shadows={false} keyDir={[0.4, 0.6, 0.8]}>
      <group position={[0, -2, -40]}>
        <Swamp t={c.t} water={DUSK_WATER} sun={SUN} dock={false} />
      </group>
      {c.lt < popT ? <Mosquito position={[0, 0, 0]} yaw={Math.PI / 2 + 0.35} pitch={-0.08} scale={1} t={c.t} /> : null}
      <PopBurst position={[0, 0, 0]} k={(c.lt - popT) * 0.45} scale={1.3} seed="slowmo" count={34} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 the great pop (dusk)

/** "Swamps would sound like…": low over the water, reeds close, pops crackling everywhere. */
const c2Crackle: ShotFn = (c) => {
  const cam = move({ position: [-3, 1.3, 6], target: [-1, 2.2, -20] }, { position: [-2.6, 1.2, 4.8], target: [-1, 2.3, -20] }, c);
  const t0 = c.t - c.lt;
  return (
    <Shot mood="sunset" camera={cam} fog={[30, 260]} shadowSize={20} light={0.85}>
      <Swamp t={c.t} water={DUSK_WATER} sun={SUN} dock={false} />
      <Reeds position={[-4.6, 0, 0.5]} seed="crk1" t={c.t} radius={1.0} height={3.4} />
      <Reeds position={[1.8, 0, -2]} seed="crk2" t={c.t} radius={0.8} height={2.8} />
      {[
        { c: [-2, 2.2, -12] as V3, s: [5, 1.6, 4] as V3 },
        { c: [4, 2.6, -20] as V3, s: [7, 2, 5] as V3 },
        { c: [-8, 3.0, -30] as V3, s: [9, 2.4, 6] as V3 },
      ].map((s, i) => (
        <Swarm key={i} center={s.c} size={s.s} count={420} t={c.t} body={0.06} popAt={t0 - 0.2} popSpread={1.6} seed={`ck${i}`} />
      ))}
    </Shot>
  );
};

/** "giant bowls of Rice Krispies": a giant plain cereal bowl in the swamp, puffs hopping and crackling. */
const BOWL_AT: V3 = [-4, -0.6, -22];
const c2Bowl: ShotFn = (c) => {
  const cam = move({ position: add(HERO, [5, 9, 13]), target: add(BOWL_AT, [0, 2.4, 0]) }, { position: add(HERO, [4.4, 9.4, 11]), target: add(BOWL_AT, [0, 2.6, 0]) }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 280]} shadowSize={30} light={0.9}>
      <Swamp t={c.t} water={DUSK_WATER} sun={SUN} />
      <CerealBowl position={BOWL_AT} t={c.t} />
      <Swarm center={add(BOWL_AT, [0, 6.5, 0])} size={[7, 1.2, 7]} count={240} t={c.t} body={0.12} popAt={c.t - c.lt} popSpread={2.2} seed="bowlspark" />
      <Hero pose={mergePose(REST, { expression: "awe", headPitch: 0.15, lShoulder: [0.2, 0.5], rShoulder: [0.2, 0.5] })} position={HERO} yaw={Math.atan2(BOWL_AT[0] - HERO[0], BOWL_AT[2] - HERO[2])} />
    </Shot>
  );
};

/** "Anyone standing near a mosquito swarm…": Slavoski on the bank, a swarm buzzing round his head… pop. */
const BANK: V3 = [0, DOCK.top, 9];
const SWARM_POP = 1.45;
const c2Swarm: ShotFn = (c) => {
  const head = headPosition(REST, BANK);
  const cam = move({ position: add(BANK, [1.2, 3.4, 9.5]), target: add(BANK, [0, 3.2, 0]) }, { position: add(BANK, [1.0, 3.5, 8.2]), target: add(BANK, [0, 3.3, 0]) }, c);
  const flinch = k01(c.lt, SWARM_POP, SWARM_POP + 0.15);
  const pose = mergePose(REST, {
    expression: c.lt > SWARM_POP ? "alarm" : "worried",
    headYaw: Math.sin(c.lt * 5) * 0.25 * (1 - flinch),
    lShoulder: [0.3 + flinch * 0.6, 0.3 + flinch * 0.5],
    rShoulder: [0.3 + flinch * 0.6, 0.3 + flinch * 0.5],
    lElbow: 0.4 + flinch * 1.1,
    rElbow: 0.4 + flinch * 1.1,
  });
  return (
    <Shot mood="sunset" camera={cam} fog={[30, 260]} shadowSize={14} light={0.85}>
      <Swamp t={c.t} water={DUSK_WATER} sun={SUN} />
      <Hero pose={pose} position={BANK} yaw={0.15} />
      <Swarm center={head} size={[1.7, 1.3, 1.7]} count={220} t={c.t} body={0.07} popAt={c.t - c.lt + SWARM_POP} popSpread={0.3} seed="headswarm" />
      <Remains pose={pose} position={BANK} yaw={0.15} amount={k01(c.lt, SWARM_POP + 0.05, SWARM_POP + 0.3)} />
    </Shot>
  );
};

/** "…would be covered in insect remains": medium close-up; he looks down at his speckled jacket. */
const c2Covered: ShotFn = (c) => {
  const pose = mergePose(REST, {
    expression: "worried",
    headPitch: -0.45 + k01(c.lt, 1.3, 1.7) * 0.45,
    headYaw: -0.1,
    lShoulder: [0.35, 0.55 + k01(c.lt, 1.3, 1.7) * 0.4],
    rShoulder: [0.35, 0.55 + k01(c.lt, 1.3, 1.7) * 0.4],
    lElbow: 0.9,
    rElbow: 0.9,
  });
  const head = headPosition(pose, BANK);
  const cam = move({ position: add(head, [0.5, -0.2, 6.6]), target: add(head, [0.05, -0.95, 0]) }, { position: add(head, [0.4, -0.25, 5.6]), target: add(head, [0.05, -0.95, 0]) }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[30, 260]} shadowSize={10} light={0.9} keyDir={[0.4, 0.6, 0.8]}>
      <Swamp t={c.t} water={DUSK_WATER} sun={SUN} />
      <Hero pose={pose} position={BANK} />
      <Remains pose={pose} position={BANK} amount={1} />
      {/* the last bits drifting down */}
      <Swarm center={add(head, [0, 0.6 - c.lt * 0.7, 0.3])} size={[1.6, 0.8, 1.0]} count={50} t={c.t} body={0.05} color="#2B2622" seed="drift" />
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 a healthier world (misty morning → bright village)

/** "But after the initial chaos": misty morning, Slavoski brushing the last specks off his jacket. */
const c3Morning: ShotFn = (c) => {
  const sweep = Math.sin(c.lt * 6) * 0.5 + 0.5;
  const base = mergePose(REST, { expression: "neutral", headPitch: -0.3 });
  const pose = reach(base, "r", add(BANK, [-0.35 + sweep * 0.7, 2.3, 0.72]), { position: BANK }).pose;
  const cam = move({ position: add(BANK, [3.5, 3.6, 12]), target: add(BANK, [0, 2.6, 0]) }, { position: add(BANK, [3.0, 3.5, 10.5]), target: add(BANK, [0, 2.7, 0]) }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[12, 120]} shadowSize={14} light={0.95}>
      <Swamp t={c.t} water="#5A6670" tree="#4A6250" />
      <Hero pose={pose} position={BANK} yaw={0.1} />
      <Remains pose={pose} position={BANK} yaw={0.1} amount={0.35 - k01(c.lt, 0, 1.8) * 0.25} seed="rem2" />
    </Shot>
  );
};

/** The village set (bright midday): houses, trees, a dirt path, hills; people come outside. */
const Village: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Ground color={P.grass} />
    <mesh position={[0, 0.01, -10]} rotation={[-Math.PI / 2, 0, 0.12]} receiveShadow>
      <planeGeometry args={[6, 120]} />
      <Flat color={P.landTan} />
    </mesh>
    <House position={[-14, 0, -18]} yaw={0.35} color="#E8DCC4" roof="#C8372D" lit={false} />
    <House position={[11, 0, -24]} yaw={-0.25} color="#D9B48A" roof="#24748F" lit={false} />
    <House position={[-3, 0, -40]} yaw={0.1} color="#C9D6E0" roof="#8A4A2C" lit={false} />
    <House position={[24, 0, -6]} yaw={-0.9} color="#E6C8B4" roof="#C8372D" lit={false} />
    <House position={[-26, 0, -4]} yaw={0.9} color="#D8E0C8" roof="#5A4A78" lit={false} />
    {([
      [-8, -26, 2.0],
      [6, -36, 2.2],
      [18, -18, 1.8],
      [-20, -30, 2.4],
      [-30, -14, 2.0],
      [30, -26, 2.2],
      [-12, 6, 1.6],
      [16, 8, 1.8],
    ] as [number, number, number][]).map(([x, z, s], i) => (
      <LeafyTree key={i} position={[x, 0, z]} scale={s} seed={`vt${i}`} />
    ))}
    {([
      [-9, -12],
      [7, -14],
      [-18, -8],
      [14, -4],
    ] as [number, number][]).map(([x, z], i) => (
      <Bush key={i} position={[x, 0, z]} size={1.6} seed={`vb${i}`} />
    ))}
    <HillRing radius={150} color="#4F7A4A" seed="vhill" />
    <Sky t={t} tint="day" seed="village" y={45} />
  </group>
);

const KIDS: { p: V3; seed: number; ph: number }[] = [
  { p: [-4, 0, -8], seed: 11, ph: 0 },
  { p: [3.5, 0, -11], seed: 12, ph: 0.4 },
  { p: [0, 0, -15], seed: 13, ph: 0.7 },
];

/** "humanity would experience something incredible": the sun breaks through over a waking village. */
const c3Village: ShotFn = (c) => {
  const cam = move({ position: [6, 5.5, 18], target: [-1, 3, -12] }, { position: [5, 5, 15.5], target: [-1, 3, -12] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 320]} shadowSize={40}>
      <Village t={c.t} />
      <Hero pose={mergePose(REST, { expression: "smile", headPitch: 0.15 })} position={[3.2, 0, 3]} yaw={-0.35} />
      {KIDS.map((k, i) => (
        <Hero key={i} pose={{ ...walkPose(c.lt * 1.8 + k.ph, 1), expression: "smile" }} position={[k.p[0] + Math.sin(c.lt + i) * 0.8, 0, k.p[2] + c.lt * 1.4]} scale={0.62} look={crowdLook(k.seed)} />
      ))}
      <Hero pose={walkPose(c.lt * 1.2 + 0.3, 0.8)} position={[-9, 0, -14 + c.lt * 1.0]} look={crowdLook(21)} />
      <Hero pose={walkPose(c.lt * 1.2, 0.8)} position={[10, 0, -16 + c.lt * 0.8]} yaw={-0.3} look={crowdLook(22)} />
    </Shot>
  );
};

/** The transmission diagram: a mosquito carries a germ from one villager to another along a dashed arc. */
const PA: V3 = [-4, 0, -1];
const PB: V3 = [4, 0, -10];
const ARC_A: V3 = [PA[0] + 0.4, 4.4, PA[2]];
const ARC_B: V3 = [PB[0] - 0.4, 4.4, PB[2]];
const ARC_LIFT = 3.6;
const DIAG_CAM_A: CameraSpec = { position: [1.5, 6.5, 26], target: [0, 4.4, -5] };
const DIAG_CAM_B: CameraSpec = { position: [1.2, 6.2, 23.5], target: [0, 4.6, -5] };
const Villagers: React.FC<{ worried?: boolean }> = ({ worried }) => (
  <>
    <Hero pose={mergePose(REST, { expression: worried ? "worried" : "neutral", headPitch: 0.25 })} position={PA} yaw={0.7} look={crowdLook(31)} />
    <Hero pose={mergePose(REST, { expression: worried ? "worried" : "neutral", headPitch: 0.25 })} position={PB} yaw={-0.9} look={crowdLook(32)} />
  </>
);
const bugOnArc = (u: number): { p: V3; yaw: number } => {
  const p = arcPoint(ARC_A, ARC_B, ARC_LIFT, u);
  const q = arcPoint(ARC_A, ARC_B, ARC_LIFT, Math.min(1, u + 0.01));
  return { p, yaw: Math.atan2(q[0] - p[0], q[2] - p[2]) };
};

/** "Diseases like malaria and dengue": the mosquito sets off with its passenger. */
const c3Diseases: ShotFn = (c) => {
  const u = 0.06 + k01(c.lt, 0, 2.6) * 0.42;
  const { p, yaw } = bugOnArc(u);
  return (
    <Shot
      mood="day"
      camera={move(DIAG_CAM_A, DIAG_CAM_B, c)}
      fog={[60, 320]}
      shadowSize={30}
      overlay={<CardLine text="MALARIA  ·  DENGUE" sub="SPREAD BY MOSQUITO BITES" y={300} appearFrame={startFrame(c) + 4} />}
    >
      <Village t={c.t} />
      <Villagers worried />
      <DashedArc a={ARC_A} b={ARC_B} lift={ARC_LIFT} progress={u} />
      <Mosquito position={p} yaw={yaw} scale={1.1} t={c.t} />
      <Germ position={add(p, [0, 0.55, -0.1])} r={0.32} t={c.t} />
    </Shot>
  );
};

/** "…would lose their primary method of transmission": the carrier pops mid-air; the chain breaks. */
const ARC_POP = 0.3;
const c3Break: ShotFn = (c) => {
  const u = 0.48 + Math.min(c.lt, ARC_POP) * 0.15;
  const { p, yaw } = bugOnArc(u);
  const popped = c.lt >= ARC_POP;
  const fall = popped ? (c.lt - ARC_POP) ** 2 * 4 : 0;
  return (
    <Shot
      mood="day"
      camera={lerpCam(DIAG_CAM_B, { position: [1.0, 6.0, 21.5], target: [0, 4.6, -5] }, c.lt / span(c.dur))}
      fog={[60, 320]}
      shadowSize={30}
      overlay={<CardLine text="CHAIN BROKEN" sub="NO MOSQUITO, NO BITE" y={300} appearFrame={startFrame(c) + Math.round((ARC_POP + 0.35) * 30)} accent="#7FD6A0" />}
    >
      <Village t={c.t} />
      <Villagers />
      <DashedArc a={ARC_A} b={ARC_B} lift={ARC_LIFT} progress={1} cut={k01(c.lt, ARC_POP, ARC_POP + 0.8)} />
      {!popped ? <Mosquito position={p} yaw={yaw} scale={1.1} t={c.t} /> : null}
      <PopBurst position={p} k={c.lt - ARC_POP} scale={1.6} seed="arcpop" />
      {fall < 4.4 ? <Germ position={add(p, [0, 0.55 - fall, -0.1])} r={0.32 * (1 - k01(c.lt, ARC_POP + 0.3, ARC_POP + 1.0) * 0.9)} t={c.t} /> : null}
    </Shot>
  );
};

/** "potentially saving hundreds of thousands of lives": kids playing football in the sunny village. */
const c3Lives: ShotFn = (c) => {
  const cam = move({ position: [-5, 4.2, 15], target: [1, 2.2, -6] }, { position: [-4.2, 4.0, 13], target: [1, 2.3, -6] }, c);
  const ballX = Math.sin(c.lt * 2.2) * 3.2;
  const ballY = 0.35 + Math.abs(Math.sin(c.lt * 4.4)) * 1.1;
  return (
    <Shot
      mood="day"
      camera={cam}
      fog={[60, 320]}
      shadowSize={30}
      overlay={<CardLine text="HUNDREDS OF THOUSANDS" sub="OF LIVES, EVERY YEAR" y={300} appearFrame={startFrame(c) + 4} />}
    >
      <Village t={c.t} />
      <mesh position={[ballX, ballY, -5]} castShadow>
        <icosahedronGeometry args={[0.35, 1]} />
        <Flat color="#F2EEE6" />
      </mesh>
      {[-1, 1].map((s, i) => (
        <Hero
          key={i}
          pose={{ ...walkPose(c.lt * 2.2 + i * 0.5, 0.9), expression: "smile", headYaw: -s * 0.4 }}
          position={[s * 4.4 + Math.sin(c.lt * 2.2) * 0.8, 0, -5 + s * 0.6]}
          yaw={-s * Math.PI / 2}
          scale={0.62}
          look={crowdLook(40 + i)}
        />
      ))}
      <Hero pose={{ ...walkPose(c.lt * 2.4 + 0.2, 1), expression: "smile" }} position={[1.5, 0, -10 + c.lt * 0.6]} scale={0.6} look={crowdLook(43)} />
      <Hero pose={mergePose(REST, { expression: "smile", lShoulder: [0.2, 0.3], rShoulder: [0.2, 0.3] })} position={[-6, 0, -9]} yaw={0.6} look={crowdLook(44)} />
      <Hero pose={mergePose(REST, { expression: "smile" })} position={[6.5, 0, -12]} yaw={-0.6} look={crowdLook(45)} />
    </Shot>
  );
};

/** "…every year": Slavoski and a kid waving, big smiles. */
const c3Wave: ShotFn = (c) => {
  const HP: V3 = [0, 0, 0];
  const KP: V3 = [2.2, 0, -0.6];
  const wave = Math.sin(c.lt * 9) * 0.3;
  const hero = mergePose(REST, { expression: "smile", rShoulder: [0.3, 2.35 + wave], rElbow: 0.4, headYaw: 0.1 });
  const kid = mergePose(REST, { expression: "smile", lShoulder: [0.3, 2.35 - wave], lElbow: 0.4 });
  const cam = move({ position: [1.4, 3.4, 14], target: [1.1, 2.7, 0] }, { position: [1.3, 3.3, 12.6], target: [1.1, 2.7, 0] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 320]} shadowSize={14}>
      <Village t={c.t} />
      <Hero pose={hero} position={HP} yaw={0.15} />
      <Hero pose={kid} position={KP} yaw={-0.3} scale={0.62} look={crowdLook(46)} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 hungry nature (grey pond afternoon)

const POND_WATER = "#4E5E66";
const Pond: React.FC<{ t: number; water?: string }> = ({ t, water = POND_WATER }) => <Swamp t={t} water={water} tree="#4A6250" dock={false} seed="pond" />;
const FROG_P: V3 = [0, 0.03, 0];

/** "However, nature wouldn't be celebrating": the frog on its lily pad, looking around at the empty air. */
const c4Frog: ShotFn = (c) => {
  const cam = move({ position: [0.8, 1.5, 5.2], target: [0, 1.0, 0] }, { position: [0.6, 1.4, 4.4], target: [0, 1.0, 0] }, c);
  const lookX = Math.sin(c.lt * 2.2) * 0.25;
  return (
    <Shot mood="overcast" camera={cam} fog={[14, 160]} shadowSize={6}>
      <Pond t={c.t} />
      <LilyPad position={[0, 0, 0]} r={1.4} />
      <Frog position={FROG_P} scale={1.5} face={{ brow: "worried", look: [lookX, 0.22] }} throat={0.5 + Math.sin(c.lt * 5) * 0.4} />
    </Shot>
  );
};

/** "Fish,": a fish pokes its nose out of the water and gulps at nothing. */
const c4Fish: ShotFn = (c) => {
  const F: V3 = [0, -0.45, 0];
  const cam = move({ position: [0.3, 2.2, 3.4], target: [0, 0.35, 0] }, { position: [0.25, 2.0, 3.0], target: [0, 0.35, 0] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[14, 160]} shadowSize={6}>
      <Pond t={c.t} />
      <Fish position={F} rotation={[-1.1, 0, 0]} scale={1.4} face={{ brow: "worried", look: [0, 0.25] }} mouth={0.5 + Math.sin(c.lt * 14) * 0.5} t={c.t} />
      <mesh position={[0, 0.02, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.68 + Math.sin(c.lt * 6) * 0.05, 16]} />
        <meshBasicMaterial color="#C8D8E0" transparent opacity={0.4} toneMapped={false} />
      </mesh>
    </Shot>
  );
};

/** "frogs,": the tongue shoots out… and catches nothing. */
const c4Tongue: ShotFn = (c) => {
  const cam = move({ position: [2.6, 1.6, 4.2], target: [0.2, 1.1, 0.6] }, { position: [2.4, 1.6, 3.8], target: [0.2, 1.1, 0.6] }, c);
  const tongue = c.lt < 0.12 ? c.lt / 0.12 : Math.max(0, 1 - (c.lt - 0.22) / 0.18);
  return (
    <Shot mood="overcast" camera={cam} fog={[14, 160]} shadowSize={6}>
      <Pond t={c.t} />
      <LilyPad position={[0, 0, 0]} r={1.4} />
      <Frog position={FROG_P} scale={1.5} face={{ brow: "worried", eyeOpen: 1.25, look: [0, 0.3] }} tongue={tongue} reach={2.4} aim={[0, 0.7, 1]} mouth={tongue > 0 ? 0.8 : 0} />
    </Shot>
  );
};

/** "spiders,": a spider alone in its empty web. */
const WEB: V3 = [-3, 2.4, -1];
const c4Spider: ShotFn = (c) => {
  const cam = move({ position: add(WEB, [0.4, 0.1, 4.3]), target: WEB }, { position: add(WEB, [0.3, 0.1, 3.7]), target: WEB }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[14, 160]} shadowSize={6}>
      <Pond t={c.t} />
      <Reeds position={add(WEB, [-2.4, -2.4, -0.2])} count={4} radius={0.3} height={5} seed="webl" />
      <Reeds position={add(WEB, [2.4, -2.4, -0.2])} count={4} radius={0.3} height={5} seed="webr" />
      <Web position={WEB} r={2.1} />
      <Spider position={add(WEB, [0, -0.1, 0.08])} scale={0.85} face={{ brow: "worried", look: [Math.sin(c.lt * 4) * 0.25, 0] }} t={c.t} />
    </Shot>
  );
};

/** "and other animals would suddenly lose a source of food": the whole pond looks up at an empty sky. */
const c4Pond: ShotFn = (c) => {
  const cam = move({ position: [2.2, 1.9, 8.5], target: [0, 2.4, -6] }, { position: [1.9, 1.8, 7.4], target: [0, 2.5, -6] }, c);
  const up = { brow: "worried" as const, look: [0, 0.3] as [number, number] };
  return (
    <Shot mood="overcast" camera={cam} fog={[14, 160]} shadowSize={16}>
      <Pond t={c.t} />
      <LilyPad position={[0, 0, 0]} r={1.4} />
      <Frog position={FROG_P} scale={1.5} face={up} throat={0.4 + Math.sin(c.lt * 4) * 0.3} />
      <LilyPad position={[-1.7, 0, -5]} r={1.1} />
      <Frog position={[-1.7, 0.03, -5]} scale={1.2} yaw={0.4} face={up} />
      <LilyPad position={[2.0, 0, -9]} r={1.1} />
      <Frog position={[2.0, 0.03, -9]} scale={1.2} yaw={-0.5} face={up} />
      <Fish position={[1.5, -0.45, -2.2]} rotation={[-1.1, -0.3, 0]} scale={1.1} face={up} mouth={0.5 + Math.sin(c.lt * 12) * 0.5} t={c.t} />
      {/* a crow on a post */}
      <mesh position={[-2.4, 1.6, -12]} castShadow>
        <BoxG args={[0.35, 3.6, 0.35]} />
        <Flat color="#5A4636" />
      </mesh>
      <Bird kind="crow" position={[-2.4, 3.4, -12]} scale={1.5} yaw={0.6} headPitch={0.6} face={up} />
      <Reeds position={[0.6, 0, -16.2]} count={4} radius={0.3} height={6} seed="webl2" />
      <Reeds position={[4.6, 0, -16.2]} count={4} radius={0.3} height={6} seed="webr2" />
      <Web position={[2.6, 3.6, -16]} r={1.8} />
      <Spider position={[2.6, 3.5, -15.92]} scale={0.75} face={up} t={c.t} />
    </Shot>
  );
};

/** The orchid bank (grass at the water's edge). */
const ORCHID: V3 = [-6, 0, 1];
const Bank: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[-14, -0.12, 2]} receiveShadow>
      <BoxG args={[18, 0.3, 16]} />
      <Flat color={P.grass} />
    </mesh>
    <GrassTufts area={[-11, -4.6, -3, 6]} count={260} growth={1} height={0.9} seed="bankgrass" y={0.03} />
    <Reeds position={[-4.4, 0, -1.6]} count={6} radius={0.5} height={2.6} seed="bankreed" t={t} />
  </group>
);

/** "Certain plants that rely on mosquitoes for pollination": a ghost of the missing pollinator, fading. */
const c4Orchid: ShotFn = (c) => {
  const cam = move({ position: add(ORCHID, [0.9, 1.7, 5.0]), target: add(ORCHID, [0, 1.55, 0]) }, { position: add(ORCHID, [0.8, 1.65, 4.3]), target: add(ORCHID, [0, 1.6, 0]) }, c);
  const k = k01(c.lt, 0, 2.2);
  const ghost = 0.55 * (1 - k01(c.lt, 1.2, 2.4));
  return (
    <Shot
      mood="overcast"
      camera={cam}
      fog={[14, 160]}
      shadowSize={6}
      overlay={<CardLine text="BLUNT-LEAF ORCHID" sub="POLLINATED BY MOSQUITOES" y={300} appearFrame={startFrame(c) + 4} />}
    >
      <Pond t={c.t} />
      <Bank t={c.t} />
      <Orchid position={ORCHID} scale={1.2} />
      {ghost > 0.01 ? <Mosquito position={add(ORCHID, [1.4 - k * 1.1, 2.6 - k * 0.3, 0.4])} yaw={-Math.PI / 2} scale={0.5} t={c.t} ghost={ghost} /> : null}
    </Shot>
  );
};

/** "…could struggle to reproduce": the orchid wilts and drops its flowers. */
const c4Wilt: ShotFn = (c) => {
  const cam = move({ position: add(ORCHID, [0.8, 1.65, 4.3]), target: add(ORCHID, [0, 1.6, 0]) }, { position: add(ORCHID, [0.7, 1.5, 3.9]), target: add(ORCHID, [0, 1.3, 0]) }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[14, 160]} shadowSize={6} light={0.92}>
      <Pond t={c.t} />
      <Bank t={c.t} />
      <Orchid position={ORCHID} scale={1.2} wilt={k01(c.lt, 0.1, 1.5)} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 nature adapts (a summer morning time-lapse)

/** "But surprisingly,": morning light; the frog's eyes snap wide; something is buzzing again. */
const c5Perk: ShotFn = (c) => {
  const cam = move({ position: [0.5, 1.5, 4.6], target: [0, 1.05, 0] }, { position: [0.4, 1.45, 3.9], target: [0, 1.05, 0] }, c);
  const perk = k01(c.lt, 0.35, 0.55);
  return (
    <Shot mood="dawn" camera={cam} fog={[30, 220]} shadowSize={6}>
      <Pond t={c.t} water="#4A5A72" />
      <LilyPad position={[0, 0, 0]} r={1.4} />
      <Frog position={FROG_P} scale={1.5} face={{ brow: perk > 0.5 ? "flat" : "worried", eyeOpen: 1 + perk * 0.35, look: [0.15 * perk, 0.25 * perk] }} />
      <Swarm center={[1.6, 2.4, -1.5]} size={[0.9, 0.6, 0.9]} count={30} t={c.t} body={0.05} color="#CFC8B0" seed="first" />
    </Shot>
  );
};

/** "many ecosystems could eventually adapt": a time-lapse; the sun sweeps over, grass and reeds grow back. */
const c5Lapse: ShotFn = (c) => {
  const k = clamp01(c.lt / 2.4);
  const a = -1.1 + k * 2.2;
  const cam = move({ position: [6, 6.5, 18], target: [-1, 1.5, -8] }, { position: [5.2, 6, 16], target: [-1, 1.5, -8] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[40, 260]} shadowSize={40} keyDir={[Math.sin(a), 0.75, Math.cos(a) * 0.6]} overlay={<CardLine text="YEARS LATER" y={300} appearFrame={startFrame(c) + 3} />}>
      <Pond t={c.t * 6} water="#3E6E82" />
      <Sky t={c.t} tint="day" seed="lapse" speed={60} />
      <GrassTufts area={[-12, -3, 2, 9]} count={220} growth={0.3 + k * 0.7} height={1.2} seed="lapsegrass" y={0.02} />
      <mesh position={[-8, -0.1, 5.5]} receiveShadow>
        <BoxG args={[10, 0.24, 7]} />
        <Flat color={P.grass} />
      </mesh>
      <LilyPad position={[0, 0, 0]} r={1.4} flower />
      <Frog position={FROG_P} scale={1.5} face={{ brow: "flat", look: [0, 0.2] }} />
      <Swarm center={[-2, 2.6, -4]} size={[3, 1.2, 3]} count={Math.round(60 + k * 260)} t={c.t} body={0.07} color="#CFC8B0" seed="midgecloud" />
    </Shot>
  );
};

/** "with other insects filling the gap": midges and dragonflies over the pond; the frog finally catches one. */
const CATCH_AT = 0.9;
const c5Gap: ShotFn = (c) => {
  const cam = move({ position: [2.6, 1.9, 5.4], target: [0.3, 1.5, 0] }, { position: [2.3, 1.8, 4.8], target: [0.3, 1.6, 0] }, c);
  const aim: V3 = [0.35, 0.8, 1];
  const reachLen = 2.2;
  const tongue = c.lt < CATCH_AT ? 0 : c.lt < CATCH_AT + 0.1 ? (c.lt - CATCH_AT) / 0.1 : Math.max(0, 1 - (c.lt - CATCH_AT - 0.18) / 0.16);
  const tip = frogTongueTip(FROG_P, 0, 1.5, aim, reachLen, 1);
  const caught = c.lt > CATCH_AT + 0.1;
  const tipNow = frogTongueTip(FROG_P, 0, 1.5, aim, reachLen, tongue);
  return (
    <Shot mood="day" camera={cam} fog={[40, 260]} shadowSize={8}>
      <Pond t={c.t} water="#3E6E82" />
      <Sky t={c.t} tint="day" seed="gap" />
      <LilyPad position={[0, 0, 0]} r={1.4} flower />
      <Frog
        position={FROG_P}
        scale={1.5}
        face={{ brow: caught && tongue <= 0 ? "smug" : "flat", eyeOpen: caught && tongue <= 0 ? 0.55 : 1.15, look: caught ? [0, 0] : [0.15, 0.3] }}
        tongue={tongue}
        reach={reachLen}
        aim={aim}
        mouth={tongue > 0 ? 0.8 : 0}
        throat={caught && tongue <= 0 ? 0.6 : 0}
      />
      {/* the midge it catches: hovering at the tongue's reach, then riding the tongue back */}
      {!caught ? (
        <mesh position={add(tip, [Math.sin(c.lt * 9) * 0.05, Math.sin(c.lt * 11) * 0.05, 0])}>
          <IcoMidge />
        </mesh>
      ) : tongue > 0 ? (
        <mesh position={tipNow}>
          <IcoMidge />
        </mesh>
      ) : null}
      <Swarm center={[1.0, 2.8, -1.6]} size={[1.6, 0.9, 1.6]} count={90} t={c.t} body={0.06} color="#CFC8B0" seed="midges" />
      <Dragonfly position={[-1.8 + Math.sin(c.lt * 1.6) * 1.4, 2.4 + Math.sin(c.lt * 3) * 0.2, -1.5]} yaw={Math.PI / 2 + Math.cos(c.lt * 1.6) * 0.6} scale={0.9} t={c.t} />
      <Dragonfly position={[3.4 - c.lt * 1.2, 3.1, -4]} yaw={-Math.PI / 2} scale={0.8} t={c.t + 0.3} color="#C8372D" />
    </Shot>
  );
};
const IcoMidge: React.FC = () => (
  <>
    <icosahedronGeometry args={[0.07, 0]} />
    <meshBasicMaterial color="#3A3530" />
  </>
);

// ---------------------------------------------------------------- 06 quiet summer (golden evening → 3 a.m. → fireworks)

const LOUNGE_POSE = (() => {
  const p = mergePose(REST, { lHip: [1.2, 0.12], rHip: [1.2, 0.12], lKnee: 0.95, rKnee: 0.95, lean: -0.25, lShoulder: [0.1, 0.45], rShoulder: [0.1, 0.45], lElbow: 0.9, rElbow: 0.9 });
  return { ...p, bob: groundedBob(p) };
})();
/** Seat top under his thighs (thigh underside ≈ hip − 0.28). */
const LOUNGE_SEAT = DIM.hipY + LOUNGE_POSE.bob - 0.3;
const CHAIR: V3 = [3.4, 0, 1.2];
const CHAIR_YAW = -0.55;

const BENCH_POSE = sittingPose({ lShoulder: [0.7, 0.1], rShoulder: [0.7, 0.1], lElbow: 1.2, rElbow: 1.2 });
const BENCH_TOP = DIM.hipY + BENCH_POSE.bob - 0.3;
const TABLE_AT: V3 = [-3, 0, -3];
/** Friends on the far bench (facing +z, toward the camera side). */
const FRIENDS: { x: number; seed: number }[] = [
  { x: -1.4, seed: 51 },
  { x: 1.3, seed: 52 },
];
const friendPos = (x: number): V3 => [TABLE_AT[0] + x, 0, TABLE_AT[2] - TABLE.benchZ + 0.05];

/** The backyard on a golden summer evening: house, fence, trees, string lights, table, grill. */
const Backyard: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Ground color="#5E8A4C" />
    <House position={[-2, 0, -22]} scale={1.2} color="#E6D2B4" roof="#8A4A2C" lit />
    <House position={[-26, 0, -26]} yaw={0.5} color="#C9D6E0" roof="#24748F" lit />
    <House position={[22, 0, -28]} yaw={-0.4} color="#D9B48A" roof="#C8372D" lit />
    <Fence x0={-20} x1={20} z={-13} />
    <Fence x0={-20} x1={20} z={-13} />
    {([
      [-14, -8, 2.0],
      [15, -6, 2.2],
      [-20, 4, 1.8],
      [21, 8, 2.0],
      [10, -16, 2.4],
      [-12, -18, 2.6],
    ] as [number, number, number][]).map(([x, z, s], i) => (
      <LeafyTree key={i} position={[x, 0, z]} scale={s} seed={`by${i}`} />
    ))}
    {([
      [-9, -11],
      [9, -11],
      [-17, -2],
      [17, 0],
    ] as [number, number][]).map(([x, z], i) => (
      <Bush key={i} position={[x, 0, z]} size={1.5} seed={`bb${i}`} />
    ))}
    {/* light poles and two strings of bulbs */}
    {([
      [-8, -6],
      [8, -6],
      [-8, 5],
    ] as [number, number][]).map(([x, z], i) => (
      <mesh key={i} position={[x, 2.9, z]} castShadow>
        <BoxG args={[0.18, 5.8, 0.18]} />
        <Flat color="#5A4636" />
      </mesh>
    ))}
    <StringLights a={[-8, 5.7, -6]} b={[8, 5.7, -6]} sag={0.9} bulbs={14} />
    <StringLights a={[-8, 5.7, -6]} b={[-8, 5.7, 5]} sag={0.7} bulbs={10} />
    <PicnicTable position={TABLE_AT} bench={BENCH_TOP} />
    <Grill position={[4.5, 0, -7]} t={t} />
    <HillRing radius={160} color="#4A6A44" seed="byhill" />
    <Sky t={t} tint="sunset" seed="yard" y={42} />
  </group>
);

/** "And because mosquitoes would no longer exist,": the wide backyard, friends at the table. */
const c6Yard: ShotFn = (c) => {
  const cam = move({ position: [8, 4.6, 17.5], target: [1.0, 2.2, -1.2] }, { position: [7.3, 4.4, 15.9], target: [1.0, 2.3, -1.2] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[50, 300]} shadowSize={30} keyDir={[-0.6, 0.35, -0.7]}>
      <Backyard t={c.t} />
      {FRIENDS.map((f, i) => (
        <Hero key={i} pose={{ ...BENCH_POSE, expression: "smile", headYaw: i ? -0.3 : 0.3 }} position={friendPos(f.x)} look={crowdLook(f.seed)} />
      ))}
      <LawnChair position={CHAIR} yaw={CHAIR_YAW} seat={LOUNGE_SEAT} />
      <Hero pose={{ ...LOUNGE_POSE, expression: "relief" }} position={CHAIR} yaw={CHAIR_YAW} />
    </Shot>
  );
};

/** "humanity could finally enjoy summer evenings": Slavoski in his lawn chair, eyes closed, at peace. */
const c6Relax: ShotFn = (c) => {
  const head = headPosition(LOUNGE_POSE, CHAIR, CHAIR_YAW);
  const cam = move({ position: add(head, [-3.6, 0.6, 5.2]), target: add(head, [0.2, -0.6, 0]) }, { position: add(head, [-3.1, 0.5, 4.5]), target: add(head, [0.2, -0.55, 0]) }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[50, 300]} shadowSize={12} keyDir={[-0.6, 0.35, -0.7]}>
      <Backyard t={c.t} />
      <LawnChair position={CHAIR} yaw={CHAIR_YAW} seat={LOUNGE_SEAT} />
      <Hero pose={{ ...LOUNGE_POSE, expression: "relief", blink: 1, headPitch: 0.15 }} position={CHAIR} yaw={CHAIR_YAW} />
    </Shot>
  );
};

/** "without constantly slapping themselves": a friend's hand flies up to slap his neck… nothing there. */
const SLAPPER = friendPos(FRIENDS[1].x);
const NECK_TARGET = add(headPosition(BENCH_POSE, SLAPPER), [-0.82, -0.58, 0.05]);
const SLAP_REFLEX = reach(BENCH_POSE, "r", NECK_TARGET, { position: SLAPPER }).pose;
const c6Reflex: ShotFn = (c) => {
  const head = headPosition(BENCH_POSE, SLAPPER);
  const cam = move({ position: add(head, [-0.6, 0.0, 6.4]), target: add(head, [0, -0.75, 0]) }, { position: add(head, [-0.5, -0.05, 5.6]), target: add(head, [0, -0.75, 0]) }, c);
  const up = k01(c.lt, 0.05, 0.35) * (1 - k01(c.lt, 1.5, 2.0));
  const pose = lerpPose(BENCH_POSE, SLAP_REFLEX, up);
  const expr = c.lt < 0.4 ? "neutral" : c.lt < 1.2 ? "awe" : "smile";
  return (
    <Shot mood="sunset" camera={cam} fog={[50, 300]} shadowSize={12} keyDir={[-0.6, 0.35, 0.7]}>
      <Backyard t={c.t} />
      <Hero pose={{ ...pose, expression: expr, headYaw: c.lt > 0.5 && c.lt < 1.3 ? -0.35 : 0 }} position={SLAPPER} look={crowdLook(FRIENDS[1].seed)} />
      <Hero pose={{ ...BENCH_POSE, expression: "smile", headYaw: 0.4 }} position={friendPos(FRIENDS[0].x)} look={crowdLook(FRIENDS[0].seed)} />
    </Shot>
  );
};

/** "No more itchy bites,": the bug spray and the fly swatter drop into the bin. */
const BIN_AT: V3 = [9, 0, -1];
const c6Bin: ShotFn = (c) => {
  const cam = move({ position: add(BIN_AT, [2.0, 4.4, 7.6]), target: add(BIN_AT, [0, 1.9, 0]) }, { position: add(BIN_AT, [1.8, 4.2, 6.8]), target: add(BIN_AT, [0, 1.9, 0]) }, c);
  const drop = (t0: number, from: number, to: number) => {
    const k = Math.max(0, c.lt - t0);
    return Math.max(to, from - 9.8 * k * k * 0.5);
  };
  const canY = drop(0.05, 5.4, 0.12);
  const swatY = drop(0.3, 5.0, 0.12);
  return (
    <Shot mood="sunset" camera={cam} fog={[50, 300]} shadowSize={8} keyDir={[-0.6, 0.45, 0.7]}>
      <Backyard t={c.t} />
      <TrashBin position={BIN_AT} />
      <SprayCan position={add(BIN_AT, [-0.3, canY, 0.1])} rotation={[0.2 * Math.min(1, (5.4 - canY) / 5), 0, 0.3]} />
      <Swatter position={add(BIN_AT, [0.25, swatY, -0.1])} rotation={[0, 0.4, -0.18]} />
    </Shot>
  );
};

/** Slavoski asleep in bed (lying on his back): the hero rotated -90° about X, head on the pillow. */
/** Root height: the back of the head (r 0.68) rests on the bedroom's pillow (top ≈ 1.47); the fat duvet hides the gap under the torso. */
const SLEEP_ROOT: V3 = [BED.x, 2.15, 0.4];
const SLEEP_POSE = mergePose(REST, { expression: "relief", blink: 1, lShoulder: [0.05, 0.08], rShoulder: [0.05, 0.08] });
const SLEEP_HEAD: V3 = [BED.x, SLEEP_ROOT[1], SLEEP_ROOT[2] - (DIM.hipY + DIM.headY)];
const Sleeper: React.FC = () => (
  <group>
    <group position={SLEEP_ROOT} rotation={[-Math.PI / 2, 0, 0]}>
      <Hero pose={SLEEP_POSE} />
    </group>
    {/* a fat duvet up to his chin (top 2.62, above the torso front at 2.51 and the sneaker toes) */}
    <mesh position={[BED.x, 1.84, -0.52]} castShadow receiveShadow>
      <BoxG args={[3.12, 1.56, 3.66]} />
      <Flat color="#4E5E8A" />
    </mesh>
    <mesh position={[BED.x, 2.5, -2.3]} castShadow>
      <BoxG args={[3.14, 0.3, 0.3]} />
      <Flat color="#E9E4DA" />
    </mesh>
  </group>
);

/** "no more buzzing next to your ear at three in the morning": 3:00, perfectly quiet, fast asleep. */
const c6Sleep: ShotFn = (c) => {
  // From the foot of the bed, high: his face upright on the pillow, the 3:00 clock on the nightstand beside him.
  const cam = move({ position: [1.4, 7.6, 2.6], target: [1.5, 1.9, -3.0] }, { position: [1.4, 7.3, 2.1], target: [1.5, 1.9, -3.0] }, c);
  const zp = project(add(SLEEP_HEAD, [-0.3, 0.9, -0.2]), cam, c.width, c.height);
  return (
    <Shot
      mood="night"
      camera={cam}
      fog={false}
      light={0.45}
      shadowSize={8}
      overlay={
        <>
          {[0, 1, 2].map((i) => {
            const k = ((c.lt * 0.45 + i / 3) % 1 + 1) % 1;
            return (
              <div
                key={i}
                style={{ position: "absolute", left: zp.x - k * 110, top: zp.y - k * 240, fontFamily: FONT, fontWeight: 700, fontSize: 40 + k * 40, color: P.cream, opacity: Math.sin(k * Math.PI) * 0.85, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}
              >
                z
              </div>
            );
          })}
        </>
      }
    >
      <Bedroom lampOn={false} />
      <Sleeper />
      {/* on the nightstand top (1.1), in front of the lamp stem, under its shade (bottom 1.525) */}
      <BedsideClock position={[0.25, 1.1, -2.98]} yaw={0.15} text="3:00" />
      <pointLight position={[-4.5, 3.6, -0.6]} color="#8FB3D9" intensity={10} distance={12} decay={2} />
    </Shot>
  );
};

/** "For once, an explosion…": fireworks over the night lake, Slavoski on the dock from behind. */
const FIREWORKS: { at: number; burst: V3; color: string }[] = [
  { at: -0.2, burst: [-10, 30, -70], color: P.amber },
  { at: 0.5, burst: [12, 36, -80], color: "#FF6A8A" },
  { at: 1.1, burst: [-2, 42, -90], color: "#7FD6FF" },
  { at: 1.8, burst: [-18, 28, -65], color: "#9BE07A" },
  { at: 2.4, burst: [8, 32, -72], color: P.amber },
  { at: 3.0, burst: [-6, 38, -85], color: "#FF6A8A" },
];
const Fireworks: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => (
  <>
    {FIREWORKS.map((f, i) => (
      <Firework key={i} from={[f.burst[0] * 0.8, 0, f.burst[2] + 10]} burst={f.burst} t={t} at={t0 + f.at} color={f.color} seed={`fw${i}`} />
    ))}
  </>
);
/** Absolute time the fireworks start (the first shot of the finale), shared by both finale shots. */
const fwStart = (c: ShotCtx, words: Caption[]) => {
  const w = words.find((x) => x.text.trim().toLowerCase().startsWith("once"));
  return w ? w.startMs / 1000 - 0.35 : c.t - c.lt;
};
const c6Fireworks: ShotFn = (c) => {
  const cam = move({ position: add(HERO, [0.4, 2.4, 11]), target: [0, 20, -80] }, { position: add(HERO, [0.3, 2.3, 9.8]), target: [0, 22, -80] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[80, 400]} shadowSize={20} light={0.6}>
      <Swamp t={c.t} water="#141A33" />
      <Fireworks t={c.t} t0={fwStart(c, c.words)} />
      <Hero pose={mergePose(REST, { headPitch: 0.35, expression: "awe" })} position={HERO} yaw={Math.PI} />
    </Shot>
  );
};

/** "…might actually make the world a better place": his face lit by the fireworks, smiling. */
const c6Smile: ShotFn = (c) => {
  const head = headPosition(REST, HERO);
  const cam = move({ position: add(head, [0.5, -0.3, 6.6]), target: add(head, [0.0, 0.5, -10]) }, { position: add(head, [0.4, -0.3, 5.8]), target: add(head, [0.0, 0.6, -10]) }, c);
  const t0 = fwStart(c, c.words);
  const pulse = FIREWORKS.reduce((acc, f) => {
    const k = c.t - (t0 + f.at + 0.7);
    return k > 0 && k < 1.6 ? Math.max(acc, 1 - k / 1.6) : acc;
  }, 0);
  return (
    <Shot mood="night" camera={cam} fog={[80, 400]} shadowSize={10} light={0.7}>
      <Swamp t={c.t} water="#141A33" />
      <Fireworks t={c.t} t0={t0} />
      <Hero pose={mergePose(REST, { headPitch: 0.25, expression: "smile" })} position={HERO} yaw={0.15} />
      <pointLight position={add(head, [1.5, 3, -4])} color="#FFB070" intensity={10 + pulse * 30} distance={14} decay={2} />
      <Halo position={add(HERO, [0, 0.3, 0])} size={1} color="#FFFFFF" opacity={0} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Shorts cover: Slavoski mid-slap, alarmed, as a big mosquito bursts right in front of him. */
export const thumbShot: ShotFn = () => {
  const head = headPosition(WINDUP, HERO);
  // The head sits below the title block (grid-safe: text ends near y ≈ 660), the pop flashes beside his face.
  const cam: CameraSpec = { position: add(head, [0.7, 0.35, 6.6]), target: add(head, [0.15, 0.55, 0]) };
  return (
    <Shot mood="sunset" camera={cam} fog={[40, 300]} shadowSize={8} keyDir={[0.5, 0.5, 0.75]}>
      <Swamp t={2} water={SUNSET_WATER} sun={SUN} />
      <Hero pose={{ ...WINDUP, expression: "alarm", blink: 0, headPitch: 0, headYaw: 0.25 }} position={HERO} />
      <PopBurst position={add(head, [1.15, -0.35, 1.0])} k={0.07} scale={0.75} seed="thumbpop" count={30} />
      <Swarm center={add(HERO, [0, 6, -14])} size={[9, 4, 6]} count={600} t={2} popAt={1.75} popSpread={0.6} seed="thumbsw" />
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldLand },
    { cue: "if every", fn: coldWind },
    { cue: "exploded", fn: coldSlap },
    { cue: "the exact", fn: coldWide },
  ],
  c1: [
    { cue: null, fn: c1Clouds },
    { cue: "on our planet", fn: c1Planet },
    { cue: "within a single", fn: c1Second },
    { cue: "every single one", fn: c1Wave },
    { cue: "into tiny", fn: c1Pieces },
  ],
  c2: [
    { cue: null, fn: c2Crackle },
    { cue: "giant bowls", fn: c2Bowl },
    { cue: "Anyone", fn: c2Swarm },
    { cue: "would be covered", fn: c2Covered },
  ],
  c3: [
    { cue: null, fn: c3Morning },
    { cue: "humanity would", fn: c3Village },
    { cue: "Diseases", fn: c3Diseases },
    { cue: "their primary", fn: c3Break },
    { cue: "potentially saving", fn: c3Lives },
    { cue: "lives every", fn: c3Wave },
  ],
  c4: [
    { cue: null, fn: c4Frog },
    { cue: "Fish", fn: c4Fish },
    { cue: "frogs", fn: c4Tongue },
    { cue: "spiders", fn: c4Spider },
    { cue: "and other animals", fn: c4Pond },
    { cue: "Certain plants", fn: c4Orchid },
    { cue: "could struggle", fn: c4Wilt },
  ],
  c5: [
    { cue: null, fn: c5Perk },
    { cue: "many ecosystems", fn: c5Lapse },
    { cue: "with other insects", fn: c5Gap },
  ],
  c6: [
    { cue: null, fn: c6Yard },
    { cue: "humanity could", fn: c6Relax },
    { cue: "without constantly", fn: c6Reflex },
    { cue: "No more itchy", fn: c6Bin },
    { cue: "no more buzzing", fn: c6Sleep },
    { cue: "For once", fn: c6Fireworks },
    { cue: "might actually", fn: c6Smile },
  ],
};
