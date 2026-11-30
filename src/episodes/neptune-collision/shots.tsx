/**
 * Shots for "What If Neptune Hit Earth?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook does not start on Earth from space: a glass of water on a sunny beach-bar counter tilts
 * toward the sky, then Slavoski looks up at a pale blue Neptune rising over the sea.
 * Arc: bright midday beach → low tide and a tidal wave → flooded city in the rain → a blue-lit sunset
 * with Neptune filling the horizon → space (entry) → an orange-lit melting street → space (break-up)
 * → monuments and a city coming apart → Neptune scarred → an alien world at night.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Building, Car, StreetSet } from "../../slavoski/city";
import { IcoG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { FloodWater, LavaCrack } from "../../slavoski/fx";
import { crowdLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Animal } from "../../slavoski/animals";
import { Bird } from "../../slavoski/critters";
import { Clouds, LeafyTree, Rain } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { CardLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import { headPosition, Hero, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { FacetedEarth, FacetedMoon } from "../../slavoski/space";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { Arrow } from "../black-hole/props";
import { PalmTree } from "../gta-24h/props";
import { HillRing, Skyline } from "../no-work-2036/props";
import { Helmet, SPACESUIT } from "../satellites-dark/props";
import { CITY } from "../ww3-countdown/props";
import {
  Alien,
  AlienDome,
  AlienSky,
  ALIEN,
  BAR,
  BarCounter,
  Boat,
  CloudDeck,
  CrumbleTower,
  Crystals,
  EarthBall,
  EntryPlasma,
  FacetedNeptune,
  MoltenEarth,
  NeptuneCutaway,
  Parasol,
  Pyramid,
  ShockRing,
  Spoon,
  Steam,
  SunnyBeach,
  Telescope,
  Temple,
  TideWave,
  TornEarth,
  WaterGlass,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const startFrame = (c: ShotCtx) => Math.round((c.t - c.lt) * 30);

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

/** Kit street ×3.5 so it matches Slavoski (road |x| < 12.25, pavements to 21.35). `day` dims practicals. */
const BigStreet: React.FC<React.ComponentProps<typeof StreetSet> & { day?: boolean }> = ({ day = false, ...props }) => (
  <group scale={CITY}>
    <StreetSet {...props} lampsOn={day ? false : props.lampsOn} modify={day ? (sp, i) => ({ power: 0.35, ...(props.modify?.(sp, i) ?? {}) }) : props.modify} />
  </group>
);

const CLOUD = { day: "#F4F6FA", sunset: "#F7C0A0", storm: "#3E4656", overcast: "#AEB6C2", dust: "#8A5A4A" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** A white flash overlay peaking at `at` (s, local) with half-width `w`. */
const flashAt = (lt: number, at: number, w = 0.12) => clamp01(1 - Math.abs(lt - at) / w);
const White: React.FC<{ o: number; color?: string }> = ({ o, color = "#FFFFFF" }) => (o > 0 ? <AbsoluteFill style={{ background: color, opacity: o }} /> : null);

// ---------------------------------------------------------------- the beach bar (hook)

const HERO_BAR: V3 = [0.15, 0, 1.38];
const GLASS_AT: V3 = [0.62, BAR.top, 0.2];

/** Neptune hanging over the sea, pale by day; `r` grows as it nears. */
const SkyNeptune: React.FC<{ r: number; pos?: V3; opacity?: number; rot?: number; heat?: number; rim?: number }> = ({ r, pos = [70, 150, -560], opacity = 0.8, rot = 0.4, heat = 0, rim = 0.7 }) => (
  <FacetedNeptune radius={r} position={pos} rotation={[0.1, rot, 0.12]} opacity={opacity} ringTilt={0.32} heat={heat} rim={rim} emissive="#20307A" />
);

const BeachSet: React.FC<{ t: number; seaY?: number; glassTilt?: number; spoonX?: number; parasolLean?: number; seaColor?: string }> = ({ t, seaY = 0, glassTilt = 0, spoonX = 0.1, parasolLean = 0, seaColor }) => (
  <group>
    <SunnyBeach t={t} seaY={seaY} seaColor={seaColor} />
    <BarCounter position={[0, 0, 0]} />
    <WaterGlass position={GLASS_AT} tilt={glassTilt} t={t} />
    <Spoon position={[spoonX, BAR.top, 0.45]} yaw={0.3} />
    <Parasol position={[-4.6, 0, -2.5]} tilt={parasolLean} />
    <Parasol position={[5.2, 0, -5]} colors={[P.carTeal, "#F2EEE6"]} tilt={parasolLean * 1.2} />
    <Parasol position={[-12, 0, -9]} colors={[P.carRed, "#F2EEE6"]} tilt={parasolLean * 0.8} />
    <PalmTree position={[-8, 0, 3]} height={11} seed="bp1" sway={parasolLean * 6} />
    <PalmTree position={[9, 0, 5]} height={12} seed="bp2" sway={parasolLean * 6} />
    <PalmTree position={[16, 0, -4]} height={10} seed="bp3" sway={parasolLean * 6} />
  </group>
);

/** 0 s: a glass on a sunny bar counter… the water slides up one side, toward something in the sky. */
const coldGlass: ShotFn = (c) => {
  const cam = move({ position: [0.78, 3.12, 2.75], target: [0.55, 2.84, 0.2] }, { position: [0.74, 3.08, 2.4], target: [0.55, 2.84, 0.2] }, c);
  const k = k01(c.lt, 0.25, 1.35);
  return (
    <Shot mood="day" camera={cam} fog={[60, 600]} shadowSize={6} shake={k * 0.004}>
      <BeachSet t={c.t} glassTilt={k * 0.55} spoonX={0.12 + k * 0.32} />
      <Sky t={c.t} tint="day" seed="hook" y={40} radius={260} />
    </Shot>
  );
};

/** Slavoski at the bar looks up: Neptune, pale blue, rising over the sea. (The title comes in here.) */
const coldLook: ShotFn = (c) => {
  const cam = move({ position: [1.8, 3.3, 10.5], target: [0.4, 7.6, -12] }, { position: [1.7, 3.35, 9.6], target: [0.4, 7.8, -12] }, c);
  const look = k01(c.lt, 0.05, 0.5);
  const pose = mergePose(REST, { headPitch: 0.15 + look * 0.45, headYaw: -0.15 * look, expression: look > 0.5 ? "awe" : "neutral", lShoulder: [0.35, 0.12], rShoulder: [0.35, 0.12], lElbow: 0.9, rElbow: 0.9 });
  return (
    <Shot mood="day" camera={cam} fog={[60, 600]} shadowSize={10}>
      <BeachSet t={c.t} glassTilt={0.55} spoonX={0.44} />
      <Sky t={c.t} tint="day" seed="hook" y={40} radius={260} />
      <SkyNeptune r={44 + c.lt * 1.5} pos={[12, 150, -560]} />
      <Hero pose={pose} position={HERO_BAR} yaw={Math.PI} />
    </Shot>
  );
};

/** Space, laid out vertically: Neptune above, coming down on a small Earth. */
const coldSpace: ShotFn = (c) => {
  const cam = move({ position: [0, -1, 58], target: [0, -2, 0] }, { position: [0, -1, 54], target: [0, -2.2, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.75} keyDir={[0.7, 0.3, 0.6]}>
      <FacetedNeptune radius={8.5} position={[0.5, 2.2 - c.lt * 1.2, -6]} rotation={[0.15, 0.6 + c.t * 0.05, 0.1]} />
      <FacetedEarth radius={2.2} position={[-0.8, -13.5, 4]} rotation={[0.3, c.t * 0.2, 0]} />
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[0.5 - 1.3 * (i / 8), -7 - i * 0.62, -6 + 10 * (i / 8)]}>
          <sphereGeometry args={[0.12, 6, 4]} />
          <Glow color={P.orbitDots} opacity={1 - i * 0.08} fog={false} />
        </mesh>
      ))}
    </Shot>
  );
};

/** "17 times more massive": Neptune on one side, a ball of 17 Earths popping in on the other. */
const coldMass: ShotFn = (c) => {
  const cam = move({ position: [0, 0, 47], target: [0, 0.5, 0] }, { position: [0, 0, 44.5], target: [0, 0.5, 0] }, c);
  const k = k01(c.lt, 0.1, 1.9);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.8}
      keyDir={[0.4, 0.4, 0.8]}
      overlay={c.lt > 1.2 ? <CardLine text="1 NEPTUNE ≈ 17 EARTHS" sub="BY MASS" y={1150} appearFrame={startFrame(c) + 36} /> : null}
    >
      <FacetedNeptune radius={3.9} position={[-4.4, 0.6, 0]} rotation={[0.2, 0.9 + c.t * 0.05, 0.05]} ringTilt={0.5} rim={0.6} />
      {[-0.35, 0.35].map((dy) => (
        <mesh key={dy} position={[0.35, 0.6 + dy, 2]}>
          <boxGeometry args={[0.9, 0.22, 0.05]} />
          <Glow color={P.amber} fog={false} />
        </mesh>
      ))}
      <EarthBall position={[4.6, 0.6, 0]} r={1.0} k={k} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 the pull

/** Earth in the foreground, Neptune looming beyond it, amber arrows of pull growing between them. */
const c1Tug: ShotFn = (c) => {
  const cam = move({ position: [1.5, -3, 26], target: [1.5, 4, -20] }, { position: [1.2, -3.2, 23], target: [1.4, 4.4, -20] }, c);
  const k = k01(c.lt, 0.3, 1.4);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.75} keyDir={[0.8, 0.2, 0.6]}>
      <FacetedEarth radius={3} position={[0, -6, 2]} rotation={[0.3, 1.2 + c.t * 0.1, 0]} />
      <FacetedNeptune radius={13} position={[6, 18, -70]} rotation={[0.1, 0.4, 0.1]} />
      {[-1.6, 0, 1.6].map((x, i) => (
        <Arrow key={i} from={[x * 0.9, -2.2, 2.5]} to={[x * 0.55 + 0.9, 6.5, -1]} width={0.42} progress={clamp01(k * 1.3 - i * 0.15)} />
      ))}
    </Shot>
  );
};

/** The tidal pull: Earth stretched a touch toward Neptune, the oceans heaped into two bulges. */
const c1Bulge: ShotFn = (c) => {
  const cam = move({ position: [0, 0, 17], target: [0, 0.4, 0] }, { position: [0, 0, 15], target: [0, 0.4, 0] }, c);
  const k = k01(c.lt, 0.1, 1.3);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.6, 0.5, 0.7]}>
      <FacetedEarth radius={3} position={[0, 0, 0]} rotation={[0.3, 2.2 + c.t * 0.1, 0]} stretch={0.06 * k} />
      <mesh scale={[1 - 0.05 * k, 1 + 0.22 * k, 1 - 0.05 * k]}>
        <IcoG args={[3.12, 3]} />
        <meshLambertMaterial color="#3E8FE0" flatShading transparent opacity={0.45 * k} depthWrite={false} />
      </mesh>
      <Arrow from={[0, 3.9, 0]} to={[0, 3.9 + 2.6 * k + 0.01, 0]} width={0.3} />
      <Arrow from={[0, -3.9, 0]} to={[0, -3.9 - 1.4 * k - 0.01, 0]} width={0.3} />
      {/* Neptune's glow off the top of frame */}
      <Halo position={[0, 22, -30]} size={60} color={P.neptuneLight} opacity={0.5} />
      <FacetedNeptune radius={14} position={[0, 30, -40]} rotation={[0.2, 0.3, 0]} rings={false} />
    </Shot>
  );
};

/** Back at the bar: the glass slides along the counter; Slavoski grabs on, the parasols lean. */
const c1Grip: ShotFn = (c) => {
  const cam = move({ position: [-6.4, 4.0, -3.6], target: [0.2, 3.1, 1.2] }, { position: [-5.8, 3.95, -3.2], target: [0.2, 3.15, 1.2] }, c);
  const k = k01(c.lt, 0, 1.2);
  const base = mergePose(REST, { expression: "alarm", headPitch: 0.25, headYaw: 0.25, lean: 0.12 });
  const p1 = reach(base, "l", [HERO_BAR[0] + 0.55, BAR.top + 0.24, 0.5], { position: HERO_BAR, yaw: Math.PI }).pose;
  const pose = reach(p1, "r", [HERO_BAR[0] - 0.75, BAR.top + 0.24, 0.5], { position: HERO_BAR, yaw: Math.PI }).pose;
  return (
    <Shot mood="day" camera={cam} fog={[60, 600]} shadowSize={10} shake={0.02}>
      <BeachSet t={c.t} glassTilt={0.6} spoonX={0.44 + k * 0.5} parasolLean={-0.12 * k} />
      <Sky t={c.t} tint="day" seed="grip" y={40} radius={260} />
      <Hero pose={pose} position={HERO_BAR} yaw={Math.PI} />
    </Shot>
  );
};

/** The sea pulls far out: boats lying on the seabed, people staring, Neptune bigger over the water. */
const TIDE_PEOPLE: V3[] = [
  [-7, 0, -12],
  [-3.5, 0, -14],
  [3, 0, -13],
  [7.5, 0, -15.5],
  [11, 0, -12.5],
];
const c1Tide: ShotFn = (c) => {
  const cam = move({ position: [3, 9, 14], target: [2, 2, -60] }, { position: [3, 9.4, 11], target: [2, 2.6, -60] }, c);
  const sea = -0.3 - 2.4 * k01(c.lt, 0, 1.8);
  return (
    <Shot mood="day" camera={cam} fog={[80, 700]} shadowSize={40}>
      <SunnyBeach t={c.t} seaY={sea} huts={false} />
      <Boat position={[-14, -1.25, -42]} yaw={0.6} tilt={[0.05, 0.35]} />
      <Boat position={[6, -1.6, -54]} yaw={-0.4} tilt={[0.02, -0.4]} color={P.carTeal} />
      <Boat position={[20, -2.0, -68]} yaw={1.4} tilt={[0.1, 0.3]} color="#F2C84E" />
      {TIDE_PEOPLE.map((p, i) => (
        <Hero key={i} pose={mergePose(REST, { headPitch: 0.1, expression: "worried" })} position={p} yaw={Math.PI + (i - 2) * 0.12} look={crowdLook(40 + i)} />
      ))}
      <Parasol position={[-10, 0, -8]} />
      <Parasol position={[12, 0, -6]} colors={[P.carTeal, "#F2EEE6"]} />
      <SkyNeptune r={70} pos={[40, 170, -700]} />
      <Sky t={c.t} tint="day" seed="tide" y={45} radius={300} count={12} />
    </Shot>
  );
};

/** Out on the horizon, a wall of water rising. */
const c1Wave: ShotFn = (c) => {
  const cam = move({ position: [0, 3.4, 16], target: [0, 9, -60] }, { position: [0, 3.2, 15], target: [0, 10, -60] }, c);
  const k = k01(c.lt, 0, 1.1);
  return (
    <Shot mood="overcast" camera={cam} fog={[80, 600]} shadowSize={40} shake={0.05}>
      <SunnyBeach t={c.t} seaY={-2.4} huts={false} seaColor="#245E8C" />
      <TideWave position={[0, -2.6, -78 + k * 20]} H={22 + k * 12} W={420} t={c.t} />
      <Boat position={[-9, -1.4, -46]} yaw={0.6} tilt={[0.05, 0.35]} />
      <Parasol position={[-6, 0, -6]} tilt={-0.1} />
      <Parasol position={[7, 0, -4]} colors={[P.carTeal, "#F2EEE6"]} tilt={-0.15} />
      <SkyNeptune r={80} pos={[30, 190, -720]} opacity={0.65} />
      <Sky t={c.t} tint="overcast" seed="wave" y={50} radius={300} count={18} />
    </Shot>
  );
};

/** A coastal street under water: the flood rushing in, cars afloat, rain. */
const FLOAT_CARS: { x: number; z: number; yaw: number; color: string }[] = [
  { x: 1.5, z: -3, yaw: 0.5, color: P.carRed },
  { x: -1.2, z: -8, yaw: -0.4, color: P.carTeal },
  { x: 1.0, z: -14, yaw: 2.4, color: "#E8E4DA" },
  { x: -1.6, z: -19, yaw: 1.2, color: "#5A4A78" },
];
const c1Flood: ShotFn = (c) => {
  const cam = move({ position: [8, 30, 40], target: [0, 0, -30] }, { position: [7, 28, 35], target: [0, 0, -32] }, c);
  const level = 1.2 + 2.6 * k01(c.lt, 0, 1.2);
  return (
    <Shot mood="storm" camera={cam} fog={[30, 260]} shadowSize={50} light={0.95}>
      <BigStreet seed="flood" cars={false} day />
      <FloodWater level={level} t={c.t} size={[90, 420]} position={[0, 0, -60]} flow={6} />
      <group scale={CITY}>
        {FLOAT_CARS.map((p, i) => (
          <Car key={i} position={[p.x, (level - 0.5) / CITY, p.z + c.lt * 0.8]} yaw={p.yaw + Math.sin(c.t * 1.5 + i) * 0.1} color={p.color} tilt={[Math.sin(c.t * 2 + i) * 0.08, Math.cos(c.t * 1.7 + i) * 0.1]} />
        ))}
      </group>
      <group scale={2.4}>
        <Rain center={[0, 8, 4]} size={[22, 16, 22]} t={c.t} count={800} seed="flood" speed={16} thickness={0.016} />
      </group>
      <Sky t={c.t} tint="storm" seed="flood" y={55} radius={240} count={22} />
    </Shot>
  );
};

/** A rooftop over the flooded city at dusk: Slavoski small at the parapet, Neptune huge beyond. */
const ROOF_Y = -0.4;
const Rooftop: React.FC<{ t: number; water?: number; seed?: string }> = ({ t, water = 1, seed = "roof" }) => (
  <group>
    <mesh position={[0, ROOF_Y - 0.3, 0]} receiveShadow>
      <boxGeometry args={[30, 0.6, 30]} />
      <Flat color="#4A4F62" />
    </mesh>
    <mesh position={[0, ROOF_Y + 0.5, -9]} castShadow>
      <boxGeometry args={[30, 1.2, 0.6]} />
      <Flat color="#5C6274" />
    </mesh>
    <mesh position={[8, ROOF_Y + 1.4, 4]} castShadow>
      <boxGeometry args={[4, 2.8, 3]} />
      <Flat color="#7A8090" />
    </mesh>
    <mesh position={[-9, ROOF_Y + 3.2, 6]} castShadow>
      <cylinderGeometry args={[1.6, 1.6, 3.4, 10]} />
      <Flat color="#8A5A3E" />
    </mesh>
    {/* the drowned city below and beyond */}
    <group position={[0, -40, 0]}>
      <Skyline radius={140} count={34} seed={seed} arc={[Math.PI * 0.55, Math.PI * 1.45]} power={0.4} />
      <Skyline radius={240} count={30} seed={`${seed}b`} arc={[Math.PI * 0.6, Math.PI * 1.4]} power={0.3} />
      <mesh position={[0, 6 * water, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshLambertMaterial color="#3A5E80" flatShading />
      </mesh>
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={i} position={[(random(`${seed}fx${i}`) - 0.5) * 300, 6 * water + 0.1, -40 - random(`${seed}fz${i}`) * 200]} rotation={[-Math.PI / 2, 0, random(`${seed}fr${i}`)]}>
          <planeGeometry args={[6 + random(`${seed}fw${i}`) * 10, 0.5]} />
          <Flat color="#7A9AB4" />
        </mesh>
      ))}
      <HillRing radius={420} count={20} seed={`${seed}h`} color="#4A5A6A" y={0} />
    </group>
  </group>
);

const ROOF_HERO: V3 = [1.5, ROOF_Y, -6.6];
const c1Rooftop: ShotFn = (c) => {
  const cam = move({ position: [5, 3.4, 12], target: [-2, 12, -100] }, { position: [4.6, 3.3, 10.5], target: [-2, 13, -100] }, c);
  const pose = mergePose(REST, { headPitch: 0.4, expression: "awe" });
  return (
    <Shot mood="sunset" camera={cam} fog={[90, 900]} shadowSize={14} keyDir={[0.2, 0.3, 1]}>
      <Rooftop t={c.t} />
      <FacetedNeptune radius={150 + c.lt * 10} position={[-60, 100, -900]} rotation={[0.15, 0.5, 0.1]} ringTilt={0.22} emissive="#1A2A66" />
      <Sky t={c.t} tint="sunset" seed="roof" y={40} radius={320} count={14} />
      <Hero pose={pose} position={ROOF_HERO} yaw={Math.PI + 0.15} />
    </Shot>
  );
};

/** Neptune fills the horizon: a blue wall of cloud bands and rings over the drowned city. */
const c1Horizon: ShotFn = (c) => {
  const cam = move({ position: [0, 6, 30], target: [0, 20, -100] }, { position: [0, 5.6, 26], target: [0, 21, -100] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 1400]} shadowSize={20} keyDir={[0.1, 0.3, 1]}>
      <Rooftop t={c.t} seed="hzn" />
      <FacetedNeptune radius={520} position={[40, -400, -1200]} rotation={[0.1, 0.2 + c.t * 0.004, 0.08]} ringTilt={0.1} detail={5} emissive="#1A2A66" />
      <Sky t={c.t} tint="sunset" seed="hzn" y={60} radius={300} count={10} />
      <Hero pose={mergePose(REST, { headPitch: 0.3, expression: "awe" })} position={[0.5, ROOF_Y, -6.6]} yaw={Math.PI} />
    </Shot>
  );
};

/** Over his shoulder, closer: the blue wall of Neptune's clouds is all there is beyond the city. */
const c1Face: ShotFn = (c) => {
  const cam = move({ position: [5.5, 3.6, 1.5], target: [-1.0, 4.8, -12] }, { position: [5.1, 3.55, 0.6], target: [-1.0, 5.0, -12] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 1400]} shadowSize={12} keyDir={[0.1, 0.25, -1]}>
      <Rooftop t={c.t} seed="hzn" />
      <FacetedNeptune radius={520} position={[-80, -300, -1200]} rotation={[0.1, 0.2 + c.t * 0.004, 0.08]} ringTilt={0.1} detail={5} emissive="#1A2A66" />
      <Hero pose={mergePose(REST, { headPitch: 0.3, headYaw: 0.35, expression: "awe" })} position={[0.5, ROOF_Y, -6.6]} yaw={Math.PI} />
      <pointLight position={[0.5, 5, -10]} color={P.neptuneLight} intensity={30} distance={14} decay={2} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 no solid ground

/** "But here's where things get terrifying": his face, blue-lit, the alarm sinking in. */
const c2Face: ShotFn = (c) => {
  const cam = move({ position: [0.6, 3.75, 3.6], target: [0.5, 3.55, -6.6] }, { position: [0.58, 3.7, 2.9], target: [0.5, 3.55, -6.6] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 900]} shadowSize={10} keyDir={[0.2, 0.25, 1]} light={0.85}>
      <Rooftop t={c.t} seed="face" />
      <Hero pose={mergePose(REST, { headPitch: 0.2 + Math.sin(c.lt * 2) * 0.03, headYaw: 0.05, expression: c.lt > 0.6 ? "alarm" : "worried" })} position={[0.5, ROOF_Y, -6.6]} yaw={0} />
      <pointLight position={[0.5, 4, -1]} color={P.neptuneLight} intensity={22} distance={10} decay={2} />
      <Sky t={c.t} tint="sunset" seed="face" y={30} radius={300} count={12} />
    </Shot>
  );
};

/** Neptune up close, turning: banded clouds, the dark storm, the faint rings. */
const c2Globe: ShotFn = (c) => {
  const cam = move({ position: [0, 5, 62], target: [0, 0, 0] }, { position: [0, 4.4, 54], target: [0, 0, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.7} keyDir={[0.8, 0.3, 0.5]}>
      <FacetedNeptune radius={10} rotation={[0.2, 0.9 + c.t * 0.06, 0.1]} detail={5} ringTilt={0.4} />
    </Shot>
  );
};

/** The gag: astronaut Slavoski steps down onto Neptune's clouds… and keeps going. */
const c2Astro: ShotFn = (c) => {
  const cam = move({ position: [2.5, 4.2, 15], target: [0, 2.6, 0] }, { position: [2.2, 3.4, 13.5], target: [0, 1.6, 0] }, c);
  const sink = c.lt < 0.45 ? 0 : (c.lt - 0.45) ** 1.6 * 2.6;
  const y = 0.9 - sink;
  const pose = mergePose(REST, {
    expression: c.lt < 0.5 ? "neutral" : "alarm",
    lShoulder: c.lt < 0.5 ? [0.3, 0.3] : [0.2, 2.3],
    rShoulder: c.lt < 0.5 ? [0.3, 0.3] : [0.2, 2.3],
    lElbow: c.lt < 0.5 ? 0.4 : 0.3,
    rElbow: c.lt < 0.5 ? 0.4 : 0.3,
    lHip: [c.lt < 0.5 ? 0.4 : 0.1, 0.06],
    rKnee: c.lt < 0.5 ? 0.1 : 0.4,
    headPitch: c.lt < 0.5 ? -0.3 : -0.1,
  });
  const pos: V3 = [0, y, 0];
  return (
    <Shot mood="space" camera={cam} fog={[30, 220]} shadows={false} light={1.25} keyDir={[0.6, 0.6, 0.6]}>
      <CloudDeck t={c.t} size={120} count={160} seed="astro" />
      <Hero pose={pose} position={pos} look={SPACESUIT} />
      <Helmet head={headPosition(pose, pos)} />
      <mesh position={[-60, 40, -150]}>
        <circleGeometry args={[2.2, 12]} />
        <Glow color="#FFF4E0" fog={false} />
      </mesh>
      <Halo position={[-60, 40, -149]} size={22} color="#FFE9C0" opacity={0.5} />
    </Shot>
  );
};

/** Diving down through deck after deck of cloud: no ground anywhere. */
const c2Dive: ShotFn = (c) => {
  const y = 46 - c.lt * 14;
  const cam: CameraSpec = { position: [0, y, 18], target: [0, y - 40, -4], fov: 50 };
  return (
    <Shot mood="space" camera={cam} fog={[20, 110]} shadows={false} light={1.1} keyDir={[0.3, 1, 0.4]}>
      <CloudDeck t={c.t} size={40} count={90} seed="d1" y={0} floor={false} puff={0.32} />
      <CloudDeck t={c.t * 1.4} size={50} count={150} seed="d2" y={-18} color={P.neptune} dark={P.neptuneDeep} floor={false} puff={0.38} />
      <CloudDeck t={c.t * 1.8} size={60} count={240} seed="d3" y={-36} color={P.neptuneDeep} dark={P.neptuneSpot} puff={0.45} />
    </Shot>
  );
};

/** A chemical chip (H₂, He, CH₄) in a row under the cutaway. */
const Chip: React.FC<{ text: string; sub: string; k: number }> = ({ text, sub, k }) => (
  <div
    style={{
      width: 250,
      padding: "12px 0",
      borderRadius: 14,
      background: "rgba(8,10,24,0.66)",
      border: `2px solid ${P.amber}`,
      textAlign: "center",
      fontFamily: FONT,
      color: P.white,
      opacity: k,
      transform: `translateY(${(1 - k) * 24}px) scale(${0.85 + 0.15 * k})`,
    }}
  >
    <div style={{ fontWeight: 700, fontSize: 46, lineHeight: 1.05 }}>{text}</div>
    <div style={{ fontSize: 19, letterSpacing: "0.14em", opacity: 0.75, marginTop: 4 }}>{sub}</div>
  </div>
);

const CUT_ROT: V3 = [0, 0.62, 0];
/** Cutaway: a vast atmosphere of hydrogen, helium and methane over an icy mantle and a rocky core. */
const c2Layers: ShotFn = (c) => {
  const cam = move({ position: [0, 10, 36], target: [0, -2.6, 0] }, { position: [0, 9, 32], target: [0, -2.6, 0] }, c);
  const at = (s: number) => ease(clamp01((c.t - s) / 0.25));
  const r = 5.2;
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.8}
      keyDir={[0.6, 0.6, 0.8]}
      overlay={
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 1196, textAlign: "center", fontFamily: FONT, fontSize: 20, letterSpacing: "0.2em", color: P.neptuneHaze, opacity: at(29.3) }}>NEPTUNE'S ATMOSPHERE</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 1232, display: "flex", justifyContent: "center", gap: 22 }}>
            <Chip text="H₂" sub="HYDROGEN" k={at(30.1)} />
            <Chip text="He" sub="HELIUM" k={at(30.95)} />
            <Chip text="CH₄" sub="METHANE" k={at(31.7)} />
          </div>
        </>
      }
    >
      <NeptuneCutaway radius={r} rotation={CUT_ROT} t={c.t} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 entry

const NEP_R = 60;
/** Neptune's limb filling the lower frame, Earth coming in from above toward its clouds. */
const c3Approach: ShotFn = (c) => {
  const cam = move({ position: [0, 20, 40], target: [0, 4, -40] }, { position: [0, 18, 34], target: [0, 3, -40] }, c);
  const e: V3 = [5 - c.lt * 2.4, 12 - c.lt * 3.2, -30];
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.75} keyDir={[0.7, 0.5, 0.5]}>
      <FacetedNeptune radius={NEP_R} position={[0, -NEP_R - 2, -60]} rotation={[0.1, 0.3, 0]} detail={5} ringTilt={0.08} />
      <MoltenEarth radius={3} position={e} rotation={[0.3, c.t * 0.3, 0]} />
      <Halo position={e} size={10 + k01(c.lt, 0.6, 1.9) * 8} color={P.fire} opacity={0.15 + k01(c.lt, 0.6, 1.9) * 0.35} />
    </Shot>
  );
};

/** Contact: a bow shock blazes up in front of Earth as it ploughs into the cloud tops. */
const c3Plasma: ShotFn = (c) => {
  const cam = move({ position: [4, 4, 24], target: [0, -0.5, 0] }, { position: [3.6, 3.6, 21.5], target: [0, -0.8, 0] }, c);
  const e: V3 = [1.5 - c.lt * 1.2, -c.lt * 0.8, 0];
  return (
    <Shot mood="space" camera={cam} fog={[20, 160]} shadows={false} light={0.9} keyDir={[0.4, 0.8, 0.5]} shake={0.04}>
      <CloudDeck t={c.t} size={90} count={110} seed="entry" y={-5.5} />
      <MoltenEarth radius={3} position={e} rotation={[0.3, c.t * 0.3, 0]} heat={0.1 * c.lt} />
      <EntryPlasma position={e} radius={3} dir={[-0.85, -0.5, 0]} k={0.35 + k01(c.lt, 0, 1.2) * 0.6} t={c.t} />
    </Shot>
  );
};

/** On the ground: the sky turns white-orange; Slavoski shields his eyes on a baking street. */
const HEAT_HERO: V3 = [15.8, 0, 6];
const c3Heat: ShotFn = (c) => {
  const cam = move({ position: [9.5, 3.4, 22], target: [15, 5.4, 0] }, { position: [10, 3.4, 19.5], target: [15, 5.8, 0] }, c);
  const glow = k01(c.lt, 0, 1.5);
  const pose = reach(mergePose(REST, { expression: "alarm", headPitch: 0.35, lean: -0.05 }), "r", [HEAT_HERO[0] - 0.2, 3.95, HEAT_HERO[2] + 0.75], { position: HEAT_HERO }).pose;
  return (
    <Shot
      mood="dust"
      camera={cam}
      fog={[30, 260]}
      shadowSize={20}
      light={1.15}
      keyDir={[-0.3, 1, 0.2]}
      shake={0.02}
      overlay={<AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,214,150,0.75) 0%, rgba(255,150,70,0.35) 45%, rgba(255,120,40,0.12) 100%)", opacity: 0.35 + glow * 0.65 }} />}
    >
      <BigStreet seed="heat" lampsOn={false} />
      <Hero pose={pose} position={HEAT_HERO} yaw={-0.2} />
      <mesh position={[60, 110, -300]}>
        <circleGeometry args={[40, 16]} />
        <Glow color="#FFF0C8" fog={false} />
      </mesh>
      <Halo position={[60, 110, -299]} size={500 + glow * 300} color={P.fire} opacity={0.6 + glow * 0.3} />
      <directionalLight position={[0, 60, -40]} color={P.fire} intensity={1.2} />
      <Sky t={c.t} tint="dust" seed="heat" y={55} radius={240} count={14} />
    </Shot>
  );
};

/** Shock waves rippling out from Earth through the clouds. */
const c3Shock: ShotFn = (c) => {
  const cam = move({ position: [0, 14, 26], target: [0, -1, 0] }, { position: [0, 13, 23], target: [0, -1.2, 0] }, c);
  const e: V3 = [1 - c.lt * 0.8, 0.4 - c.lt * 0.4, 0];
  return (
    <Shot mood="space" camera={cam} fog={[20, 200]} shadows={false} light={0.9} keyDir={[0.3, 1, 0.3]} shake={0.06}>
      <CloudDeck t={c.t} size={100} count={130} seed="shock" y={-3.2} />
      {[0, 0.45, 0.9].map((d, i) => (
        <ShockRing key={i} position={[0, -2.2, 0]} normal={[0, 1, 0]} progress={clamp01((c.lt - d) / 1.3)} radius={34} color={i % 2 ? P.fireCore : P.cream} />
      ))}
      <MoltenEarth radius={3} position={e} rotation={[0.3, c.t * 0.3, 0]} heat={0.25} />
      <EntryPlasma position={e} radius={3} dir={[-1, -0.35, 0]} k={1} t={c.t} />
    </Shot>
  );
};

/** Our atmosphere torn off: a blue veil streaming away behind Earth. */
const c3Strip: ShotFn = (c) => {
  const cam = move({ position: [12, 2, 12], target: [0, 0.6, 0] }, { position: [10.5, 1.8, 10.5], target: [0, 0.8, 0] }, c);
  const k = k01(c.lt, 0, 1.8);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.85} keyDir={[0.6, 0.3, 0.7]} shake={0.02}>
      <MoltenEarth radius={3} rotation={[0.3, 1 + c.t * 0.3, 0]} atmo={1 - k} heat={0.3} />
      <EntryPlasma position={[0, 0, 0]} radius={3.1} dir={[0.8, -0.45, 0.55]} k={0.4 + k * 0.6} t={c.t} kind="atmo" />
      <FacetedNeptune radius={70} position={[30, -95, -60]} rotation={[0.1, 0.3, 0]} rings={false} detail={5} />
    </Shot>
  );
};

/** The beach from the hook: the sea boiling off in towers of steam under an orange sky. */
const c3Boil: ShotFn = (c) => {
  const cam = move({ position: [4, 8, 20], target: [0, 8, -60] }, { position: [3.6, 7.6, 17.5], target: [0, 8.5, -60] }, c);
  const k = k01(c.lt, 0, 1.8);
  return (
    <Shot mood="dust" camera={cam} fog={[40, 420]} shadowSize={30} light={1.1} keyDir={[0.2, 0.6, -1]} shake={0.02}>
      <SunnyBeach t={c.t} seaY={-0.3 - 2.2 * k} huts={false} seaColor="#4A5A6A" />
      <BarCounter position={[0, 0, 0]} />
      <Parasol position={[-4.6, 0, -2.5]} tilt={-0.2} />
      <PalmTree position={[-8, 0, 3]} height={11} seed="bp1" sway={-2} />
      <PalmTree position={[9, 0, 5]} height={12} seed="bp2" sway={-2} />
      {Array.from({ length: 14 }, (_, i) => (
        <Steam key={i} position={[-70 + i * 11 + (random(`stx${i}`) - 0.5) * 8, -2.5, -34 - random(`stz${i}`) * 70]} t={c.t + i * 0.3} k={0.6 + k * 0.6} scale={3 + random(`sts${i}`) * 2.4} seed={`st${i}`} color="#F4F2EE" />
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={`b${i}`} position={[(random(`bbx${i}`) - 0.5) * 140, -2.4 - 2.2 * k + 0.05, -30 - random(`bbz${i}`) * 80]} rotation={[-Math.PI / 2, 0, 0]} scale={1 + 0.4 * Math.sin(c.t * 9 + i)}>
          <circleGeometry args={[1.2 + random(`bbr${i}`) * 1.6, 7]} />
          <Glow color="#E8F2FF" opacity={0.7} />
        </mesh>
      ))}
      <Halo position={[0, 120, -400]} size={600} color={P.fire} opacity={0.55} />
      <Sky t={c.t} tint="dust" seed="boil" y={55} radius={300} count={12} />
    </Shot>
  );
};

/** The street splits: lava cracks race along the road, buildings sag into the glow. */
const MELT_HERO: V3 = [15.4, 0, 8];
const c3Melt: ShotFn = (c) => {
  const cam = move({ position: [6, 9, 30], target: [4, 2, -10] }, { position: [6, 8.6, 27], target: [4, 2, -12] }, c);
  const k = k01(c.lt, 0, 2.2);
  return (
    <Shot mood="dust" camera={cam} fog={[30, 240]} shadowSize={36} light={0.9} keyDir={[-0.3, 1, 0.2]} shake={0.05}>
      <BigStreet seed="melt" cars={false} lampsOn={false} modify={(sp, i) => (i % 3 === 0 ? { sink: 0.5 * k, power: 0.3 } : { power: 0.3 })} />
      <group scale={CITY}>
        <LavaCrack points={[[0.4, 0, 3], [-0.6, 0, -4], [0.8, 0, -12], [-0.4, 0, -22], [0.6, 0, -34]]} width={0.6} progress={k} />
        <LavaCrack points={[[-0.2, 0, -10], [-2.4, 0, -13], [-3.6, 0, -17]]} width={0.3} progress={clamp01(k * 1.4 - 0.4)} />
        <Car position={[-1.7, 0, -6]} yaw={0} color={P.carTeal} tilt={[0, -0.25 * k]} />
        <Car position={[1.8, 0, -16]} yaw={Math.PI} color={P.carRed} tilt={[0.15 * k, 0.2 * k]} />
      </group>
      <Hero pose={mergePose(REST, { expression: "alarm", headPitch: -0.45, lean: -0.1, lShoulder: [0.4, 0.6], rShoulder: [0.4, 0.6], lElbow: 0.6, rElbow: 0.6 })} position={MELT_HERO} yaw={-0.9} />
      <pointLight position={[2, 3, -20]} color={P.lava} intensity={60} distance={70} decay={1.5} />
      <Sky t={c.t} tint="dust" seed="melt" y={55} radius={240} count={14} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 torn apart

/** Earth, glowing, sinking into the blue haze. */
const c4Plunge: ShotFn = (c) => {
  const cam = move({ position: [14, 11, 16], target: [0, 0.5, 0] }, { position: [12.5, 10, 14.5], target: [0, 0, 0] }, c);
  const e: V3 = [0, 3.6 - c.lt * 1.6, 0];
  return (
    <Shot mood="space" camera={cam} fog={[12, 90]} shadows={false} light={0.8} keyDir={[0.2, 1, 0.3]}>
      <CloudDeck t={c.t} size={34} count={200} seed="plunge" y={-0.5} color={P.neptune} dark={P.neptuneDeep} puff={0.45} />
      <MoltenEarth radius={3} position={e} rotation={[0.3, c.t * 0.3, 0]} heat={0.6} atmo={0} />
      <Halo position={e} size={16} color={P.fire} opacity={0.55} />
      <pointLight position={[e[0], e[1] - 2, e[2]]} color={P.fire} intensity={120} distance={24} decay={1.6} />
    </Shot>
  );
};

/** Deeper: crushing pressure squeezes the molten planet (amber arrows pressing in from all sides). */
const c4Squeeze: ShotFn = (c) => {
  const cam = move({ position: [0, 1, 17], target: [0, 0, 0] }, { position: [0, 0.8, 15], target: [0, 0, 0] }, c);
  const k = k01(c.lt, 0, 2.0);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.7} keyDir={[0.4, 0.5, 0.8]} shake={0.03 * k}>
      <MoltenEarth radius={3} rotation={[0.3, c.t * 0.3, 0]} heat={0.65 + 0.3 * k} atmo={0} squash={0.5 * k} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const r0 = 8.4 - k * 1.2;
        return <Arrow key={i} from={[Math.cos(a) * r0, Math.sin(a) * r0, 0]} to={[Math.cos(a) * (r0 - 3), Math.sin(a) * (r0 - 3), 0]} width={0.3} />;
      })}
      <mesh position={[0, 0, -40]}>
        <planeGeometry args={[300, 300]} />
        <meshBasicMaterial color="#0E1C4A" toneMapped={false} />
      </mesh>
    </Shot>
  );
};

/** Torn apart. */
const c4Tear: ShotFn = (c) => {
  const cam = move({ position: [0, 1, 20], target: [0, 0.5, 0] }, { position: [0, 1, 23], target: [0, 1, 0] }, c);
  const k = k01(c.lt, 0.05, 1.6);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.4, 0.6, 0.8]} shake={0.08 * (1 - k * 0.5)} overlay={<White o={flashAt(c.lt, 0.15, 0.15) * 0.5} color="#FFE0B0" />}>
      <TornEarth radius={3} k={k * 0.75} t={c.t} pull={[0, 1, 0]} />
      <mesh position={[0, 0, -40]}>
        <planeGeometry args={[300, 300]} />
        <meshBasicMaterial color="#0E1C4A" toneMapped={false} />
      </mesh>
    </Shot>
  );
};

/** "Billions of years of evolution": a meadow full of life, glowing in a last orange light. */
const c4Life: ShotFn = (c) => {
  const cam = move({ position: [0, 3.2, 20], target: [0, 2.2, -10] }, { position: [0, 3.1, 17.5], target: [0, 2.3, -10] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[30, 400]} shadowSize={30} keyDir={[0.6, 0.35, -0.6]} dust={0.35}>
      <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <Flat color={P.grass} />
      </mesh>
      <HillRing radius={200} count={18} seed="life" color="#4F7A52" />
      <LeafyTree position={[-5.5, 0, -12]} scale={2.4} seed="lt1" />
      <LeafyTree position={[6.5, 0, -18]} scale={2.8} seed="lt2" />
      <LeafyTree position={[-1, 0, -34]} scale={3.2} seed="lt3" />
      <LeafyTree position={[12, 0, -40]} scale={3} seed="lt4" />
      <Animal kind="deer" position={[-3, 0, -2]} yaw={0.8} scale={1.6} headPitch={-0.5} />
      <Animal kind="deer" position={[2.5, 0, -5]} yaw={-0.6} scale={1.4} headPitch={0.1} />
      <Animal kind="fox" position={[5, 0, 3]} yaw={-1.2} scale={1.4} walk={c.t * 1.4} />
      <Bird kind="pigeon" position={[-6, 6 + Math.sin(c.t * 3) * 0.3, -4]} yaw={1.2} scale={1.6} flap={1} flapT={c.t} />
      <Bird kind="crow" position={[4, 8 + Math.cos(c.t * 3) * 0.3, -9]} yaw={-1.4} scale={1.6} flap={1} flapT={c.t + 0.3} />
      <Sky t={c.t} tint="sunset" seed="life" y={40} radius={260} count={12} />
    </Shot>
  );
};

/** "Entire civilisations": pyramids, a temple, a skyline, under a burning sky, coming apart. */
const c4Civ: ShotFn = (c) => {
  const cam = move({ position: [6, 9, 40], target: [0, 8, -20] }, { position: [5.4, 8.6, 36], target: [0, 8.4, -20] }, c);
  const k = k01(c.lt, 0.2, 1.8);
  return (
    <Shot mood="dust" camera={cam} fog={[40, 500]} shadowSize={50} light={1.0} keyDir={[0.5, 0.7, -0.4]} shake={0.03}>
      <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[800, 800]} />
        <Flat color="#B89A68" />
      </mesh>
      <Pyramid position={[-18, 0, -10]} s={14} />
      <Pyramid position={[-2, 0, -36]} s={10} />
      <Temple position={[16, 0, 2]} s={1.1} yaw={-0.4} />
      {[-30, -16, 0, 14, 28, 42].map((x, i) => (
        <CrumbleTower key={x} position={[x, 0, -80 - (i % 2) * 14]} w={9} d={9} h={30 + (i % 3) * 14} k={clamp01(k - i * 0.08)} color={[P.bldgNavy, P.bldgSlate, P.bldgPurple][i % 3]} seed={`civ${i}`} />
      ))}
      <Halo position={[0, 90, -300]} size={500} color={P.fire} opacity={0.5} />
      <Sky t={c.t} tint="dust" seed="civ" y={55} radius={300} count={12} />
    </Shot>
  );
};

/** "Everything humanity had ever built": the city lifting apart into the sky, block by block. */
const c4Built: ShotFn = (c) => {
  const cam = move({ position: [0, 30, 70], target: [0, 14, -10] }, { position: [0, 33, 78], target: [0, 16, -10] }, c);
  const k = k01(c.lt, 0, 2.4);
  const towers = Array.from({ length: 22 }, (_, i) => ({
    x: (i % 6) * 18 - 45 + (random(`bt${i}`) - 0.5) * 6,
    z: -Math.floor(i / 6) * 22 + 10,
    h: 16 + random(`bh${i}`) * 34,
    c: [P.bldgNavy, P.bldgSlate, P.bldgPurple, P.bldgTeal][i % 4],
  }));
  return (
    <Shot mood="dust" camera={cam} fog={[50, 400]} shadowSize={60} light={0.95} keyDir={[0.3, 0.8, 0.4]} shake={0.03}>
      <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[800, 800]} />
        <Flat color={P.pavement} />
      </mesh>
      {towers.map((tw, i) => (
        <CrumbleTower key={i} position={[tw.x, 0, tw.z]} w={10} d={10} h={tw.h} k={clamp01(k * 1.2 - random(`bd${i}`) * 0.4)} color={tw.c} seed={`built${i}`} pull={[random(`bpx${i}`) - 0.5, 1, -0.3]} />
      ))}
      <Halo position={[0, 150, -200]} size={500} color={P.fire} opacity={0.4} />
    </Shot>
  );
};

/** "Would disappear": the last embers sinking out of sight under Neptune's clouds. */
const c4Gone: ShotFn = (c) => {
  const cam = move({ position: [0, 26, 40], target: [0, 0, -4] }, { position: [0, 30, 46], target: [0, 0, -4] }, c);
  const glow = 1 - k01(c.lt, 0, 1.3);
  return (
    <Shot mood="space" camera={cam} fog={[30, 200]} shadows={false} light={0.85} keyDir={[0.3, 1, 0.3]}>
      <CloudDeck t={c.t} size={100} count={90} seed="gone" y={0} />
      <Halo position={[0, 5, 0]} size={44 * glow + 0.01} color={P.fire} opacity={0.85 * glow} />
      <pointLight position={[0, 3, 0]} color={P.fire} intensity={160 * glow} distance={40} decay={1.6} />
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[(random(`ge${i}`) - 0.5) * 6, 2 - c.lt * 2.5 - random(`gy${i}`) * 2, (random(`gz${i}`) - 0.5) * 6]}>
          <IcoG args={[0.18 * glow + 0.001, 0]} />
          <Glow color={P.lava} fog={false} />
        </mesh>
      ))}
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 a scarred giant

const WOUND: V3 = [0.35, 0.25, 1];
const c5Wound: ShotFn = (c) => {
  const cam = move({ position: [0, 5, 46], target: [0, 0, 0] }, { position: [0, 4.4, 40], target: [0, 0, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.7} keyDir={[0.8, 0.3, 0.5]}>
      <FacetedNeptune radius={10} rotation={[0.2, 0.1 + c.t * 0.02, 0.1]} detail={5} heat={0.75} woundDir={WOUND} ringTilt={0.4} />
    </Shot>
  );
};

/** Its interior heating up: the cutaway glows from the core outward. */
const c5Inside: ShotFn = (c) => {
  const cam = move({ position: [0, 10, 36], target: [0, -2.6, 0] }, { position: [0, 9, 32], target: [0, -2.6, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.8} keyDir={[0.6, 0.6, 0.8]}>
      <NeptuneCutaway radius={5.6} rotation={CUT_ROT} heat={k01(c.lt, 0.1, 2.2)} t={c.t} />
    </Shot>
  );
};

/** Material blasted out into space from the wound: glowing chunks and gas in a wide plume. */
const c5Eject: ShotFn = (c) => {
  const cam = move({ position: [8, 6, 60], target: [3, 4, 0] }, { position: [9, 7, 68], target: [3, 5, 0] }, c);
  const w = { x: 0.35, y: 0.25, z: 1 };
  const len = Math.hypot(w.x, w.y, w.z);
  const d: V3 = [w.x / len, w.y / len, w.z / len];
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.7} keyDir={[0.8, 0.3, 0.5]} shake={0.02}>
      <FacetedNeptune radius={10} rotation={[0.2, 0.1 + c.t * 0.02, 0.1]} detail={5} heat={0.9} woundDir={WOUND} ringTilt={0.4} />
      {Array.from({ length: 70 }, (_, i) => {
        const delay = random(`ej${i}`) * 1.2;
        const p = clamp01((c.lt - delay) / 2.4);
        if (p <= 0) return null;
        const spread: V3 = [(random(`ejx${i}`) - 0.5) * 1.1, (random(`ejy${i}`) - 0.5) * 1.1, (random(`ejz${i}`) - 0.5) * 0.5];
        const sp = 12 + random(`ejs${i}`) * 26;
        const r = 10.4 + p * sp;
        const pos: V3 = [(d[0] + spread[0]) * r, (d[1] + spread[1]) * r, (d[2] + spread[2]) * r];
        const hot = random(`ejh${i}`) > 0.45;
        return (
          <mesh key={i} position={pos} rotation={[p * 6 + i, p * 4, 0]}>
            <IcoG args={[0.25 + random(`ejr${i}`) * 0.5, 0]} />
            {hot ? <Glow color={p < 0.5 ? P.fireCore : P.fire} fog={false} /> : <Flat color={i % 3 ? "#4A3A44" : P.neptuneLight} />}
          </mesh>
        );
      })}
      <Halo position={[d[0] * 14, d[1] * 14, d[2] * 14]} size={26} color={P.fire} opacity={0.5} />
    </Shot>
  );
};

/** Earth's remains sinking through the mantle toward Neptune's core. */
const c5Sink: ShotFn = (c) => {
  const cam = move({ position: [0, 10, 34], target: [0, -2.4, 0] }, { position: [0, 9, 30], target: [0, -2.6, 0] }, c);
  return (
    <Shot
      mood="space"
      camera={cam}
      fog={false}
      shadows={false}
      light={0.8}
      keyDir={[0.6, 0.4, 0.8]}
      overlay={<CardLine text="EARTH'S REMAINS" sub="SINKING TO THE CORE" y={1220} appearFrame={startFrame(c) + 8} />}
    >
      <NeptuneCutaway radius={5.6} rotation={CUT_ROT} heat={0.6 - c.lt * 0.15} remains={0.15 + k01(c.lt, 0, 2.0) * 0.8} t={c.t} />
    </Shot>
  );
};

/** Neptune calm again… with a new faint ring of debris and a dark scar where Earth went in. */
const c5Calm: ShotFn = (c) => {
  const cam = move({ position: [-6, 6, 44], target: [0, 0, 0] }, { position: [-3, 5, 40], target: [0, 0, 0] }, c);
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.7} keyDir={[0.8, 0.3, 0.5]}>
      <FacetedNeptune radius={10} rotation={[0.2, 0.3 + c.t * 0.02, 0.1]} detail={5} heat={0.12} woundDir={WOUND} ringTilt={0.4} />
      <group rotation={[-Math.PI / 2 + 0.4, 0, 0.1]}>
        {Array.from({ length: 180 }, (_, i) => {
          const a = (i / 180) * Math.PI * 2 + c.t * 0.05;
          const r = 30 + (random(`nr${i}`) - 0.5) * 2.4;
          return (
            <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, (random(`nz${i}`) - 0.5) * 0.4]}>
              <IcoG args={[0.12 + random(`ns${i}`) * 0.2, 0]} />
              <Flat color={i % 4 ? "#5A4A48" : "#8A6A58"} />
            </mesh>
          );
        })}
      </group>
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 a distant flash

const AlienWorld: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <AlienSky />
    <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[900, 900]} />
      <Flat color={P.alienGround} />
    </mesh>
    {Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const r = 180 + random(`ah${i}`) * 60;
      return (
        <mesh key={i} position={[Math.cos(a) * r, -4, Math.sin(a) * r]} scale={[1.4, 0.5 + random(`ahs${i}`) * 0.4, 1]}>
          <IcoG args={[40 + random(`ahr${i}`) * 30, 1]} />
          <Flat color={i % 2 ? "#2E2450" : "#3A2C62"} />
        </mesh>
      );
    })}
    <AlienDome position={[-14, 0, -18]} r={6} />
    <AlienDome position={[12, 0, -26]} r={8} color="#4A5A9E" />
    <AlienDome position={[-30, 0, -50]} r={10} color="#5A3A7E" />
    <AlienDome position={[30, 0, -60]} r={7} />
    <Crystals position={[-6, 0, -8]} s={1.2} seed="c1" />
    <Crystals position={[18, 0, -10]} s={1.6} seed="c2" />
    <Crystals position={[-22, 0, -30]} s={2.2} seed="c3" />
    {/* two moons */}
    <group position={[-60, 120, -420]}>
      <FacetedMoon radius={24} rotation={[0.3, t * 0.02, 0]} />
    </group>
    <mesh position={[70, 70, -480]}>
      <IcoG args={[12, 2]} />
      <meshLambertMaterial color="#E8A0C8" flatShading emissive="#5A2A4A" fog={false} />
    </mesh>
  </group>
);

/** The point in the alien sky where the flash appears (our Sun, far away). */
const FLASH_AT: V3 = [40, 220, -500];
const FlashStar: React.FC<{ k: number }> = ({ k }) => (
  <group position={FLASH_AT}>
    <mesh>
      <IcoG args={[1.6 + k * 6, 1]} />
      <Glow color="#FFFFFF" fog={false} />
    </mesh>
    <Halo size={18 + k * 260} color={k > 0.3 ? "#FFF4E0" : "#C9D2F0"} opacity={0.5 + k * 0.5} />
    {k > 0.05
      ? [0, Math.PI / 2].map((a) => (
          <mesh key={a} rotation={[0, 0, a + 0.3]}>
            <planeGeometry args={[k * 400, k * 6]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.7 * k} toneMapped={false} fog={false} depthWrite={false} blending={2} />
          </mesh>
        ))
      : null}
  </group>
);

/** Establishing: an alien town under a violet sky, two moons. */
const c6World: ShotFn = (c) => {
  const cam = move({ position: [4, 16, 46], target: [-4, 12, -60] }, { position: [3.5, 15, 41], target: [-4, 13, -60] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={50} light={0.9} keyDir={[-0.6, 0.6, 0.4]} stars={false}>
      <AlienWorld t={c.t} />
      <FlashStar k={0} />
    </Shot>
  );
};

/** Our aliens on a terrace with a telescope, looking up. */
const ALIENS: { p: V3; yaw: number; s: number }[] = [
  { p: [-2.6, 0, 2], yaw: 0.35, s: 1 },
  { p: [1.6, 0, 1], yaw: -0.25, s: 1.1 },
  { p: [3.6, 0, 3.6], yaw: -0.6, s: 0.7 },
];
const c6Aliens: ShotFn = (c) => {
  const cam = move({ position: [0.6, 4.4, 20], target: [0.4, 3.0, 0] }, { position: [0.5, 4.3, 18.2], target: [0.4, 3.0, 0] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={14} light={1.0} keyDir={[-0.4, 0.6, 0.8]} stars={false}>
      <AlienWorld t={c.t} />
      <Telescope position={[-0.4, 0, -1.5]} yaw={0.3} pitch={-0.9} />
      {ALIENS.map((a, i) => (
        <Alien key={i} position={a.p} yaw={a.yaw} scale={a.s} headPitch={0.35} t={c.t + i} blink={Math.abs(c.lt - 1.2 - i * 0.2) < 0.07 ? 1 : 0} look={[0, 0.2]} />
      ))}
    </Shot>
  );
};

/** The alien night sky: one faint star suddenly flares into a blinding flash. */
const c6Flash: ShotFn = (c) => {
  const peak = 1.1;
  const k = c.lt < peak ? ease(clamp01((c.lt - 0.8) / 0.3)) : Math.max(0, 1 - (c.lt - peak) / 1.4);
  const cam = move({ position: [-4, 2.4, 18], target: [8, 30, -60] }, { position: [-4, 2.4, 16.5], target: [8, 31, -60] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={14} light={1.0 + k * 0.6} keyDir={[0.1, 0.6, -1]} stars={false} overlay={<White o={k * 0.35} color="#F4F8FF" />}>
      <AlienWorld t={c.t} />
      <FlashStar k={k} />
      <Alien position={[-0.6, 0, 8]} yaw={Math.PI + 0.3} headPitch={0.5} t={c.t} scale={1.05} />
      <Alien position={[1.6, 0, 9]} yaw={Math.PI - 0.2} headPitch={0.45} t={c.t + 1} scale={0.7} point={k01(c.lt, 1.0, 1.4)} />
    </Shot>
  );
};

/** "Without ever knowing": an alien face, blinking at the sky… then a little shrug of the antennae. */
const c6Shrug: ShotFn = (c) => {
  const cam = move({ position: [0.3, 3.4, 7.4], target: [0, 2.7, 0] }, { position: [0.25, 3.35, 6.6], target: [0, 2.75, 0] }, c);
  const blink = Math.abs(c.lt - 0.5) < 0.07 || Math.abs(c.lt - 0.75) < 0.06 ? 1 : 0;
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={8} light={1.0} keyDir={[-0.2, 0.5, 1]} stars={false}>
      <AlienWorld t={c.t} />
      <Alien position={[0, 0, 0]} headPitch={0.3 - k01(c.lt, 0.8, 1.3) * 0.35} headYaw={k01(c.lt, 0.9, 1.4) * 0.25} blink={blink} look={[0.05, 0.25 - k01(c.lt, 0.8, 1.3) * 0.3]} mouth={0.05} t={c.t} />
    </Shot>
  );
};

/** Pull back: the alien world shrinks into the stars; the flash fades to one more dim point. */
const c6Away: ShotFn = (c) => {
  const k = k01(c.lt, 0, 3.2);
  const cam: CameraSpec = { position: [0, 4 + k * 60, 18 + k * 160], target: [0, 8 + k * 20, -40] };
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={60} light={0.9} keyDir={[-0.4, 0.6, 0.8]} stars={false}>
      <AlienWorld t={c.t} />
      <FlashStar k={0.08 * (1 - k)} />
      <Alien position={[-1.4, 0, 2]} yaw={0.2} t={c.t} />
      <Alien position={[1.4, 0, 1.5]} yaw={-0.3} scale={0.7} t={c.t + 1} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Thumbnail: Slavoski on the flooded rooftop, Neptune filling the sky behind him. */
export const thumbShot: ShotFn = (c) => {
  const cam: CameraSpec = { position: [3.4, 3.2, 9.5], target: [-1, 10, -100] };
  return (
    <Shot mood="sunset" camera={cam} fog={[90, 900]} shadowSize={14} keyDir={[0.2, 0.3, 1]}>
      <Rooftop t={c.t} seed="thumb" />
      <FacetedNeptune radius={135} position={[-12, 118, -900]} rotation={[0.15, 0.5, 0.1]} ringTilt={0.26} detail={5} emissive="#1A2A66" />
      <Sky t={c.t} tint="sunset" seed="thumb" y={22} radius={320} count={10} />
      <Hero pose={mergePose(REST, { headPitch: 0.25, headYaw: 0.5, expression: "alarm", lShoulder: [0.4, 0.5], rShoulder: [0.4, 0.5], lElbow: 0.5, rElbow: 0.5 })} position={[1.2, ROOF_Y, -6.6]} yaw={0.4} />
      <pointLight position={[1.2, 4, -3]} color={P.neptuneLight} intensity={14} distance={10} decay={2} />
    </Shot>
  );
};

// unused helpers kept for tuning
void walkPose;
void Building;
const _pose: Pose | null = null;
void _pose;
void ALIEN;

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldGlass },
    { cue: "towards", fn: coldLook },
    { cue: "and it's", fn: coldSpace },
    { cue: "seventeen", fn: coldMass },
  ],
  c1: [
    { cue: null, fn: c1Tug },
    { cue: "enormous gravity", fn: c1Bulge },
    { cue: "pulling on", fn: c1Grip },
    { cue: "Ocean tides", fn: c1Tide },
    { cue: "extreme", fn: c1Wave },
    { cue: "flooding coastal", fn: c1Flood },
    { cue: "as Neptune", fn: c1Rooftop },
    { cue: "Eventually", fn: c1Horizon },
    { cue: "dominate the", fn: c1Face },
  ],
  c2: [
    { cue: null, fn: c2Face },
    { cue: "Neptune doesn't", fn: c2Globe },
    { cue: "solid surface", fn: c2Astro },
    { cue: "Instead", fn: c2Dive },
    { cue: "containing", fn: c2Layers },
  ],
  c3: [
    { cue: null, fn: c3Approach },
    { cue: "the collision", fn: c3Plasma },
    { cue: "unimaginable", fn: c3Heat },
    { cue: "and powerful", fn: c3Shock },
    { cue: "Our atmosphere", fn: c3Strip },
    { cue: "the oceans", fn: c3Boil },
    { cue: "and Earth's rocky", fn: c3Melt },
  ],
  c4: [
    { cue: null, fn: c4Plunge },
    { cue: "extreme pressure", fn: c4Squeeze },
    { cue: "could tear", fn: c4Tear },
    { cue: "Billions of", fn: c4Life },
    { cue: "entire civilizations", fn: c4Civ },
    { cue: "and everything", fn: c4Built },
    { cue: "would disappear", fn: c4Gone },
  ],
  c5: [
    { cue: null, fn: c5Wound },
    { cue: "The collision", fn: c5Inside },
    { cue: "and eject", fn: c5Eject },
    { cue: "Eventually", fn: c5Sink },
    { cue: "incorporated", fn: c5Calm },
  ],
  c6: [
    { cue: null, fn: c6World },
    { cue: "an alien", fn: c6Aliens },
    { cue: "an extraordinary", fn: c6Flash },
    { cue: "without ever", fn: c6Shrug },
    { cue: "they had", fn: c6Away },
  ],
};
