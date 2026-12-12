/**
 * Shots for "What If Every Ocean Drained Overnight?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook starts on a moonlit beach, not on Earth from space: the sea pulls away from Slavoski's
 * sneakers and keeps going. Light arc: moonlit night → dawn → midday → afternoon → sunset in the deep →
 * dusk with the creatures → sunset at the trench → a cloudless week → scorching day and frozen night →
 * space → a dusty red end.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { Building, StreetSet } from "../../slavoski/city";
import { BoxG, CylG, IcoG } from "../../slavoski/detail";
import { SmokeCluster } from "../../slavoski/fx";
import { FONT } from "../../slavoski/fonts";
import { crowdLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Clouds, LeafyTree } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { groundedBob, handPosition, Hero, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel } from "../../slavoski/screens";
import { FacetedEarth, FacetedMoon } from "../../slavoski/space";
import { lerpCam, project, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { DashedLine } from "../black-hole/props";
import { HillRing, House } from "../no-work-2036/props";
import { ContainerShip, Lighthouse, Mountain } from "../satellites-dark/props";
import { Barn, Silo } from "../smart-animals/props";
import { CITY } from "../ww3-countdown/props";
import {
  Anglerfish,
  BigLabel,
  Boat,
  cliffBlock,
  Bridge,
  Cliffs,
  CrackedField,
  drawNoRain,
  Fish,
  FishScatter,
  GiantSquid,
  HarbourWall,
  KM,
  Liner,
  Plankton,
  Puddles,
  RedPlanet,
  RetreatingSea,
  River,
  Rocks,
  Ruler,
  Seabed,
  Seg,
  Signpost,
  Starfish,
  Thermometer,
  TrenchSection,
  TrenchWall,
  TreasureChest,
  Wreck,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fwd = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

const CLOUD = { day: "#F4F6FA", dawn: "#C9B8D6", sunset: "#F7C0A0" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string; opacity?: number; scale?: number }> = ({
  t,
  tint,
  y = 45,
  radius = 200,
  count = 14,
  seed = "sky",
  opacity = 1,
  scale = 1,
}) => (opacity > 0.01 ? <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} opacity={opacity} scale={scale} /> : null);

/** The sun as a glowing disc with a halo, far away in direction `dir`. */
const Sun: React.FC<{ at: V3; size?: number; color?: string }> = ({ at, size = 14, color = "#FFF2C8" }) => (
  <group>
    <mesh position={at}>
      <circleGeometry args={[size, 14]} />
      <Glow color={color} fog={false} />
    </mesh>
    <Halo position={[at[0], at[1], at[2] + 1]} size={size * 9} color="#FFE2A0" opacity={0.55} />
  </group>
);

/** Far seamounts: the ocean's hidden mountains, now standing in the open. */
const Seamounts: React.FC<{ color?: string; radius?: number; seed?: string }> = ({ color = "#5A5058", radius = 420, seed = "smt" }) => (
  <group>
    <HillRing radius={radius} count={16} color={color} seed={seed} y={-6} />
    <HillRing radius={radius * 1.5} count={12} color={new THREE.Color(color).multiplyScalar(0.85).getStyle()} seed={`${seed}2`} y={-10} />
  </group>
);

/** Metal detector in the hero's right hand, sweeping the ground in front. */
const Detector: React.FC<{ pose: Pose; pos: V3; yaw: number; sweep?: number }> = ({ pose, pos, yaw, sweep = 0 }) => {
  const hand = handPosition(pose, "r", pos, yaw);
  const f = fwd(yaw + sweep);
  const tip: V3 = [hand[0] + f[0] * 1.5, 0.32, hand[2] + f[2] * 1.5];
  return (
    <group>
      <Seg a={hand} b={tip} r0={0.04} color="#3A3E48" sides={5} />
      <mesh position={tip}>
        <CylG args={[0.34, 0.34, 0.06, 10]} />
        <Flat color="#1E2028" />
      </mesh>
      <mesh position={[tip[0], tip[1] + 0.05, tip[2]]}>
        <CylG args={[0.2, 0.2, 0.04, 8]} />
        <Flat color={P.amber} />
      </mesh>
    </group>
  );
};

/** A shovel carried over the shoulder in the hero's right hand. */
const Shovel: React.FC<{ pose: Pose; pos: V3; yaw: number }> = ({ pose, pos, yaw }) => {
  const hand = handPosition(pose, "r", pos, yaw);
  const f = fwd(yaw);
  const top: V3 = [hand[0] - f[0] * 0.9, hand[1] + 1.4, hand[2] - f[2] * 0.9];
  const bot: V3 = [hand[0] + f[0] * 0.35, hand[1] - 0.45, hand[2] + f[2] * 0.35];
  return (
    <group>
      <Seg a={bot} b={top} r0={0.05} color={P.wood} sides={5} />
      <mesh position={top} rotation={[0, yaw, 0.2]}>
        <BoxG args={[0.5, 0.62, 0.06]} />
        <Flat color="#8E96A6" />
      </mesh>
    </group>
  );
};

// ================================================================ cold open: the sea leaves

/** Shoreline edge (z) over the whole cold open: at his sneakers, then racing to the horizon. */
const coldEdge = (t: number) => {
  const g = Math.max(0, t - 0.3);
  return 2.2 - g * g * 34 - g * 4;
};
const MOON_POS: V3 = [-60, 95, -330];
const Moonlit: React.FC = () => (
  <group>
    <FacetedMoon radius={26} position={MOON_POS} detail={3} />
    <Halo position={MOON_POS} size={150} color="#C8D4FF" opacity={0.32} />
  </group>
);

/** Beach at night: sand, wet sand, the retreating sea and the exposed bed beyond, rocks, fish. */
const Shore: React.FC<{ t: number; edge: number }> = ({ t, edge }) => (
  <group>
    <Seabed position={[0, 0, -700]} flatAt={[0, 700]} size={1700} seg={120} amp={16} seed="coldbed" colors={[P.sandWet, P.seabed]} flat={50} freq={0.008} />
    <mesh position={[0, -0.02, 45]} receiveShadow>
      <BoxG args={[600, 0.1, 90]} />
      <Flat color={P.sand} />
    </mesh>
    <mesh position={[0, -0.03, -12]} receiveShadow>
      <BoxG args={[600, 0.1, 24]} />
      <Flat color={P.sandWet} />
    </mesh>
    <Rocks area={[-50, 50, -90, -8]} count={46} seed="coldrk" size={[0.5, 2.2]} color="#4E4A4C" avoid={(x, z) => Math.abs(x) < 4 && z > -20} />
    <FishScatter area={[-14, 14, -40, -5]} count={26} seed="coldfish" t={t} avoid={(x, z) => z < edge + 1 || (Math.abs(x) < 2 && z > -8)} />
    <RetreatingSea edge={edge} t={t} color="#16304F" />
    {/* the moon's path on the water */}
    <mesh position={[-14, 0.17, edge - 200]} rotation={[-Math.PI / 2, 0, -0.16]}>
      <planeGeometry args={[7, 400]} />
      <Glow color="#9FB4E8" opacity={0.22} />
    </mesh>
  </group>
);

/** 0 s: Slavoski at the waterline at night; the foam pulls back from his sneakers… and keeps going. */
const coldShore: ShotFn = (c) => {
  const edge = coldEdge(c.t);
  const cam = move({ position: [2.0, 3.8, 11], target: [-0.5, 2.2, -12] }, { position: [1.8, 3.7, 10], target: [-0.5, 2.3, -12] }, c);
  const alarm = k01(c.lt, 0.45, 0.75);
  const pose = mergePose(REST, {
    headPitch: lerp(-0.4, -0.05, alarm),
    headYaw: 0.15,
    expression: alarm > 0.3 ? "alarm" : "neutral",
    lShoulder: [0.1, 0.12 + alarm * 0.55],
    rShoulder: [0.1, 0.12 + alarm * 0.55],
    lElbow: 0.15 + alarm * 0.5,
    rElbow: 0.15 + alarm * 0.5,
  });
  return (
    <Shot mood="night" camera={cam} fog={[80, 900]} shadowSize={16} light={0.95}>
      <Shore t={c.t} edge={edge} />
      <Moonlit />
      <Hero pose={pose} position={[0, 0, 0]} yaw={Math.PI - 0.35} />
    </Shot>
  );
};

/** High behind him: the whole sea rushing away toward the moon, fish left flapping. Title comes in. */
const coldRush: ShotFn = (c) => {
  const cam = move({ position: [3, 14, 30], target: [-1, 2, -110] }, { position: [2.6, 15, 27], target: [-1, 3, -120] }, c);
  const pose = mergePose(REST, { headPitch: 0.15, expression: "alarm", lShoulder: [0.2, 0.7], rShoulder: [0.2, 0.7], lElbow: 0.6, rElbow: 0.6 });
  return (
    <Shot mood="night" camera={cam} fog={[90, 1000]} shadowSize={24} light={0.95}>
      <Shore t={c.t} edge={coldEdge(c.t)} />
      <Moonlit />
      <Hero pose={pose} position={[0, 0, 0]} yaw={Math.PI} />
    </Shot>
  );
};

/** Aerial: bare seabed to the horizon, a ship left lying on its side, the last of the water slipping away. */
const coldEmpty: ShotFn = (c) => {
  const cam = move({ position: [6, 70, 46], target: [-4, 0, -300] }, { position: [6, 62, 30], target: [-4, 0, -320] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[150, 1300]} shadowSize={120} light={1.0}>
      <Shore t={c.t} edge={coldEdge(c.t) - 200} />
      <Moonlit />
      <Seamounts color="#3A3848" radius={520} seed="coldsm" />
      <TippedShip position={[-26, 0, -210]} yaw={1.2} t={c.t} />
      {[-22, 26].map((x, i) => (
        <Boat key={x} position={[x, 0, -95 - i * 40]} yaw={0.6 + i} roll={0.35} color={i ? P.carTeal : P.carRed} scale={3} />
      ))}
    </Shot>
  );
};

// ================================================================ 01 stranded (dawn)

const SHIP_ROLL = -0.45;
/**
 * A container ship heeled over in the mud: rolled away from the viewer (bow along +x at yaw ≈ 1.4), so its
 * red bottom and dark hull face us; boxes spilled off the low side and in front of the bow.
 */
const TippedShip: React.FC<{ position: V3; yaw: number; t: number }> = ({ position, yaw, t }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <group position={[0, 3.4, 0]} rotation={[0, 0, SHIP_ROLL]}>
      <ContainerShip position={[0, 0, 0]} t={t} radar={false} />
    </group>
    {(
      [
        [11, -18, 0.3, 0.1, "#C8372D"],
        [13, 4, -0.5, 0.25, "#24748F"],
        [10, 22, 0.9, -0.15, "#E0B04E"],
        [-7, 46, 0.2, 0.3, "#5A4A78"],
        [-1.5, 49, 1.3, -0.2, "#2F7A5A"],
      ] as const
    ).map(([x, z, ry, rz, col], i) => (
      <mesh key={i} position={[x, 1.15, z]} rotation={[0, ry, rz]} castShadow>
        <BoxG args={[3.2, 2.6, 5.2]} />
        <Flat color={col} />
      </mesh>
    ))}
  </group>
);

const MudFlats: React.FC<{ seed?: string }> = ({ seed = "mud" }) => (
  <group>
    <Seabed size={1000} seg={90} amp={8} seed={seed} colors={["#5E5246", P.silt]} flat={60} freq={0.012} />
    <Puddles area={[-40, 40, -60, 30]} count={22} seed={`${seed}p`} color="#C7A9A8" />
    <Seamounts color="#6A5A66" radius={460} seed={`${seed}sm`} />
  </group>
);

const c1Ship: ShotFn = (c) => {
  const cam = move({ position: [17, 2.4, 32], target: [-1, 10, -30] }, { position: [15, 2.8, 27], target: [-1, 11, -30] }, c);
  const hero: V3 = [8.5, 0, 7];
  const pose = mergePose(REST, { headPitch: 0.45, headYaw: -0.1, expression: c.lt > 0.6 ? "alarm" : "awe" });
  return (
    <Shot mood="dawn" camera={cam} fog={[60, 600]} shadowSize={60} light={0.95} keyDir={[0.7, 0.38, 0.5]}>
      <MudFlats seed="c1" />
      <TippedShip position={[0, 0, -40]} yaw={1.4} t={c.t} />
      <Boat position={[-18, 0, 14]} yaw={2.2} roll={-0.4} color={P.carTeal} />
      <FishScatter area={[2, 16, 2, 16]} count={10} seed="c1f" t={c.t} avoid={(x, z) => Math.hypot(x - hero[0], z - hero[2]) < 1.6} />
      <Hero pose={pose} position={hero} yaw={Math.PI + 0.35} />
      <Sky t={c.t} tint="dawn" seed="c1s" y={60} radius={320} />
    </Shot>
  );
};

/** Close on the mud: fish flapping, a starfish; Slavoski crouched behind them; the dry harbour beyond. */
const c1Fish: ShotFn = (c) => {
  const cam = move({ position: [1.8, 1.05, 6.4], target: [0, 1.2, -4] }, { position: [1.6, 0.98, 5.6], target: [0, 1.2, -4] }, c);
  const crouch = mergePose(REST, { lHip: [1.1, 0.12], rHip: [1.1, -0.06], lKnee: 1.7, rKnee: 1.7, lean: 0.45, headPitch: -0.55, expression: "worried", lShoulder: [0.7, 0.2], rShoulder: [0.7, 0.2], lElbow: 0.9, rElbow: 0.9 });
  const pose = { ...crouch, bob: groundedBob(crouch) };
  return (
    <Shot mood="dawn" camera={cam} fog={[30, 300]} shadowSize={14} light={0.95} keyDir={[0.7, 0.38, -0.5]}>
      <Seabed size={500} seg={70} amp={4} seed="c1fb" colors={["#6A5A4A", P.silt]} flat={40} />
      <Puddles area={[-12, 12, -24, 6]} count={10} seed="c1fp" color="#C7A9A8" />
      {(
        [
          [0.2, 0.6, 0.4, 1.2],
          [-1.4, 1.6, 2.3, 1.0],
          [1.5, -0.8, -1.0, 1.1],
          [-0.6, -2.2, 0.8, 0.9],
          [2.6, 1.8, 2.8, 0.8],
        ] as const
      ).map(([x, z, yaw, s], i) => (
        <Fish key={i} position={[x, 0, z]} yaw={yaw} size={s} t={c.t} seed={`c1one${i}`} color={i % 2 ? "#8FA6B8" : "#C8B070"} />
      ))}
      <Starfish position={[-2.2, 0, 3.1]} yaw={0.4} size={1.2} />
      <Starfish position={[1.1, 0, 3.6]} yaw={1.3} size={0.8} color="#C84A6A" />
      <Hero pose={pose} position={[-2.4, 0, -11]} yaw={0.15} />
      {/* the dry harbour behind */}
      <group position={[0, 0, -34]}>
        <HarbourWall length={200} h={9} />
        {[-40, -14, 12, 40].map((x, i) => (
          <Building key={x} position={[x, 9, -16 - (i % 2) * 6]} w={10} d={10} h={10 + (i % 3) * 5} color={i % 2 ? P.bldgSlate : P.bldgTeal} seed={`hb${i}`} power={0.5} />
        ))}
        <Lighthouse position={[56, 9, -6]} t={c.t} h={14} />
      </group>
      <Boat position={[-9, 0, -22]} yaw={1.2} roll={0.4} color={P.carRed} />
      <Boat position={[8, 0, -25]} yaw={-0.4} roll={-0.35} color={P.carTeal} cabin="#F2EEE6" />
      <Boat position={[22, 0, -20]} yaw={2.5} roll={0.3} color="#E0B04E" />
    </Shot>
  );
};

// ================================================================ 02 walk to France (midday)

const DayFloor: React.FC<{ seed: string; colors?: [string, string]; amp?: number }> = ({ seed, colors = [P.seabed, "#8A7A60"], amp = 6 }) => (
  <group>
    <Seabed size={1200} seg={100} amp={amp} seed={seed} colors={colors} flat={50} freq={0.01} />
    <Rocks area={[-60, 60, -80, 40]} count={40} seed={`${seed}r`} color="#6E665E" avoid={(x, z) => Math.abs(x) < 8 && Math.abs(z) < 8} />
  </group>
);

/** The white cliffs from the dry Channel floor, a lighthouse on top, Slavoski tiny at their foot. */
const DOVER = { seed: "dover", h: 46, length: 360, z: -22 };
const c2Cliffs: ShotFn = (c) => {
  const cam = move({ position: [12, 5, 95], target: [-2, 26, -20] }, { position: [10, 5.5, 88], target: [-2, 26.5, -20] }, c);
  const lh = cliffBlock(DOVER.seed, DOVER.h, DOVER.length, 16);
  return (
    <Shot mood="day" camera={cam} fog={[150, 1000]} shadowSize={80} keyDir={[0.5, 1, 0.6]}>
      <DayFloor seed="c2" />
      <Cliffs position={[0, 0, DOVER.z]} length={DOVER.length} h={DOVER.h} seed={DOVER.seed} />
      <Lighthouse position={[lh.x, lh.top + 1.3, DOVER.z + lh.z - 3]} t={c.t} h={14} />
      <HillRing radius={300} count={14} color="#4F8F4A" seed="c2h" y={30} />
      <Hero pose={mergePose(REST, { headPitch: 0.12, expression: "smile", lShoulder: [0.1, 0.5], rShoulder: [0.1, 0.5] })} position={[1.5, 0, -4]} yaw={0.2} />
      <Sky t={c.t} tint="day" seed="c2s" y={80} radius={300} count={10} />
    </Shot>
  );
};

/** Walking across the seabed under a signpost: FRANCE 33 KM →. */
const c2Sign: ShotFn = (c) => {
  const cam = move({ position: [-0.4, 3.8, 21], target: [-0.4, 3.7, -1] }, { position: [1.2, 3.9, 19.5], target: [1.2, 3.8, -1] }, c);
  const x = -4.2 + c.lt * 3.6;
  const pose = walkPose(c.lt * 1.35, 0.85);
  return (
    <Shot mood="day" camera={cam} fog={[90, 800]} shadowSize={18} keyDir={[0.5, 1, 0.6]}>
      <DayFloor seed="c2b" />
      <Cliffs position={[0, 0, -170]} length={500} h={50} seed="dover2" />
      <Signpost position={[-2.4, 0, -1.2]} text="FRANCE 33 KM" h={6.4} boardW={5.2} boardH={1.3} />
      <Hero pose={{ ...pose, expression: "smile", headYaw: -0.35 }} position={[x, 0, 1.6]} yaw={Math.PI / 2} />
      <Sky t={c.t} tint="day" seed="c2s" y={70} radius={300} count={10} />
    </Shot>
  );
};

/** Looking down on the dry Channel: Dover's cliffs at the top, France's at the bottom, a dotted walk between. */
const c2Map: ShotFn = (c) => {
  const cam = move({ position: [0, 250, 155], target: [0, 0, -5] }, { position: [0, 238, 146], target: [0, 0, -5] }, c);
  const k = k01(c.lt, 0, 0.85);
  const walker = lerp(-72, -50, c.lt / span(c.dur));
  return (
    <Shot mood="day" camera={cam} fog={[250, 1200]} shadowSize={160} keyDir={[0.5, 1, 0.6]} overlay={<BigLabel value="33 KM ≈ 7 HOURS" caption="ON FOOT" y={760} k={k01(c.lt, 0.05, 0.3)} size={70} />}>
      <DayFloor seed="c2m" amp={4} />
      <Cliffs position={[0, 0, -100]} length={420} h={40} seed="dover3" />
      <group position={[0, 0, 100]} rotation={[0, Math.PI, 0]}>
        <Cliffs length={420} h={28} seed="france" />
      </group>
      <DashedLine from={[0, 0.6, -94]} to={[0, 0.6, 94]} dash={5} gap={3.5} width={2.6} color={P.amber} progress={k} />
      <Hero pose={walkPose(c.lt * 1.4, 0.9)} position={[0, 0, walker]} scale={4} />
    </Shot>
  );
};

// ================================================================ 03 treasure hunt (afternoon)

const WRECKS: { p: V3; yaw: number; s: number; roll: number }[] = [
  { p: [-14, 0, -10], yaw: 0.6, s: 1.4, roll: 0.3 },
  { p: [18, 0, -30], yaw: -0.9, s: 1.2, roll: -0.35 },
  { p: [-30, 0, -55], yaw: 1.8, s: 1.6, roll: 0.25 },
  { p: [30, 0, 12], yaw: 2.4, s: 1.0, roll: 0.4 },
  { p: [4, 0, -80], yaw: 0.2, s: 1.3, roll: -0.2 },
];
const PM: V3 = [0.7, 0.6, 0.35];

const c3Wrecks: ShotFn = (c) => {
  const cam = move({ position: [44, 72, 86], target: [0, 0, -18] }, { position: [36, 52, 66], target: [0, 0, -20] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[120, 900]} shadowSize={110} keyDir={PM}>
      <DayFloor seed="c3" colors={[P.seabed, "#9A8664"]} />
      <Seamounts color="#7A6C64" radius={480} seed="c3sm" />
      {WRECKS.map((w, i) => (
        <Wreck key={i} position={w.p} yaw={w.yaw} scale={w.s} roll={w.roll} seed={`w${i}`} />
      ))}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const p: V3 = [Math.cos(a) * 46, 0, -10 + Math.sin(a) * 40];
        const yaw = Math.atan2(-p[0], -10 - p[2]);
        const d = c.lt * 2.2;
        const pos = add(p, fwd(yaw), d);
        return <Hero key={i} pose={walkPose(c.lt * 1.6 + i * 0.3, 0.9)} position={pos} yaw={yaw} look={crowdLook(60 + i)} scale={1.3} />;
      })}
      <Sky t={c.t} tint="day" seed="c3s" y={80} radius={380} count={8} />
    </Shot>
  );
};

/** Slavoski with a metal detector in front of a wreck as tall as a house, turning to gawp at it. */
const c3Close: ShotFn = (c) => {
  const cam = move({ position: [2.5, 3.6, 13], target: [-0.5, 4.2, -4] }, { position: [2.2, 3.7, 11.5], target: [-0.5, 4.3, -4] }, c);
  const hero: V3 = [1.2, 0, 2.2];
  const yaw = 0.35;
  const turn = k01(c.lt, 0.05, 0.45);
  const pose = mergePose(REST, { headYaw: -0.85 * turn, headPitch: 0.15 + 0.2 * turn, expression: turn > 0.5 ? "awe" : "smile", lShoulder: [0.15, 0.3], rShoulder: [0.5, 0.15], rElbow: 0.5 });
  return (
    <Shot mood="day" camera={cam} fog={[60, 600]} shadowSize={28} keyDir={PM}>
      <DayFloor seed="c3c" colors={[P.seabed, "#9A8664"]} />
      <Wreck position={[-3, 0, -9]} yaw={1.1} scale={1.7} roll={0.28} seed="big" />
      <Wreck position={[22, 0, -46]} yaw={-0.6} scale={1.3} roll={-0.3} seed="far" />
      <Hero pose={pose} position={hero} yaw={yaw} />
      <Detector pose={pose} pos={hero} yaw={yaw} sweep={Math.sin(c.lt * 5) * 0.25} />
      <Sky t={c.t} tint="day" seed="c3s2" y={70} radius={300} count={10} />
    </Shot>
  );
};

/** The rush: dozens of people with shovels and metal detectors running across the seabed. */
const RUNNERS = Array.from({ length: 13 }, (_, i) => ({
  x: -11 + i * 1.85 + (random(`rx${i}`) - 0.5) * 0.4,
  z0: -12 - random(`rz${i}`) * 34,
  tool: i % 3 === 1 ? "shovel" : "detector",
  look: 70 + i,
}));
const c3Rush: ShotFn = (c) => {
  const cam = move({ position: [0.5, 2.3, 15], target: [0, 3.6, -20] }, { position: [0.5, 2.5, 13.5], target: [0, 3.8, -20] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 600]} shadowSize={40} keyDir={PM}>
      <DayFloor seed="c3r" colors={[P.seabed, "#9A8664"]} />
      <Wreck position={[-9, 0, 4]} yaw={0.35} scale={1.1} roll={0.3} seed="fg" />
      <Wreck position={[16, 0, -60]} yaw={-1.1} scale={1.6} roll={-0.3} seed="bg" />
      {RUNNERS.map((r, i) => {
        if (r.x < -6.5 && r.z0 > -20) return null;
        const yaw = 0;
        const pos: V3 = [r.x, 0, r.z0 + c.lt * 7.5];
        const base = walkPose(c.lt * 2.5 + i * 0.37, 1.25);
        const pose = { ...base, lean: 0.22, expression: (i % 2 ? "smile" : "alarm") as Pose["expression"], rShoulder: [0.5, 0.15] as [number, number], rElbow: 0.6 };
        return (
          <group key={i}>
            <Hero pose={pose} position={pos} yaw={yaw} look={crowdLook(r.look)} />
            {r.tool === "shovel" ? <Shovel pose={pose} pos={pos} yaw={yaw} /> : <Detector pose={pose} pos={pos} yaw={yaw} />}
          </group>
        );
      })}
      {(() => {
        const pos: V3 = [1.2, 0, -5 + c.lt * 7.5];
        const base = walkPose(c.lt * 2.5, 1.25);
        const pose = { ...base, lean: 0.22, expression: "smile" as const, rShoulder: [0.5, 0.15] as [number, number], rElbow: 0.6 };
        return (
          <group>
            <Hero pose={pose} position={pos} yaw={0} />
            <Detector pose={pose} pos={pos} yaw={0} />
          </group>
        );
      })()}
      <Sky t={c.t} tint="day" seed="c3s3" y={70} radius={300} count={10} />
    </Shot>
  );
};

/** The chest bursts open, gold sprays low toward us, Slavoski kneeling behind it, arms up. */
const c3Chest: ShotFn = (c) => {
  const cam = move({ position: [0.7, 3.5, 8.6], target: [0, 2.1, -0.6] }, { position: [0.5, 3.4, 7.6], target: [0, 2.1, -0.6] }, c);
  const open = k01(c.lt, 0.08, 0.4);
  const kneel = mergePose(REST, { lHip: [0.05, 0.08], rHip: [0.05, -0.02], lKnee: 1.55, rKnee: 1.55, lean: 0.05, headPitch: -0.3, expression: open > 0.4 ? "awe" : "smile" });
  const arms = k01(c.lt, 0.3, 0.6);
  const pose = { ...kneel, bob: groundedBob(kneel), lShoulder: [0.3, 0.2 + arms * 2.1] as [number, number], rShoulder: [0.3, 0.2 + arms * 2.1] as [number, number], lElbow: 0.3, rElbow: 0.3 };
  return (
    <Shot mood="day" camera={cam} fog={[40, 500]} shadowSize={10} keyDir={[0.7, 0.45, 0.4]} light={0.9}>
      <DayFloor seed="c3k" colors={[P.seabed, "#9A8664"]} />
      <TreasureChest position={[0, 0, 1.0]} open={open} spill={clamp01((c.lt - 0.22) / 0.8)} scale={1.2} />
      <Hero pose={pose} position={[0, 0, -1.7]} />
      <Wreck position={[-8, 0, -14]} yaw={0.5} scale={1.4} roll={0.3} seed="ch" />
      <Sky t={c.t} tint="day" seed="c3s4" y={60} radius={300} count={10} />
    </Shot>
  );
};

// ================================================================ 04 the Titanic (sunset in the deep)

const DeepFloor: React.FC<{ seed: string }> = ({ seed }) => (
  <group>
    <Seabed size={1400} seg={110} amp={10} seed={seed} colors={[P.seabed, P.silt]} flat={90} freq={0.008} />
    <Rocks area={[-90, 90, -140, 80]} count={50} seed={`${seed}r`} color="#5E5450" avoid={(x, z) => Math.abs(x) < 20 && z > -80 && z < 30} />
    <Seamounts color="#5A4A58" radius={520} seed={`${seed}sm`} />
  </group>
);
const SUNSET_KEY: V3 = [0.8, 0.32, -0.5];

const c4Reveal: ShotFn = (c) => {
  const cam = move({ position: [24, 1.8, 80], target: [-6, 22, -30] }, { position: [20, 2.2, 72], target: [-6, 23, -30] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[90, 900]} shadowSize={90} keyDir={SUNSET_KEY}>
      <DeepFloor seed="c4" />
      <Liner position={[0, 0, -42]} yaw={-0.5} scale={2} />
      <Sky t={c.t} tint="sunset" seed="c4s" y={90} radius={420} count={9} />
      <Sun at={[300, 60, -500]} size={26} color="#FFD08A" />
    </Shot>
  );
};

/** Walking up to the bow, seen three-quarter so the hull recedes behind it. */
const c4Walk: ShotFn = (c) => {
  const cam = move({ position: [-10, 6, 36], target: [2, 7, -14] }, { position: [-9, 6.2, 32], target: [2, 7.2, -14] }, c);
  const dir = Math.atan2(3, -12);
  const start: V3 = [-5.2, 0, 17];
  const pos = add(start, fwd(dir), c.lt * 2.6);
  return (
    <Shot mood="sunset" camera={cam} fog={[90, 900]} shadowSize={70} keyDir={SUNSET_KEY}>
      <DeepFloor seed="c4b" />
      <Liner position={[0, 0, -62]} scale={2} />
      <Hero pose={{ ...walkPose(c.lt * 1.2, 0.8), headPitch: 0.35 }} position={pos} yaw={dir} />
      <Sky t={c.t} tint="sunset" seed="c4s" y={90} radius={420} count={9} />
    </Shot>
  );
};

/** Pull back from the wreck to the whole water column that's gone: a ghost ocean up to the old surface. */
const SEA_LEVEL = 110;
const c4Depth: ShotFn = (c) => {
  const k = k01(c.lt, 0.0, 2.2);
  const cam = lerpCam({ position: [10, 10, 70], target: [0, 9, -40] }, { position: [0, 26, 360], target: [0, 30, -40] }, k);
  const ghost = k01(c.lt, 0.3, 1.3);
  return (
    <Shot
      mood="sunset"
      camera={cam}
      fog={[200, 1600]}
      shadowSize={90}
      keyDir={SUNSET_KEY}
      overlay={<BigLabel value="3.8 KM" caption="OF WATER, GONE" y={330} k={k01(c.lt, 0.6, 0.9)} />}
    >
      <DeepFloor seed="c4c" />
      <Liner position={[0, 0, -40]} yaw={1.1} scale={2} />
      <mesh position={[0, SEA_LEVEL / 2, -70]}>
        <boxGeometry args={[900, SEA_LEVEL, 180]} />
        <meshBasicMaterial color="#3D8FD8" transparent opacity={0.46 * ghost} depthWrite={false} toneMapped={false} />
      </mesh>
      <DashedLine from={[-300, SEA_LEVEL, 21]} to={[300, SEA_LEVEL, 21]} dash={6} gap={4} width={1.4} color={P.waterFoam} progress={ghost} />
      <Ruler x={-30} z={24} y0={0} y1={SEA_LEVEL} ticks={19} progress={k01(c.lt, 0.4, 1.6)} />
      <Sky t={c.t} tint="sunset" seed="c4s3" y={SEA_LEVEL + 40} radius={600} count={9} />
      <Sun at={[300, 60, -500]} size={26} color="#FFD08A" />
    </Shot>
  );
};

// ================================================================ 05 the deep dark (dusk)

const DuskFloor: React.FC<{ seed: string }> = ({ seed }) => (
  <group>
    <Seabed size={900} seg={90} amp={6} seed={seed} colors={[P.seabedDeep, P.seabed]} flat={40} freq={0.012} />
    <Rocks area={[-40, 40, -60, 30]} count={30} seed={`${seed}r`} color="#4A4650" avoid={(x, z) => Math.abs(x) < 12 && Math.abs(z) < 12} />
    <Seamounts color="#3E3A4C" radius={380} seed={`${seed}sm`} />
    {/* glowing jelly blobs stranded on the mud */}
    {Array.from({ length: 9 }, (_, i) => {
      const p: V3 = [(random(`${seed}jx${i}`) - 0.5) * 60, 0, -14 - random(`${seed}jz${i}`) * 40];
      const col = i % 2 ? "#B48CFF" : "#7FE8FF";
      return (
        <group key={i} position={p}>
          <mesh position={[0, 0.2, 0]} scale={[1, 0.45, 1]}>
            <IcoG args={[0.9, 1]} />
            <Glow color={col} opacity={0.55} />
          </mesh>
          <Halo position={[0, 0.6, 0]} size={4} color={col} opacity={0.35} />
        </group>
      );
    })}
  </group>
);
const DUSK = { mood: "dawn" as const, light: 0.72, keyDir: [0.75, 0.3, -0.6] as V3, fog: [50, 500] as [number, number] };
const SQUID: V3 = [-4, 0, -2];
const ANGLER: V3 = [0, 0, 0];

/** Stick in the right hand, pointing from the fist toward a target. */
const Stick: React.FC<{ from: V3; toward: V3; len?: number }> = ({ from, toward, len = 2.6 }) => {
  const d = new THREE.Vector3(...toward).sub(new THREE.Vector3(...from));
  const l = Math.min(len, d.length());
  d.normalize();
  return <Seg a={from} b={[from[0] + d.x * l, from[1] + d.y * l, from[2] + d.z * l]} r0={0.05} r1={0.035} color={P.woodDark} sides={5} />;
};

const c5Wide: ShotFn = (c) => {
  const cam = move({ position: [3, 8, 24], target: [0, 1.5, -3] }, { position: [2.6, 7.2, 21], target: [0, 1.5, -3] }, c);
  const hero: V3 = [4.6 - c.lt * 1.2, 0, 6];
  const pose = { ...walkPose(c.lt * 0.9, 0.55), headPitch: -0.3, expression: "worried" as const, rShoulder: [0.7, 0.15] as [number, number], rElbow: 0.4 };
  const yaw = -Math.PI / 2 - 0.25;
  const hand = handPosition(pose, "r", hero, yaw);
  return (
    <Shot {...DUSK} camera={cam}>
      <DuskFloor seed="c5" />
      <GiantSquid position={SQUID} yaw={0} t={c.t} scale={1.3} />
      <Anglerfish position={[2, 0, -12]} yaw={-0.3} t={c.t} scale={1.3} />
      <FishScatter area={[-20, 20, -30, 12]} count={14} seed="c5f" t={c.t} size={[0.5, 0.9]} avoid={(x, z) => (Math.abs(x - SQUID[0]) < 5 && z > SQUID[2] - 14 && z < SQUID[2] + 13) || Math.hypot(x - 2, z + 12) < 4 || (x > 0 && Math.abs(z - 6) < 2.2)} />
      <Hero pose={pose} position={hero} yaw={yaw} />
      <Stick from={hand} toward={add(hand, [-2, -1.2, -0.6])} />
    </Shot>
  );
};

const c5Squid: ShotFn = (c) => {
  const cam = move({ position: [6.2, 2.7, 4.2], target: [1.0, 1.35, 0.6] }, { position: [5.4, 2.5, 3.6], target: [1.0, 1.35, 0.6] }, c);
  return (
    <Shot {...DUSK} camera={cam} shadowSize={12}>
      <DuskFloor seed="c5b" />
      <GiantSquid position={[0, 0, 0]} yaw={0} t={c.t} scale={1.4} twitch={1.6} />
    </Shot>
  );
};

/** Poke the anglerfish with a stick… */
const ANG_S = 1.3;
const POKE_HERO: V3 = [2.2, 0, 3.4];
const POKE_YAW = Math.atan2(0 - POKE_HERO[0], 1.6 - POKE_HERO[2]);
const pokePose = (lt: number, jump: number) => {
  const base = mergePose(REST, { lean: 0.18 - jump * 0.3, headPitch: -0.35 + jump * 0.4, expression: jump > 0.05 ? "alarm" : "worried", lShoulder: [0.2 + jump * 0.4, 0.2 + jump * 1.6], lElbow: 0.4 });
  const f = fwd(POKE_YAW);
  const jab = Math.max(0, Math.sin(lt * 9)) * 0.18 * (1 - jump);
  const target: V3 = [f[0] * (0.95 + jab), 2.35 + jump * 0.6, f[2] * (0.95 + jab)];
  return reach(base, "r", target, { yaw: POKE_YAW }).pose;
};
const AnglerSet: React.FC<{ t: number; jaw: number; lure: number }> = ({ t, jaw, lure }) => (
  <group>
    <DuskFloor seed="c5c" />
    <Anglerfish position={ANGLER} t={t} scale={ANG_S} jaw={jaw} lure={lure} />
    <GiantSquid position={[-9, 0, -8]} yaw={1.2} t={t} scale={1.2} />
  </group>
);
const c5Poke: ShotFn = (c) => {
  const cam = move({ position: [-9.5, 3.6, 14.5], target: [1.4, 2.0, 2.0] }, { position: [-8.8, 3.4, 13.5], target: [1.4, 2.0, 2.0] }, c);
  const pose = pokePose(c.lt, 0);
  const hand = handPosition(pose, "r", POKE_HERO, POKE_YAW);
  return (
    <Shot {...DUSK} camera={cam} shadowSize={14}>
      <AnglerSet t={c.t} jaw={0.25 + Math.sin(c.lt * 3) * 0.08} lure={1} />
      <Hero pose={pose} position={POKE_HERO} yaw={POKE_YAW} />
      <Stick from={hand} toward={[0, 1.4 * ANG_S, 0.9 * ANG_S]} len={Math.min(2.8, Math.hypot(hand[0], hand[1] - 1.4 * ANG_S, hand[2] - 0.9 * ANG_S) - 0.1)} />
    </Shot>
  );
};

/** …it SNAPS, and he jumps back; the camera follows him out. */
const c5Snap: ShotFn = (c) => {
  const snap = c.lt < 0.12 ? c.lt / 0.12 : c.lt < 0.3 ? 1 : Math.max(0.2, 1 - (c.lt - 0.3) * 2);
  const jump = k01(c.lt, 0.12, 0.45);
  const hop = Math.sin(clamp01((c.lt - 0.12) / 0.5) * Math.PI) * 0.7;
  const back = fwd(POKE_YAW);
  const pos: V3 = [POKE_HERO[0] - back[0] * jump * 1.4, hop, POKE_HERO[2] - back[2] * jump * 1.4];
  const pose = pokePose(c.lt, jump);
  const hand = handPosition(pose, "r", pos, POKE_YAW);
  const cam = lerpCam({ position: [-8.8, 3.4, 13.5], target: [1.4, 2.0, 2.0] }, { position: [-10.5, 3.8, 15.5], target: [2.4, 2.2, 3.0] }, k01(c.lt, 0.1, 0.9));
  return (
    <Shot {...DUSK} camera={cam} shadowSize={14} shake={c.lt > 0.1 && c.lt < 0.5 ? 0.12 : 0} shakeSeed="snap">
      <AnglerSet t={c.t} jaw={snap > 0.95 ? 1 - (c.lt - 0.12) * 4 : snap} lure={1} />
      <Hero pose={pose} position={pos} yaw={POKE_YAW} />
      <Stick from={hand} toward={add(hand, [-1.2, 1.4, -0.4])} len={2.4} />
    </Shot>
  );
};

// ================================================================ 06 the trench (sunset)

/** At the rim of the trench: the far wall drops away into the dark. */
const TRENCH_W = 140;
const c6Edge: ShotFn = (c) => {
  const cam = move({ position: [0.6, 7, 22], target: [-1, -7, -60] }, { position: [0.5, 6.8, 20], target: [-1, -7.5, -60] }, c);
  const pose = mergePose(REST, { headPitch: -0.65, lean: 0.12, expression: "awe", lShoulder: [0.1, 0.65], rShoulder: [0.1, 0.65], lElbow: 0.3, rElbow: 0.3 });
  return (
    <Shot mood="sunset" camera={cam} fog={[300, 1500]} shadowSize={30} keyDir={SUNSET_KEY} light={0.95}>
      {/* near plateau (top y = 0, edge at z = 0) and far plateau beyond the trench */}
      <mesh position={[0, -10, 100]} receiveShadow>
        <BoxG args={[600, 20, 200]} />
        <Flat color={P.seabed} />
      </mesh>
      <mesh position={[0, -10, -TRENCH_W - 200]} receiveShadow>
        <BoxG args={[600, 20, 400]} />
        <Flat color={P.seabed} />
      </mesh>
      <TrenchWall position={[0, 0, -TRENCH_W]} w={600} h={160} seed="farwall" />
      <TrenchWall position={[0, 0, 0]} yaw={Math.PI} w={600} h={160} seed="nearwall" />
      {/* the depths get darker layer by layer */}
      {[-25, -50, -80, -115].map((y, i) => (
        <mesh key={y} position={[0, y, -TRENCH_W / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[600, TRENCH_W + 30]} />
          <meshBasicMaterial color="#05050A" transparent opacity={0.28 + i * 0.12} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, -160, -TRENCH_W / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[600, TRENCH_W + 40]} />
        <Flat color="#05050A" />
      </mesh>
      <Rocks area={[-30, 30, 0.5, 40]} count={30} seed="c6r" color="#5E5450" avoid={(x, z) => Math.abs(x) < 3 && z < 8} />
      <Rocks area={[-90, 90, -TRENCH_W - 60, -TRENCH_W - 2]} count={40} seed="c6rf" color="#5E5450" size={[1, 3]} />
      <Seamounts color="#5A4A58" radius={600} seed="c6sm" />
      <Hero pose={pose} position={[0, 0, 2.2]} yaw={Math.PI} />
      <Sky t={c.t} tint="sunset" seed="c6s" y={80} radius={420} count={9} />
    </Shot>
  );
};

/** The cross-section, 3 units per km: an amber ruler measures 11 km from the rim to the floor. */
const D_TRENCH = 11 * KM;
const DarkBands: React.FC = () => (
  <group>
    {Array.from({ length: 6 }, (_, i) => {
      const y0 = -i * (D_TRENCH / 6);
      const y1 = -(i + 1) * (D_TRENCH / 6);
      const w = lerp(46, 22, (i + 0.5) / 6) + 2;
      return (
        <mesh key={i} position={[0, (y0 + y1) / 2, 0.4]}>
          <planeGeometry args={[w, D_TRENCH / 6]} />
          <meshBasicMaterial color="#0E0E18" transparent opacity={0.1 + i * 0.1} depthWrite={false} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);
const SECTION_CAM_A: CameraSpec = { position: [0, -8, 132], target: [0, -13, 0] };
const SECTION_CAM_B: CameraSpec = { position: [0, -9, 122], target: [0, -14, 0] };

const c6Section: ShotFn = (c) => {
  const cam = move(SECTION_CAM_A, SECTION_CAM_B, c);
  const k = k01(c.lt, 0.05, 1.0);
  return (
    <Shot mood="space" camera={cam} fog={false} stars={false} shadows={false} light={1.1} keyDir={[0.4, 0.8, 0.7]} overlay={<BigLabel value="11 KM" caption="DEEP" y={360} k={k01(c.lt, 0.5, 0.8)} />}>
      <TrenchSection />
      <DarkBands />
      <Ruler x={0} z={1} y0={0} y1={-D_TRENCH} ticks={11} progress={k} />
      <DashedLine from={[-60, 0.4, 1]} to={[60, 0.4, 1]} dash={2} gap={1.4} width={0.4} color={P.cream} />
    </Shot>
  );
};

/** Drop Everest in (8.8 km): it lands on the floor with 2 km to spare below the rim, swallowed by the dark. */
const c6Everest: ShotFn = (c) => {
  const cam = move(SECTION_CAM_B, { position: [0, -10, 128], target: [0, -14, 0] }, c);
  const fall = clamp01((c.lt - 0.1) / 0.85);
  const base = lerp(48, -D_TRENCH, fall * fall);
  const landed = fall >= 1;
  const since = c.lt - 0.95;
  const h = 8.85 * KM;
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      stars={false}
      shadows={false}
      light={1.1}
      keyDir={[0.4, 0.8, 0.7]}
      shake={landed && since < 0.4 ? 0.5 * (1 - since / 0.4) : 0}
      shakeSeed="everest"
      overlay={<BigLabel value="EVEREST 8.8 KM" caption="GONE, 2 KM BELOW THE RIM" y={360} k={k01(c.lt, 1.0, 1.3)} size={64} />}
    >
      <TrenchSection />
      <group position={[0, base, -4]}>
        <Mountain position={[0, 0, 0]} h={h} r={10.6} seed="everest" />
      </group>
      <DarkBands />
      {landed ? <SmokeCluster position={[0, -D_TRENCH + 1, -2]} progress={clamp01(since / 1.2)} radius={5} count={10} seed="ev" rise={5} color="#6A5A50" /> : null}
      <DashedLine from={[-60, 0.4, 1]} to={[60, 0.4, 1]} dash={2} gap={1.4} width={0.4} color={P.cream} />
    </Shot>
  );
};

// ================================================================ 07 no more rain (a cloudless week)

/** Noon over the drained bay: salt crust baking, not a cloud. Slavoski shades his eyes. */
const c7Sun: ShotFn = (c) => {
  const cam = move({ position: [1.2, 3.0, 10.5], target: [-1.5, 10, -60] }, { position: [1.0, 3.0, 9.6], target: [-1.5, 10.5, -60] }, c);
  const hero: V3 = [0, 0, 0];
  const yaw = Math.PI - 0.25;
  const base = mergePose(REST, { headPitch: 0.25, expression: "worried" });
  const pose = reach(base, "l", [0.05, 3.95, 0.75], {}).pose;
  return (
    <Shot mood="day" camera={cam} fog={[150, 1000]} shadowSize={20} keyDir={[0.2, 1, -0.4]}>
      <Seabed size={1400} seg={100} amp={10} seed="c7" colors={[P.seabed, P.salt]} flat={40} freq={0.009} />
      <Seamounts color="#8A7A6A" radius={480} seed="c7sm" />
      <Hero pose={pose} position={hero} yaw={yaw} />
      <Sun at={[34, 160, -420]} size={22} />
      <Boat position={[-14, 0, -30]} yaw={1.0} roll={0.4} color="#F2EEE6" cabin="#24748F" />
      <Wreck position={[16, 0, -48]} yaw={-0.8} scale={1.3} roll={-0.3} seed="c7w" />
    </Shot>
  );
};

const SCREEN = { c: [0, 19, -64] as V3, w: 26, h: 14.6 };
/** A city street at noon: the last clouds shrink to nothing, then the big screen: NO RAIN FORECAST… ANYWHERE. */
const c7Screen: ShotFn = (c) => {
  const k = k01(c.lt, 0, 0.9);
  const tilt = k01(c.lt, 0.15, 0.8);
  const cam = lerpCam({ position: [3, 5, 14], target: [0, 70, -100] }, { position: [1.2, 4.2, 14], target: [0, 13, -64] }, tilt);
  return (
    <Shot mood="day" camera={cam} fog={[80, 700]} shadowSize={40} keyDir={[0.2, 1, -0.4]}>
      <group scale={CITY}>
        <StreetSet seed="noon" lampsOn={false} modify={() => ({ power: 0.3 })} />
      </group>
      {/* the screen on two legs at the end of the street */}
      {[-11, 11].map((x) => (
        <mesh key={x} position={[x, 6, SCREEN.c[2] - 0.6]} castShadow>
          <BoxG args={[1.2, 12, 1.2]} />
          <Flat color="#2B2F3E" />
        </mesh>
      ))}
      <mesh position={[SCREEN.c[0], SCREEN.c[1], SCREEN.c[2] - 0.5]} castShadow>
        <BoxG args={[SCREEN.w + 1.2, SCREEN.h + 1.2, 0.8]} />
        <Flat color="#1E2230" />
      </mesh>
      <CanvasPanel position={SCREEN.c} w={SCREEN.w} h={SCREEN.h} px={1024} draw={drawNoRain(c.t)} />
      <Sky t={c.t} tint="day" seed="c7s" y={60} radius={170} count={16} opacity={1 - k} scale={1 - k * 0.7} />
      <Sun at={[-30, 160, -360]} size={18} />
    </Shot>
  );
};

/** The river under the bridge shrinks to a trickle between drought-yellow banks. */
const c7River: ShotFn = (c) => {
  const cam = move({ position: [10, 16, 36], target: [0, -2, -40] }, { position: [8, 15, 32], target: [0, -2, -42] }, c);
  const dry = lerp(0.35, 1, k01(c.lt, 0, 1.3));
  return (
    <Shot mood="day" camera={cam} fog={[80, 600]} shadowSize={60} keyDir={[0.2, 1, -0.4]}>
      <River dry={dry} t={c.t} />
      <Bridge z={-28} />
      {[-16, -24, 14, 22, 30].map((x, i) => (
        <LeafyTree key={x} position={[x, 0, -4 - i * 9]} scale={1.6} seed={`rt${i}`} />
      ))}
      {[-30, 34, -40, 46].map((x, i) => (
        <House key={x} position={[x, 0, -30 - i * 14]} yaw={x > 0 ? -1.4 : 1.4} scale={1.4} />
      ))}
      <HillRing radius={240} count={16} color="#8A9A5A" seed="c7h" />
      <Sun at={[-30, 160, -360]} size={18} />
    </Shot>
  );
};

// ================================================================ 08 scorch and freeze

const FARM = (
  <group>
    <Barn position={[-16, 0, -26]} yaw={0.4} w={9} d={12} h={5.4} />
    <Silo position={[-6, 0, -32]} h={10} />
    <HillRing radius={260} count={16} color="#A08A5E" seed="farmh" />
  </group>
);

const c8Field: ShotFn = (c) => {
  const cam = move({ position: [-22, 3.2, 40], target: [8, 2.5, -24] }, { position: [-15, 3.4, 35], target: [10, 2.6, -24] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[90, 700]} shadowSize={50} keyDir={[0.3, 1, 0.3]} shake={0.04} shakeSeed="heat">
      <CrackedField size={170} seed="c8" />
      <Barn position={[6, 0, -30]} yaw={0.3} w={9} d={12} h={5.4} />
      <Silo position={[15, 0, -36]} h={10} />
      <HillRing radius={260} count={16} color="#A08A5E" seed="farmh" />
      <Sun at={[60, 130, -380]} size={26} color="#FFF0B0" />
    </Shot>
  );
};

/** Sweat drops falling from his head. */
const Sweat: React.FC<{ head: V3; t: number }> = ({ head, t }) => (
  <group>
    {Array.from({ length: 5 }, (_, i) => {
      const ph = ((t * 1.3 + i / 5) % 1 + 1) % 1;
      const a = (i / 5) * Math.PI * 2;
      return (
        <mesh key={i} position={[head[0] + Math.cos(a) * 0.72, head[1] + 0.25 - ph * 1.6, head[2] + Math.sin(a) * 0.72]} scale={[0.7, 1, 0.7]}>
          <IcoG args={[0.08, 0]} />
          <Glow color="#A8DEFF" opacity={1 - ph} />
        </mesh>
      );
    })}
  </group>
);

const THERMO: V3 = [2.7, 0, -1.4];
const c8Hot: ShotFn = (c) => {
  const cam = move({ position: [1.5, 3.1, 12.5], target: [1.3, 3.3, -1] }, { position: [1.3, 3.0, 11.0], target: [1.3, 3.3, -1] }, c);
  const temp = lerp(31, 45, k01(c.lt, 0.1, 1.6));
  const fan = Math.sin(c.lt * 14) * 0.25;
  const base = mergePose(REST, { headPitch: 0.15, expression: "worried", lean: -0.05 });
  const pose = reach(base, "r", [-0.5 + fan * 0.4, 3.6, 0.9], {}).pose;
  const head: V3 = [0, 3.55, 0];
  return (
    <Shot mood="day" camera={cam} fog={[60, 500]} shadowSize={16} keyDir={[0.3, 1, 0.3]}>
      <CrackedField size={170} seed="c8b" clear={3} />
      {FARM}
      <Hero pose={pose} position={[0, 0, 0]} yaw={0.15} />
      <Sweat head={head} t={c.t} />
      <Thermometer position={THERMO} yaw={-0.25} temp={temp} h={5.2} />
      <Sun at={[30, 140, -380]} size={24} color="#FFF0B0" />
    </Shot>
  );
};

/** Night, frost on the cracks, -10°C: Slavoski hugging himself, shivering, breath clouds. */
const c8Cold: ShotFn = (c) => {
  const cam = move({ position: [1.3, 3.0, 11.0], target: [1.3, 3.3, -1] }, { position: [1.2, 3.0, 10.0], target: [1.3, 3.3, -1] }, c);
  const temp = lerp(4, -10, k01(c.lt, 0, 0.9));
  const base = mergePose(REST, { headPitch: -0.1, expression: "alarm", lean: 0.08 });
  const p1 = reach(base, "r", [0.5, 2.85, 0.55], {}).pose;
  const pose = reach(p1, "l", [-0.5, 2.75, 0.6], {}).pose;
  const shiver: V3 = [Math.sin(c.t * 60) * 0.04, 0, 0];
  const breath = (c.lt * 1.1) % 1;
  return (
    <Shot mood="night" camera={cam} fog={[60, 500]} shadowSize={16} light={1.0}>
      <CrackedField size={170} seed="c8b" frost={1} clear={3} />
      {FARM}
      <Hero pose={pose} position={shiver} yaw={0.15} />
      <mesh position={[0.1, 3.35 + breath * 0.3, 0.9 + breath * 0.9]} scale={0.25 + breath * 0.5}>
        <IcoG args={[0.6, 1]} />
        <Glow color="#E8F0FF" opacity={0.5 * (1 - breath)} />
      </mesh>
      <Thermometer position={THERMO} yaw={-0.25} temp={temp} h={5.2} />
      <FacetedMoon radius={10} position={[-40, 80, -260]} />
    </Shot>
  );
};

// ================================================================ 09 a red planet

const c9Breath: ShotFn = (c) => {
  const cam = move({ position: [0.9, 3.5, 9.6], target: [0, 3.3, 0] }, { position: [0.7, 3.5, 8.4], target: [0, 3.3, 0] }, c);
  const inhale = Math.sin(clamp01(c.lt / 1.4) * Math.PI);
  const pose = mergePose(REST, { headPitch: 0.1 + inhale * 0.15, lean: -0.08 * inhale, expression: c.lt > 1.0 ? "worried" : "neutral", lShoulder: [0.05, 0.12 + inhale * 0.25], rShoulder: [0.05, 0.12 + inhale * 0.25] });
  return (
    <Shot mood="day" dust={0.55} camera={cam} fog={[40, 400]} shadowSize={12} keyDir={[0.4, 0.8, 0.5]} overlay={<BigLabel value="50%" caption="OF OUR OXYGEN" y={360} k={k01(c.lt, 0.55, 0.85)} size={110} />}>
      <CrackedField size={170} seed="c9" crops={false} clear={3} />
      <HillRing radius={200} count={14} color="#8A6450" seed="c9h" />
      <Hero pose={pose} position={[0, 0, 0]} />
    </Shot>
  );
};

const c9Plankton: ShotFn = (c) => {
  const cam = move({ position: [0, 0, 14], target: [0, 0, 0] }, { position: [0.4, -0.6, 11.5], target: [0, -0.6, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} stars={false} shadows={false} overlay={<BigLabel value="PHYTOPLANKTON" caption="TINY PLANTS IN THE SEA" y={360} k={k01(c.lt, 0.1, 0.4)} size={58} color="#7FE8B0" />}>
      <Plankton t={c.t} fade={k01(c.lt, 0.5, 1.8)} count={70} spread={[9, 15, 6]} />
    </Shot>
  );
};

const c9Earth: ShotFn = (c) => {
  const cam = move({ position: [0, 0.8, 20], target: [0, 0, 0] }, { position: [0, 0.6, 18.5], target: [0, 0, 0] }, c);
  const rust = lerp(0, 0.75, k01(c.lt, 0.2, 2.2));
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.75} keyDir={[-0.8, 0.3, 0.6]}>
      <FacetedEarth radius={3} rotation={[0.35, 1.2 + c.t * 0.12, 0]} drained={lerp(0.7, 1, k01(c.lt, 0, 1.2))} rust={rust} />
      <Sun at={[-160, 60, -200]} size={6} />
    </Shot>
  );
};

/** Earth, fully rust-red, above Mars: you can't tell which is which. */
const c9Mars: ShotFn = (c) => {
  const cam = move({ position: [0, -1.45, 28], target: [0, -1.45, 0] }, { position: [0, -1.45, 31], target: [0, -1.45, 0] }, c);
  const earth: V3 = [0, 3.4, 0];
  const mars: V3 = [0.6, -2.8, -1];
  const pe = project([0, earth[1] - 3.75, 0], cam, c.width, c.height);
  const pm = project([mars[0], mars[1] - 2.25, mars[2]], cam, c.width, c.height);
  const k = k01(c.lt, 0.2, 0.5);
  const label = (text: string, p: { x: number; y: number }) => (
    <div style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: "0.3em", color: "rgba(255,255,255,0.85)", opacity: k }}>{text}</div>
  );
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.75}
      keyDir={[-0.8, 0.3, 0.6]}
      overlay={
        <>
          {label("EARTH", pe)}
          {label("MARS", pm)}
        </>
      }
    >
      <FacetedEarth radius={3} position={earth} rotation={[0.35, 1.2 + c.t * 0.12, 0]} drained={1} rust={lerp(0.75, 1, k01(c.lt, 0, 0.6))} />
      <RedPlanet position={mars} radius={1.6} rotation={[0.2, c.t * 0.2, 0]} />
    </Shot>
  );
};

// ================================================================ 10 where first? (dusty end)

/** Year ten: a red, dusty seabed; one fingerpost: TITANIC → and ← MARIANA TRENCH. */
const Fingerpost: React.FC = () => (
  <group>
    <Signpost position={[0, 0, -1.6]} text="TITANIC" dir={1} h={8.2} boardW={4.4} boardH={1.35} y={7.5} color={P.cream} />
    <Signpost position={[0, 0, -1.6]} text="MARIANA TRENCH" dir={-1} h={8.2} boardW={4.4} boardH={1.35} y={5.95} color={P.amber} />
  </group>
);
const DustDrift: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {Array.from({ length: 40 }, (_, i) => (
      <mesh key={i} position={[(((random(`dx${i}`) * 60 + t * (6 + random(`dv${i}`) * 6)) % 60) + 60) % 60 - 30, 0.4 + random(`dy${i}`) * 7, -8 + random(`dz${i}`) * 14]}>
        <IcoG args={[0.05 + random(`ds${i}`) * 0.08, 0]} />
        <Glow color="#E8B898" opacity={0.6} />
      </mesh>
    ))}
  </group>
);
const RedFloor: React.FC<{ seed: string }> = ({ seed }) => (
  <group>
    <Seabed size={900} seg={90} amp={7} seed={seed} colors={[P.marsDark, P.marsRed]} flat={30} freq={0.012} />
    <Rocks area={[-40, 40, -60, 20]} count={30} seed={`${seed}r`} color="#6E3A2A" avoid={(x, z) => Math.abs(x) < 6 && Math.abs(z) < 6} />
    <Seamounts color="#7E4A38" radius={360} seed={`${seed}sm`} />
  </group>
);

const c10Choice: ShotFn = (c) => {
  const cam = move({ position: [0, 3.9, 23], target: [0, 4.6, 0] }, { position: [0, 4.0, 21], target: [0, 4.7, 0] }, c);
  const look = Math.sin(c.lt * 2.4);
  const shrug = k01(c.lt, 1.0, 1.4) * (1 - k01(c.lt, 2.4, 2.9));
  const pose = mergePose(REST, {
    headYaw: look * 0.5,
    headPitch: 0.25,
    expression: shrug > 0.3 ? "smile" : "worried",
    lShoulder: [0.4 * shrug, 0.12 + shrug * 0.7],
    rShoulder: [0.4 * shrug, 0.12 + shrug * 0.7],
    lElbow: 0.15 + shrug * 1.3,
    rElbow: 0.15 + shrug * 1.3,
  });
  return (
    <Shot mood="dust" camera={cam} fog={[50, 500]} shadowSize={14}>
      <RedFloor seed="c10" />
      <Fingerpost />
      <Hero pose={pose} position={[0, 0, 0.6]} />
      <DustDrift t={c.t} />
    </Shot>
  );
};

const c10Point: ShotFn = (c) => {
  const cam = move({ position: [0.3, 4.3, 18], target: [0.3, 5.2, 0] }, { position: [0.3, 4.4, 16.5], target: [0.3, 5.3, 0] }, c);
  const second = c.lt > 0.78;
  const base = mergePose(REST, { headPitch: 0.35, headYaw: second ? -0.55 : 0.55, expression: "smile" });
  // TITANIC points +x (his left side); MARIANA TRENCH points -x (his right)
  const pose = second ? reach(base, "r", [-1.9, 5.2, 0.4], {}).pose : reach(base, "l", [1.9, 5.6, 0.4], {}).pose;
  return (
    <Shot mood="dust" camera={cam} fog={[50, 500]} shadowSize={14}>
      <RedFloor seed="c10" />
      <Fingerpost />
      <Hero pose={pose} position={[0, 0, 0.6]} />
      <DustDrift t={c.t} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Shorts cover: the liner towering on the dry seabed at sunset, Slavoski in front, looking back up at it. */
export const thumbShot: ShotFn = () => {
  const cam: CameraSpec = { position: [5, 2.4, 44], target: [0, 17.5, -10] };
  return (
    <Shot mood="sunset" camera={cam} fog={[90, 900]} shadowSize={70} keyDir={SUNSET_KEY}>
      <DeepFloor seed="thumb" />
      <Liner position={[0, 0, -62]} yaw={0.18} scale={2} />
      <Hero pose={mergePose(REST, { headPitch: 0.35, headYaw: -0.7, expression: "awe", lShoulder: [0.1, 0.6], rShoulder: [0.1, 0.6], lElbow: 0.4, rElbow: 0.4 })} position={[1.5, 0, 24]} yaw={0.5} />
      <Sky t={0} tint="sunset" seed="c4s" y={90} radius={420} count={9} />
      <Sun at={[300, 60, -500]} size={26} color="#FFD08A" />
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldShore },
    { cue: "ocean on", fn: coldRush },
    { cue: "away", fn: coldEmpty },
  ],
  c1: [
    { cue: null, fn: c1Ship },
    { cue: "and millions", fn: c1Fish },
  ],
  c2: [
    { cue: null, fn: c2Cliffs },
    { cue: "You could walk", fn: c2Sign },
    { cue: "seven hours", fn: c2Map },
  ],
  c3: [
    { cue: null, fn: c3Wrecks },
    { cue: "suddenly exposed", fn: c3Close },
    { cue: "and the biggest", fn: c3Rush },
    { cue: "history begins", fn: c3Chest },
  ],
  c4: [
    { cue: null, fn: c4Reveal },
    { cue: "You can walk", fn: c4Walk },
    { cue: "nearly four", fn: c4Depth },
  ],
  c5: [
    { cue: null, fn: c5Wide },
    { cue: "giant squid", fn: c5Squid },
    { cue: "anglerfish", fn: c5Poke },
    { cue: "things from", fn: c5Snap },
  ],
  c6: [
    { cue: null, fn: c6Edge },
    { cue: "eleven kilometers", fn: c6Section },
    { cue: "Drop Mount", fn: c6Everest },
  ],
  c7: [
    { cue: null, fn: c7Sun },
    { cue: "the clouds", fn: c7Screen },
    { cue: "raining", fn: c7River },
  ],
  c8: [
    { cue: null, fn: c8Field },
    { cue: "and without the", fn: c8Hot },
    { cue: "and nights", fn: c8Cold },
  ],
  c9: [
    { cue: null, fn: c9Breath },
    { cue: "came from", fn: c9Plankton },
    { cue: "By year ten", fn: c9Earth },
    { cue: "It looks like", fn: c9Mars },
  ],
  c10: [
    { cue: null, fn: c10Choice },
    { cue: "the Titanic or", fn: c10Point },
  ],
};
