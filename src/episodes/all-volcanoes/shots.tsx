/**
 * Shots for "What If Every Volcano Erupted at Once?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook opens on something small and personal (the lemonade on Slavoski's garden table starts to
 * ripple), then the mountain behind his town blows, then a whole chain of volcanoes goes at once.
 * The backyard returns as the bookend: grey at noon, snowed in, and finally a fire in the snow.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Car, Ground, StreetSet } from "../../slavoski/city";
import { BoxG, IcoG } from "../../slavoski/detail";
import { LavaCrack } from "../../slavoski/fx";
import { crowdLook } from "../../slavoski/hero";
import { Flat, Halo } from "../../slavoski/materials";
import { Clouds, LightningBolt, Snow } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { CardLine } from "../../slavoski/Overlays";
import { mix, P } from "../../slavoski/palette";
import { headPosition, Hero, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { FacetedEarth } from "../../slavoski/space";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { wordAt, type CuedShot } from "../../slavoski/timeline";
import { PalmTree } from "../gta-24h/props";
import { Beach, HillRing, YearStamp } from "../no-work-2036/props";
import { Cabin, Lighthouse, Mountain, Quay, Sea, SnowGround, SnowPine } from "../satellites-dark/props";
import { CITY, Supermarket, Trolley } from "../ww3-countdown/props";
import {
  AshCeiling,
  AshLayer,
  Backyard,
  BigVolcano,
  FrozenTown,
  GlobeVolcanoes,
  GRILL,
  GRILL_AT,
  HazeShell,
  HazySun,
  LightShafts,
  ParkedPlane,
  ReflectLayer,
  SeaBlast,
  Seabed,
  SnowHouse,
  SnowPalm,
  TerminalFront,
  TsunamiWave,
  Umbrella,
  VolcanoRange,
  Vent,
  WheatField,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const startFrame = (c: ShotCtx) => Math.round((c.t - c.lt) * 30);
/** Local time of a word in this shot (searched from the shot start), or `fallback`. */
const cueLt = (c: ShotCtx, phrase: string, fallback: number) => {
  const s = c.t - c.lt;
  const w = wordAt(c.words, phrase, s - 0.3, -1);
  return w < 0 ? fallback : w - s;
};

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

/** Blue underwater tint with a bright surface glow at the top. */
const SeaTint: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(90,170,220,0.32) 0%, rgba(30,90,150,0.18) 35%, rgba(10,40,80,0.22) 100%)", pointerEvents: "none" }} />
);

/** A point given in the hero's own frame (x to his left, z forward) placed in the world for a hero at `pos` turned by `yaw`. */
const local = (pos: V3, yaw: number, [x, y, z]: V3): V3 => [pos[0] + x * Math.cos(yaw) + z * Math.sin(yaw), pos[1] + y, pos[2] - x * Math.sin(yaw) + z * Math.cos(yaw)];

/** Hero pose: both arms hugging the chest (cold). Hands sit in front of the torso, clear of it. Pass the hero's yaw. */
const hugPose = (pos: V3, over: Partial<Pose> = {}, yaw = 0): Pose => {
  const base = mergePose(REST, { expression: "worried", ...over });
  const l = reach(base, "l", local(pos, yaw, [0.35, 2.75, 0.62]), { position: pos, yaw }).pose;
  return reach(l, "r", local(pos, yaw, [-0.35, 2.6, 0.66]), { position: pos, yaw }).pose;
};

/** A seeded shiver offset (cold). */
const shiver = (t: number, amt = 0.035): V3 => [Math.sin(t * 47) * amt, 0, Math.cos(t * 39) * amt * 0.5];

const HERO_YARD: V3 = [0.6, 0, 2.6];

// ---------------------------------------------------------------- cold open: the hook

/** 0 s: the lemonade on the garden table, low against a hot blue sky… the surface starts to ripple. */
const coldGlass: ShotFn = (c) => {
  const cam = move({ position: [-4.48, 2.2, 9.38], target: [-1.04, 3.67, -10.32] }, { position: [-4.38, 2.18, 8.8], target: [-1.04, 3.64, -10.32] }, c);
  const ripple = k01(c.lt, 0.25, 0.7);
  return (
    <Shot mood="day" camera={cam} fog={[80, 900]} shadowSize={14} shake={ripple * 0.012}>
      <Backyard t={c.t} ripple={ripple} temp={31} volcano={{ steam: 0.6 }} />
      <Clouds t={c.t} color="#F4F6FA" y={90} radius={420} count={12} seed="hookcl" />
      <HazySun position={[-160, 260, -500]} size={22} />
    </Shot>
  );
};

/** The mountain behind the town blows its top; Slavoski, by the barbecue, steps back. */
const coldBlast: ShotFn = (c) => {
  const cam = move({ position: [0.2, 1.5, 16.5], target: [1.38, 3.3, 4.05] }, { position: [0.3, 1.6, 15.4], target: [1.38, 3.45, 4.05] }, c);
  const e = k01(c.lt, 0.15, 1.6);
  const flash = clamp01(1 - Math.abs(c.lt - 0.22) / 0.18);
  const pose = mergePose(REST, {
    expression: "alarm",
    headPitch: 0.25,
    lShoulder: [0.25, 0.25 + e * 0.35],
    rShoulder: [0.25, 0.25 + e * 0.35],
    lElbow: 0.5,
    rElbow: 0.5,
    lean: -0.06 * e,
  });
  return (
    <Shot mood="day" camera={cam} fog={[80, 1100]} shadowSize={14} dust={e * 0.25} shake={c.lt > 0.2 ? 0.05 * (1 - k01(c.lt, 0.4, 1.8)) + 0.012 : 0}>
      <Backyard t={c.t} temp={31} volcano={{ erupt: e, fountain: e, steam: 0 }} ripple={1} />
      <Hero pose={pose} position={[HERO_YARD[0], 0, HERO_YARD[2] - e * 0.25]} yaw={2.98} />
      <Clouds t={c.t} color="#F4F6FA" y={90} radius={420} count={12} seed="hookcl" />
      {flash > 0 ? <Halo position={[60, 130, -350]} size={500} color="#FFE9C0" opacity={0.6 * flash} /> : null}
    </Shot>
  );
};

/** "At the exact same time": a whole chain of volcanoes erupts together across the land. */
const Valley: React.FC<{ color?: string; hills?: string }> = ({ color = "#5E8A4A", hills = "#4F7A5A" }) => (
  <group>
    <mesh position={[0, -0.1, -400]} receiveShadow>
      <BoxG args={[3000, 0.2, 2400]} />
      <Flat color={color} />
    </mesh>
    <HillRing radius={1300} count={26} color={hills} seed="valley" y={-10} />
  </group>
);
const coldChain: ShotFn = (c) => {
  const cam = move({ position: [30, 250, 600], target: [0, 90, -560] }, { position: [26, 240, 560], target: [0, 96, -560] }, c);
  const at = c.t - c.lt + 0.05;
  const dust = k01(c.lt, 0.2, 1.4) * 0.45;
  return (
    <Shot mood="day" camera={cam} fog={[300, 2200]} shadowSize={400} dust={dust} shake={0.12 * k01(c.lt, 0.05, 0.3) * (1 - k01(c.lt, 0.8, 1.6))}>
      <Valley />
      <VolcanoRange t={c.t} at={at} stagger={0.035} green={0.7} rise={1.1} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 1,350 volcanoes

/** The globe fills with volcano pins as the count races to 1,350. */
const c1Globe: ShotFn = (c) => {
  const cam = move({ position: [0, 0.6, 17.5], target: [0, -0.4, 0] }, { position: [0, 0.4, 16.2], target: [0, -0.4, 0] }, c);
  const s = c.t - c.lt;
  const a = wordAt(c.words, "around", s, s + 0.5);
  const b = wordAt(c.words, "potentially", s, s + 2.7);
  const k = clamp01((c.t - a) / (b - a));
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.85} keyDir={[-0.8, 0.5, 0.6]}>
      <group position={[0, -0.6, 0]} rotation={[0.35, c.t * 0.18 + 2.2, 0]}>
        <FacetedEarth radius={3} />
        <GlobeVolcanoes r={3} k={k} />
      </group>
    </Shot>
  );
};

/** "Potentially active": a calm chain of green volcanoes at midday, a few breathing steam. */
const c1Dormant: ShotFn = (c) => {
  const cam = move({ position: [-60, 90, 60], target: [10, 30, -420] }, { position: [-48, 84, 30], target: [10, 32, -440] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[260, 2200]} shadowSize={400}>
      <Valley />
      <VolcanoRange t={c.t} green={0.85} steam={1} />
      <Clouds t={c.t} color="#F4F6FA" y={160} radius={700} count={16} seed="dormcl" scale={2.2} />
    </Shot>
  );
};

/** "Plus many more underwater": glowing vents on a dark seabed, bubbles rising toward the light. */
const c1Sea: ShotFn = (c) => {
  const cam = move({ position: [-3, 9, 26], target: [2, 4, -12] }, { position: [-1, 8.4, 22], target: [2, 4.2, -12] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[8, 110]} stars={false} shadowSize={40} light={0.9} overlay={<SeaTint />}>
      <Seabed />
      <LightShafts t={c.t} />
      <Vent position={[0, 0, -6]} size={4} t={c.t} seed="v0" />
      <Vent position={[-12, 0, -22]} size={5} t={c.t} seed="v1" heat={0.8} />
      <Vent position={[11, 0, -18]} size={3.2} t={c.t} seed="v2" heat={0.9} />
      <Vent position={[24, 0, -40]} size={6} t={c.t} seed="v3" heat={0.6} />
      <BigVolcano position={[-30, -2, -70]} r={30} h={22} seed="seamount" t={c.t} lava={0.5} rivers={2} />
      <pointLight position={[0, 6, -2]} color="#FF8A3A" intensity={60} distance={30} decay={2} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 the ash rises

/** The same chain, all erupting at once (on "erupted"). */
const c2All: ShotFn = (c) => {
  const cam = move({ position: [220, 150, 300], target: [-30, 110, -560] }, { position: [200, 142, 270], target: [-30, 116, -560] }, c);
  const at = c.t - c.lt + cueLt(c, "erupted", 0.6);
  return (
    <Shot mood="day" camera={cam} fog={[240, 2000]} shadowSize={400} dust={0.25 + k01(c.lt, 0.6, 2) * 0.3} shake={c.t > at ? 0.14 * (1 - k01(c.t - at, 0.3, 1.6)) + 0.03 : 0}>
      <Valley color="#6E8A58" />
      <VolcanoRange t={c.t} at={at} stagger={0.03} green={0.6} ash={0.2} rise={1.3} lava={0.4} />
    </Shot>
  );
};

/** "Enormous clouds of ash": low at the foot of one column, a small town for scale, tilting up. */
const c2Column: ShotFn = (c) => {
  const cam = move({ position: [30, 6, 220], target: [0, 120, 0] }, { position: [28, 6, 210], target: [0, 190, 0] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[200, 1600]} shadowSize={200} dust={0.65} shake={0.05}>
      <Valley color="#6A7A58" hills="#5A6A58" />
      <BigVolcano position={[0, 0, -60]} r={120} h={85} seed="colv" green={0.4} ash={0.4} erupt={1} fountain={1} lava={0.8} plumeH={520} plumeR={34} t={c.t} drift={0.12} />
      {Array.from({ length: 12 }, (_, i) => (
        <SnowHouse key={i} position={[-60 + i * 11 + random(`ct${i}`) * 4, 0, 120 + (i % 3) * 9]} scale={0.9} yaw={random(`cty${i}`) - 0.5} color={["#E8D6B8", "#C9D2DE", "#E8C0A0"][i % 3]} />
      ))}
    </Shot>
  );
};

/** "Rise into the atmosphere": from space, dark plumes punch up all over the globe and a brown veil spreads. */
const c2Space: ShotFn = (c) => {
  const cam = move({ position: [0, 1.2, 16], target: [0, -0.8, 0] }, { position: [0, 1.0, 14.8], target: [0, -0.8, 0] }, c);
  const k = k01(c.lt, 0.1, 1.6);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.85} keyDir={[-0.8, 0.5, 0.6]}>
      <group position={[0, -1.2, 0]} rotation={[0.35, c.t * 0.18 + 2.2, 0]}>
        <FacetedEarth radius={3} />
        <GlobeVolcanoes r={3} k={1} erupt={1} plume={k} />
        <HazeShell r={3} opacity={k * 0.4} color="#7A6A5A" />
      </group>
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 buried

/** Ash falling on Slavoski's street; it piles up over cars and pavements as he walks, sleeve over his mouth. */
const ASH_HERO: V3 = [16.4, 0, 2];
const c3Street: ShotFn = (c) => {
  const cam = move({ position: [13.2, 4.6, 22], target: [16.8, 4.6, 0] }, { position: [13.6, 4.5, 19.5], target: [16.8, 4.6, 0] }, c);
  const level = 0.25 + k01(c.lt, 0, 2.6) * 0.55;
  const pos: V3 = [ASH_HERO[0], level * 0.35, ASH_HERO[2] + c.lt * 0.9];
  const base = mergePose(walkPose(c.lt * 1.2, 0.55), { expression: "worried", headPitch: -0.1 });
  const head = headPosition(base, pos);
  const pose = reach(base, "r", [head[0] - 0.12, head[1] - 0.32, head[2] + 0.92], { position: pos }).pose;
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 260]} shadowSize={30} dust={0.75} light={0.75}>
      <BigStreet seed="ash" cars={false} lamps={false} day />
      <group scale={CITY}>
        <Car position={[1.7, 0, -6]} yaw={Math.PI} color={P.carRed} />
        <Car position={[-1.7, 0, -12]} color={P.carTeal} />
      </group>
      {/* ash drifts heaped over the cars */}
      {[
        [5.95, -21],
        [-5.95, -42],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 3.2, z]} scale={[1.2, 0.5 + level * 0.4, 2.6]}>
          <IcoG args={[3.2, 1]} />
          <Flat color="#A39C95" />
        </mesh>
      ))}
      <AshLayer level={level} />
      <Hero pose={pose} position={pos} />
      <BigVolcano position={[-30, 0, -700]} r={220} h={170} seed="streetv" ash={0.6} erupt={1} glow={0.4} plumeH={520} plumeR={50} t={c.t} />
      <AshCeiling y={90} t={c.t} radius={500} />
      <Snow center={[15, 8, 6]} size={[34, 18, 34]} t={c.t} count={700} seed="ashfall" speed={1.6} color="#B8B2AA" flake={1.3} near={cam.position} />
    </Shot>
  );
};

/** "Aircraft would be grounded": planes parked under a grey sky, the board flipping to CANCELLED. */
const c3Airport: ShotFn = (c) => {
  const cam = move({ position: [5, 12, 32], target: [0, 8.5, -30] }, { position: [4.6, 11.8, 29.5], target: [0, 8.7, -30] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[40, 380]} shadowSize={60} dust={0.7} light={0.75}>
      <Ground color="#7E7E80" />
      <AshLayer level={0.12} color="#A39C95" />
      <TerminalFront z={-40} ash={0.6} board={k01(c.lt, 0.1, 1.3)} />
      <ParkedPlane position={[0, 0, -4]} yaw={0.3} scale={3} ash={0.3} />
      <ParkedPlane position={[-46, 0, -16]} yaw={0.6} scale={3} ash={0.3} />
      <ParkedPlane position={[46, 0, -18]} yaw={-0.6} scale={3} ash={0.3} />
      <AshCeiling y={120} t={c.t} radius={500} color="#8A827E" count={80} />
      <Snow center={[6, 8, 22]} size={[40, 18, 40]} t={c.t} count={500} seed="ashair" speed={1.6} color="#B8B2AA" flake={1.2} near={cam.position} />
    </Shot>
  );
};

/** "Underwater eruptions": a vent on the seabed explodes. */
const c3SeaBlast: ShotFn = (c) => {
  const cam = move({ position: [0, 7, 30], target: [0, 6, -8] }, { position: [0, 6.6, 27], target: [0, 7, -8] }, c);
  const k = clamp01((c.lt - 0.2) / 1.3);
  return (
    <Shot mood="night" camera={cam} fog={[8, 110]} stars={false} shadowSize={40} light={0.9} shake={k > 0 ? 0.12 * (1 - k) : 0} overlay={<SeaTint />}>
      <Seabed />
      <LightShafts t={c.t} />
      <Vent position={[0, 0, -8]} size={4.5} t={c.t} seed="vb" heat={1} />
      <SeaBlast position={[0, 5, -8]} k={k} t={c.t} size={5} />
      <pointLight position={[0, 8, -4]} color="#FF8A3A" intensity={60 + 300 * (k > 0 ? 1 - k : 0)} distance={50} decay={2} />
    </Shot>
  );
};

/** "Could trigger tsunamis": from the harbour wall, a wall of water rising on the horizon and rolling in. */
const c3Tsunami: ShotFn = (c) => {
  const cam = move({ position: [-70, 9, 40], target: [10, 20, -120] }, { position: [-66, 9.3, 37], target: [10, 23, -120] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[60, 700]} shadowSize={80} dust={0.45} light={0.8}>
      <Sea t={c.t} color="#2A4A5E" />
      <Quay z={22} length={300} />
      <Lighthouse position={[-34, 0, -30]} t={c.t} />
      <TsunamiWave position={[0, 0, -150 + c.lt * 30]} h={40 + c.lt * 9} w={700} t={c.t} />
      <AshCeiling y={110} t={c.t} radius={700} color="#6E625E" />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 the real threat (night, lava)

const LAVA_HERO: V3 = [0, 0, 0];
const LavaGround: React.FC = () => (
  <group>
    <Ground color="#2A2226" />
    {Array.from({ length: 22 }, (_, i) => (
      <mesh key={i} position={[(random(`lr${i}`) - 0.5) * 120, 0, -10 - random(`lrz${i}`) * 90]} scale={[1, 0.5, 1]} castShadow>
        <IcoG args={[1.5 + random(`lrs${i}`) * 4, 0]} />
        <Flat color={i % 2 ? "#3A3036" : "#241C20"} />
      </mesh>
    ))}
  </group>
);
const c4Lava: ShotFn = (c) => {
  const cam = move({ position: [3.5, 3.4, 15], target: [0, 3.0, -2] }, { position: [3.0, 3.6, 13.2], target: [0, 3.2, -2] }, c);
  const turn = k01(c.lt, 1.6, 2.2);
  const pose = mergePose(REST, { expression: turn > 0.5 ? "worried" : "alarm", headPitch: -0.3 + turn * 0.3, headYaw: -0.5 + turn * 0.45, lShoulder: [0.1, 0.3], rShoulder: [0.1, 0.3], lElbow: 0.4, rElbow: 0.4 });
  return (
    <Shot mood="night" camera={cam} fog={[80, 1800]} shadowSize={20} dust={0.8} light={0.8}>
      <LavaGround />
      <LavaCrack points={[[-30, 0, 5.5], [-10, 0, 3.4], [-3, 0, 4.4], [6, 0, 3.2], [16, 0, 5], [34, 0, 3]]} width={1.3} progress={0.35 + k01(c.lt, 0, 2.5) * 0.65} />
      <LavaCrack points={[[-40, 0, -14], [-20, 0, -10], [0, 0, -16], [30, 0, -12]]} width={2.2} />
      <pointLight position={[0, 1.2, 4.6]} color="#FF6A1E" intensity={70} distance={16} decay={2} />
      <Hero pose={pose} position={LAVA_HERO} yaw={0.15} />
      <BigVolcano position={[-120, 0, -760]} r={210} h={150} seed="nightv" erupt={1} fountain={1} lava={1} glow={1} t={c.t} plumeH={560} plumeR={40} rivers={6} />
      <AshCeiling y={300} t={c.t} radius={1000} color="#4C3634" count={90} />
    </Shot>
  );
};

/** "It would be the sky": low on Slavoski, tilting up past him to an ash-choked sky and a dim red sun. */
const c4Sky: ShotFn = (c) => {
  const k = k01(c.lt, 0.05, 1.2);
  const cam = lerpCam({ position: [2.5, 1.2, 15], target: [0, 3.6, 0] }, { position: [2.4, 1.1, 14.2], target: [-0.9, 5.8, -5] }, k);
  const pose = mergePose(REST, { expression: "awe", headPitch: 0.15 + 0.6 * k01(c.lt, 0, 0.8), headYaw: -0.15, lShoulder: [0.1, 0.25], rShoulder: [0.1, 0.25], lElbow: 0.3, rElbow: 0.3 });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 900]} shadowSize={20} dust={0.6} light={1}>
      <LavaGround />
      <LavaCrack points={[[-30, 0, 5.5], [-10, 0, 3.4], [-3, 0, 4.4], [6, 0, 3.2], [16, 0, 5], [34, 0, 3]]} width={1.3} />
      <pointLight position={[0, 1.2, 4.6]} color="#FF6A1E" intensity={50} distance={16} decay={2} />
      <Hero pose={pose} position={LAVA_HERO} yaw={0.2} />
      <AshCeiling y={75} t={c.t} radius={420} color="#8A6A60" count={150} seed="skyc" />
      <HazySun position={[-14, 48, -84]} size={5} dim={0.55} color="#E86A3A" />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 the sun fades

/** Sulphur reaches the upper atmosphere: the plumes feed a pale-yellow shell around the planet. */
const c5Haze: ShotFn = (c) => {
  const cam = move({ position: [0, 0.4, 15.5], target: [0, -1.2, 0] }, { position: [0, 0.2, 14.6], target: [0, -1.2, 0] }, c);
  const k = k01(c.lt, 0.2, 2.4);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.85}
      keyDir={[-0.6, 0.7, 0.5]}
      overlay={<CardLine text="SULPHUR HAZE" sub="IN THE UPPER ATMOSPHERE" y={430} appearFrame={startFrame(c) + 16} />}
    >
      <group position={[0, -1.8, 0]} rotation={[0.3, c.t * 0.16 + 1.4, 0]}>
        <FacetedEarth radius={3} />
        <GlobeVolcanoes r={3} k={1} erupt={1} plume={1} />
        <HazeShell r={3} opacity={0.12 + k * 0.38} color="#E8D27A" scale={1.11} />
      </group>
    </Shot>
  );
};

/** The particles: sunlight comes down, most of it bounces back to space. */
const c5Reflect: ShotFn = (c) => {
  const cam = move({ position: [0, 0.6, 26], target: [0, 0.2, 0] }, { position: [0, 0.5, 24], target: [0, 0.3, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0, 1, 0.4]}>
      <HazySun position={[-5, 11, -6]} size={2.6} />
      <ReflectLayer t={c.t} k={0.4 + k01(c.lt, 0, 2.5) * 0.6} y={0.5} />
      <group position={[0, -42, -10]} rotation={[0.3, 1.2, 0]}>
        <FacetedEarth radius={33} detail={5} clouds={false} />
      </group>
    </Shot>
  );
};

/** Back in the backyard at noon: a dim, grey sun; the thermometer drops; Slavoski hugs himself. */
const COLD_HERO: V3 = [4.6, 0, 0.6];
const c5Yard: ShotFn = (c) => {
  const cam = move({ position: [2.4, 3.8, 13.5], target: [5.2, 3.3, -1.5] }, { position: [2.7, 3.7, 12.2], target: [5.2, 3.3, -1.5] }, c);
  const temp = 24 - k01(c.lt, 0.15, 1.6) * 20;
  const sh = shiver(c.t, 0.025 * k01(c.lt, 0.6, 1.2));
  const pos: V3 = [COLD_HERO[0] + sh[0], 0, COLD_HERO[2] + sh[2]];
  return (
    <Shot mood="overcast" camera={cam} fog={[60, 900]} shadowSize={16} dust={0.35} light={0.75}>
      <Backyard t={c.t} temp={temp} fade={0.55} ash={0.5} volcano={{ erupt: 0.8, drift: 0.3 }} lemonade={false} />
      <Hero pose={hugPose(pos, { headYaw: 0.35, headPitch: 0.05 }, -0.25)} position={pos} yaw={-0.25} />
      <HazySun position={[-40, 230, -500]} size={18} dim={0.75} />
      <AshCeiling y={140} t={c.t} radius={600} color="#8A827E" count={50} opacity={0.9} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 volcanic winter

/** "Crops could fail": a wheat field browning and bending, frost on the heads. */
const c6Crops: ShotFn = (c) => {
  const cam = move({ position: [0, 2.6, 12], target: [0, 1.4, -6] }, { position: [0, 2.4, 10.8], target: [0, 1.4, -6] }, c);
  const w = k01(c.lt, 0, 1.1);
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 400]} shadowSize={16} dust={0.3} light={0.8}>
      <Ground color={mix("#8A7A4A", "#8A8A84", w)} />
      <WheatField center={[0, 0, -8]} size={[46, 34]} wither={w} frost={w * 0.8} t={c.t} />
      <HillRing radius={260} count={20} color="#6A6A58" seed="farm" />
      <SnowHouse position={[-24, 0, -60]} yaw={0.4} scale={1.6} color="#C8372D" roof="#566270" />
      <Snow center={[0, 6, 2]} size={[30, 12, 24]} t={c.t} count={160} seed="frostfall" speed={1.2} near={cam.position} />
    </Shot>
  );
};

/** "Food could run out": the supermarket's shelves are bare. */
const c6Shelves: ShotFn = (c) => {
  const cam = move({ position: [1.6, 5.0, 11.5], target: [1.8, 2.3, -8] }, { position: [1.6, 4.9, 10.6], target: [1.8, 2.3, -8] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} stars={false} light={0.85} shadowSize={14}>
      <Supermarket stock={0.03} seed="empty" />
      <Trolley position={[2.9, 0, 0.6]} yaw={-0.25} />
      <Hero pose={mergePose(REST, { expression: "alarm", headYaw: 0.75, headPitch: -0.05, lShoulder: [0.15, 0.35], rShoulder: [0.4, 0.2], rElbow: 0.9 })} position={[1.9, 0, -1.0]} yaw={0.25} />
    </Shot>
  );
};

/** "Whole countries could freeze in the middle of summer": snow on a July beach. */
const c6Beach: ShotFn = (c) => {
  const cam = move({ position: [8, 5, 30], target: [0, 4, -10] }, { position: [7, 4.8, 26.5], target: [0, 4.2, -10] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 500]} shadowSize={40} overlay={<CardLine text="JULY" sub="SNOW ON THE BEACH" y={440} appearFrame={startFrame(c) + 8} />}>
      <Beach />
      <mesh position={[0, 0.03, 26]} receiveShadow>
        <BoxG args={[400, 0.08, 72]} />
        <Flat color="#EEF2F8" />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[-60 + i * 13 + random(`fl${i}`) * 6, 0.02, -26 - random(`flz${i}`) * 30]} rotation={[-Math.PI / 2, 0, random(`flr${i}`) * 3]} scale={[1, 0.6, 1]}>
          <circleGeometry args={[2 + random(`fls${i}`) * 3, 6]} />
          <Flat color="#DCE8F2" />
        </mesh>
      ))}
      <SnowPalm position={[-9, 0, -4]} height={10} seed="bp1" />
      <SnowPalm position={[12, 0, -10]} height={12} seed="bp2" />
      <SnowPalm position={[-20, 0, -14]} height={9} seed="bp3" />
      <Umbrella position={[-3, 0, 4]} color="#E8344A" snow={1} />
      <Umbrella position={[6, 0, -2]} color="#24748F" snow={1} tilt={-0.12} />
      <Umbrella position={[16, 0, 6]} color="#FFBA58" snow={1} />
      <Snow center={[4, 8, 16]} size={[34, 18, 30]} t={c.t} count={600} seed="beachsnow" speed={2} near={cam.position} />
    </Shot>
  );
};

/** "It's called a volcanic winter": the backyard under snow, the volcano a grey shadow with a weak plume. */
const c6Winter: ShotFn = (c) => {
  const cam = move({ position: [-2.5, 4.0, 19], target: [2.0, 5.0, -6] }, { position: [-2.2, 4.1, 17.4], target: [2.0, 5.2, -6] }, c);
  const sh = shiver(c.t, 0.03);
  const pos: V3 = [HERO_YARD[0] + sh[0], 0, HERO_YARD[2] + sh[2]];
  return (
    <Shot mood="snow" camera={cam} fog={[40, 700]} shadowSize={20} light={0.85}>
      <Backyard t={c.t} snow={1} temp={-6} volcano={{ erupt: 0.6, drift: 0.35, ash: 0.6 }} />
      <Hero pose={hugPose(pos, { headYaw: 0.2, headPitch: 0.15 }, 0.2)} position={pos} yaw={0.2} />
      <Snow center={[1, 8, 8]} size={[26, 16, 24]} t={c.t} count={600} seed="yardsnow" speed={2} near={cam.position} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 07 1815 (Tambora)

const Island: React.FC<{ t: number; erupt: number; flash?: number }> = ({ t, erupt, flash = 0 }) => (
  <group>
    <Sea t={t} color="#2E3A5E" />
    <mesh position={[0, -6, 0]} scale={[1, 0.18, 1]} receiveShadow>
      <IcoG args={[150, 2]} />
      <Flat color="#3E6B4A" />
    </mesh>
    <mesh position={[0, -6.5, 0]} scale={[1, 0.16, 1]}>
      <IcoG args={[162, 2]} />
      <Flat color="#C9B48A" />
    </mesh>
    <BigVolcano position={[0, 15, 0]} r={110} h={90} seed="tambora" green={0.9} erupt={erupt} fountain={erupt} lava={erupt * 0.8} glow={0.7} plumeH={600} plumeR={30} drift={0.1} t={t} />
    {Array.from({ length: 10 }, (_, i) => {
      const a = -0.6 + i * 0.13;
      return <PalmTree key={i} position={[Math.sin(a) * 140, 8, Math.cos(a) * 140]} height={14} seed={`ip${i}`} />;
    })}
    {flash > 0 ? <Halo position={[0, 110, 0]} size={700} color="#FFE0B0" opacity={0.6 * flash} /> : null}
  </group>
);

/** 1815: a tropical island at dusk; on "eruption" its mountain blows. */
const c7Island: ShotFn = (c) => {
  const cam = move({ position: [40, 40, 560], target: [0, 90, 0] }, { position: [36, 38, 520], target: [0, 100, 0] }, c);
  const at = cueLt(c, "eruption", 1.4);
  const e = k01(c.lt, at, at + 1.2);
  const flash = clamp01(1 - Math.abs(c.lt - at - 0.08) / 0.2);
  return (
    <Shot mood="sunset" camera={cam} fog={[300, 2400]} shadowSize={300} shake={e > 0 && e < 1 ? 0.3 : 0} overlay={<YearStamp year="1815" lt={c.lt} label="THE YEAR" />}>
      <Island t={c.t} erupt={e} flash={flash} />
      <Clouds t={c.t} color="#F7C0A0" y={140} radius={900} count={14} seed="tropcl" scale={3} />
    </Shot>
  );
};

/** "Just ONE volcano, Mount Tambora": the single column towers, lightning in the ash. */
const c7Tambora: ShotFn = (c) => {
  const cam = move({ position: [80, 20, 420], target: [0, 200, 0] }, { position: [74, 20, 400], target: [0, 230, 0] }, c);
  const bolt = clamp01(1 - Math.abs(c.lt - 1.1) / 0.12);
  return (
    <Shot mood="sunset" camera={cam} fog={[300, 2400]} shadowSize={300} dust={0.4} overlay={<CardLine text="MOUNT TAMBORA" sub="INDONESIA · APRIL 1815" y={440} appearFrame={startFrame(c) + 6} />}>
      <Island t={c.t} erupt={1} />
      <LightningBolt top={[20, 320, 0]} bottom={[-10, 200, 10]} flash={bolt} seed="tb" />
      {bolt > 0 ? <Halo position={[5, 260, 5]} size={260} color="#EAF2FF" opacity={0.5 * bolt} /> : null}
    </Shot>
  );
};

/** 1816: snow in June on a village; villagers stare at the white fields. */
const c7Village: ShotFn = (c) => {
  const cam = move({ position: [6, 6, 34], target: [0, 5, -20] }, { position: [5, 6, 30.5], target: [0, 5.2, -20] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 600]} shadowSize={40} overlay={<CardLine text="JUNE 1816" sub="SNOW IN SUMMER" y={440} appearFrame={startFrame(c) + 6} />}>
      <SnowGround />
      <Mountain position={[-120, 0, -420]} h={200} r={180} seed="vm1" />
      <Mountain position={[160, 0, -500]} h={240} r={200} seed="vm2" />
      <Cabin position={[-14, 0, -22]} yaw={0.4} dish={false} />
      <Cabin position={[16, 0, -30]} yaw={-0.5} color="#8A5A3E" dish={false} />
      <Cabin position={[-2, 0, -48]} dish={false} />
      {[-30, -24, 26, 34, 40].map((x, i) => (
        <SnowPine key={x} position={[x, 0, -16 - i * 9]} scale={2.6} />
      ))}
      {[
        [-5, 2],
        [-1.5, 4],
        [2.5, 1],
      ].map(([x, z], i) => (
        <Hero key={i} pose={hugPose([x, 0, z] as V3, { expression: "worried", headYaw: (i - 1) * 0.3 })} position={[x, 0, z]} look={crowdLook(80 + i)} />
      ))}
      <Snow center={[0, 8, 14]} size={[30, 16, 30]} t={c.t} count={600} seed="vsnow" speed={2} near={cam.position} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 08 years of cold

/** "Hundreds of major eruptions": the night side of Earth pricked with glowing vents, plumes and haze. */
const c8Globe: ShotFn = (c) => {
  const cam = move({ position: [0, 0.6, 17], target: [0, -0.4, 0] }, { position: [0, 0.4, 15.8], target: [0, -0.4, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.4} keyDir={[0.9, 0.3, -0.5]}>
      <group position={[0, -0.6, 0]} rotation={[0.35, c.t * 0.18 + 0.2, 0]}>
        <FacetedEarth radius={3} heat={0.25} />
        <GlobeVolcanoes r={3} k={1} erupt={1} plume={0.9} count={220} seed="many" />
        <HazeShell r={3} opacity={0.32} color="#8A7A6A" />
      </group>
    </Shot>
  );
};

/** "Happening simultaneously": the chain again, at dusk, all pouring lava. */
const c8Chain: ShotFn = (c) => {
  const cam = move({ position: [90, 60, 120], target: [-10, 70, -500] }, { position: [80, 56, 96], target: [-10, 74, -500] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[260, 2000]} shadowSize={400} dust={0.85} shake={0.04}>
      <Valley color="#4A4044" hills="#3A3236" />
      <VolcanoRange t={c.t} at={-10} green={0} ash={0.6} lava={1} glow={0.9} />
    </Shot>
  );
};

/** "The effects could last for years": a frozen town from above; the years tick by. */
const c8Years: ShotFn = (c) => {
  const cam = move({ position: [30, 70, 90], target: [0, 0, -10] }, { position: [24, 64, 78], target: [0, 0, -10] }, c);
  const year = 1 + Math.min(2, Math.floor(c.lt / 0.75));
  return (
    <Shot mood="snow" camera={cam} fog={[60, 600]} shadowSize={120} light={0.85} overlay={<CardLine key={year} text={`YEAR ${year}`} y={440} appearFrame={startFrame(c) + Math.round((year - 1) * 0.75 * 30)} />}>
      <FrozenTown />
      <Snow center={[10, 40, 40]} size={[60, 40, 60]} t={c.t} count={900} seed="townsnow" speed={2.4} flake={2} near={cam.position} />
    </Shot>
  );
};

/** "Ironically": snowed in, Slavoski lights the barbecue and holds his hands out over the flames (he faces −Z, the grill). */
const FIRE_HERO: V3 = [GRILL_AT[0] - 0.2, 0, GRILL_AT[2] + 2.0];
const FIRE_YAW = Math.PI;
const firePose = (lt: number) => {
  const base = mergePose(REST, { expression: "worried", headPitch: -0.25, lean: 0.12 });
  const reachK = k01(lt, 0.2, 1.0);
  // hands in front of him, palms over the grill's near rim (local: x to his left, z forward)
  // chest height, just over the near rim (z ≈ -0.6), clear of the flames (they reach y ≈ 3.2 inside r ≈ 0.8)
  const y = GRILL.top + 0.7 + (1 - reachK) * 0.5;
  const fwd = 0.6 + 0.4 * reachK;
  const l = reach(base, "l", local(FIRE_HERO, FIRE_YAW, [0.5, y, fwd]), { position: FIRE_HERO, yaw: FIRE_YAW }).pose;
  return reach(l, "r", local(FIRE_HERO, FIRE_YAW, [-0.5, y, fwd]), { position: FIRE_HERO, yaw: FIRE_YAW }).pose;
};
const c8Fire: ShotFn = (c) => {
  const cam = move({ position: [-1.5, 4.2, 15], target: [2.6, 3.2, -1] }, { position: [-1.0, 4.0, 13.4], target: [2.6, 3.2, -1] }, c);
  const fire = k01(c.lt, 0.15, 0.8);
  return (
    <Shot mood="snow" camera={cam} fog={[40, 700]} shadowSize={16} light={0.7}>
      <Backyard t={c.t} snow={1} temp={-14} grillFire={fire} volcano={{ erupt: 0.5, drift: 0.4, glow: 0.6, ash: 0.6 }} />
      <Hero pose={firePose(c.lt)} position={FIRE_HERO} yaw={FIRE_YAW} />
      <Snow center={[2, 8, 6]} size={[24, 16, 22]} t={c.t} count={500} seed="firesnow" speed={2} near={cam.position} />
    </Shot>
  );
};

/** "Caused by fire": his face, lit orange by the flames, snow drifting past. */
const c8Face: ShotFn = (c) => {
  const pose = mergePose(firePose(2), { expression: c.lt > 1.1 ? "relief" : "worried", headPitch: -0.1 });
  const head = headPosition(pose, FIRE_HERO, FIRE_YAW);
  // from his left-front, clear of the grill lid (front) and the thermometer post (right)
  const cam = move({ position: [head[0] - 6.0, head[1] + 0.3, head[2] - 6.4], target: [head[0], head[1] - 0.8, head[2]] }, { position: [head[0] - 5.4, head[1] + 0.25, head[2] - 5.8], target: [head[0], head[1] - 0.8, head[2]] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 500]} shadowSize={10} light={0.6}>
      <Backyard t={c.t} snow={1} temp={-14} grillFire={1} volcano={{ erupt: 0.5, drift: 0.4, glow: 0.6, ash: 0.6 }} />
      <Hero pose={pose} position={FIRE_HERO} yaw={FIRE_YAW} />
      <pointLight position={[GRILL_AT[0], GRILL.top + 1.4, GRILL_AT[2] + 0.8]} color="#FF9A3A" intensity={12} distance={6} decay={2} />
      <Snow center={[head[0] - 2.2, head[1], head[2] - 2.2]} size={[7, 5, 7]} t={c.t} count={90} seed="facesnow" speed={0.9} near={cam.position} />
    </Shot>
  );
};

/** "To survive the cold": pulling up and away, one warm glow in a white world, the volcano still smoking. */
const c8Away: ShotFn = (c) => {
  const k = k01(c.lt, 0, 3.2);
  const cam = lerpCam({ position: [2, 9, 24], target: [2, 2, -2] }, { position: [-10, 60, 110], target: [10, 4, -60] }, k);
  return (
    <Shot mood="snow" camera={cam} fog={[60, 900]} shadowSize={60} light={0.7}>
      <Backyard t={c.t} snow={1} temp={-14} grillFire={1} volcano={{ erupt: 0.5, drift: 0.4, glow: 0.6, ash: 0.6 }} />
      <Hero pose={firePose(2)} position={FIRE_HERO} yaw={FIRE_YAW} />
      <Halo position={[GRILL_AT[0], GRILL.top + 1, GRILL_AT[2]]} size={16} color={P.fire} opacity={0.45} />
      <Snow center={[cam.position[0], cam.position[1] - 4, cam.position[2] - 12]} size={[40, 20, 30]} t={c.t} count={600} seed="awaysnow" speed={2} flake={1.6} near={cam.position} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Slavoski in his summer backyard, facing us in alarm, the volcano right behind him blowing a giant column. */
export const thumbShot: ShotFn = () => {
  // the camera sits on the line volcano → hero, so the crater rises straight up behind his head
  const cam: CameraSpec = { position: [-1.83, 1.0, 17.4], target: [1.41, 5.84, -2.34] };
  const pose = mergePose(REST, { expression: "alarm", headPitch: 0.05, lShoulder: [0.2, 2.3], rShoulder: [0.2, 2.3], lElbow: 0.35, rElbow: 0.35 });
  return (
    <Shot mood="day" camera={cam} fog={[80, 1100]} shadowSize={14} dust={0.25}>
      <Backyard t={2} temp={31} volcano={{ erupt: 1, fountain: 1, lava: 0.7 }} />
      <Hero pose={pose} position={HERO_YARD} yaw={0.15} />
      <Clouds t={0} color="#F4F6FA" y={90} radius={420} count={12} seed="hookcl" />
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldGlass },
    { cue: "volcano on Earth", fn: coldBlast },
    { cue: "exact same time", fn: coldChain },
  ],
  c1: [
    { cue: null, fn: c1Globe },
    { cue: "potentially", fn: c1Dormant },
    { cue: "plus many", fn: c1Sea },
  ],
  c2: [
    { cue: null, fn: c2All },
    { cue: "enormous", fn: c2Column },
    { cue: "ash would rise", fn: c2Space },
  ],
  c3: [
    { cue: null, fn: c3Street },
    { cue: "aircraft", fn: c3Airport },
    { cue: "underwater eruptions", fn: c3SeaBlast },
    { cue: "trigger", fn: c3Tsunami },
  ],
  c4: [
    { cue: null, fn: c4Lava },
    { cue: "It would be the sky", fn: c4Sky },
  ],
  c5: [
    { cue: null, fn: c5Haze },
    { cue: "it could form", fn: c5Reflect },
    { cue: "Global", fn: c5Yard },
  ],
  c6: [
    { cue: null, fn: c6Crops },
    { cue: "food could", fn: c6Shelves },
    { cue: "and whole", fn: c6Beach },
    { cue: "It's called", fn: c6Winter },
  ],
  c7: [
    { cue: null, fn: c7Island },
    { cue: "ONE volcano", fn: c7Tambora },
    { cue: "helped cause", fn: c7Village },
  ],
  c8: [
    { cue: null, fn: c8Globe },
    { cue: "happening", fn: c8Chain },
    { cue: "The effects", fn: c8Years },
    { cue: "Ironically", fn: c8Fire },
    { cue: "caused by fire", fn: c8Face },
    { cue: "survive", fn: c8Away },
  ],
};

