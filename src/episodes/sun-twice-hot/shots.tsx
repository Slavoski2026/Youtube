/**
 * Shots for "What If the Sun Became Twice as Hot?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook is personal and concrete: Slavoski's ice cream melting in a white flash, then the Sun itself
 * flaring white-hot. Mood arc: spring morning in the park → white glare → harsh noon → glacier day →
 * drought → wildfire dusk → steam → yellow greenhouse haze → dusty dead seabed → space → sunrise on a thawing moon.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill } from "remotion";
import { Building, StreetSet } from "../../slavoski/city";
import { BoxG, IcoG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Clouds } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { CardLine } from "../../slavoski/Overlays";
import { mix, P } from "../../slavoski/palette";
import { groundedBob, handPosition, headPosition, Hero, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { FacetedEarth } from "../../slavoski/space";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { Arrow, DashedLine } from "../black-hole/props";
import { Pinned } from "../smart-animals/props";
import { ContainerShip, Helmet, Lighthouse, Sea, SPACESUIT } from "../satellites-dark/props";
import { CITY } from "../ww3-countdown/props";
import {
  AU,
  Boat,
  CrackedGround,
  DeadTree,
  Forest,
  Glacier,
  Glare,
  Haze,
  HazeShell,
  HotSun,
  IceCream,
  IceMoonGround,
  ORBITS,
  orbitPos,
  ParkSet,
  Planet,
  PLANET_ANGLE,
  SkySun,
  SmokeColumns,
  SolarDiagram,
  Sprout,
  Steam,
  TempSign,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const startFrame = (c: ShotCtx) => Math.round((c.t - c.lt) * 30);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** Rotate a hero-local offset by the hero's yaw (hero faces +Z at yaw 0). */
const rotY = (v: V3, yaw: number): V3 => [v[0] * Math.cos(yaw) + v[2] * Math.sin(yaw), v[1], -v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw)];

/** Kit street ×3.5 so it matches Slavoski (road |x| < 12.25, pavements to 21.35). By day: practicals dimmed. */
const BigStreet: React.FC<React.ComponentProps<typeof StreetSet> & { power?: number }> = ({ power = 0.3, ...props }) => (
  <group scale={CITY}>
    <StreetSet {...props} lampsOn={false} modify={(sp, i) => ({ power, ...(props.modify?.(sp, i) ?? {}) })} />
  </group>
);

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

const CLOUD = { day: "#F4F6FA", sunset: "#F7C0A0", dust: "#B89A8A", steam: "#E8ECF2" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** A label pinned to a 3D point (diagrams). */
const Label: React.FC<{ at: V3; cam: CameraSpec; c: ShotCtx; text: string; color?: string; size?: number; opacity?: number; dy?: number }> = ({ at, cam, c, text, color = P.white, size = 30, opacity = 1, dy = 0 }) => (
  <Pinned at={at} cam={cam} width={c.width} height={c.height}>
    <div
      style={{
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: "0.12em",
        color,
        opacity,
        whiteSpace: "nowrap",
        transform: `translateY(${dy}px)`,
        textShadow: `0 0 4px ${P.ink}, 0 0 4px ${P.ink}, 0 3px 10px rgba(0,0,0,0.7)`,
      }}
    >
      {text}
    </div>
  </Pinned>
);

/** Slavoski holding an ice cream in his right hand in front of his chin. Returns the pose and the cone grip point. */
const coneStance = (hero: V3, yaw: number, over: Partial<Pose> = {}, lift = 0) => {
  const base = mergePose(REST, over);
  const target = add(hero, rotY([-0.42, 2.72 + lift, 0.88], yaw));
  const pose = reach(base, "r", target, { position: hero, yaw }).pose;
  const hp = handPosition(pose, "r", hero, yaw);
  return { pose, cone: [hp[0], hp[1] + 0.05, hp[2]] as V3 };
};

/** Left hand flat over the brow, shading the eyes (fist just in front of the forehead, not in it). */
const shadeEyes = (pose: Pose, hero: V3, yaw: number) => {
  const h = headPosition(pose, hero, yaw);
  const target = add(h, rotY([0.18, 0.36, 0.68 + 0.24], yaw));
  return reach(pose, "l", target, { position: hero, yaw }).pose;
};

/** Spacesuit backpack, attached behind the torso (follows the hero root, not the lean). */
const Backpack: React.FC<{ hero: V3; yaw: number }> = ({ hero, yaw }) => (
  <group position={hero} rotation={[0, yaw, 0]}>
    <mesh position={[0, 2.25, -0.65]} castShadow>
      <BoxG args={[1.3, 1.6, 0.6]} />
      <Flat color="#C9D2DE" />
    </mesh>
    <mesh position={[0.35, 2.95, -0.65]}>
      <BoxG args={[0.22, 0.2, 0.62]} />
      <Glow color="#7FD6A0" />
    </mesh>
  </group>
);

/** Astronaut Slavoski: spacesuit rig + backpack + helmet. */
const Astro: React.FC<{ pose: Pose; position: V3; yaw: number }> = ({ pose, position, yaw }) => (
  <>
    <Backpack hero={position} yaw={yaw} />
    <Hero pose={pose} position={position} yaw={yaw} look={SPACESUIT} />
    <Helmet head={headPosition(pose, position, yaw)} />
  </>
);

/** Sweat drops falling from the sides of the head (seeded loop). */
const Sweat: React.FC<{ head: V3; t: number; amount?: number }> = ({ head, t, amount = 1 }) => (
  <group>
    {[0, 1, 2, 3].map((i) => {
      const k = (t * 1.3 + i * 0.27) % 1;
      const side = i % 2 ? 1 : -1;
      return (
        <mesh key={i} position={[head[0] + side * 0.62, head[1] + 0.25 - k * 1.4, head[2] + 0.2]} scale={[1, 1.5, 1]}>
          <IcoG args={[0.07, 1]} />
          <Glow color="#BFE6FF" opacity={amount * (1 - k)} />
        </mesh>
      );
    })}
  </group>
);

// ---------------------------------------------------------------- park geometry

const HP: V3 = [5.5, 0, 6];
const HYAW = -0.35;
const PARK_SUN: V3 = [HP[0] - 24, 34, HP[2] - 120];

// ---------------------------------------------------------------- cold open: the hook

/** 0 s: a strawberry ice cream in the spring sun… a white flash, and it collapses. */
const coldMelt: ShotFn = (c) => {
  const flash = k01(c.lt, 0.38, 0.5) * (1 - 0.55 * k01(c.lt, 0.55, 1.0));
  const melt = k01(c.lt, 0.45, 0.95);
  const alarm = c.lt > 0.55;
  const { pose, cone } = coneStance(HP, HYAW, { headPitch: alarm ? -0.05 : -0.22, headYaw: -0.15, expression: alarm ? "alarm" : "smile" });
  const P0 = cone;
  const cam = move(
    { position: [P0[0] - 0.9, P0[1] + 0.45, P0[2] + 4.9], target: [P0[0] + 0.3, P0[1] + 0.42, P0[2] - 0.3] },
    { position: [P0[0] - 0.8, P0[1] + 0.42, P0[2] + 4.4], target: [P0[0] + 0.3, P0[1] + 0.44, P0[2] - 0.3] },
    c,
  );
  return (
    <Shot mood="day" camera={{ ...cam, fov: 38 }} fog={[60, 320]} shadowSize={12} shake={flash > 0.3 ? 0.02 : 0} overlay={<Glare amount={flash} x={0.25} y={0.15} />}>
      <ParkSet dry={melt * 0.25} />
      <Sky t={c.t} tint="day" seed="park" />
      <SkySun position={PARK_SUN} r={6} heat={flash > 0.1 ? 1 : 0} glow={1 + flash} />
      <Hero pose={pose} position={HP} yaw={HYAW} />
      <IceCream position={cone} melt={melt} />
    </Shot>
  );
};

/** The Sun itself, filling the frame: its facets boil… then it flares white-hot. Title over the dark top. */
const coldSun: ShotFn = (c) => {
  const heat = k01(c.lt, 0.35, 1.3);
  const flash = k01(c.lt, 0.3, 0.55) * (1 - k01(c.lt, 0.6, 1.4));
  const cam = move({ position: [0, 0.5, 30], target: [0, 5.2, 0] }, { position: [0, 0.4, 26], target: [0, 4.6, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} shake={flash * 0.12} overlay={<Glare amount={flash * 0.7} y={0.75} color="240,246,255" />}>
      <HotSun radius={4.2} heat={heat} t={c.t} glow={0.65} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 eight minutes

/** Back in the calm park: a fresh ice cream. Nothing has changed yet. */
const c1Park: ShotFn = (c) => {
  const lick = Math.max(0, Math.sin(c.lt * 2.2));
  const { pose, cone } = coneStance(HP, HYAW, { headPitch: -0.12 - lick * 0.12, headYaw: -0.25, headRoll: lick * 0.08, expression: "smile", blink: lick > 0.8 ? 1 : 0 });
  const cam = move({ position: [HP[0] - 5, 2.6, HP[2] + 16], target: [HP[0] - 1.2, 3.0, HP[2] - 4] }, { position: [HP[0] - 4, 2.7, HP[2] + 14.5], target: [HP[0] - 1, 3.0, HP[2] - 4] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 320]} shadowSize={30}>
      <ParkSet />
      <Sky t={c.t} tint="day" seed="park" />
      <SkySun position={PARK_SUN} r={6} />
      <Hero pose={pose} position={HP} yaw={HYAW} />
      <IceCream position={cone} />
    </Shot>
  );
};

/** Diagram: the white-hot Sun above, Earth below; a wave of light crosses the gap. */
const SUN_Y = 8.2;
const EARTH_Y = -9.2;
const c1Light: ShotFn = (c) => {
  const cam = move({ position: [0, -0.2, 34], target: [0, -0.4, 0] }, { position: [0, -0.3, 32], target: [0, -0.5, 0] }, c);
  const k = clamp01(c.lt / (span(c.dur) + 1.2)) * 0.82 + 0.05;
  const dist = (SUN_Y - EARTH_Y - 2.4) * k + 2.4;
  const arc = 0.9;
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.6}
      keyDir={[0, 1, 0.3]}
      overlay={
        <>
          <Label at={[4.6, (SUN_Y + EARTH_Y) / 2 + 1.2, 0]} cam={cam} c={c} text="8 MIN 20 S" color={P.amber} size={40} />
          <Label at={[4.6, (SUN_Y + EARTH_Y) / 2 - 0.4, 0]} cam={cam} c={c} text="AT LIGHT SPEED" size={20} opacity={0.75} />
        </>
      }
    >
      <HotSun position={[0, SUN_Y, 0]} radius={2.3} heat={1} t={c.t} glow={0.7} />
      <FacetedEarth radius={2.4} position={[0, EARTH_Y, 0]} rotation={[0.4, c.t * 0.15, 0]} />
      <DashedLine from={[0, SUN_Y - 2.6, 0]} to={[0, EARTH_Y + 2.7, 0]} dash={0.35} gap={0.3} width={0.06} color={P.cream} />
      <group position={[0, SUN_Y, 0]} rotation={[0, 0, -Math.PI / 2 - arc / 2]}>
        <mesh>
          <torusGeometry args={[dist, 0.16, 6, 40, arc]} />
          <Glow color="#F4F8FF" fog={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[dist - 0.35, 0.3, 6, 40, arc]} />
          <Glow color="#CFE2FF" opacity={0.35} fog={false} additive />
        </mesh>
      </group>
      <Halo position={[0, SUN_Y - dist, 0.5]} size={4} color="#EAF3FF" opacity={0.6} />
    </Shot>
  );
};

/** Medium: Slavoski licking his ice cream, eyes shut, as the light arrives behind him. */
const c1Lick: ShotFn = (c) => {
  const arrive = k01(c.lt, 1.0, 1.5);
  const lick = Math.max(0, Math.sin(c.lt * 2.6 + 0.5));
  const { pose, cone } = coneStance(HP, HYAW, { headPitch: -0.2 - lick * 0.1, headYaw: -0.3, headRoll: lick * 0.1, expression: "smile", blink: 1 - arrive }, 0.05);
  const cam = move({ position: [HP[0] - 2.2, 3.5, HP[2] + 6.6], target: [HP[0] - 0.4, 3.1, HP[2]] }, { position: [HP[0] - 1.9, 3.45, HP[2] + 5.8], target: [HP[0] - 0.4, 3.12, HP[2]] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 320]} shadowSize={12} light={1 + arrive * 0.35} overlay={<Glare amount={arrive * 0.45} x={0.2} y={0.1} />}>
      <ParkSet />
      <Sky t={c.t} tint="day" seed="park" />
      <SkySun position={[HP[0] - 30, 30, HP[2] - 120]} r={6} heat={arrive} glow={1 + arrive * 1.5} />
      <Hero pose={pose} position={HP} yaw={HYAW} />
      <IceCream position={cone} melt={arrive * 0.15} />
    </Shot>
  );
};

/** Low angle: the sky turns blinding, the lawn yellows, the ice cream runs, he shields his eyes. */
const c1Flash: ShotFn = (c) => flashScene(c, false);

/** The flash beat; `thumb` adds heat haze and a drier park for the cover still. */
function flashScene(c: Parameters<ShotFn>[0], thumb: boolean) {
  const k = k01(c.lt, 0, 0.5);
  const base = coneStance(HP, HYAW, { headPitch: 0.25, headYaw: -0.1, expression: "alarm", lean: -0.05 });
  const pose = shadeEyes(base.pose, HP, HYAW);
  const cam = move({ position: [HP[0] - 3.2, 1.3, HP[2] + 10], target: [HP[0] - 0.3, 4.3, HP[2] - 2] }, { position: [HP[0] - 2.8, 1.1, HP[2] + 9], target: [HP[0] - 0.3, 4.4, HP[2] - 2] }, c);
  return (
    <Shot mood={thumb ? "sunset" : "day"} camera={cam} fog={[50, 300]} shadowSize={16} light={thumb ? 1.6 : 1.35} shake={0.05 * (1 - k01(c.lt, 0.4, 1.4))} overlay={
        thumb ? (
          <>
            <Haze amount={0.5} color="255,110,30" />
            <Glare amount={0.6} x={0.95} y={0.55} color="255,214,140" />
          </>
        ) : (
          <Glare amount={0.55 - 0.2 * k01(c.lt, 0.5, 1.5)} x={0.72} y={0.08} />
        )
      }
    >
      <ParkSet dry={thumb ? 0.8 : 0.15 + 0.45 * k} />
      <Sky t={c.t} tint="day" seed="park" />
      <SkySun position={[HP[0] + 22, 64, HP[2] - 110]} r={7} heat={1} glow={2.2} />
      <Hero pose={pose} position={HP} yaw={HYAW} />
      <IceCream position={base.cone} melt={0.2 + 0.7 * k01(c.lt, 0.1, 1.5)} />
      <Sweat head={headPosition(pose, HP, HYAW)} t={c.t} amount={k} />
    </Shot>
  );
}

// ---------------------------------------------------------------- 02 16× brighter

/** The Sun close: surface temperature 5,800 K → 11,600 K, the facets bleach white. */
const c2Law: ShotFn = (c) => {
  const heat = k01(c.lt, 0.3, 1.8);
  const K = Math.round((5800 + 5800 * heat) / 100) * 100;
  const cam = move({ position: [0, -1, 24], target: [0, 1.6, 0] }, { position: [0, -0.8, 21], target: [0, 1.5, 0] }, c);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      overlay={
        <>
          <CardLine text={`${K.toLocaleString("en-US")} K`} sub="SURFACE TEMPERATURE" y={300} appearFrame={startFrame(c) + 3} accent={heat > 0.5 ? "#DDEBFF" : P.amber} />
          <CardLine text="× 2" y={480} appearFrame={startFrame(c) + 30} />
        </>
      }
    >
      <HotSun position={[0, -3.4, 0]} radius={4.2} heat={heat} t={c.t} glow={0.55} />
    </Shot>
  );
};

/** Sixteen suns pop into a 4 × 4 grid: 2 × 2 × 2 × 2 = 16 times the light. */
const c2Sixteen: ShotFn = (c) => {
  const cam = move({ position: [0, 0.6, 24], target: [0, 0.4, 0] }, { position: [0, 0.6, 22.5], target: [0, 0.4, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} overlay={<CardLine text="2⁴ = 16 × THE LIGHT" y={330} appearFrame={startFrame(c) + 6} accent="#DDEBFF" />}>
      {Array.from({ length: 16 }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const pop = ease(clamp01((c.lt - 0.05 - i * 0.055) / 0.22));
        if (pop <= 0) return null;
        return (
          <group key={i} position={[(col - 1.5) * 2.15, (1.5 - row) * 2.15 + 0.6, 0]} scale={pop * (1 + 0.15 * Math.sin(c.lt * 9 - i) * (1 - pop))}>
            <HotSun radius={0.78} heat={0.9} t={c.t + i * 3} detail={1} corona={false} flares={false} glow={0.45} seed={`s16${i}`} />
          </group>
        );
      })}
    </Shot>
  );
};

/** A bleached noon street: the pavement temperature sign races up and fails; Slavoski melts. */
const SIGN_HERO: V3 = [14.0, 0, -3];
const c2Sign: ShotFn = (c) => {
  const v = 24 + 80 * Math.pow(k01(c.lt, 0.1, 1.9), 1.4);
  const fan = Math.sin(c.t * 9);
  const pose = mergePose(REST, {
    headPitch: 0.15,
    headYaw: 0.2,
    expression: "worried",
    rShoulder: [1.6 + fan * 0.25, 0.35],
    rElbow: 1.9,
    lShoulder: [0.1, 0.15],
  });
  const yaw = -0.35;
  const cam = move({ position: [9.5, 3.2, 21], target: [17.2, 5.4, -8] }, { position: [9.9, 3.2, 19.8], target: [17.3, 5.5, -8] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[40, 260]} shadowSize={24} light={1.3} overlay={<Glare amount={0.3} x={0.8} y={0.05} />}>
      <BigStreet seed="noon" trees={false} lamps={false} />
      <SkySun position={[30, 70, -160]} r={7} heat={1} glow={1.8} />
      <TempSign position={[16.2, 0, 3.5]} value={v} t={c.t} yaw={-0.35} />
      <Hero pose={pose} position={SIGN_HERO} yaw={yaw} />
      <Sweat head={headPosition(pose, SIGN_HERO, yaw)} t={c.t} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 world on fire

/** A glacier front pouring meltwater; a block calves into the sea. */
const c3Glacier: ShotFn = (c) => {
  const cam = move({ position: [-34, 7, 66], target: [-2, 10, 0] }, { position: [-31, 6.6, 61], target: [-1, 10.4, 0] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[90, 460]} shadowSize={70} light={1.25} keyDir={[0.4, 0.9, 0.6]} overlay={<Glare amount={0.2} x={0.85} y={0.05} />}>
      <Sea t={c.t} color="#1E5A86" />
      <Glacier t={c.t} melt={0.6 + 0.4 * k01(c.lt, 0, 1)} calve={k01(c.lt, 0.15, 1.3)} />
      <SkySun position={[120, 110, -200]} r={9} heat={1} glow={1.6} />
      <Sky t={c.t} tint="day" seed="glacier" y={60} radius={260} count={10} />
    </Shot>
  );
};

/** Drought: a forest from the hillside, needles browning and the grass going straw-yellow. */
const c3Dry: ShotFn = (c) => {
  const dry = 0.25 + 0.75 * k01(c.lt, 0, 1.6);
  const cam = move({ position: [8, 22, 44], target: [0, 4, -30] }, { position: [6, 20, 40], target: [0, 4, -32] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[70, 340]} shadowSize={70} light={1.2} overlay={<Haze amount={0.25 * dry} color="250,200,110" />}>
      <Forest t={c.t} dry={dry} />
      <SkySun position={[-80, 100, -260]} r={9} heat={1} glow={1.5} />
      <Sky t={c.t} tint="day" seed="dry" count={6} y={70} radius={280} />
    </Shot>
  );
};

/** Wildfire: the fire front races through the dry forest; Slavoski watches from the road. */
const FIRE_HERO: V3 = [10, 0, 24];
const c3Fire: ShotFn = (c) => {
  const fire = -22 + 70 * k01(c.lt, 0, 2.2);
  const yaw = Math.PI - 0.55;
  const pose = mergePose(REST, { headYaw: 0.35, headPitch: 0.15, expression: "alarm", lShoulder: [0.3, 0.5], rShoulder: [0.3, 0.5], lElbow: 0.6, rElbow: 0.6 });
  const cam = move({ position: [14, 5, 40], target: [-4, 7, -14] }, { position: [13, 4.8, 37.5], target: [-4, 7.2, -14] }, c);
  const burnt: V3[] = [-60, -46, -34, -22, -10, 2, 14].filter((x) => x < fire - 4).map((x, i) => [x, 4, -18 - (i % 3) * 16]);
  return (
    <Shot mood="sunset" dust={0.55} camera={cam} fog={[40, 260]} shadowSize={40} light={0.9} keyDir={[-0.8, 0.35, -0.4]}>
      <Forest t={c.t} dry={1} fire={fire} area={[-70, 50, -90, 2]} count={110} />
      <mesh position={[0, 0.0, 16]} rotation={[-Math.PI / 2, 0, 0.25]} receiveShadow>
        <planeGeometry args={[9, 120]} />
        <Flat color="#9A7A50" />
      </mesh>
      <SmokeColumns t={c.t} points={burnt} size={4} rise={30} />
      <pointLight position={[-20, 8, -10]} color={P.fire} intensity={140} distance={90} decay={1.6} />
      <Hero pose={pose} position={FIRE_HERO} yaw={yaw} />
    </Shot>
  );
};

/** Earth from space: fires spreading across whole continents on the night side. */
const c3Continents: ShotFn = (c) => {
  const k = k01(c.lt, 0, 1.4);
  const cam = move({ position: [0, 0.5, 21], target: [0, 0.6, 0] }, { position: [0, 0.5, 19], target: [0, 0.5, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.55} keyDir={[1, 0.25, -0.35]}>
      <FacetedEarth radius={3.4} position={[0, -0.6, 0]} rotation={[0.35, 2.4 + c.t * 0.06, 0]} heat={0.4 + 0.3 * k} cityLights={0.25 + 0.75 * k} />
      <Halo position={[0, -0.6, -1]} size={10} color="#FF7A2A" opacity={0.25 * k} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 runaway greenhouse

const STEAM_PTS: V3[] = Array.from({ length: 22 }, (_, i) => [((i * 37) % 120) - 60 + (i % 3) * 4, 0, -14 - ((i * 23) % 90)]);

/** The sea steaming under a white sky; Slavoski on the sand, the lighthouse lost in vapour. */
const BEACH_HERO: V3 = [2, 0, 12];
const c4Steam: ShotFn = (c) => {
  const yaw = Math.PI + 0.35;
  const pose = mergePose(REST, { headYaw: -0.3, headPitch: 0.05, expression: "worried", lShoulder: [0.15, 0.2], rShoulder: [0.15, 0.2] });
  const cam = move({ position: [7, 3.6, 26], target: [-2, 5.4, -10] }, { position: [6.3, 3.5, 24.5], target: [-2, 5.6, -10] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 200]} shadowSize={30} light={1.1}>
      <mesh position={[0, -0.05, 20]} receiveShadow>
        <BoxG args={[400, 0.1, 30]} />
        <Flat color="#D2BC8A" />
      </mesh>
      <Sea t={c.t} color="#3A6A8A" y={-0.08} />
      <Lighthouse position={[-26, -1, -50]} t={c.t} />
      <Steam t={c.t} points={STEAM_PTS} size={3} rise={22} strength={0.6 + 0.4 * k01(c.lt, 0, 1)} />
      <Hero pose={pose} position={BEACH_HERO} yaw={yaw} />
    </Shot>
  );
};

/** Diagram: sunlight in (amber), heat out (red) — bouncing back off a thickening vapour shell. */
const c4Trap: ShotFn = (c) => {
  const haze = 0.15 + 0.5 * k01(c.lt, 0.2, 2.0);
  const cam = move({ position: [0, 0.5, 25], target: [0, 0.6, 0] }, { position: [0, 0.4, 23], target: [0, 0.5, 0] }, c);
  const E: V3 = [0, -4.6, 0];
  const R = 3.4;
  const shell = R * 1.6;
  const arrows = [-2.2, 0, 2.2];
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.85}
      keyDir={[0, 1, 0.4]}
      overlay={<Label at={[0, E[1] + shell + 0.6, 0]} cam={cam} c={c} text="WATER VAPOUR" size={26} color="#F0DCA0" opacity={k01(c.lt, 0.3, 0.7)} />}
    >
      <Halo position={[0, 15, -6]} size={30} color="#EAF3FF" opacity={0.7} />
      <FacetedEarth radius={R} position={E} rotation={[0.3, 1.2 + c.t * 0.08, 0]} heat={0.35} />
      <HazeShell radius={shell / 1.035} position={E} amount={haze * 0.5} color="#E8C878" t={c.t} glow />
      {arrows.map((x, i) => (
        <Arrow key={`in${i}`} from={[x * 1.2, 11, 0.5]} to={[x * 0.8, E[1] + R + 0.4, 0.5]} width={0.22} color={P.amber} progress={k01(c.lt, i * 0.12, 0.6 + i * 0.12)} />
      ))}
      {arrows.map((x, i) => {
        const up = k01(c.lt, 0.7 + i * 0.12, 1.1 + i * 0.12);
        const back = k01(c.lt, 1.15 + i * 0.12, 1.6 + i * 0.12);
        const top: V3 = [x * 1.25 + 0.5, E[1] + shell + 0.1, 1];
        return (
          <group key={`out${i}`}>
            <Arrow from={[x * 0.8 + 0.35, E[1] + R + 0.4, 1]} to={top} width={0.2} color="#FF5A3A" progress={up} />
            <Arrow from={top} to={[x * 0.6 + 0.9, E[1] + R + 0.5, 1]} width={0.2} color="#FF5A3A" progress={back} />
          </group>
        );
      })}
    </Shot>
  );
};

/** A city street drowned in hot yellow haze; Slavoski trudges through it, fanning himself. */
const FOG_HERO: V3 = [14, 0, 2];
const c4Fog: ShotFn = (c) => {
  const yaw = 0.25;
  const walk = walkPose(c.lt * 1.4, 0.45);
  const fan = Math.sin(c.t * 10);
  const pose = mergePose(walk, { expression: "worried", headPitch: -0.1, rShoulder: [1.5 + fan * 0.3, 0.35], rElbow: 2.0 });
  const pos: V3 = [FOG_HERO[0] + Math.sin(yaw) * c.lt * 0.9, 0, FOG_HERO[2] + Math.cos(yaw) * c.lt * 0.9];
  const cam = move({ position: [9.5, 4.0, 17], target: [14.5, 3.8, 0] }, { position: [9.8, 3.9, 16], target: [14.8, 3.9, 1] }, c);
  return (
    <Shot mood="sunset" dust={0.5} camera={cam} fog={[8, 70]} shadowSize={24} light={1.05} overlay={<Haze amount={0.65} />}>
      <BigStreet seed="haze" power={0.15} />
      <SkySun position={[-20, 40, -160]} r={10} heat={0.4} glow={0.8} />
      <Hero pose={pose} position={pos} yaw={yaw} />
      <Sweat head={headPosition(pose, pos, yaw)} t={c.t} />
    </Shot>
  );
};

/** Earth wrapped in yellow cloud above — and Venus below: the same face. */
const c4Venus: ShotFn = (c) => {
  const cam = move({ position: [0, 0, 27], target: [0, 0.2, 0] }, { position: [0, 0, 25.5], target: [0, 0.2, 0] }, c);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.8}
      keyDir={[-0.8, 0.5, 0.6]}
      overlay={
        <>
          <Label at={[0, 5.2 - 3.6, 0]} cam={cam} c={c} text="EARTH" size={28} />
          <Label at={[0, -3.8 + 3.7, 0]} cam={cam} c={c} text="VENUS" size={28} color={P.amber} />
        </>
      }
    >
      <FacetedEarth radius={3} position={[0, 5.2, 0]} rotation={[0.4, 1.5 + c.t * 0.1, 0]} heat={0.6} />
      <HazeShell radius={3} position={[0, 5.2, 0]} amount={1} color="#F0D890" t={c.t} />
      <Planet kind="venus" radius={3} position={[0, -3.8, 0]} rotation={[0.1, c.t * 0.05, 0.05]} detail={4} rim="#F0D890" />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 wasteland

/** A harbour as the sea boils away: the water drops down the quay wall, a boat settles on the mud. */
const SEABED = -6.5;
const c5Harbour: ShotFn = (c) => {
  const level = -0.2 - 6.6 * k01(c.lt, 0, 2.2);
  const boatY = Math.max(level - 0.9, SEABED);
  const ground = clamp01((SEABED - (level - 0.9)) / -1.2 + 1);
  const cam = move({ position: [26, 3.5, 34], target: [0, -1.5, -8] }, { position: [24, 3.0, 31], target: [0, -2.2, -8] }, c);
  return (
    <Shot mood="day" dust={0.45} camera={cam} fog={[40, 260]} shadowSize={40} light={1.2} overlay={<Haze amount={0.3} color="240,170,90" />}>
      {/* seabed */}
      <mesh position={[0, SEABED, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <Flat color="#6B5A45" />
      </mesh>
      {level > SEABED + 0.05 ? <Sea t={c.t} color="#3E6A80" y={level} /> : null}
      {/* quay wall from the seabed up, with water stains where the sea used to be */}
      <mesh position={[0, (2.2 + SEABED) / 2, -22]} receiveShadow castShadow>
        <BoxG args={[220, 2.2 - SEABED, 30]} />
        <Flat color="#6A6E78" />
      </mesh>
      <mesh position={[0, (-0.2 + level) / 2, -6.98]}>
        <planeGeometry args={[220, Math.max(0.01, -0.2 - level)]} />
        <Flat color="#4A4E58" />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <Building key={i} position={[-64 + i * 16, 2.2, -28 - (i % 2) * 4]} w={10} d={8} h={8 + (i % 3) * 5} color={[P.bldgSlate, P.bldgTeal, "#8A6A5A"][i % 3]} seed={`hb${i}`} power={0.1} />
      ))}
      <Boat position={[2, boatY, 4]} yaw={-0.4} roll={ground * 0.32} pitch={ground * 0.05} />
      <Boat position={[-16, Math.max(level - 0.9, SEABED + 0.4), 10]} yaw={0.3} roll={-ground * 0.25} color="#24748F" />
      <Steam t={c.t} points={[[10, level, -2], [-8, level, 4], [-26, level, 0], [-40, level, 10], [20, level, 10]]} size={2.2} rise={10} strength={level > SEABED + 0.5 ? 0.9 : 0.2} />
      <SkySun position={[-90, 70, -220]} r={9} heat={1} glow={1.3} />
    </Shot>
  );
};

/** Astronaut Slavoski crosses the cracked, dry seabed past a stranded container ship. */
const WALKER: V3 = [3, 0, 4];
const c5Seabed: ShotFn = (c) => {
  const yaw = 0.75;
  const pose = mergePose(walkPose(c.lt * 1.5, 0.8), { headPitch: 0.05, expression: "worried" });
  const pos: V3 = [WALKER[0] + Math.sin(yaw) * c.lt * 1.4, 0, WALKER[2] + Math.cos(yaw) * c.lt * 1.4];
  const cam = move({ position: [14, 2.8, 22], target: [-2, 4.2, -8] }, { position: [13, 2.7, 20.5], target: [-1.6, 4.3, -8] }, c);
  return (
    <Shot mood="night" dust={1} camera={cam} fog={[30, 220]} shadowSize={50} light={1.2} keyDir={[0.5, 0.5, 0.6]} overlay={<Haze amount={0.35} color="200,120,80" />}>
      <CrackedGround radius={110} />
      <group position={[-20, 1.7 * 0.85 - 0.5, -44]} rotation={[0.04, 0.9, 0.2]} scale={0.85}>
        <ContainerShip position={[0, 0, 0]} t={0} radar={false} />
      </group>
      <DeadTree position={[12, 0, -18]} scale={2.2} seed="d1" />
      <DeadTree position={[-28, 0, -12]} scale={2.6} seed="d2" />
      <DeadTree position={[26, 0, -50]} scale={3.0} seed="d3" />
      <SkySun position={[60, 40, -200]} r={10} heat={1} glow={1.1} />
      <Astro pose={pose} position={pos} yaw={yaw} />
    </Shot>
  );
};

/** Aerial over the wasteland: an empty, cracked plain, a dead town, dust blowing. */
const c5Waste: ShotFn = (c) => {
  const cam = move({ position: [0, 40, 52], target: [0, 0, -40] }, { position: [0, 37, 46], target: [0, 0, -44] }, c);
  return (
    <Shot mood="night" dust={1} camera={cam} fog={[40, 280]} shadowSize={80} light={1.15} keyDir={[0.6, 0.5, 0.3]} overlay={<Haze amount={0.4} color="190,110,70" />}>
      <CrackedGround radius={150} cell={1.9} seed="waste" color="#A88458" />
      {Array.from({ length: 12 }, (_, i) => (
        <Building
          key={i}
          position={[-50 + (i % 6) * 18, 0, -125 - Math.floor(i / 6) * 18]}
          w={9}
          d={9}
          h={8 + ((i * 7) % 5) * 4}
          color="#7A6458"
          seed={`w${i}`}
          power={0}
          sink={(i * 13) % 5 === 0 ? 0.4 : 0}
        />
      ))}
      {[[-22, -12], [18, -4], [30, -30], [-34, -36], [6, -40]].map(([x, z], i) => (
        <DeadTree key={i} position={[x, 0, z]} scale={2.6} seed={`wd${i}`} />
      ))}
      <SmokeColumns t={c.t} points={[[-60, 0, -40], [40, 0, -70]]} color="#A08070" size={8} rise={20} opacity={0.5} seed="dust" />
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 the zone moves

/** Astronaut Slavoski floating above the scorched Earth, finger up: "here's the craziest part". */
const c6Astro: ShotFn = (c) => {
  const up = k01(c.lt, 0.2, 0.6);
  const pose = mergePose(REST, {
    rShoulder: [0.4 + 0.2 * up, 0.3 + 2.3 * up],
    rElbow: 0.3 + 0.4 * (1 - up),
    lShoulder: [0.3, 0.35],
    lElbow: 0.6,
    lHip: [0.25, 0.08],
    rHip: [-0.1, 0.08],
    lKnee: 0.5,
    rKnee: 0.2,
    headRoll: -0.1 * up,
    expression: up > 0.5 ? "awe" : "neutral",
  });
  const drift: V3 = [0, -2.6 + Math.sin(c.t * 0.8) * 0.12, 0];
  const yaw = -0.2;
  const cam = move({ position: [-0.8, 0.6, 12.5], target: [0, 0.7, 0] }, { position: [-0.6, 0.6, 11.2], target: [0, 0.7, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.75} keyDir={[0.7, 0.5, 0.6]}>
      <group>
        <FacetedEarth radius={60} position={[0, -68, -45]} rotation={[0.4, 2.0, 0]} heat={0.8} />
        <HazeShell radius={60} position={[0, -68, -45]} amount={0.75} color="#D8B070" />
      </group>
      <HotSun position={[40, 34, -160]} radius={5} heat={1} t={c.t} glow={0.8} corona={false} />
      <Astro pose={pose} position={drift} yaw={yaw} />
    </Shot>
  );
};

/** The inner solar system from above: the green habitable zone around Earth's orbit, today. */
const DIAG_CAM_A: CameraSpec = { position: [0, 24, 19], target: [0, 0, 3.2] };
const c6Zone: ShotFn = (c) => {
  const cam = move(DIAG_CAM_A, { position: [0, 22, 17.5], target: [0, 0, 3.2] }, c);
  const earth = orbitPos(ORBITS.earth, PLANET_ANGLE.earth);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.9}
      keyDir={[0, 1, 0.2]}
      overlay={
        <>
          <Label at={[0, 0, 1.45 * AU + 0.6]} cam={cam} c={c} text="HABITABLE ZONE" color="#7FF0A8" size={28} dy={22} opacity={k01(c.lt, 0.2, 0.5)} />
          <Label at={add(earth, [0, 0, 0])} cam={cam} c={c} text="EARTH" size={22} dy={-34} />
          <Label at={orbitPos(ORBITS.mars, PLANET_ANGLE.mars)} cam={cam} c={c} text="MARS" size={20} dy={-28} opacity={0.85} />
        </>
      }
    >
      <SolarDiagram t={c.t} zone={1} heat={0.2} />
    </Shot>
  );
};

/** The zone slides outward, past Mars, out to about 4 AU; Earth glows hot. */
const c6Shift: ShotFn = (c) => {
  const k = k01(c.lt, 0.05, 1.6);
  const zone = 1 + 3 * k;
  const cam = move({ position: [0, 24, 19], target: [0, 0, 3.2] }, { position: [0, 64, 48], target: [0, 0, 11] }, c);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.9}
      keyDir={[0, 1, 0.2]}
      overlay={
        <>
          <Label at={[0, 0, zone * 1.45 * AU + 0.6]} cam={cam} c={c} text={`× ${zone.toFixed(1)}`} color="#7FF0A8" size={40} dy={26} />
          <Label at={orbitPos(ORBITS.earth, PLANET_ANGLE.earth)} cam={cam} c={c} text="EARTH" size={20} dy={-30} color={mix("#FFFFFF", "#FF8A5A", k)} />
          <Label at={orbitPos(ORBITS.jupiter, PLANET_ANGLE.jupiter)} cam={cam} c={c} text="JUPITER" size={20} dy={-46} opacity={k01(c.lt, 1.0, 1.4)} />
        </>
      }
    >
      <SolarDiagram t={c.t} zone={zone} heat={0.2 + 0.8 * k} earthHot={k} marsHot={k * 0.8} />
    </Shot>
  );
};

/** Mars, close: polar caps gone, the rust glowing — too hot now as well. */
const c6Mars: ShotFn = (c) => {
  const heat = 0.3 + 0.7 * k01(c.lt, 0, 1.2);
  const cam = move({ position: [0, 0.3, 13], target: [0, 0.9, 0] }, { position: [0, 0.3, 11.5], target: [0, 0.8, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.5} keyDir={[-0.9, 0.6, 0.5]} overlay={<CardLine text="TOO HOT" y={430} appearFrame={startFrame(c) + 10} accent="#FF6A4A" />}>
      <Planet kind="mars" radius={3.3} position={[0, -0.4, 0]} rotation={[0.3, 0.8 + c.t * 0.12, 0.1]} heat={heat} rim="#FF7A3A" />
      <Halo position={[-40, 26, -60]} size={60} color="#EAF3FF" opacity={0.6} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 07 a new cradle

/** Out by the giant planet: an icy moon crossing in front of the banded giant. */
const c7Giant: ShotFn = (c) => {
  const cam = move({ position: [0, 0, 40], target: [0, 1, 0] }, { position: [0, 0, 37], target: [0, 1, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.55} keyDir={[0.9, 0.3, 0.5]}>
      <Planet kind="giant" radius={14} position={[-6, 10, -30]} rotation={[0.15, c.t * 0.1, 0.08]} detail={5} />
      <Planet kind="ice" radius={2.2} position={[2.2 - c.lt * 0.5, -4.5, 6]} rotation={[0.2, c.t * 0.2, 0]} />
    </Shot>
  );
};

/** The icy moon close: its cracked shell starts to darken as the new sunlight warms it. */
const c7Moon: ShotFn = (c) => {
  const thaw = 0.1 + 0.35 * k01(c.lt, 0.2, 2.0);
  const cam = move({ position: [0, 0.4, 13], target: [0, 1.4, 0] }, { position: [0, 0.4, 11.4], target: [0, 1.3, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={1.0} keyDir={[0.6, 0.4, 0.9]}>
      <Planet kind="giant" radius={40} position={[-30, 42, -120]} rotation={[0.15, c.t * 0.05, 0.08]} detail={4} />
      <Planet kind="ice" radius={3.3} position={[0, -0.6, 0]} rotation={[0.3, 0.5 + c.t * 0.1, 0.1]} thaw={thaw} rim="#BFE3FF" />
      <HotSun position={[70, 20, -260]} radius={2} heat={1} t={c.t} corona={false} flares={false} glow={1} detail={2} />
    </Shot>
  );
};

const MOON_SKY: React.FC<{ t: number; sun?: V3 }> = ({ t, sun = [80, 26, -300] }) => (
  <>
    <Planet kind="giant" radius={70} position={[-70, 72, -320]} rotation={[0.2, t * 0.03, 0.1]} detail={4} />
    <HotSun position={sun} radius={2.6} heat={1} t={t} corona={false} flares={false} glow={1.1} detail={2} />
  </>
);

/** On the ice: cracks split open into dark-blue water and steam vents rise. Slavoski watches. */
const ICE_HERO: V3 = [4, 0, 8];
const c7Thaw: ShotFn = (c) => {
  const thaw = 0.35 + 0.3 * k01(c.lt, 0, 1);
  const yaw = -0.5;
  const pose = mergePose(REST, { headPitch: -0.25, headYaw: 0.2, expression: "awe", lShoulder: [0.2, 0.3], rShoulder: [0.2, 0.3] });
  const cam = move({ position: [13, 3.0, 24], target: [-3.5, 3.4, -6] }, { position: [12.2, 2.9, 22.5], target: [-3.3, 3.5, -6] }, c);
  return (
    <Shot mood="space" camera={cam} fog={[60, 400]} shadowSize={40} light={0.9} keyDir={[0.8, 0.35, 0.3]}>
      <IceMoonGround t={c.t} thaw={thaw} />
      <MOON_SKY t={c.t} />
      <Astro pose={pose} position={ICE_HERO} yaw={yaw} />
    </Shot>
  );
};

/** Wide: meltwater lakes spreading across the moon under the giant planet. */
const c7Pools: ShotFn = (c) => {
  const thaw = 0.55 + 0.35 * k01(c.lt, 0, 2);
  const pose = mergePose(walkPose(c.lt * 1.3, 0.7), {});
  const yaw = -0.9;
  const pos: V3 = [6 - c.lt * 1.0, 0, 2 - c.lt * 0.6];
  const cam = move({ position: [18, 16, 34], target: [0, 2, -16] }, { position: [16, 14, 31], target: [0, 2.4, -16] }, c);
  return (
    <Shot mood="space" camera={cam} fog={[60, 420]} shadowSize={60} light={0.95} keyDir={[0.7, 0.4, 0.5]}>
      <IceMoonGround t={c.t} thaw={thaw} />
      <MOON_SKY t={c.t} />
      <Astro pose={pose} position={pos} yaw={yaw} />
    </Shot>
  );
};

/** Close: Slavoski crouches by a meltwater pool; a tiny green sprout pushes up (an illustration). */
const SPROUT_HERO: V3 = [0, 0, 0];
const c7Sprout: ShotFn = (c) => {
  const yaw = 0.35;
  const crouch = mergePose(REST, { lHip: [1.45, 0.12], rHip: [1.45, 0.12], lKnee: 2.25, rKnee: 2.25, lean: 0.35, headPitch: -0.35, expression: c.lt > 0.9 ? "smile" : "awe" });
  const bob = groundedBob(crouch);
  const base = { ...crouch, bob };
  const sprout = add(SPROUT_HERO, rotY([0.05, 0, 1.9], yaw));
  const pose = mergePose(base, { lShoulder: [0.9, 0.25], rShoulder: [0.9, 0.25], lElbow: 0.5, rElbow: 0.5 });
  const cam = move({ position: [sprout[0] + 2.4, 1.3, sprout[2] + 5.4], target: [sprout[0] - 0.5, 1.75, sprout[2] - 1.0] }, { position: [sprout[0] + 2.1, 1.25, sprout[2] + 4.8], target: [sprout[0] - 0.5, 1.75, sprout[2] - 1.0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={[40, 300]} shadowSize={10} light={1.0} keyDir={[0.6, 0.5, 0.7]}>
      <IceMoonGround t={c.t} thaw={0.85} />
      <mesh position={[sprout[0] + 1.2, 0.05, sprout[2] + 1.0]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <circleGeometry args={[1.5, 9]} />
        <meshLambertMaterial color="#2C78C8" flatShading />
      </mesh>
      <mesh position={[sprout[0], 0.06, sprout[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 7]} />
        <Flat color="#6A5A4A" />
      </mesh>
      <Sprout position={[sprout[0], 0.06, sprout[2]]} grow={k01(c.lt, 0.2, 1.5)} scale={2.2} />
      <MOON_SKY t={c.t} sun={[120, 40, -260]} />
      <Astro pose={pose} position={SPROUT_HERO} yaw={yaw} />
    </Shot>
  );
};

/** Vertical diagram: the white Sun, scorched Earth close to it… and far out, the thawed blue moon. */
const c7Compare: ShotFn = (c) => {
  const cam = move({ position: [0, 0, 34], target: [0, 0.2, 0] }, { position: [0, 0, 32], target: [0, 0.1, 0] }, c);
  const glowUp = k01(c.lt, 1.0, 1.8);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.6}
      keyDir={[0, 1, 0.4]}
      overlay={
        <>
          <Label at={[3.6, 4.2, 0]} cam={cam} c={c} text="EARTH" size={24} color="#FF8A5A" />
          <Label at={[4.4, -7.4, 0]} cam={cam} c={c} text="FROZEN MOON" size={24} color="#8FD0FF" opacity={k01(c.lt, 0.6, 1.0)} />
        </>
      }
    >
      <HotSun position={[0, 9.6, 0]} radius={2.3} heat={1} t={c.t} glow={0.6} />
      <FacetedEarth radius={1.9} position={[0, 4.2, 0]} rotation={[0.4, c.t * 0.1, 0]} heat={0.9} clouds={false} />
      <HazeShell radius={1.9} position={[0, 4.2, 0]} amount={0.8} color="#C88A50" />
      <DashedLine from={[0, 1.8, 0]} to={[0, -5.0, 0]} dash={0.3} gap={0.35} width={0.05} color={P.cream} progress={k01(c.lt, 0.2, 0.9)} />
      <Planet kind="ice" radius={2.2} position={[0, -7.4, 0]} rotation={[0.3, c.t * 0.15, 0]} thaw={0.5 + 0.5 * glowUp} rim={glowUp > 0.2 ? "#7FD0FF" : undefined} />
    </Shot>
  );
};

/** Sunrise on the thawed moon: blue lakes, the giant planet, Slavoski with his arms up. */
const END_HERO: V3 = [0, 0, 0];
const c7End: ShotFn = (c) => {
  const v = k01(c.lt, 0.6, 1.2);
  const pose = mergePose(REST, {
    lShoulder: [0.1, 0.2 + 2.25 * v],
    rShoulder: [0.1, 0.2 + 2.25 * v],
    lElbow: 0.2,
    rElbow: 0.2,
    headPitch: 0.15,
    expression: "smile",
  });
  const yaw = 0.25;
  const sunY = 2 + c.lt * 1.4;
  const cam = move({ position: [3.5, 3.4, 13], target: [0, 4, -10] }, { position: [6, 6.5, 24], target: [0, 4.5, -14] }, { ...c, dur: 3.6 });
  return (
    <Shot mood="space" camera={cam} fog={[60, 420]} shadowSize={30} light={1.05} keyDir={[0.15, 0.25, -1]}>
      <IceMoonGround t={c.t} thaw={1} seed="endice" />
      <mesh position={[0, 0.05, -14]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <circleGeometry args={[11, 11]} />
        <meshLambertMaterial color="#2C78C8" flatShading />
      </mesh>
      <Planet kind="giant" radius={70} position={[-90, 60, -320]} rotation={[0.2, c.t * 0.03, 0.1]} detail={4} />
      <HotSun position={[16, sunY, -320]} radius={4} heat={1} t={c.t} corona={false} flares={false} glow={1.3} detail={2} />
      <Halo position={[16, sunY, -300]} size={160} color="#FFE2B0" opacity={0.35} />
      <Astro pose={pose} position={END_HERO} yaw={yaw} />
    </Shot>
  );
};

// ---------------------------------------------------------------- shot list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldMelt },
    { cue: "suddenly", fn: coldSun },
  ],
  c1: [
    { cue: null, fn: c1Park },
    { cue: "Sunlight", fn: c1Light },
    { cue: "But once", fn: c1Lick },
    { cue: "catastrophe", fn: c1Flash },
  ],
  c2: [
    { cue: null, fn: c2Law },
    { cue: "sixteen", fn: c2Sixteen },
    { cue: "Temperatures", fn: c2Sign },
  ],
  c3: [
    { cue: null, fn: c3Glacier },
    { cue: "vegetation", fn: c3Dry },
    { cue: "and wildfires", fn: c3Fire },
    { cue: "entire continents", fn: c3Continents },
  ],
  c4: [
    { cue: null, fn: c4Steam },
    { cue: "water vapor", fn: c4Trap },
    { cue: "Earth could", fn: c4Fog },
    { cue: "like Venus", fn: c4Venus },
  ],
  c5: [
    { cue: null, fn: c5Harbour },
    { cue: "leaving", fn: c5Seabed },
    { cue: "uninhabitable", fn: c5Waste },
  ],
  c6: [
    { cue: null, fn: c6Astro },
    { cue: "the habitable", fn: c6Zone },
    { cue: "four times", fn: c6Shift },
    { cue: "Even Mars", fn: c6Mars },
  ],
  c7: [
    { cue: null, fn: c7Giant },
    { cue: "frozen moons", fn: c7Moon },
    { cue: "begin thawing", fn: c7Thaw },
    { cue: "Places once", fn: c7Pools },
    { cue: "suddenly become", fn: c7Sprout },
    { cue: "The same", fn: c7Compare },
    { cue: "could create", fn: c7End },
  ],
};

/** Thumbnail: Slavoski shielding his eyes from a white-hot sun, his ice cream running. */
export const thumbShot: ShotFn = (c) => flashScene({ ...c, lt: 0.9, dur: 1.7, t: 10.5 }, true);
