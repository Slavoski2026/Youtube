/**
 * Shots for "What If Every Animal Became 100× Bigger?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook starts small and personal (an ant on Slavoski's finger in his sunny garden), not on Earth.
 * Non-graphic: animals that don't survive slump or lie down with their eyes closed.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Building, Car, CityGrid, Ground, StreetSet } from "../../slavoski/city";
import { Bird, Quadruped, type Face } from "../../slavoski/critters";
import { IcoG } from "../../slavoski/detail";
import { SmokeCluster, Debris, Shockwave } from "../../slavoski/fx";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Clouds, LeafyTree, Rain } from "../../slavoski/nature";
import { clamp01, ease, noise1, type V3 } from "../../slavoski/noise";
import { CardLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import { groundedBob, handPosition, Hero, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { Balance, HillRing, Skyline } from "../no-work-2036/props";
import { ContainerShip, Sea } from "../satellites-dark/props";
import { CITY } from "../ww3-countdown/props";
import { Bone, Dominoes, Elephant, Garden, Glass, GridCube, Insect, Kitchen, Spider, UpArrow, Weight, Whale } from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const startFrame = (c: ShotCtx) => Math.round((c.t - c.lt) * 30);
/** Overshooting pop 0 → 1 (growth spurts). */
const backOut = (x: number) => {
  const k = clamp01(x);
  const c1 = 1.9;
  return 1 + (c1 + 1) * (k - 1) ** 3 + c1 * (k - 1) ** 2;
};
const grow = (lt: number, at: number, dur: number, from: number, to: number) => from + (to - from) * backOut((lt - at) / dur);

/** Kit street ×3.5 so it matches Slavoski (road |x| < 12.25, pavements to 21.35). `day` dims practicals. */
const BigStreet: React.FC<React.ComponentProps<typeof StreetSet> & { day?: boolean }> = ({ day = false, ...props }) => (
  <group scale={CITY}>
    <StreetSet {...props} lampsOn={day ? false : props.lampsOn} modify={day ? (sp, i) => ({ power: 0.3, ...(props.modify?.(sp, i) ?? {}) }) : props.modify} />
  </group>
);

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

const CLOUD = { day: "#F4F6FA", dawn: "#C9B8D6", sunset: "#F7C0A0", storm: "#3E4656", overcast: "#AEB6C2" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** The giant cat's spot beside the house (clear of the fence, tree and the neighbours' house). */
const CAT_BIG: V3 = [13, 0, -26];
const CAT_YAW = -0.35;
const CAT_HAPPY: Face = { brow: "smug", eyeOpen: 0.6 };
const ANGRY: Face = { brow: "angry", eyeOpen: 1.1 };
const SLEEP: Face = { brow: "worried", blink: 1 };

/** Slavoski holding his right fist out below his chin (the ant on it), looking at it. */
const HAND_HERO: V3 = [0, 0, 0];
const HAND_POSE = (() => {
  const base = mergePose(REST, { headPitch: -0.28, headYaw: -0.12, expression: "smile" });
  return reach(base, "r", [-0.7, 2.6, 1.35], { position: HAND_HERO }).pose;
})();
const HAND_AT = handPosition(HAND_POSE, "r", HAND_HERO);

const ALARM: Pose = mergePose(REST, { expression: "alarm", headPitch: 0.45, lShoulder: [0.3, 1.1], rShoulder: [0.3, 1.1], lElbow: 0.6, rElbow: 0.6, lean: -0.08 });
const LOOK_UP: Pose = mergePose(REST, { expression: "awe", headPitch: 0.6 });
const CROUCH: Pose = (() => {
  const p = mergePose(REST, { lHip: [1.25, 0.05], rHip: [1.25, 0.05], lKnee: 1.9, rKnee: 1.9, lean: 0.55, headPitch: -0.2, expression: "alarm", lShoulder: [1.0, 0.2], rShoulder: [1.0, 0.2], lElbow: 0.9, rElbow: 0.9 });
  return { ...p, bob: groundedBob(p) };
})();

// ---------------------------------------------------------------- cold open: the hook (sunny morning garden)

/** 0 s: an ant on Slavoski's fist, in close-up. */
const coldAnt: ShotFn = (c) => {
  const cam = move({ position: [-1.5, 3.2, 6.6], target: [-0.5, 3.0, 0.6] }, { position: [-1.35, 3.15, 5.8], target: [-0.5, 3.0, 0.6] }, { ...c, dur: 1.3 });
  return (
    <Shot mood="day" camera={cam} fog={[60, 420]} shadowSize={8}>
      <Garden />
      <Sky t={c.t} tint="day" seed="g" />
      <Hero pose={HAND_POSE} position={HAND_HERO} />
      <Insect kind="ant" position={[HAND_AT[0], HAND_AT[1] + 0.21, HAND_AT[2]]} scale={0.3} yaw={0.25} walk={c.lt * 1.5} face={{ brow: "flat", look: [0.1, 0.3] }} />
    </Shot>
  );
};

/** The garden: Slavoski, the cat on the lawn, a pigeon pecking. Title comes in. */
const coldGarden: ShotFn = (c) => {
  const cam = move({ position: [3.2, 4.4, 19], target: [0.2, 4.2, -4] }, { position: [2.6, 4.3, 17.6], target: [0.2, 4.1, -4] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 420]} shadowSize={20}>
      <Garden />
      <Sky t={c.t} tint="day" seed="g" />
      <Hero pose={HAND_POSE} position={HAND_HERO} />
      <Quadruped kind="cat" position={[-2.8, 0, -1.5]} yaw={0.6} scale={1.5} sit face={CAT_HAPPY} wag={c.t * 0.6} />
      <Bird kind="pigeon" position={[2.6, 0, -0.5]} yaw={-0.8} scale={1.2} peck={Math.max(0, Math.sin(c.t * 5))} />
    </Shot>
  );
};

/** "100 times bigger": the ant pops to dog size at his feet, the pigeon and the cat balloon. */
const coldPop: ShotFn = (c) => {
  const cam = lerpCam({ position: [2.5, 3.6, 17], target: [0, 4, 0] }, { position: [4, 4, 42], target: [0, 7.6, -6] }, k01(c.lt, 0.25, 1.3));
  const ant = grow(c.lt, 0.08, 0.4, 0.2, 2.3);
  const pigeon = grow(c.lt, 0.45, 0.5, 1.2, 14);
  const cat = grow(c.lt, 0.85, 0.55, 1.5, 12);
  const shake = c.lt > 0.45 && c.lt < 1.5 ? 0.06 : 0;
  return (
    <Shot mood="day" camera={cam} fog={[60, 420]} shadowSize={40} shake={shake}>
      <Garden />
      <Sky t={c.t} tint="day" seed="g" />
      <Hero pose={mergePose(ALARM, { headPitch: 0.15 + k01(c.lt, 0.5, 1.2) * 0.4 })} position={HAND_HERO} />
      <Insect kind="ant" position={[-2.4, 0, 2.4]} yaw={-0.5} scale={ant} face={{ brow: "flat", look: [0.2, 0.2] }} />
      <Bird kind="pigeon" position={[7, 0, -3]} yaw={-0.8} scale={pigeon} />
      <Quadruped kind="cat" position={[-11, 0, -4]} yaw={0.6} scale={cat} sit face={{ brow: "flat", eyeOpen: 1.2 }} />
    </Shot>
  );
};

/** "…except humans": Slavoski, normal size, under a pigeon the size of a house. */
const coldHumans: ShotFn = (c) => {
  const cam = move({ position: [3, 1.6, 26], target: [0.5, 6.4, -10] }, { position: [2.6, 1.5, 24], target: [0.5, 6.6, -10] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 420]} shadowSize={40}>
      <Garden />
      <Sky t={c.t} tint="day" seed="g" />
      <Hero pose={mergePose(ALARM, { headPitch: 0.65, headYaw: 0.35 })} position={HAND_HERO} />
      <Insect kind="ant" position={[-2.4, 0, 2.4]} yaw={-0.2} scale={2.3} face={{ brow: "worried", look: [0.25, 0.3] }} />
      <Bird kind="pigeon" position={[7, 0, -3]} yaw={-0.67} scale={14} peck={0.45 + k01(c.lt, 0.1, 0.9) * 0.3} face={{ brow: "flat", look: [-0.15, -0.25] }} />
      <Quadruped kind="cat" position={[-11, 0, -4]} yaw={0.6} scale={12} sit headPitch={-0.25} headYaw={-0.2} face={{ brow: "smug", look: [0.2, -0.3] }} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 within seconds (sunny suburb)

/** Aerial over the neighbourhood: pigeons as big as cars on every roof, the cat behind the house. */
const c1Seconds: ShotFn = (c) => {
  const cam = move({ position: [46, 44, 46], target: [0, 4, -18] }, { position: [40, 40, 40], target: [0, 4, -18] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[90, 520]} shadowSize={70}>
      <Garden />
      <Sky t={c.t} tint="day" seed="g" y={60} radius={260} />
      <Bird kind="pigeon" position={[-3, 14.3, -16]} yaw={0.6} scale={6} peck={Math.max(0, Math.sin(c.t * 3)) * 0.4} />
      <Bird kind="pigeon" position={[24, 13.35, -30]} yaw={-0.9} scale={6} />
      <Bird kind="crow" position={[-30, 13.35, -26]} yaw={1.4} scale={6} flap={0.3} flapT={c.t} />
      <Quadruped kind="cat" position={CAT_BIG} yaw={CAT_YAW} scale={22} sit face={CAT_HAPPY} wag={c.t * 0.4} />
      <Quadruped kind="dog" position={[6, 0, 0]} yaw={-0.5} scale={9} walk={c.lt * 0.7} face={{ brow: "flat", mouth: 0.4 }} wag={c.t * 2} />
    </Shot>
  );
};

/** Ants the size of dogs: one trots beside Slavoski on the pavement; he side-eyes it. */
const c1Ants: ShotFn = (c) => {
  const z = -4 + c.lt * 1.6;
  const cam = move({ position: [15.4, 4.0, z + 19], target: [15.4, 2.8, z - 2] }, { position: [15.4, 3.9, z + 17.5], target: [15.4, 2.8, z - 2] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[40, 300]} shadowSize={16}>
      <BigStreet seed="ants" day trees={false} lamps={false} />
      <Sky t={c.t} tint="day" seed="ants" />
      <Hero pose={mergePose(walkPose(c.lt * 1.4, 0.8), { expression: "worried", headYaw: -0.55, headPitch: -0.2 })} position={[17.0, 0, z]} />
      <Insect kind="ant" position={[14.0, 0, z + 0.6]} scale={2.4} walk={c.lt * 2.4} face={{ brow: "flat", look: [0.25, 0.25] }} />
      <Insect kind="ant" position={[6, 0, z - 14]} yaw={0.4} scale={2.4} walk={c.lt * 2.2 + 0.3} />
    </Shot>
  );
};

/** Spiders bigger than cars: one straddles a parked car in the street. */
const c1Spider: ShotFn = (c) => {
  const cam = move({ position: [22, 4.5, 40], target: [5, 9.5, -8] }, { position: [20, 4.2, 36], target: [5, 9.5, -8] }, c);
  const sz = -9 + c.lt * 1.4;
  return (
    <Shot mood="day" camera={cam} fog={[50, 320]} shadowSize={34}>
      <BigStreet seed="spider" day lamps={false} trees={false} cars={false} />
      <Sky t={c.t} tint="day" seed="spider" />
      <group scale={CITY}>
        <Car position={[1.7, 0, -1.6]} yaw={Math.PI} color={P.carRed} lights={false} />
        <Car position={[-1.7, 0, -14]} color={P.carTeal} lights={false} />
      </group>
      <Spider position={[6, 0, sz]} scale={13} walk={c.lt * 0.8} t={c.t} />
    </Shot>
  );
};

/** Your cat, bigger than your house: worm's-eye from the lawn, Slavoski tiny in front. */
const c1Cat: ShotFn = (c) => {
  const cam = move({ position: [3, 1.2, 46], target: [5, 11, -20] }, { position: [3.2, 1.2, 44], target: [5, 11.2, -20] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[70, 460]} shadowSize={60}>
      <Garden />
      <Sky t={c.t} tint="day" seed="g" y={70} radius={260} />
      <Hero pose={LOOK_UP} position={[1, 0, 24]} yaw={Math.PI - 0.1} />
      <Quadruped kind="cat" position={CAT_BIG} yaw={CAT_YAW} scale={22} sit headPitch={-0.2} face={{ ...CAT_HAPPY, look: [0.1, -0.3] }} wag={c.t * 0.5} />
    </Shot>
  );
};

/** POV: the cat's face peering down over the roof, blinking slowly. */
const c1CatFace: ShotFn = (c) => {
  const cam = move({ position: [3, 3.8, 8], target: [9, 20, -18] }, { position: [3.2, 3.8, 6.5], target: [9, 20.5, -18] }, c);
  const blink = c.lt > 0.55 && c.lt < 0.8 ? 1 : 0;
  return (
    <Shot mood="day" camera={cam} fog={[70, 460]} shadowSize={50}>
      <Garden />
      <Sky t={c.t} tint="day" seed="g" y={70} radius={260} />
      <Quadruped kind="cat" position={CAT_BIG} yaw={CAT_YAW - 0.1} scale={22} sit headPitch={-0.42} headRoll={0.12} face={{ brow: "smug", eyeOpen: 0.8, look: [0.05, -0.35], blink }} wag={c.t * 0.5} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 city chaos (midday, dust)

/** The city with a park boulevard through x = 0 where the giants walk; pigeons on the tall roofs. */
const ROOF_BIRDS: { key: string; h: number }[] = [
  { key: "town:1:1:11", h: 17 },
  { key: "town:3:2:00", h: 18 },
  { key: "town:1:3:10", h: 15 },
  { key: "town:3:0:01", h: 16 },
];
const City: React.FC<{ t: number; dust?: number; birds?: boolean; sleepy?: boolean }> = ({ t, birds = true, sleepy = false }) => (
  <group>
    <CityGrid
      seed="town"
      blocks={5}
      block={14}
      skip={(bx) => bx === 2}
      modify={(sp) => {
        const b = ROOF_BIRDS.find((r) => r.key === sp.key);
        return { power: 0.3, ...(b ? { h: b.h, w: Math.max(sp.w ?? 3, 3.6), d: Math.max(sp.d ?? 3, 3.6) } : {}) };
      }}
    />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
      <planeGeometry args={[10, 90]} />
      <Flat color="#4F8F4A" />
    </mesh>
    {[-42, -40, 40, 42].map((z, i) => (
      <LeafyTree key={z} position={[i % 2 ? 3 : -3, 0, z]} scale={1.6} seed={`park${i}`} />
    ))}
    <Skyline radius={110} count={30} seed="townsky" arc={[0, Math.PI * 2]} power={0.3} />
    {birds
      ? ROOF_BIRDS.map((r, i) => {
          const [bx, bz, l] = r.key.split(":").slice(1);
          const lot = 4.4;
          const x = (Number(bx) - 2) * 14 + (Number(l[0]) - 0.5) * lot;
          const z = (Number(bz) - 2) * 14 + (Number(l[1]) - 0.5) * lot;
          return <Bird key={r.key} kind={i % 2 ? "crow" : "pigeon"} position={[x, r.h + 0.02, z]} yaw={i * 1.7} scale={4.2} peck={sleepy ? 0 : Math.max(0, Math.sin(t * 3 + i)) * 0.5} face={sleepy ? SLEEP : undefined} />;
        })
      : null}
  </group>
);

const c2City: ShotFn = (c) => {
  const cam = move({ position: [40, 44, 60], target: [2, 6, 2] }, { position: [36, 40, 54], target: [2, 6, 0] }, c);
  const dz = 14 - c.lt * 3.2;
  return (
    <Shot mood="day" camera={cam} fog={[70, 420]} shadowSize={60} dust={0.25}>
      <City t={c.t} />
      <Sky t={c.t} tint="day" seed="city" y={60} radius={240} />
      <Quadruped kind="dog" position={[0, 0, dz]} yaw={Math.PI} scale={12} walk={c.lt * 0.8} face={{ brow: "flat", mouth: 0.5 }} wag={c.t * 1.5} />
      {[0, 1, 2].map((i) => (
        <SmokeCluster key={i} position={[(i - 1) * 3, 0, dz + 6 - i * 4]} progress={clamp01(0.3 + c.lt * 0.25 + i * 0.1)} radius={3} seed={`cd${i}`} color="#B8A890" />
      ))}
    </Shot>
  );
};

/** A beetle the size of a house walks onto an office block: the roof caves in under it. */
const c2Beetle: ShotFn = (c) => {
  const cam = move({ position: [17, 9, 24], target: [0, 7.5, 0] }, { position: [15, 8.5, 21], target: [0, 7.5, 0] }, c);
  const sink = k01(c.lt, 0.25, 1.1) * 0.32;
  const H = 10;
  const top = H * (1 - sink);
  const hit = c.lt > 0.3;
  return (
    <Shot mood="day" camera={cam} fog={[60, 360]} shadowSize={30} dust={0.3} shake={hit && c.lt < 1.2 ? 0.08 : 0}>
      <Ground color={P.pavement} />
      <Skyline radius={70} count={26} seed="bsky" arc={[0, Math.PI * 2]} power={0.3} />
      <Sky t={c.t} tint="day" seed="beetle" />
      <Building position={[0, 0, 0]} w={11} d={11} h={H} color={P.bldgSlate} seed="crush" sink={sink} power={0.3} />
      <Building position={[-14, 0, -8]} w={6} d={6} h={18} color={P.bldgNavy} seed="crush2" power={0.3} />
      <Building position={[13, 0, -10]} w={6} d={7} h={14} color={P.bldgPurple} seed="crush3" power={0.3} />
      <Insect kind="beetle" position={[0, top + 0.02, 0.4]} yaw={0.5} scale={6} walk={c.lt * 0.6} face={{ brow: "flat", look: [0.2, -0.2] }} />
      {hit ? (
        <>
          <Debris origin={[5.6, top, 2]} t={c.lt - 0.3} count={18} speed={5} seed="crushd" color={P.bldgSlate} />
          <SmokeCluster position={[-6.5, top - 2, -3]} progress={k01(c.lt, 0.3, 1.6)} radius={3} seed="crushs" color="#9A8C80" />
          <SmokeCluster position={[6.5, top - 3, -4]} progress={k01(c.lt, 0.4, 1.6)} radius={2.6} seed="crushs2" color="#9A8C80" />
        </>
      ) : null}
    </Shot>
  );
};

/** Street level: a giant ant's legs stomp down the street; Slavoski runs for it. */
const c2Stomp: ShotFn = (c) => {
  const cam = move({ position: [8, 3.8, 32], target: [7, 6.2, -20] }, { position: [8.5, 3.6, 29], target: [7, 6.4, -20] }, c);
  const az = -58 + c.lt * 7;
  const stomp = Math.abs(Math.sin(c.lt * 2.4 * Math.PI * 2));
  return (
    <Shot mood="day" camera={cam} fog={[40, 320]} shadowSize={50} dust={0.35} shake={0.05 + (1 - stomp) * 0.06}>
      <BigStreet seed="stomp" day lamps={false} trees={false} />
      <Sky t={c.t} tint="day" seed="stomp" />
      <Insect kind="ant" position={[2, 0, az]} scale={40} walk={c.lt * 1.2} face={{ brow: "angry" }} />
      {[0, 1, 2].map((i) => (
        <SmokeCluster key={i} position={[i % 2 ? 20 : -16, 0, az + 14 - i * 14]} progress={clamp01(0.25 + ((c.lt * 0.9 + i * 0.3) % 1) * 0.7)} radius={4} seed={`st${i}`} color="#B8A890" />
      ))}
      <Hero pose={mergePose(walkPose(c.lt * 2.6, 1.3), { expression: "alarm", lean: 0.25, lShoulder: [-0.8, 0.3], rShoulder: [0.9, 0.3] })} position={[10.5, 0, 6 + c.lt * 5]} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 the square-cube law

/** "But here's the twist": Slavoski on the street, a fist up like "hang on". */
const c3Twist: ShotFn = (c) => {
  const cam = move({ position: [15.4, 4.0, 14.5], target: [16.4, 3.7, 4] }, { position: [15.8, 3.95, 12], target: [16.4, 3.75, 4] }, c);
  const raise = k01(c.lt, 0.1, 0.45);
  const pose = mergePose(REST, { expression: "awe", headPitch: 0.05, rShoulder: [0.6 + raise * 1.6, 0.25], rElbow: 0.4 + raise * 1.4, headYaw: 0.1 });
  return (
    <Shot mood="day" camera={cam} fog={[40, 320]} shadowSize={16} dust={0.25}>
      <BigStreet seed="twist" day />
      <Sky t={c.t} tint="day" seed="twist" />
      <Hero pose={pose} position={[16.4, 0, 4]} yaw={-0.12} />
      <Quadruped kind="dog" position={[0, 0, -130]} scale={14} walk={c.t * 0.5} face={{ brow: "worried", mouth: 0.6 }} />
    </Shot>
  );
};

/** The giant dog in the boulevard: legs trembling, panting, head sinking. */
const c3Wobble: ShotFn = (c) => {
  const cam = move({ position: [12, 7, 34], target: [0, 9, -6] }, { position: [10, 6.6, 30], target: [0, 8.6, -6] }, c);
  const tremble = noise1("wob", c.t * 6) * 0.25;
  return (
    <Shot mood="day" camera={cam} fog={[60, 380]} shadowSize={40} dust={0.3}>
      <City t={c.t} />
      <Sky t={c.t} tint="day" seed="city" y={60} radius={240} />
      <Quadruped
        kind="dog"
        position={[tremble, 0, -6]}
        yaw={0.35}
        scale={12}
        headPitch={-0.15 - k01(c.lt, 0.3, 1.8) * 0.35}
        headRoll={tremble * 0.3}
        face={{ brow: "worried", mouth: 0.45 + Math.abs(Math.sin(c.t * 8)) * 0.35, eyeOpen: 0.8 }}
      />
    </Shot>
  );
};

/** The diagram lab: a navy floor with a grid, studio light. */
const Lab: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <Flat color="#1B2A4A" />
    </mesh>
    {Array.from({ length: 41 }, (_, i) => (
      <React.Fragment key={i}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(i - 20) * 4, 0, 0]}>
          <planeGeometry args={[0.06, 160]} />
          <Flat color="#2E4470" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, (i - 20) * 4]}>
          <planeGeometry args={[160, 0.06]} />
          <Flat color="#2E4470" />
        </mesh>
      </React.Fragment>
    ))}
  </group>
);

/** Square-cube law: a cube doubled in height has 4× the cross-section but 8× the volume. */
const c3Law: ShotFn = (c) => {
  const cam = move({ position: [1.2, 7, 24], target: [0.4, 2.2, 0] }, { position: [0.8, 6.6, 22], target: [0.4, 2.2, 0] }, c);
  const big = 2 + k01(c.lt, 0.15, 0.7) * 2;
  const sf = startFrame(c);
  return (
    <Shot
      mood="night"
      stars={false}
      camera={cam}
      fog={false}
      shadowSize={12}
      overlay={
        <>
          <CardLine text="THE SQUARE-CUBE LAW" y={330} appearFrame={sf + 2} />
          {c.lt > 0.8 ? <CardLine text="2× TALLER = 8× HEAVIER" sub="BUT ONLY 4× STRONGER" y={1080} appearFrame={sf + 26} accent="#FF6A5A" /> : null}
        </>
      }
    >
      <Lab />
      <GridCube position={[-2.6, 0, 0]} size={2} n={1} color={P.amber} />
      <GridCube position={[2.4, 0, 0]} size={big} n={big > 3 ? 2 : 1} color="#7FB0E8" />
    </Shot>
  );
};

/** "Make an animal 100 times taller": a dog beside Slavoski grows until he's knee-high to its toes. */
const c3Grow: ShotFn = (c) => {
  const k = k01(c.lt, 0.25, 1.9);
  const scale = 1.35 * Math.pow(25 / 1.35, k);
  const cam = lerpCam({ position: [1, 4.2, 18], target: [1.5, 3, -2] }, { position: [8, 24, 96], target: [6, 15, -8] }, k01(c.lt, 0.2, 2.1));
  return (
    <Shot mood="night" stars={false} camera={cam} fog={false} shadowSize={60} overlay={<CardLine text="100× TALLER" y={330} appearFrame={startFrame(c) + 6} />}>
      <Lab />
      <Hero pose={mergePose(LOOK_UP, { headPitch: 0.2 + k * 0.5 })} position={[-3, 0, 0]} yaw={0.4} />
      {/* the front-right paw stays planted 3.8 from Slavoski; the body grows away from him */}
      <Quadruped kind="dog" position={[0.8 + 0.337 * scale, 0, 0.6 - 0.232 * scale]} yaw={-0.5} scale={scale} face={{ brow: "flat", look: [-0.2, 0.1] }} wag={c.t} />
    </Shot>
  );
};

/** "…its weight grows a MILLION times": a ×1,000,000 weight lands on the balance and slams it down. */
const balanceTilt = (lt: number, extra = 0) => -0.42 * backOut((lt - 0.42) / 0.35) - extra;
const c3Weight: ShotFn = (c) => {
  const cam = move({ position: [-24, 9, 36], target: [0, 6, 0] }, { position: [-21, 8.6, 33], target: [0, 6, 0] }, c);
  const drop = c.lt < 0.42 ? (1 - (c.lt / 0.42) ** 2) * 14 : 0;
  const tilt = c.lt < 0.42 ? 0 : balanceTilt(c.lt);
  return (
    <Shot mood="night" stars={false} camera={cam} fog={false} shadowSize={16} shake={c.lt > 0.42 && c.lt < 0.8 ? 0.08 : 0} overlay={c.lt > 0.45 ? <CardLine text="WEIGHT ×1,000,000" y={330} appearFrame={startFrame(c) + 13} /> : null}>
      <Lab />
      <Balance tilt={tilt} left={<Weight position={[0, drop, 0]} label="×1,000,000" size={1.05} />} />
    </Shot>
  );
};

/** "…but its bones only get 10,000 times stronger": the bone on the other pan barely matters, then cracks. */
const c3Bones: ShotFn = (c) => {
  const cam = move({ position: [-21, 8.6, 33], target: [0, 6, 0] }, { position: [-15, 9, 35], target: [1, 6.4, 0] }, c);
  const drop = c.lt < 0.3 ? (1 - (c.lt / 0.3) ** 2) * 10 : 0;
  const crack = k01(c.lt, 2.45, 2.75);
  const tilt = -0.42 - crack * 0.06;
  const sf = startFrame(c);
  return (
    <Shot
      mood="night"
      stars={false}
      camera={cam}
      fog={false}
      shadowSize={16}
      shake={crack > 0 && crack < 1 ? 0.05 : 0}
      overlay={
        <>
          <CardLine text="WEIGHT ×1,000,000" y={330} />
          {c.lt > 0.3 ? <CardLine text="BONES ×10,000" sub="100× TOO WEAK" y={1060} appearFrame={sf + 10} accent="#FF6A5A" /> : null}
        </>
      }
    >
      <Lab />
      <Balance tilt={tilt} left={<Weight position={[0, 0, 0]} label="×1,000,000" size={1.05} />} right={<Bone position={[0, 0.25 + drop, 0]} length={2.6} crack={crack} rotation={[0, 0.3, 0]} />} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 too heavy to live (savanna, golden hour)

const Savanna: React.FC<{ t: number; seed?: string }> = ({ t, seed = "sav" }) => (
  <group>
    <Ground color="#A8925A" size={1400} />
    <HillRing color="#7A6A48" radius={420} count={22} seed={seed} />
    {Array.from({ length: 14 }, (_, i) => {
      const a = random(`${seed}a${i}`) * Math.PI * 2;
      const r = 60 + random(`${seed}r${i}`) * 200;
      return (
        <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r - 40]} scale={[1.8, 1, 1.8]}>
          <LeafyTree position={[0, 0, 0]} scale={2.4} seed={`${seed}t${i}`} />
        </group>
      );
    })}
    <Sky t={t} tint="sunset" seed={`${seed}c`} y={70} radius={320} count={18} />
    <mesh position={[-160, 30, -520]}>
      <circleGeometry args={[26, 14]} />
      <Glow color="#FFD08A" fog={false} />
    </mesh>
    <Halo position={[-160, 30, -515]} size={180} color="#FFB070" opacity={0.45} />
  </group>
);

const ELE: V3 = [0, 0, -40];
const c4Elephant: ShotFn = (c) => {
  const cam = move({ position: [54, 6, 106], target: [0, 18, -40] }, { position: [50, 6, 100], target: [0, 18, -40] }, c);
  const wob = noise1("ele", c.t * 4) * 0.08;
  return (
    <Shot mood="sunset" camera={cam} fog={[150, 900]} shadowSize={110} keyDir={[-0.7, 0.35, -0.6]}>
      <Savanna t={c.t} />
      <Elephant position={ELE} yaw={0.55} scale={12} walk={c.lt * 0.35} collapse={0.05 + Math.max(0, wob)} face={{ brow: "worried", eyeOpen: 1.1 }} ears={0.2 + Math.sin(c.t * 2) * 0.1} />
    </Shot>
  );
};

/** The legs give: the elephant sinks onto its belly in a burst of dust. */
const c4Collapse: ShotFn = (c) => {
  const cam = move({ position: [-80, 11, 98], target: [4, 13, -40] }, { position: [-75, 10.5, 92], target: [4, 11, -40] }, c);
  const k = clamp01((c.lt - 0.08) / 0.75) ** 1.6;
  const landed = c.lt > 0.83;
  return (
    <Shot mood="sunset" camera={cam} fog={[150, 900]} shadowSize={110} keyDir={[-0.7, 0.35, -0.6]} shake={landed && c.lt < 1.4 ? 0.35 : 0}>
      <Savanna t={c.t} />
      <Elephant position={ELE} yaw={0.55} scale={12} collapse={k} trunk={c.lt < 0.6 ? 0.8 : 0.1} face={landed ? SLEEP : { brow: "worried", eyeOpen: 1.3, mouth: 0.6 }} ears={0.5} />
      {landed ? (
        <>
          <SmokeCluster position={[ELE[0] + 6, 0, ELE[2] + 12]} progress={k01(c.lt, 0.83, 2.2)} radius={10} count={12} seed="eled" color="#C2A878" rise={6} />
          <SmokeCluster position={[ELE[0] - 14, 0, ELE[2] - 3]} progress={k01(c.lt, 0.86, 2.2)} radius={9} count={10} seed="eled2" color="#C2A878" rise={5} />
          <Shockwave position={[ELE[0], 0.3, ELE[2]]} progress={k01(c.lt, 0.83, 1.5)} radius={45} color="#E8D2A0" />
        </>
      ) : null}
    </Shot>
  );
};

/** Giant birds couldn't fly: a crow the size of a building flaps and flaps and only hops. */
const c4Bird: ShotFn = (c) => {
  const cam = move({ position: [12, 2.2, 54], target: [-1, 7.5, -12] }, { position: [11, 2.2, 50], target: [-1, 7.5, -12] }, c);
  const hop = Math.max(0, Math.sin(c.lt * 5)) * 1.2;
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 800]} shadowSize={50} keyDir={[-0.7, 0.35, -0.6]}>
      <Savanna t={c.t} seed="sav2" />
      <Bird kind="crow" position={[-4, hop, -12]} yaw={0.8} scale={16} flap={1} flapT={c.lt * 0.6} headPitch={0.2} face={{ brow: "worried", eyeOpen: 1.2 }} />
      {[0, 1].map((i) => (
        <SmokeCluster key={i} position={[-4 + (i ? 9 : -9), 0, -10]} progress={clamp01(0.2 + ((c.lt * 0.8 + i * 0.4) % 1) * 0.6)} radius={5} seed={`bd${i}`} color="#C2A878" />
      ))}
      <Hero pose={mergePose(LOOK_UP, { headPitch: 0.35, expression: "worried" })} position={[7, 0, 18]} yaw={Math.PI + 0.45} />
    </Shot>
  );
};

/** Giant insects would suffocate: a huge ant slows on a dune, slumps, antennae drooping. */
const c4Ant: ShotFn = (c) => {
  const cam = move({ position: [24, 6, 42], target: [0, 4, 0] }, { position: [21, 5.5, 37], target: [0, 4, 0] }, c);
  const curl = k01(c.lt, 0.55, 1.8);
  const walk = c.lt * 0.9 * (1 - curl);
  return (
    <Shot mood="sunset" camera={cam} fog={[120, 800]} shadowSize={40} keyDir={[-0.7, 0.35, -0.6]} overlay={<CardLine text="NOT ENOUGH OXYGEN" sub="INSECTS BREATHE THROUGH TINY TUBES" y={330} appearFrame={startFrame(c) + 8} />}>
      <Savanna t={c.t} seed="sav3" />
      <Insect kind="ant" position={[0, 0, 0]} yaw={0.95} scale={16} walk={walk} curl={curl} face={{ brow: "worried", blink: curl > 0.85 ? 1 : 0 }} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 saved by water (overcast ocean)

const c5Whale: ShotFn = (c) => {
  const cam = move({ position: [240, 130, 250], target: [0, 0, -20] }, { position: [220, 118, 228], target: [0, 0, -10] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[260, 1100]} shadowSize={260}>
      <Sea t={c.t} size={2400} color="#2E5066" />
      <Sky t={c.t} tint="overcast" seed="sea" y={90} radius={500} count={20} />
      <Whale position={[0, -13, -40 + c.lt * 12]} scale={55} swim={c.lt * 0.35} />
      <ContainerShip position={[90, 0, 70]} yaw={0.2} t={c.t} />
      <ContainerShip position={[-120, 0, -160]} yaw={-0.4} t={c.t} />
    </Shot>
  );
};

/** Cross-section: the whale floats, half under a see-through sea, buoyancy arrows pushing it up. */
const c5Float: ShotFn = (c) => {
  const cam = move({ position: [28, 4, 32], target: [0, -1.5, 0] }, { position: [25, 3.5, 28], target: [0, -1.5, 0] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[60, 300]} shadowSize={30} overlay={<CardLine text="WATER HOLDS THEM UP" y={330} appearFrame={startFrame(c) + 6} />}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -22, 0]}>
        <planeGeometry args={[600, 600]} />
        <Flat color="#123048" />
      </mesh>
      <Whale position={[0, -1.2 + Math.sin(c.t * 1.2) * 0.12, 0]} yaw={Math.PI / 2 - 0.25} scale={5} swim={c.lt * 0.4} />
      {[-8, -4, 0, 4, 8].map((x, i) => (
        <UpArrow key={x} position={[x * Math.cos(0.25), -9.2 - (i % 2) * 0.8, x * Math.sin(0.25)]} size={1.4} t={c.t} />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} renderOrder={5}>
        <planeGeometry args={[600, 600]} />
        <meshLambertMaterial color="#2E6A8E" transparent opacity={0.55} flatShading depthWrite={false} />
      </mesh>
      <Sky t={c.t} tint="overcast" seed="float" y={40} radius={200} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 collapse (rainy night)

const CHAIN = ["PLANTS", "INSECTS", "BIRDS", "FOXES", "WOLVES", "US"];
const c6Dominoes: ShotFn = (c) => {
  const cam = move({ position: [-20, 9, 24], target: [7.5, 2.5, 4] }, { position: [-18.5, 8.6, 22.5], target: [8, 2.5, 4] }, c);
  const last = (CHAIN.length - 1) * 2.4;
  const tt = c.lt - 0.3;
  const hit = tt > 1.2;
  return (
    <Shot mood="storm" camera={cam} fog={[18, 160]} shadowSize={16} stars={false}>
      <BigStreet seed="dom" />
      <Rain center={[5, 6, 12]} size={[30, 16, 20]} t={c.t} count={600} seed="domr" thickness={0.03} opacity={0.5} />
      <Dominoes labels={CHAIN} t={tt} position={[0, 0, 4]} standLast highlight={CHAIN.length - 1} />
      <Hero pose={hit ? mergePose(ALARM, { headPitch: 0.1, headYaw: -0.3 }) : mergePose(REST, { expression: "worried", headYaw: -0.5 })} position={[last + 1.4, 0, 6.9]} yaw={-Math.PI / 2 + 0.6} />
    </Shot>
  );
};

/** Rotting remains: a fallen giant in a rainy field, a murky stream running to the reservoir. */
const c6Remains: ShotFn = (c) => {
  const cam = move({ position: [30, 10, 42], target: [0, 3, -8] }, { position: [28, 9.5, 39], target: [0, 3, -8] }, c);
  return (
    <Shot mood="storm" camera={cam} fog={[30, 260]} shadowSize={40} stars={false}>
      <Ground color="#2E3A2E" size={900} />
      <HillRing color="#1E2A26" radius={200} seed="rf" />
      <Elephant position={[-4, 0, -14]} yaw={0.9} scale={9} collapse={1} face={SLEEP} />
      <SmokeCluster position={[-2, 6, -10]} progress={0.4 + c.lt * 0.2} radius={9} count={8} seed="stink" color="#6A7A4A" rise={4} />
      {/* murky stream to the reservoir */}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0.5 + Math.sin(i) * 0.2]} position={[4 + i * 1.6, 0.02, -2 + i * 2.6]}>
          <planeGeometry args={[1.6, 3.4]} />
          <Flat color="#5A5A30" />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[20, 0.03, 22]}>
        <circleGeometry args={[14, 9]} />
        <Flat color="#3E4A30" />
      </mesh>
      <Rain center={[8, 8, 14]} size={[40, 20, 30]} t={c.t} count={600} seed="rfr" thickness={0.04} opacity={0.5} />
    </Shot>
  );
};

/** Home: the tap runs brown. Slavoski holds up the glass, worried. */
const TAP_HERO: V3 = [0.2, 0, 0.6];
const TAP_YAW = -0.25;
const TAP_POSE = (() => {
  const base = mergePose(REST, { expression: "worried", headYaw: -0.15, headPitch: 0.0 });
  const [lx, ly, lz] = [-0.55, 2.6, 0.8];
  const target: V3 = [TAP_HERO[0] + lx * Math.cos(TAP_YAW) + lz * Math.sin(TAP_YAW), ly, TAP_HERO[2] - lx * Math.sin(TAP_YAW) + lz * Math.cos(TAP_YAW)];
  return reach(base, "r", target, { position: TAP_HERO, yaw: TAP_YAW }).pose;
})();
const TAP_GLASS = handPosition(TAP_POSE, "r", TAP_HERO, TAP_YAW);
const c6Tap: ShotFn = (c) => {
  const cam = move({ position: [-3, 4.2, 9], target: [0.5, 3.3, -0.6] }, { position: [-2.6, 4.1, 8], target: [0.5, 3.3, -0.6] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={10} stars={false} light={0.7}>
      <Kitchen t={c.t} />
      <Hero pose={TAP_POSE} position={TAP_HERO} yaw={TAP_YAW} />
      <Glass position={[TAP_GLASS[0], TAP_GLASS[1] + 0.2, TAP_GLASS[2]]} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 07 the real threat (grey dawn)

/** Hiding behind a car while the giant cat prowls down the street. */
const c7Hide: ShotFn = (c) => {
  const cam = move({ position: [18, 3, 31], target: [-1, 6, -40] }, { position: [17.5, 3, 29], target: [-1, 6.2, -40] }, c);
  const cz = -48 + c.lt * 4;
  return (
    <Shot mood="dawn" camera={cam} fog={[40, 320]} shadowSize={30} dust={0.15} light={0.9}>
      <BigStreet seed="prowl" day />
      <Sky t={c.t} tint="dawn" seed="prowl" />
      <group scale={CITY}>
        <Car position={[3.55, 0, 2.2]} yaw={Math.PI / 2 + 0.2} color={P.carTeal} lights={false} />
      </group>
      <Hero pose={CROUCH} position={[13, 0, 13.4]} yaw={Math.PI - 0.2} />
      <Quadruped kind="cat" position={[-2, 0, cz]} yaw={0.08} scale={15} walk={c.lt * 0.45} headPitch={-0.25} face={{ ...ANGRY, look: [0.15, -0.2] }} />
    </Shot>
  );
};

/** The cat's head comes down at him, mouth open. */
const c7Jaws: ShotFn = (c) => {
  const cam = move({ position: [17, 2.8, 16], target: [2.5, 5.5, -8] }, { position: [16, 2.8, 14.5], target: [2.5, 5.5, -8] }, c);
  const lower = k01(c.lt, 0.05, 0.9);
  return (
    <Shot mood="dawn" camera={cam} fog={[40, 320]} shadowSize={30} dust={0.15} light={0.9} shake={0.03}>
      <BigStreet seed="prowl" day />
      <Sky t={c.t} tint="dawn" seed="prowl" />
      <Quadruped kind="cat" position={[-3, 0, -22]} yaw={0.15} scale={15} headPitch={-0.2 - lower * 0.45} face={{ brow: "angry", mouth: 0.2 + lower * 0.7, eyeOpen: 1.2 }} />
      <Hero pose={mergePose(ALARM, { headPitch: 0.5, headYaw: -0.2 })} position={[4, 0, 3]} yaw={Math.PI + 0.35} />
    </Shot>
  );
};

/** …but the cat is exhausted: it sits down heavily, eyes drooping. Slavoski lowers his arms. */
const c7Tired: ShotFn = (c) => {
  const cam = move({ position: [18, 6, 36], target: [-1, 8, -16] }, { position: [17, 5.8, 33], target: [-1, 8, -16] }, c);
  const droop = k01(c.lt, 0.2, 1.4);
  return (
    <Shot mood="dawn" camera={cam} fog={[40, 320]} shadowSize={34} dust={0.15} light={0.9}>
      <BigStreet seed="prowl" day />
      <Sky t={c.t} tint="dawn" seed="prowl" />
      <Quadruped kind="cat" position={[-3, 0, -24]} yaw={0.15} scale={15} sit headPitch={-0.1 - droop * 0.35} face={{ brow: "worried", eyeOpen: 1 - droop * 0.65, mouth: 0.3 }} />
      <Hero pose={mergePose(REST, { expression: "worried", headPitch: 0.35 })} position={[4, 0, 3]} yaw={Math.PI + 0.35} />
    </Shot>
  );
};

/** The quiet city at dawn: giants slumped in the streets and on the roofs. */
const c7Quiet: ShotFn = (c) => {
  const cam = move({ position: [28, 54, 48], target: [0, 0, -14] }, { position: [25, 56, 44], target: [0, 0, -16] }, c);
  return (
    <Shot mood="dawn" camera={cam} fog={[70, 420]} shadowSize={60} dust={0.2} light={0.85}>
      <City t={c.t} sleepy />
      <Sky t={c.t} tint="dawn" seed="quiet" y={60} radius={240} />
      <Elephant position={[0, 0, -26]} yaw={0.2} scale={4.6} collapse={1} face={SLEEP} />
      <Quadruped kind="dog" position={[0, 0, 12]} yaw={2.6} scale={10} sit headPitch={-0.4} face={SLEEP} />
    </Shot>
  );
};

/** Slavoski on a hill above a valley of fallen giants; the camera rises and pulls away. */
const c7End: ShotFn = (c) => {
  const k = k01(c.lt, 0, 4.4);
  const cam = lerpCam({ position: [0.8, 5.2, 13], target: [0, 4.4, -30] }, { position: [6, 15, 40], target: [0, 2, -60] }, k);
  return (
    <Shot mood="dawn" camera={cam} fog={[80, 620]} shadowSize={60} light={0.85}>
      <Ground color="#5E6A52" size={1400} />
      <HillRing color="#47533F" radius={420} count={22} seed="end" />
      <mesh position={[0, -40, 0]} scale={[1.4, 1, 1]} receiveShadow>
        <IcoG args={[42, 1]} />
        <Flat color="#6A765A" />
      </mesh>
      <Hero pose={mergePose(REST, { expression: "worried", headPitch: -0.1 })} position={[0, 1.9, 0]} yaw={Math.PI} />
      <Elephant position={[-50, 0, -200]} yaw={1.1} scale={12} collapse={1} face={SLEEP} />
      <Quadruped kind="dog" position={[60, 0, -200]} yaw={-0.8} scale={30} sit headPitch={-0.45} face={SLEEP} />
      <Quadruped kind="cow" position={[-110, 0, -260]} yaw={0.6} scale={30} headPitch={-0.5} face={SLEEP} />
      <Bird kind="crow" position={[30, 0, -110]} yaw={-1.9} scale={14} peck={0.9} face={SLEEP} />
      <Sky t={c.t} tint="dawn" seed="end" y={70} radius={360} count={18} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Shorts cover: Slavoski on his lawn, arms up, his cat towering over the house. */
export const thumbShot: ShotFn = () => {
  const cam: CameraSpec = { position: [3, 1.2, 46], target: [5, 13.8, -20] };
  return (
    <Shot mood="day" camera={cam} fog={[70, 460]} shadowSize={50}>
      <Garden />
      <Sky t={0} tint="day" seed="g" y={70} radius={260} />
      <Hero pose={mergePose(ALARM, { headPitch: 0.4 })} position={[1.5, 0, 24]} yaw={0.25} />
      <Insect kind="ant" position={[5.2, 0, 27]} yaw={-0.5} scale={2.4} face={{ brow: "flat", look: [0.2, 0.2] }} />
      <Quadruped kind="cat" position={CAT_BIG} yaw={CAT_YAW} scale={22} sit headPitch={-0.3} face={{ ...CAT_HAPPY, look: [0.1, -0.3] }} />
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldAnt },
    { cue: "Earth", fn: coldGarden },
    { cue: "100 times", fn: coldPop },
    { cue: "except humans", fn: coldHumans },
  ],
  c1: [
    { cue: null, fn: c1Seconds },
    { cue: "ants", fn: c1Ants },
    { cue: "spiders", fn: c1Spider },
    { cue: "and your cat", fn: c1Cat },
    { cue: "than your house", fn: c1CatFace },
  ],
  c2: [
    { cue: null, fn: c2City },
    { cue: "as insects", fn: c2Beetle },
    { cue: "just by moving", fn: c2Stomp },
  ],
  c3: [
    { cue: null, fn: c3Twist },
    { cue: "most of them", fn: c3Wobble },
    { cue: "Because of", fn: c3Law },
    { cue: "Make an animal", fn: c3Grow },
    { cue: "and its weight", fn: c3Weight },
    { cue: "but its bones", fn: c3Bones },
  ],
  c4: [
    { cue: null, fn: c4Elephant },
    { cue: "under their own", fn: c4Collapse },
    { cue: "Giant birds", fn: c4Bird },
    { cue: "Giant insects", fn: c4Ant },
  ],
  c5: [
    { cue: null, fn: c5Whale },
    { cue: "because water", fn: c5Float },
  ],
  c6: [
    { cue: null, fn: c6Dominoes },
    { cue: "and rotting", fn: c6Remains },
    { cue: "would poison", fn: c6Tap },
  ],
  c7: [
    { cue: null, fn: c7Hide },
    { cue: "giant predators", fn: c7Jaws },
    { cue: "But the biggest", fn: c7Tired },
    { cue: "animals surviving", fn: c7Quiet },
    { cue: "It would be", fn: c7End },
  ],
};
