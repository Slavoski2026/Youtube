/**
 * Shots for "What If You Woke Up Age 10 With ALL Your Memories?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook opens on a ringing alarm clock in a sunny childhood bedroom (not on Earth).
 * Arc: sunny morning → bright school day → rainy night → golden sunset → grey playground →
 * rainy dusk street → night in the empty mansion → twilight between two doors.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Car, Lamp, StreetSet } from "../../slavoski/city";
import { BoxG, CylG, IcoG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { crowdLook, KID, KID_SCALE, kidLook, type HeroLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Clouds, LeafyTree, Rain } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { handPosition, headPosition, Hero, mergePose, reach, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel, ScreenHtml } from "../../slavoski/screens";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { wordAt, type CuedShot } from "../../slavoski/timeline";
import { PalmTree } from "../gta-24h/props";
import { HillRing, House } from "../no-work-2036/props";
import { CITY, PHONE, Phone3D } from "../ww3-countdown/props";
import {
  ArmIn,
  Backpack,
  BananaPeel,
  BED,
  BellClock,
  Bench,
  BENCH_TOP,
  Classroom,
  clockTop,
  CoinBurst,
  COUCH,
  CRT_SCREEN,
  CRT,
  crouchPose,
  DESK,
  DESKS,
  Dominoes,
  Doorway,
  drawBoard,
  drawCrypto,
  drawMemory,
  drawTest,
  EmptyHall,
  Glasses,
  KCHAIR_TOP,
  KDESK,
  KidBedroom,
  Mallet,
  Mansion,
  MansionGrounds,
  Mist,
  MoneyRain,
  MY_DESK,
  NIGHTSTAND,
  PiggyBank,
  PIGGY_AT,
  Playground,
  Pool,
  Railing,
  SchoolFront,
  seatedPose,
  Strut,
  Sunbeam,
  Umbrella,
  CHAIR,
  type MemoryKind,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const lin = (lt: number, a: number, b: number) => clamp01((lt - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

const Shot: React.FC<{ children: React.ReactNode; overlay?: React.ReactNode } & React.ComponentProps<typeof Stage>> = ({ children, overlay, ...stage }) => (
  <AbsoluteFill>
    <Stage {...stage}>{children}</Stage>
    {overlay}
  </AbsoluteFill>
);

/** Kit street ×3.5 so it matches Slavoski (road |x| < 12.25, pavements to 21.35). */
const BigStreet: React.FC<React.ComponentProps<typeof StreetSet>> = (props) => (
  <group scale={CITY}>
    <StreetSet {...props} />
  </group>
);

const CLOUD = { day: "#F4F6FA", sunset: "#F7C0A0", overcast: "#AEB6C2", storm: "#3E4656", dawn: "#C9B8D6" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** Reach for a hero drawn at `scale` (the kit's reach works unscaled: scale the target around the root). */
const reachAt = (pose: Pose, side: "l" | "r", target: V3, position: V3, yaw: number, scale = 1): Pose => {
  const local: V3 = [position[0] + (target[0] - position[0]) / scale, position[1] + (target[1] - position[1]) / scale, position[2] + (target[2] - position[2]) / scale];
  return reach(pose, side, local, { position, yaw }).pose;
};

/** Seconds since a phrase was spoken (for effects that run across several shots). */
const since = (c: ShotCtx, phrase: string, from: number, fallback: number) => c.t - wordAt(c.words, phrase, from, fallback);

// ================================================================ cold open: the hook

const CLOCK_AT: V3 = [NIGHTSTAND.x, NIGHTSTAND.top, NIGHTSTAND.z];
const SLAM = 0.52;

/** 0 s: the alarm clock rings on the nightstand… a small fist slams down on it. */
const coldClock: ShotFn = (c) => {
  const cam = move({ position: [1.75, 1.85, -1.45], target: [1.1, 1.5, -4.2] }, { position: [1.65, 1.8, -1.75], target: [1.1, 1.52, -4.2] }, c);
  const ring = c.lt < SLAM ? 1 : 0;
  const fistTop: V3 = [CLOCK_AT[0] + 0.02, CLOCK_AT[1] + clockTop() + 0.16, CLOCK_AT[2]];
  const k = k01(c.lt, SLAM - 0.24, SLAM);
  const fist = mixV([fistTop[0] + 0.9, fistTop[1] + 1.3, fistTop[2] + 0.9], fistTop, k);
  const from: V3 = [fist[0] + 1.0, fist[1] + 0.75, fist[2] + 1.2];
  const thump = c.lt > SLAM ? Math.max(0, 1 - (c.lt - SLAM) / 0.25) : 0;
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.75, 0.25]} shadowSize={12} shake={0.025 * thump}>
      <KidBedroom />
      <Sunbeam />
      <BellClock position={CLOCK_AT} t={c.t} ring={ring} />
      {c.lt > SLAM - 0.26 ? <ArmIn from={from} fist={fist} r={0.15} /> : null}
    </Shot>
  );
};

/** Kid's sitting-in-bed root and pose. */
const BED_KID: V3 = [BED.x, 0, BED.headZ + 1.55];
const inBed = (over: Partial<Pose> = {}): Pose =>
  mergePose(REST, {
    lHip: [1.5, 0.05],
    rHip: [1.5, 0.05],
    lKnee: 0.05,
    rKnee: 0.05,
    bob: BED.mattressTop / KID_SCALE + 0.17 - 1.55,
    ...over,
  });

/** "You're 10 years old again…": he sits up and stretches, then freezes. Title comes in here. */
const coldSitUp: ShotFn = (c) => {
  const cam = move({ position: [8.6, 5.6, 7.6], target: [2.0, 2.6, -2.6] }, { position: [8.0, 5.2, 6.6], target: [2.2, 2.4, -2.8] }, c);
  const up = k01(c.lt, 0, 0.35);
  const stretch = k01(c.lt, 0.15, 0.45) * (1 - k01(c.lt, 0.75, 1.0));
  const look = k01(c.lt, 0.85, 1.05);
  const pose = inBed({
    lean: mix(-0.45, 0.08, up) + look * 0.12,
    lShoulder: [mix(0.3, 0.5, look), mix(0.2, 2.45, stretch)],
    rShoulder: [mix(0.3, 0.5, look), mix(0.2, 2.45, stretch)],
    lElbow: mix(0.4, 1.0, look),
    rElbow: mix(0.4, 1.0, look),
    headPitch: mix(0.15, -0.45, look),
    expression: look > 0.5 ? "alarm" : stretch > 0.3 ? "relief" : "neutral",
    blink: stretch > 0.3 && stretch < 0.9 ? 1 : 0,
  });
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.75, 0.25]} shadowSize={14}>
      <KidBedroom />
      <Sunbeam />
      <BellClock position={CLOCK_AT} t={c.t} />
      <Hero pose={pose} position={BED_KID} scale={KID_SCALE} look={KID} />
    </Shot>
  );
};

/** "…but you remember": he stares at his tiny hands. */
const coldHands: ShotFn = (c) => {
  const head = headPosition(inBed({ lean: 0.2 }), BED_KID, 0, KID_SCALE, KID);
  const cam = move({ position: [head[0] + 0.6, head[1] + 0.1, head[2] + 5.4], target: [head[0], head[1] - 0.05, head[2]] }, { position: [head[0] + 0.45, head[1] + 0.1, head[2] + 4.9], target: [head[0], head[1] - 0.04, head[2]] }, c);
  const wig = Math.sin(c.lt * 16) * 0.08;
  const pose = inBed({
    lean: 0.2,
    lShoulder: [1.25 + wig, 0.12],
    rShoulder: [1.25 - wig, 0.12],
    lElbow: 1.2,
    rElbow: 1.2,
    headPitch: -0.42,
    expression: "alarm",
  });
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.75, 0.25]} shadowSize={8} shake={0.012}>
      <KidBedroom />
      <Sunbeam />
      <Hero pose={pose} position={BED_KID} scale={KID_SCALE} look={KID} />
    </Shot>
  );
};

/** "…everything.": memories of a whole life stream into his head. */
const MEMS: { kind: MemoryKind; label: string; x: number; y: number }[] = [
  { kind: "exam", label: "EXAMS", x: -1.0, y: 0.95 },
  { kind: "chart", label: "PRICES", x: 1.0, y: 0.95 },
  { kind: "score", label: "SCORES", x: -1.1, y: 0.1 },
  { kind: "year", label: "2026", x: 1.1, y: 0.3 },
  { kind: "face", label: "FRIENDS", x: -0.4, y: 1.3 },
  { kind: "car", label: "FIRST CAR", x: 0.5, y: 1.35 },
];
const coldMemories: ShotFn = (c) => {
  const pose = inBed({ lean: 0.1, headPitch: 0.12, expression: "awe", lShoulder: [0.2, 0.15], rShoulder: [0.2, 0.15] });
  const head = headPosition(pose, BED_KID, 0, KID_SCALE, KID);
  const cam = move({ position: [head[0] + 1.5, head[1] + 0.1, head[2] + 6.2], target: [head[0] - 0.05, head[1] + 0.38, head[2]] }, { position: [head[0] + 1.2, head[1] + 0.1, head[2] + 5.5], target: [head[0] - 0.05, head[1] + 0.36, head[2]] }, c);
  const glow = MEMS.reduce((acc, _m, i) => acc + Math.max(0, 1 - Math.abs(c.lt - (0.45 + i * 0.12)) / 0.15), 0);
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.75, 0.25]} shadowSize={8}>
      <KidBedroom />
      <Sunbeam />
      <Hero pose={pose} position={BED_KID} scale={KID_SCALE} look={KID} />
      {MEMS.map((m, i) => {
        const k = k01(c.lt, i * 0.12 - 0.05, i * 0.12 + 0.5);
        if (k >= 1) return null;
        const start: V3 = [head[0] + m.x, head[1] + m.y, head[2] + 0.3];
        const end: V3 = [head[0], head[1] + 0.62, head[2] + 0.05];
        const p = mixV(start, end, k);
        const s = mix(0.5, 0.05, k);
        return (
          <group key={i} position={p} rotation={[0, 0.25 + (1 - k) * (m.x > 0 ? -0.3 : 0.3), (i % 2 ? 0.12 : -0.1) * (1 - k)]} scale={s}>
            <CanvasPanel position={[0, 0, 0]} w={0.95} h={1.15} px={240} draw={drawMemory(m.kind, m.label)} fog={false} />
          </group>
        );
      })}
      <Halo position={[head[0], head[1] + 0.2, head[2] + 0.2]} size={2.4 + glow * 1.5} color="#FFE6B0" opacity={0.15 + glow * 0.25} />
    </Shot>
  );
};

// ================================================================ 01 day one (bright school day)

const KIDS_IN: { from: V3; to: V3; seed: number }[] = [
  { from: [-6, 0, 6], to: [-1.0, 0, -1.6], seed: 3 },
  { from: [-9, 0, 9], to: [-2.6, 0, 0.6], seed: 8 },
  { from: [5, 0, 3], to: [1.2, 0, -1.4], seed: 12 },
  { from: [9, 0, 8], to: [3.4, 0, 0.8], seed: 17 },
];

const SchoolYard: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <Flat color="#4F8F4A" />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 4]} receiveShadow>
      <planeGeometry args={[60, 26]} />
      <Flat color="#6A6E78" />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 6]} receiveShadow>
      <planeGeometry args={[5, 22]} />
      <Flat color="#B8AE98" />
    </mesh>
    <SchoolFront position={[0, 0, -6]} />
    <Railing x0={-30} x1={30} z={17} h={1.8} gap={[-3.5, 3.5]} />
    {[-24, -16, 16, 24].map((x, i) => (
      <LeafyTree key={x} position={[x, 0, 12 - (i % 2) * 3]} scale={2.6} seed={`yard${i}`} />
    ))}
    {[-60, -40, 40, 60].map((x, i) => (
      <LeafyTree key={`b${x}`} position={[x, 0, -16 - (i % 2) * 6]} scale={3.2} seed={`yb${i}`} />
    ))}
    <HillRing radius={220} color="#5A8A5E" seed="schoolhills" />
    <Sky t={t} tint="day" seed="school" y={60} radius={180} />
  </group>
);

/** "Day one: back at school." Kid Slavoski strides in with his backpack, very sure of himself. */
const c1School: ShotFn = (c) => {
  const cam = move({ position: [0.4, 3.0, 24], target: [0.9, 4.4, -2] }, { position: [0.7, 3.1, 22.2], target: [1.0, 4.5, -2] }, c);
  const me: V3 = [mix(7.2, 3.0, lin(c.lt, 0, 2.2)), 0, mix(8.2, 5.4, lin(c.lt, 0, 2.2))];
  const yaw = Math.atan2(-4.2, -2.8);
  const pose = mergePose(walkPose(c.lt * 1.6, 0.9), { expression: "smile", headYaw: 0.45, headRoll: 0.08 });
  return (
    <Shot mood="day" camera={cam} fog={[60, 320]} shadowSize={28}>
      <SchoolYard t={c.t} />
      {KIDS_IN.map((k, i) => {
        const u = lin(c.lt + i * 0.25, 0, 3.4);
        const p = mixV(k.from, k.to, u);
        const kyaw = Math.atan2(k.to[0] - k.from[0], k.to[2] - k.from[2]);
        return (
          <React.Fragment key={i}>
            <Hero pose={walkPose(c.lt * 1.5 + i * 0.3, 0.8)} position={p} yaw={kyaw} scale={KID_SCALE} look={kidLook(crowdLook(k.seed))} />
            <Backpack position={p} yaw={kyaw} lean={0.04} color={["#C8372D", "#5A4A78", "#2F7A5A", "#E8C24A"][i]} />
          </React.Fragment>
        );
      })}
      <Hero pose={pose} position={me} yaw={yaw} scale={KID_SCALE} look={KID} />
      <Backpack position={me} yaw={yaw} lean={0.05} />
    </Shot>
  );
};

const TEACHER_LOOK: HeroLook = { skin: "#E0AC84", skinShade: "#C48E68", hair: "#8A8A8A", jacket: "#3A6A4A", jacketShade: "#2E583C", zipper: "#E8E4DA", jeans: "#4A4038", shoe: "#2A2A30" };
const TEACHER: V3 = [-2.6, 0, -5.0];
const kidAt = (d: V3): V3 => [d[0], 0, d[2] + 1.15];
const ME = kidAt(MY_DESK);
const handUp = (lt: number, at: number) => {
  const k = clamp01((lt - at) / 0.12);
  const over = k >= 1 ? Math.sin(Math.min(1, (lt - at - 0.12) / 0.25) * Math.PI) * 0.12 : 0;
  return { rShoulder: [mix(0.35, 0.25, k), mix(0.1, 2.75, k) + over] as [number, number], rElbow: mix(0.9, 0.1, k) };
};

/** Classmates in their seats (everyone but Slavoski). `look` turns heads toward him. */
const Classmates: React.FC<{ t: number; look?: number }> = ({ t, look = 0 }) => (
  <>
    {DESKS.filter((d) => d[0] !== MY_DESK[0] || d[2] !== MY_DESK[2]).map((d, i) => {
      const p = kidAt(d);
      const toMe = Math.atan2(ME[0] - p[0], ME[2] - p[2]) - Math.PI;
      const yawTo = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(toMe), Math.cos(toMe))));
      const pose = seatedPose(KCHAIR_TOP, KID_SCALE, {
        headYaw: -yawTo * look,
        headPitch: Math.sin(t * 0.7 + i) * 0.05,
        expression: look > 0.5 ? (i % 2 ? "awe" : "alarm") : "neutral",
        lShoulder: [0.7, 0.05],
        rShoulder: [0.7, 0.05],
        lElbow: 0.9,
        rElbow: 0.9,
      });
      return <Hero key={i} pose={pose} position={p} yaw={Math.PI} scale={KID_SCALE} look={kidLook(crowdLook(20 + i * 3))} />;
    })}
  </>
);

const BOARD_LINES = ["7 × 8 = 56", "√144 = 12", "E = mc²"];

/** "You already know every answer." His hand shoots up, from the teacher's side of the room. */
const c1Class: ShotFn = (c) => {
  const cam = move({ position: [-5.6, 5.4, -6.2], target: [0.8, 2.2, 3.4] }, { position: [-5.0, 5.2, -5.9], target: [0.6, 2.1, 3.0] }, c);
  const me = seatedPose(KCHAIR_TOP, KID_SCALE, { ...handUp(c.lt, 0.18), lShoulder: [0.7, 0.05], lElbow: 0.9, expression: c.lt > 0.25 ? "smile" : "neutral", headPitch: 0.1 });
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.9, 0.2]} shadowSize={14}>
      <Classroom board={drawBoard(BOARD_LINES, 0.6)} />
      <Classmates t={c.t} />
      <Hero pose={me} position={ME} yaw={Math.PI} scale={KID_SCALE} look={KID} />
      <Hero pose={mergePose(REST, { headPitch: -0.1, rShoulder: [0.5, 0.1], rElbow: 1.0 })} position={TEACHER} yaw={0.35} look={TEACHER_LOOK} />
    </Shot>
  );
};

/** "…every answer": over his shoulder, the board fills with right answers and ticks. */
const c1Board: ShotFn = (c) => {
  // between his row and the row behind, so his raised hand is in the foreground
  const cam = move({ position: [1.1, 3.95, 5.1], target: [0.1, 3.95, -6.9] }, { position: [1.0, 3.95, 4.5], target: [0.1, 4.0, -6.9] }, c);
  const me = seatedPose(KCHAIR_TOP, KID_SCALE, { ...handUp(1, 0), lShoulder: [0.7, 0.05], lElbow: 0.9, headPitch: 0.25 });
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.9, 0.2]} shadowSize={14}>
      <Classroom board={drawBoard(BOARD_LINES, 0.6 + c.lt * 2.6)} />
      <Classmates t={c.t} />
      <Hero pose={me} position={ME} yaw={Math.PI} scale={KID_SCALE} look={KID} />
    </Shot>
  );
};

/** "Your teacher thinks…": her jaw drops; the chalk falls out of her hand. */
const c1Teacher: ShotFn = (c) => {
  const pose = mergePose(REST, {
    expression: c.lt < 0.3 ? "awe" : "shock",
    headPitch: -0.12,
    headRoll: c.lt > 0.3 ? -0.06 : 0,
    rShoulder: [0.75, 0.1],
    rElbow: 1.15,
    lShoulder: [0.1, 0.12],
  });
  const head = headPosition(pose, TEACHER, 0.35);
  const hand = handPosition(pose, "r", TEACHER, 0.35);
  const cam = move({ position: [head[0] + 1.3, head[1] - 0.35, head[2] + 3.2], target: [head[0] + 0.1, head[1] - 0.25, head[2]] }, { position: [head[0] + 1.1, head[1] - 0.32, head[2] + 2.7], target: [head[0] + 0.1, head[1] - 0.25, head[2]] }, c);
  const drop = Math.max(0, c.lt - 0.35);
  const chalkY = Math.max(0.05, hand[1] + 0.05 - 4.9 * drop * drop);
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.9, 0.4]} shadowSize={10}>
      <Classroom board={drawBoard(BOARD_LINES, 3)} />
      <Hero pose={pose} position={TEACHER} yaw={0.35} look={TEACHER_LOOK} />
      <Glasses head={head} yaw={0.35} />
      <mesh position={[hand[0] + 0.05, chalkY + 0.18, hand[2] + 0.1 + drop * 0.3]} rotation={[drop * 9, 0, drop * 6]}>
        <BoxG args={[0.07, 0.3, 0.07]} />
        <Flat color="#F2F0E6" />
      </mesh>
    </Shot>
  );
};

/** "…a genius.": A+ on his desk, the class staring, Slavoski unbearably smug. */
const c1Genius: ShotFn = (c) => {
  const pose = seatedPose(KCHAIR_TOP, KID_SCALE, { expression: "smile", headRoll: 0.16, headPitch: 0.12, lShoulder: [0.75, 0.05], rShoulder: [0.75, 0.05], lElbow: 1.0, rElbow: 1.0, lean: -0.05 });
  const head = headPosition(pose, ME, Math.PI, KID_SCALE, KID);
  const cam = move({ position: [head[0] + 4.0, head[1] + 1.3, head[2] - 7.6], target: [head[0] - 0.2, head[1] - 0.75, head[2]] }, { position: [head[0] + 3.6, head[1] + 1.2, head[2] - 6.9], target: [head[0] - 0.2, head[1] - 0.72, head[2]] }, c);
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.9, -0.3]} shadowSize={10}>
      <Classroom board={drawBoard(BOARD_LINES, 3)} />
      <Classmates t={c.t} look={k01(c.lt, 0, 0.3)} />
      <Hero pose={pose} position={ME} yaw={Math.PI} scale={KID_SCALE} look={KID} />
      <CanvasPanel position={[MY_DESK[0] + 0.1, KDESK.top + 0.006, MY_DESK[2] - 0.05]} rotation={[-Math.PI / 2, 0, Math.PI]} w={0.8} h={1.0} px={256} draw={drawTest} />
      <Halo position={[MY_DESK[0] + 0.3, KDESK.top + 0.2, MY_DESK[2] - 0.3]} size={1.1} color="#FFE6A0" opacity={0.35 + 0.15 * Math.sin(c.lt * 9)} />
    </Shot>
  );
};

// ================================================================ 02 year one (rainy night, old PC)

const KID_DESK: V3 = [CHAIR.x, 0, CHAIR.z];
const RainOutside: React.FC<{ t: number }> = ({ t }) => <Rain center={[-11.5, 5, -1]} size={[8, 14, 26]} t={t} count={700} seed="win" thickness={0.035} opacity={0.6} />;

const atDesk = (lean: number, over: Partial<Pose> = {}) => seatedPose(CHAIR.top, KID_SCALE, { lean, ...over });
/** The mallet's grip and swing angle over the shot; the head lands on the piggy at HIT. */
const HIT = 1.38;
const malletState = (lt: number) => {
  const raise = k01(lt, 0.1, 0.9);
  const swing = clamp01((lt - (HIT - 0.16)) / 0.16);
  const up: V3 = [PIGGY_AT[0] - 1.1, DESK.top + 1.3, PIGGY_AT[2] + 0.05];
  const low: V3 = [PIGGY_AT[0] - 1.163, DESK.top + 0.85, PIGGY_AT[2]];
  const rest: V3 = [PIGGY_AT[0] - 1.0, DESK.top + 0.75, PIGGY_AT[2] + 0.1];
  const grip = lt < HIT ? mixV(mixV(rest, up, raise), low, swing * swing) : low;
  const angle = lt < HIT ? mix(mix(0.9, -0.7, raise), 1.4, swing * swing) : 1.4 - Math.max(0, Math.sin((lt - HIT) * 14)) * 0.1 * Math.max(0, 1 - (lt - HIT) * 3);
  return { grip, angle };
};

/** "Year one: you put every penny…" — the piggy bank gets it. */
const c2Piggy: ShotFn = (c) => {
  const cam = move({ position: [1.9, 3.9, 3.0], target: [-3.1, 2.15, -3.1] }, { position: [1.5, 3.8, 2.4], target: [-3.1, 2.15, -3.1] }, c);
  const { grip, angle } = malletState(c.lt);
  const pose = reachAt(atDesk(0.32, { expression: c.lt > HIT ? "smile" : "alarm", headYaw: -0.55, headPitch: -0.25, lShoulder: [0.5, 0.1], lElbow: 1.2 }), "r", [grip[0], grip[1], grip[2]], KID_DESK, Math.PI, KID_SCALE);
  const broken = c.lt > HIT ? c.lt - HIT : 0;
  return (
    <Shot mood="night" camera={cam} fog={false} keyDir={[0.3, 1, 0.6]} light={0.75} shadowSize={10} shake={c.lt > HIT && c.lt < HIT + 0.2 ? 0.03 : 0}>
      <KidBedroom night lampOn />
      <RainOutside t={c.t} />
      <PiggyBank position={PIGGY_AT} yaw={0} broken={broken} />
      <CoinBurst origin={[PIGGY_AT[0], PIGGY_AT[1] + 0.5, PIGGY_AT[2]]} t={broken} floorY={DESK.top} count={34} spread={0.7} />
      <Hero pose={pose} position={KID_DESK} yaw={Math.PI} scale={KID_SCALE} look={KID} />
      <Mallet pivot={handPosition(pose, "r", KID_DESK, Math.PI, KID_SCALE)} angle={angle} />
    </Shot>
  );
};

const BirthdayCard: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[-1, 1].map((s) => (
      <group key={s} rotation={[0, 0, 0]}>
        <mesh position={[0, 0.3, s * 0.12]} rotation={[s * 0.38, 0, 0]}>
          <planeGeometry args={[0.6, 0.62]} />
          <meshLambertMaterial color={s > 0 ? "#E8C24A" : "#F6EBC4"} side={2} flatShading />
        </mesh>
      </group>
    ))}
    <CanvasPanel
      position={[0, 0.31, 0.24]}
      rotation={[0.38, 0, 0]}
      w={0.52}
      h={0.54}
      px={128}
      draw={(ctx, W, H) => {
        ctx.fillStyle = "#E8C24A";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#C8372D";
        ctx.font = `700 ${Math.round(H * 0.62)}px "Slavoski Sans", "DejaVu Sans", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("10", W / 2, H * 0.54);
      }}
    />
  </group>
);

/** "…birthday money into Bitcoin.": typing on the chunky old PC, coins all over the desk. */
const c2Buy: ShotFn = (c) => {
  const cam = move({ position: [-6.6, 3.4, -1.0], target: [-4.0, 2.4, -3.6] }, { position: [-6.5, 3.35, -1.4], target: [-4.0, 2.4, -3.6] }, c);
  const tap = (i: number) => Math.max(0, Math.sin(c.lt * 22 + i * 2)) * 0.06;
  let pose = atDesk(0.12, { expression: "smile", headPitch: 0.05, headYaw: 0.15 });
  const kb: V3 = [CRT.c[0] + 0.15, DESK.top + 0.2, DESK.z + 0.45];
  pose = reachAt(pose, "l", [kb[0] - 0.32, kb[1] + tap(0), kb[2] + 0.05], KID_DESK, Math.PI, KID_SCALE);
  pose = reachAt(pose, "r", [kb[0] + 0.32, kb[1] + tap(1), kb[2] + 0.05], KID_DESK, Math.PI, KID_SCALE);
  return (
    <Shot mood="night" camera={cam} fog={false} keyDir={[0.3, 1, 0.6]} light={0.7} shadowSize={10}>
      <KidBedroom night lampOn />
      <RainOutside t={c.t} />
      <PiggyBank position={PIGGY_AT} broken={0.9} />
      <CoinBurst origin={[PIGGY_AT[0], PIGGY_AT[1] + 0.5, PIGGY_AT[2]]} t={3} floorY={DESK.top} count={34} spread={0.7} />
      <BirthdayCard position={[DESK.x - 1.35, DESK.top, DESK.z + 0.35]} yaw={0.4} />
      <Hero pose={pose} position={KID_DESK} yaw={Math.PI} scale={KID_SCALE} look={KID} />
      <CanvasPanel position={CRT_SCREEN} w={CRT.screenW} h={CRT.screenH} px={512} draw={drawCrypto("buy", k01(c.lt, 0.2, 1.4), c.t)} />
      <pointLight position={[CRT_SCREEN[0], CRT_SCREEN[1], CRT_SCREEN[2] + 1.2]} color="#9FE0B8" intensity={3} distance={4} decay={2} />
    </Shot>
  );
};

/** "You know exactly…": the CRT up close, the price chart rocketing up. */
const c2Chart: ShotFn = (c) => {
  const s = CRT_SCREEN;
  const cam = move({ position: [s[0] + 0.15, s[1] + 0.05, s[2] + 1.75], target: [s[0], s[1], s[2]] }, { position: [s[0] + 0.1, s[1] + 0.03, s[2] + 1.3], target: [s[0], s[1] + 0.02, s[2]] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} keyDir={[0.3, 1, 0.6]} light={0.6} shadowSize={6}>
      <KidBedroom night lampOn />
      <CanvasPanel position={s} w={CRT.screenW} h={CRT.screenH} px={640} draw={drawCrypto("chart", lin(c.lt, 0.05, 1.0), c.t)} />
      <Halo position={[s[0], s[1], s[2] + 0.1]} size={2.2} color="#F7931A" opacity={0.25} />
    </Shot>
  );
};

/** "…where it's going.": outside in the rain, the chart line bursts out of the roof and shoots into the sky. */
const CHART: V3[] = [
  [0, 9.6, 0],
  [1.4, 13, 0],
  [0.6, 15.5, 0],
  [2.6, 21, 0],
  [1.8, 24, 0],
  [4.5, 34, 0],
  [3.8, 38, 0],
  [7.5, 58, 0],
];
const c2Rocket: ShotFn = (c) => {
  const k = lin(c.lt, 0.05, 0.85);
  const lens = CHART.slice(1).map((p, i) => Math.hypot(p[0] - CHART[i][0], p[1] - CHART[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let left = total * k;
  const segs: [V3, V3][] = [];
  let tip: V3 = CHART[0];
  let dir: V3 = [0, 1, 0];
  for (let i = 0; i < lens.length && left > 0; i++) {
    const u = Math.min(1, left / lens[i]);
    const b = mixV(CHART[i], CHART[i + 1], u);
    segs.push([CHART[i], b]);
    tip = b;
    dir = [CHART[i + 1][0] - CHART[i][0], CHART[i + 1][1] - CHART[i][1], 0];
    left -= lens[i];
  }
  void dir;
  // the camera tilts up after the coin, so it never leaves the frame
  const ty = Math.max(13, tip[1] - 3.5);
  const u = lin(c.lt, 0, span(c.dur));
  const cam: CameraSpec = { position: [13 - 0.4 * u, 2.6 + (ty - 13) * 0.3, 31 - 2 * u], target: [2.6 + tip[0] * 0.4, ty, -2] };
  return (
    <Shot mood="night" camera={cam} fog={[40, 260]} shadowSize={30} light={0.8}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <Flat color="#1E2638" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 12]} receiveShadow>
        <planeGeometry args={[400, 9]} />
        <Flat color={P.road} />
      </mesh>
      <House position={[0, 0, 0]} color="#C9B79A" roof="#7A3A34" lit />
      <House position={[-14, 0, -2]} color="#9AA6B8" roof="#3A4A66" lit={false} />
      <House position={[14, 0, -3]} color="#B0846A" roof="#5A3A34" lit />
      <House position={[-28, 0, -4]} color="#C9B79A" roof="#5A3A34" lit={false} />
      <mesh position={[2.3, 3.8, 3.53]}>
        <planeGeometry args={[1.5, 1.4]} />
        <Glow color="#FFB54A" />
      </mesh>
      {[-7, 7, 21].map((x) => (
        <Lamp key={x} position={[x, 0, 8]} height={9} />
      ))}
      <LeafyTree position={[-7, 0, -6]} scale={2.4} seed="nt1" />
      <LeafyTree position={[8, 0, -8]} scale={2.6} seed="nt2" />
      <Rain center={[4, 10, 6]} size={[34, 24, 26]} t={c.t} count={900} seed="out" thickness={0.06} />
      {/* a green price line (charts go up in green), with the orange coin riding its tip */}
      {segs.map(([a, b], i) => (
        <Strut key={i} a={a} b={b} w={0.8} color="#3FD27A" glow />
      ))}
      {k > 0 ? (
        <group position={tip} rotation={[0, 0.35 + Math.sin(c.lt * 5) * 0.4, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <CylG args={[2.1, 2.1, 0.45, 20]} />
            <Glow color="#F7931A" />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <CylG args={[1.55, 1.55, 0.55, 20]} />
            <Glow color="#FFC870" />
          </mesh>
        </group>
      ) : null}
      {k > 0 ? <Halo position={tip} size={12} color="#F7931A" opacity={0.55} /> : null}
      <Halo position={[0, 9.6, 0]} size={10 * Math.min(1, k * 3)} color="#FFB54A" opacity={0.5} />
    </Shot>
  );
};

// ================================================================ 03 age eighteen (golden sunset mansion)

const ME18: V3 = [6, 0, 13];
const SUN_KEY: V3 = [-0.6, 0.35, 0.75];
const Palms: React.FC = () => (
  <>
    {[
      [-18, 3],
      [-15, 18],
      [16, 19],
      [19, 4],
      [-22, 26],
    ].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]} scale={2.1}>
        <PalmTree position={[0, 0, 0]} height={6.6} seed={`mp${i}`} />
      </group>
    ))}
  </>
);
const Estate: React.FC<{ t: number; tint?: keyof typeof CLOUD; glow?: number; car?: [number, number, number] }> = ({ t, tint = "sunset", glow = 1, car = [12.5, 12, -0.55] }) => (
  <group>
    <MansionGrounds palms={<Palms />} />
    <Mansion glow={glow} />
    <Pool t={t} />
    <group position={[car[0], 0, car[1]]} scale={2.3}>
      <Car position={[0, 0, 0]} yaw={car[2]} color={P.carRed} sporty />
    </group>
    <Sky t={t} tint={tint} seed="estate" y={70} radius={220} />
  </group>
);

/** Seconds since "Age eighteen" (money keeps falling across the chapter's shots). */
const sinceRich = (c: ShotCtx) => since(c, "Age eighteen", 15, 17.76) + 1.4;

/** "Age eighteen: you're a millionaire." Arms up, money raining, the car, the villa. */
const c3Rich: ShotFn = (c) => {
  const cam = move({ position: [1.2, 2.4, 33], target: [5, 4.4, 6] }, { position: [1.9, 2.5, 30.5], target: [5, 4.2, 6] }, c);
  const v = k01(c.lt, 0.1, 0.4);
  const pose = mergePose(REST, { lShoulder: [0.2, mix(0.12, 2.35, v)], rShoulder: [0.2, mix(0.12, 2.35, v)], lElbow: 0.25, rElbow: 0.25, expression: "smile", headPitch: 0.2, bob: Math.abs(Math.sin(c.lt * 6)) * 0.05 * v });
  return (
    <Shot mood="sunset" camera={cam} fog={[80, 420]} keyDir={SUN_KEY} shadowSize={40}>
      <Estate t={c.t} car={[2.6, 7.6, 0.6]} />
      <Hero pose={pose} position={ME18} yaw={-0.15} />
      <MoneyRain t={sinceRich(c)} center={[ME18[0] - 2, 0, ME18[2] - 2]} area={[28, 26]} />
    </Shot>
  );
};

/** "…millionaire.": close-up, sunglasses on, notes fluttering past. */
const c3Shades: ShotFn = (c) => {
  const pose = mergePose(REST, { expression: "smile", headPitch: 0.08, headRoll: -0.08, rShoulder: [0.2, 0.12], lShoulder: [0.2, 0.12] });
  const head = headPosition(pose, ME18, 0.1);
  const cam = move({ position: [head[0] + 0.9, head[1] - 0.2, head[2] + 5.6], target: [head[0], head[1] - 0.6, head[2]] }, { position: [head[0] + 0.7, head[1] - 0.2, head[2] + 4.9], target: [head[0], head[1] - 0.55, head[2]] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[80, 420]} keyDir={SUN_KEY} shadowSize={12}>
      <Estate t={c.t} />
      <Hero pose={pose} position={ME18} yaw={0.1} />
      <Glasses head={head} yaw={0.1} dark />
      <MoneyRain t={sinceRich(c)} center={[ME18[0], 0, ME18[2] + 2]} area={[10, 8]} count={90} rate={30} seed="close" top={10} />
    </Shot>
  );
};

/** "Every mistake from your first life?" — a checklist of old mistakes, struck out one by one. */
const MISTAKES = ["FAILED DRIVING TEST", "TERRIBLE HAIRCUT", "SOLD BITCOIN TOO EARLY", "THE WRONG JOB"];
const MistakeList: React.FC<{ lt: number }> = ({ lt }) => (
  <div style={{ position: "absolute", left: 150, right: 150, top: 420, fontFamily: FONT, opacity: clamp01(lt / 0.15) }}>
    <div style={{ background: "rgba(8,10,24,0.72)", border: `3px solid ${P.amber}`, borderRadius: 18, padding: "22px 30px 18px" }}>
      <div style={{ fontSize: 22, letterSpacing: "0.2em", color: "rgba(255,255,255,0.7)", marginBottom: 10 }}>MY FIRST LIFE</div>
      {MISTAKES.map((m, i) => {
        const strike = clamp01((lt - 0.25 - i * 0.3) / 0.16);
        return (
          <div key={m} style={{ position: "relative", fontWeight: 700, fontSize: 34, lineHeight: 1.5, color: strike > 0.5 ? "rgba(255,255,255,0.45)" : P.white, whiteSpace: "nowrap" }}>
            <span style={{ color: "#FF5A4A", marginRight: 14 }}>✗</span>
            {m}
            <div style={{ position: "absolute", left: 40, top: "52%", height: 5, width: `${strike * 88}%`, background: "#FF5A4A", borderRadius: 3 }} />
          </div>
        );
      })}
    </div>
  </div>
);
const c3Mistakes: ShotFn = (c) => {
  const a = -0.35 + c.lt * 0.05;
  const cam = move(
    { position: [ME18[0] + Math.sin(a) * 34, 15, ME18[2] + Math.cos(a) * 34], target: [ME18[0] - 3, 3.5, ME18[2] - 6] },
    { position: [ME18[0] + Math.sin(a + 0.12) * 32, 14, ME18[2] + Math.cos(a + 0.12) * 32], target: [ME18[0] - 3, 3.5, ME18[2] - 6] },
    c,
  );
  const pose = mergePose(REST, { expression: "smile", headPitch: 0.15, lShoulder: [0.1, 0.5], rShoulder: [0.1, 0.5], lElbow: 1.6, rElbow: 1.6 });
  return (
    <Shot mood="sunset" camera={cam} fog={[80, 420]} keyDir={SUN_KEY} shadowSize={40} overlay={<MistakeList lt={c.lt} />}>
      <Estate t={c.t} />
      <Hero pose={pose} position={ME18} yaw={-0.4} />
      <MoneyRain t={sinceRich(c)} center={[ME18[0] - 2, 0, ME18[2] - 2]} area={[28, 26]} />
    </Shot>
  );
};

/** "Avoided.": he strolls along the terrace and steps over a banana peel without looking. */
/** Checked frame by frame: the lifted left foot clears the peel and the right foot passes beside it. */
const PEEL: V3 = [0, 0.2, 4.6];
const WALK_Z = 5.32;
const c3Banana: ShotFn = (c) => {
  const cam = move({ position: [3.4, 8.6, 19.5], target: [0.2, 1.9, 5.0] }, { position: [3.0, 8.2, 18.6], target: [0.4, 1.9, 5.0] }, c);
  const x = mix(-2.6, 2.4, lin(c.lt, 0, 1.1));
  const over = Math.pow(Math.sin(clamp01((c.lt - 0.15) / 0.8) * Math.PI), 0.5);
  const base = walkPose(c.lt * 1.35, 0.85);
  const pose = mergePose(base, {
    lHip: [base.lHip[0] * (1 - over) + 1.05 * over, 0.03],
    lKnee: base.lKnee * (1 - over) + 1.35 * over,
    bob: base.bob + over * 0.08,
    expression: "smile",
    headPitch: 0.18,
    headYaw: 0.5,
  });
  const me: V3 = [x, 0.2, WALK_Z];
  const head = headPosition(pose, me, Math.PI / 2);
  return (
    <Shot mood="sunset" camera={cam} fog={[80, 420]} keyDir={SUN_KEY} shadowSize={20}>
      <Estate t={c.t} />
      <MoneyRain t={60} center={[ME18[0] - 2, 0, ME18[2] - 2]} area={[28, 26]} />
      <group position={PEEL} scale={1.3}>
        <BananaPeel position={[0, 0, 0]} yaw={0.6} />
      </group>
      <Hero pose={pose} position={me} yaw={Math.PI / 2} />
      <Glasses head={head} yaw={Math.PI / 2 + 0.5} dark />
    </Shot>
  );
};

// ================================================================ 04 something's wrong (grey overcast)

/** "But something's wrong." The sky goes grey over the villa; his smile fades. */
const c4Wrong: ShotFn = (c) => {
  const fade = k01(c.lt, 0.35, 1.0);
  const pose = mergePose(REST, { expression: fade > 0.5 ? "worried" : "smile", headPitch: mix(0.05, -0.12, fade), headYaw: mix(0, -0.25, fade), lShoulder: [0.05, 0.1], rShoulder: [0.05, 0.1] });
  const head = headPosition(pose, ME18, 0.05);
  const cam = move({ position: [head[0] + 1.0, head[1] - 0.3, head[2] + 7.6], target: [head[0], head[1] - 0.9, head[2]] }, { position: [head[0] + 0.8, head[1] - 0.3, head[2] + 6.6], target: [head[0], head[1] - 0.85, head[2]] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[50, 300]} shadowSize={14}>
      <Estate t={c.t} tint="overcast" glow={0.2} />
      <MoneyRain t={60} center={[ME18[0] - 2, 0, ME18[2] - 2]} area={[28, 26]} />
      <Hero pose={pose} position={ME18} yaw={0.05} />
    </Shot>
  );
};

/** "You changed one small thing…": kid Slavoski taps one domino; a long winding chain falls away. */
const DOM_N = 30;
const DOM_KID: V3 = [0.1, 0, 1.55];
const c4Domino: ShotFn = (c) => {
  const cam = move({ position: [5.0, 2.0, 3.4], target: [-1.6, 0.9, -5.2] }, { position: [4.6, 2.3, 3.0], target: [-1.8, 0.8, -6.0] }, c);
  const tapK = k01(c.lt, 0.05, 0.3);
  let pose = crouchPose({ expression: c.lt > 0.6 ? "awe" : "neutral", headPitch: -0.35, lShoulder: [0.3, 0.25], lElbow: 0.6 });
  pose = reachAt(pose, "r", [0.05, mix(1.25, 1.02, tapK), mix(0.55, 0.26, tapK)], DOM_KID, Math.PI, KID_SCALE);
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 160]} shadowSize={16}>
      <Playground seed="dom" />
      <SchoolFront position={[0, 0, -34]} />
      <Sky t={c.t} tint="overcast" seed="dom" y={50} />
      <Dominoes n={DOM_N} t={c.lt} t0={0.3} dt={0.058} />
      <Hero pose={pose} position={DOM_KID} yaw={Math.PI} scale={KID_SCALE} look={KID} />
    </Shot>
  );
};

const MATE_LOOK = kidLook(crowdLook(41));
const BENCH_AT: V3 = [-4, 0, -6];
const PlaygroundSet: React.FC<{ t: number; seed?: string }> = ({ t, seed = "pg" }) => (
  <group>
    <Playground seed={seed} />
    <SchoolFront position={[0, 0, -34]} />
    <Bench position={BENCH_AT} w={5.4} />
    <Sky t={t} tint="overcast" seed={seed} y={50} />
  </group>
);
/** The mate on the bench laughing with two other kids (the seat beside him is not Slavoski's). */
const BenchKids: React.FC<{ t: number }> = ({ t }) => (
  <>
    {[-1.5, 0, 1.5].map((dx, i) => {
      const laugh = Math.max(0, Math.sin(t * 7 + i * 1.3));
      const pose = seatedPose(BENCH_TOP, KID_SCALE, {
        expression: i === 1 ? "laugh" : laugh > 0.4 ? "laugh" : "smile",
        headPitch: 0.1 + laugh * 0.12,
        headYaw: i === 1 ? -0.35 : i === 0 ? 0.5 : -0.5,
        lean: -0.1 - laugh * 0.08,
        lShoulder: [0.4, 0.1],
        rShoulder: [0.4, 0.1],
      });
      return <Hero key={i} pose={pose} position={[BENCH_AT[0] + dx, 0, BENCH_AT[2] - 0.1]} scale={KID_SCALE} look={i === 1 ? MATE_LOOK : kidLook(crowdLook(60 + i * 7))} />;
    })}
  </>
);

/** "…your best mate never sits next to you.": the mate laughing on the bench; Slavoski alone, watching. */
const ALONE: V3 = [3.4, 0, 0.8];
const c4Bench: ShotFn = (c) => {
  const cam = move({ position: [9.2, 3.6, 9.6], target: [-2.4, 2.0, -4.4] }, { position: [8.4, 3.5, 8.8], target: [-2.6, 2.0, -4.6] }, c);
  const yaw = Math.atan2(BENCH_AT[0] - ALONE[0], BENCH_AT[2] - ALONE[2]);
  const pose = mergePose(REST, { expression: "worried", headPitch: -0.05, lShoulder: [0.05, 0.08], rShoulder: [0.05, 0.08] });
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 160]} shadowSize={18}>
      <PlaygroundSet t={c.t} />
      <BenchKids t={c.t} />
      <Hero pose={pose} position={ALONE} yaw={yaw} scale={KID_SCALE} look={KID} />
      <mesh position={[ALONE[0] + 0.9, 0.42, ALONE[2] + 0.4]} castShadow>
        <IcoG args={[0.42, 1]} />
        <Flat color="#F4F4F0" />
      </mesh>
    </Shot>
  );
};

/** "He doesn't even know your name.": the mate walks right past him; Slavoski's wave dies. */
const ME_PG: V3 = [0, 0, 0];
const c4Past: ShotFn = (c) => {
  const cam = move({ position: [-1.6, 2.5, 7.8], target: [0.7, 2.0, -1.0] }, { position: [-1.4, 2.45, 7.0], target: [0.7, 2.0, -1.0] }, c);
  const u = lin(c.lt, 0, 1.75);
  const from: V3 = [2.8, 0, 3.4];
  const to: V3 = [1.0, 0, -3.6];
  const mp = mixV(from, to, u);
  const myaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
  const wave = k01(c.lt, 0.1, 0.3) * (1 - k01(c.lt, 0.95, 1.25));
  const follow = Math.atan2(mp[0] - ME_PG[0], mp[2] - ME_PG[2]);
  const pose = mergePose(REST, {
    rShoulder: [0.3, mix(0.12, 2.35, wave)],
    rElbow: mix(0.15, 1.0 + Math.sin(c.lt * 14) * 0.25, wave),
    headYaw: Math.max(-1.1, Math.min(1.1, follow - 0.15)),
    expression: c.lt < 0.8 ? "smile" : "worried",
  });
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 160]} shadowSize={14}>
      <PlaygroundSet t={c.t} seed="pg2" />
      <Hero pose={pose} position={ME_PG} yaw={0.15} scale={KID_SCALE} look={KID} />
      <Hero pose={mergePose(walkPose(c.lt * 1.7, 0.9), { expression: "smile", headYaw: 0.35 })} position={mp} yaw={myaw} scale={KID_SCALE} look={MATE_LOOK} />
    </Shot>
  );
};

// ================================================================ 05 the one you loved (rainy dusk street)

const UMB = ["#2A2A30", "#1D274B", "#2E5A6A", "#566270", "#3A2A3A", "#2A3A4A"];
/** Walkers on the pavement in two lanes (one each way), spaced so umbrellas never touch. */
const Walkers: React.FC<{ t: number; lanes?: [number, number]; count?: number; seed?: string; z0?: number; z1?: number }> = ({ t, lanes = [13.6, 20.2], count = 10, seed = "w", z0 = -40, z1 = 24 }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const lane = i % 2;
      const dir = lane ? -1 : 1;
      const len = z1 - z0;
      const off = (i >> 1) * (len / Math.ceil(count / 2)) + random(`${seed}o${i}`) * 2;
      const z = z0 + ((((off + t * 2.6 * dir) % len) + len) % len);
      const p: V3 = [lanes[lane], 0, z];
      const yaw = dir > 0 ? 0 : Math.PI;
      const look = crowdLook(70 + i * 5);
      const pose = mergePose(walkPose(t * 1.3 + i * 0.37, 0.75), { rShoulder: [0.95, 0.05], rElbow: 1.3 });
      const hand = handPosition(pose, "r", p, yaw);
      return (
        <React.Fragment key={i}>
          <Hero pose={pose} position={p} yaw={yaw} look={look} />
          <Umbrella hand={hand} color={UMB[i % UMB.length]} />
        </React.Fragment>
      );
    })}
  </>
);
const RainStreet: React.FC<{ t: number; seed?: string }> = ({ t, seed = "rain" }) => (
  <group>
    <BigStreet seed={seed} lampsOn cars={false} />
    <group scale={CITY}>
      <Car position={[1.7, 0, -8 + ((t * 2.2) % 30) - 10]} yaw={0} color={P.carTeal} />
      <Car position={[-1.7, 0, -4 - ((t * 2.6) % 30)]} yaw={Math.PI} color={P.carRed} />
    </group>
  </group>
);
const LOVED: HeroLook = { ...crowdLook(5), jacket: "#2E5A6A", jacketShade: "#244A58", hair: "#6A4A2E" };
const PARTNER: HeroLook = { ...crowdLook(52), jacket: "#566270", jacketShade: "#46505C" };

/** "The person you loved?" Dusk, light rain, umbrellas streaming past; Slavoski stands still. */
const ME_ST: V3 = [16.9, 0, 0];
const c5Street: ShotFn = (c) => {
  const cam = move({ position: [17.4, 4.6, 21], target: [16.6, 3.3, -6] }, { position: [17.2, 4.4, 19], target: [16.6, 3.2, -6] }, c);
  const pose = mergePose(REST, { expression: "worried", headPitch: -0.08, headYaw: Math.sin(c.lt * 1.4) * 0.2 });
  return (
    <Shot mood="storm" camera={cam} fog={[20, 150]} shadowSize={24} light={1.05}>
      <RainStreet t={c.t} />
      <Walkers t={c.t} />
      <Hero pose={pose} position={ME_ST} yaw={0} />
      <Rain center={[16.8, 8, 4]} size={[22, 18, 30]} t={c.t} count={900} seed="st" thickness={0.04} opacity={0.45} />
    </Shot>
  );
};

/** The couple: holding hands, a red umbrella. Returns both heroes with matched hands. */
const Couple: React.FC<{ z: number; t: number; x?: number; yaw?: number }> = ({ z, t, x = 14.1, yaw = 0 }) => {
  const sgn = Math.cos(yaw) >= 0 ? 1 : -1;
  const her: V3 = [x + 1.3 * sgn, 0, z];
  const him: V3 = [x - 1.3 * sgn, 0, z];
  const mid: V3 = [x, 2.05, z + 0.25 * sgn];
  const w1 = walkPose(t * 1.3, 0.6);
  const w2 = walkPose(t * 1.3 + 0.5, 0.6);
  let herPose = mergePose(w1, { expression: "smile", headYaw: -0.4, lShoulder: [0.95, 0.05], lElbow: 1.3 });
  herPose = reachAt(herPose, "r", [mid[0] + 0.15 * sgn, mid[1], mid[2]], her, yaw);
  let hisPose = mergePose(w2, { expression: "smile", headYaw: 0.4 });
  hisPose = reachAt(hisPose, "l", [mid[0] - 0.15 * sgn, mid[1], mid[2]], him, yaw);
  const hand = handPosition(herPose, "l", her, yaw);
  return (
    <>
      <Hero pose={herPose} position={her} yaw={yaw} look={LOVED} />
      <Hero pose={hisPose} position={him} yaw={yaw} look={PARTNER} />
      <Umbrella hand={hand} color="#C8372D" lift={2.0} r={1.4} />
    </>
  );
};

/** "You never meet them.": they walk past him, hand in hand; his head follows them. */
const ME_ST2: V3 = [17.8, 0, -0.5];
const c5Couple: ShotFn = (c) => {
  const cam = move({ position: [16.0, 3.1, 17.5], target: [15.9, 3.3, -6] }, { position: [16.0, 3.1, 16.2], target: [15.9, 3.3, -6] }, c);
  const z = mix(-6.5, 2.6, lin(c.lt, 0, 1.4));
  const follow = Math.atan2(14.1 - ME_ST2[0], z - ME_ST2[2]);
  const pose = mergePose(REST, { expression: "worried", headYaw: Math.max(-1.1, Math.min(1.1, follow + 1.2)), headPitch: -0.05 });
  return (
    <Shot mood="storm" camera={cam} fog={[20, 150]} shadowSize={20} light={1.05}>
      <RainStreet t={c.t} seed="rain" />
      <Walkers t={c.t + 3} lanes={[12.9, 20.9]} count={6} seed="w2" z0={-60} z1={-10} />
      <Couple z={z} t={c.t} />
      <Hero pose={pose} position={ME_ST2} yaw={-1.2} />
      <Rain center={[16, 8, -1]} size={[14, 18, 18]} t={c.t} count={700} seed="st2" thickness={0.04} opacity={0.45} />
    </Shot>
  );
};

/** "Different school, different life.": from above, the red umbrella goes one way, Slavoski the other. */
const c5Apart: ShotFn = (c) => {
  const cam = move({ position: [18.6, 15, 24], target: [17.5, 1, -6] }, { position: [18.6, 17, 27], target: [17.5, 1, -6] }, c);
  const u = lin(c.lt, 0, 2.2);
  const me: V3 = [19.6, 0, mix(1, 8, u)];
  return (
    <Shot mood="storm" camera={cam} fog={[30, 220]} shadowSize={40} light={1.05}>
      <RainStreet t={c.t} seed="rain" />
      <Walkers t={c.t + 6} lanes={[12.9, 20.9]} count={8} seed="w3" z0={-70} z1={-14} />
      <Couple z={mix(-4, -12, u)} t={c.t} yaw={Math.PI} />
      <Hero pose={mergePose(walkPose(c.lt * 1.2, 0.7), { expression: "worried", headPitch: -0.3 })} position={me} yaw={0} />
      <Rain center={[16, 18, 0]} size={[40, 36, 40]} t={c.t} count={900} seed="st3" thickness={0.05} opacity={0.35} />
    </Shot>
  );
};

// ================================================================ 06 everything, nobody (night, empty mansion)

const SOFA_ME: V3 = [0, 0, COUCH.c[2] + 0.15];
/** Seated on the couch holding the phone up in the right hand. */
const phoneSit = (over: Partial<Pose> = {}) => {
  const base = seatedPose(COUCH.seatTop, 1, { headPitch: -0.38, lShoulder: [0.35, 0.12], lElbow: 0.7, ...over });
  const pose = reachAt(base, "r", [SOFA_ME[0] - 0.35, 2.55, SOFA_ME[2] + 1.45], SOFA_ME, 0);
  const hp = handPosition(pose, "r", SOFA_ME, 0);
  const phone: V3 = [hp[0] + 0.02, hp[1] + 0.22 + PHONE.h / 2 - 0.14, hp[2] - 0.05];
  return { pose, phone };
};

/** "You've got everything you ever wanted…": a vast moonlit hall, one tiny figure on the couch. */
const c6Hall: ShotFn = (c) => {
  const cam = move({ position: [0.4, 3.0, 22], target: [0, 5.2, -8] }, { position: [0.4, 3.4, 26.5], target: [0, 5.6, -8] }, c);
  const { pose, phone } = phoneSit({ expression: "neutral" });
  return (
    <Shot mood="night" camera={cam} fog={[30, 90]} keyDir={[0.1, 0.7, -1]} light={0.55} shadowSize={36}>
      <EmptyHall />
      <Hero pose={pose} position={SOFA_ME} />
      <Phone3D position={phone} rotation={[-0.75, Math.PI, 0]} glow="#C9D2DE" />
      <pointLight position={[phone[0], phone[1] + 0.3, phone[2] + 0.5]} color="#BFD0FF" intensity={6} distance={5} decay={2} />
      <Halo position={phone} size={1.6} color="#BFD0FF" opacity={0.35} />
    </Shot>
  );
};

/** Phone UI: a calm messages screen with nothing in it (still, silent: no buzz). */
const EmptyInbox: React.FC<{ w: number; h: number; k: number }> = ({ w, h, k }) => (
  <div style={{ width: w, height: h, background: "linear-gradient(180deg, #1A2238 0%, #22263A 100%)", fontFamily: FONT, color: "#F2F2F6", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", top: h * 0.06, left: w * 0.08, fontSize: w * 0.075, fontWeight: 700 }}>Messages</div>
    <div style={{ position: "absolute", top: h * 0.14, left: w * 0.08, right: w * 0.08, height: 2, background: "rgba(255,255,255,0.12)" }} />
    <div style={{ position: "absolute", top: h * 0.3, left: 0, right: 0, textAlign: "center", fontSize: w * 0.42, fontWeight: 700, color: P.amber, opacity: k }}>0</div>
    <div style={{ position: "absolute", top: h * 0.58, left: 0, right: 0, textAlign: "center", fontSize: w * 0.07, letterSpacing: "0.12em", opacity: 0.8 * k }}>NEW MESSAGES</div>
    <div style={{ position: "absolute", top: h * 0.66, left: 0, right: 0, textAlign: "center", fontSize: w * 0.05, opacity: 0.45 * k }}>No one has texted you</div>
  </div>
);

/** "…and nobody": the phone up close: 0 messages. */
const c6Phone: ShotFn = (c) => {
  const P0: V3 = [0.3, 2.8, 2.2];
  const cam = move({ position: [P0[0] + 0.04, P0[1], P0[2] + 2.0], target: P0 }, { position: [P0[0] + 0.03, P0[1], P0[2] + 1.65], target: P0 }, c);
  return (
    <Shot
      mood="night"
      camera={cam}
      fog={[3, 40]}
      stars={false}
      light={0.45}
      shadowSize={8}
      overlay={
        <ScreenHtml c={[P0[0], P0[1], P0[2] + PHONE.d / 2 + 0.003]} w={PHONE.screenW} h={PHONE.screenH} cam={cam} width={c.width} height={c.height}>
          {(w, h) => <EmptyInbox w={w} h={h} k={k01(c.lt, 0.05, 0.3)} />}
        </ScreenHtml>
      }
    >
      <EmptyHall />
      <Phone3D position={P0} glow="#22263A" />
      <mesh position={[P0[0] + 0.04, P0[1] - PHONE.h / 2 - 0.06, P0[2] + 0.02]} scale={[1.1, 0.8, 0.9]}>
        <IcoG args={[0.22, 2]} />
        <Flat color={P.skin} />
      </mesh>
      <pointLight position={[P0[0], P0[1], P0[2] + 1]} color="#BFD0FF" intensity={3} distance={4} decay={2} />
    </Shot>
  );
};

/** "…who knows the real you.": his face, lit only by the phone. */
const c6Face: ShotFn = (c) => {
  const { pose, phone } = phoneSit({ expression: "worried", blink: c.lt > 0.7 && c.lt < 0.82 ? 1 : 0, headPitch: -0.28 });
  const head = headPosition(pose, SOFA_ME);
  const cam = move({ position: [head[0] + 0.7, head[1] - 0.55, head[2] + 4.6], target: [head[0], head[1] - 0.6, head[2]] }, { position: [head[0] + 0.55, head[1] - 0.5, head[2] + 4.0], target: [head[0], head[1] - 0.55, head[2]] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[12, 70]} keyDir={[0.1, 0.7, -1]} light={0.32} shadowSize={10}>
      <EmptyHall />
      <Hero pose={pose} position={SOFA_ME} />
      <Phone3D position={phone} rotation={[-0.75, Math.PI, 0]} glow="#C9D2DE" />
      <pointLight position={[phone[0], phone[1] + 0.2, phone[2] + 0.4]} color="#BFD0FF" intensity={9} distance={4} decay={2} />
    </Shot>
  );
};

// ================================================================ 07 would you go back? (twilight)

const DOOR_X = 2.3;
const ME_DOOR: V3 = [0, 0, 3.0];
const STAY_PEOPLE: { x: number; z: number; look: HeroLook; seed: number }[] = [
  { x: -1.2, z: 1.6, look: crowdLook(41), seed: 1 },
  { x: 0.9, z: 1.2, look: LOVED, seed: 2 },
  { x: -0.2, z: -1.6, look: { ...crowdLook(13), hair: "#8A8A8A" }, seed: 3 },
  { x: 1.6, z: -2.4, look: { ...crowdLook(19), hair: "#C9C9C9" }, seed: 4 },
];
const DoorsSet: React.FC<{ t: number; open: number }> = ({ t, open }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[500, 500]} />
      <Flat color="#2E3450" />
    </mesh>
    <HillRing radius={180} color="#3A3E5E" seed="dhills" />
    <Mist t={t} />
    <Doorway
      position={[-DOOR_X, 0, 0]}
      label="GO BACK"
      color="#FFC878"
      roomColor="#E8B870"
      open={open}
      inside={
        <group position={[0, 0, 1.6]}>
          <mesh position={[0.6, 0.45, -1.4]} castShadow>
            <BoxG args={[1.8, 0.9, 3.4]} />
            <Flat color="#24748F" />
          </mesh>
          <mesh position={[0.6, 1.02, -0.6]}>
            <BoxG args={[1.84, 0.24, 1.8]} />
            <Flat color="#C8372D" />
          </mesh>
          <mesh position={[-1.4, 0.5, -2.4]}>
            <BoxG args={[0.8, 1.0, 0.7]} />
            <Flat color="#F2EEE6" />
          </mesh>
          <BellClock position={[-1.4, 1.0, -2.4]} t={t} scale={0.8} />
        </group>
      }
    />
    <Doorway
      position={[DOOR_X, 0, 0]}
      label="STAY"
      color="#8FC8FF"
      roomColor="#6F9FD8"
      open={open}
      inside={
        <group>
          {STAY_PEOPLE.map((p, i) => {
            const wave = Math.sin(t * 6 + i) * 0.25;
            const pose = mergePose(REST, { expression: "smile", rShoulder: [0.3, 2.3 + wave * 0.3], rElbow: 0.9 + wave, headPitch: 0.05 });
            return <Hero key={i} pose={pose} position={[p.x, 0, p.z]} look={p.look} />;
          })}
        </group>
      }
    />
    <Sky t={t} tint="dawn" seed="doors" y={40} radius={160} count={12} />
  </group>
);

/** "So… would you go back to 10,": Slavoski between two doors, facing us. */
const c7Doors: ShotFn = (c) => {
  const cam = move({ position: [0, 4.4, 26], target: [0, 4.3, 0] }, { position: [0, 4.35, 24], target: [0, 4.25, 0] }, c);
  const pose = mergePose(REST, { expression: "worried", headPitch: 0.02, headYaw: Math.sin(c.lt * 1.1) * 0.12 });
  return (
    <Shot mood="dawn" camera={cam} fog={[30, 200]} keyDir={[0.2, 0.5, 1]} light={0.9} shadowSize={16}>
      <DoorsSet t={c.t} open={0.08} />
      <Hero pose={pose} position={ME_DOOR} />
    </Shot>
  );
};

/** "knowing you could lose…": close on him, looking at one door, then the other. */
const c7Choose: ShotFn = (c) => {
  const yawH = c.lt < 0.45 ? -0.75 * k01(c.lt, 0, 0.2) : mix(-0.75, 0.75, k01(c.lt, 0.45, 0.7));
  const pose = mergePose(REST, { expression: "worried", headYaw: yawH, headPitch: 0.04 });
  const head = headPosition(pose, ME_DOOR);
  const cam = move({ position: [head[0] + 0.5, head[1] - 0.6, head[2] + 7.4], target: [head[0], head[1] - 0.4, head[2]] }, { position: [head[0] + 0.4, head[1] - 0.6, head[2] + 6.6], target: [head[0], head[1] - 0.4, head[2]] }, c);
  return (
    <Shot mood="dawn" camera={cam} fog={[30, 200]} keyDir={[0.2, 0.5, 1]} light={0.9} shadowSize={12}>
      <DoorsSet t={c.t} open={0.12} />
      <Hero pose={pose} position={ME_DOOR} />
    </Shot>
  );
};

/** "…everyone you've ever met?": he turns to the doors; both swing open (childhood vs everyone he loves). */
const c7Open: ShotFn = (c) => {
  const cam = move({ position: [0, 5.4, 26], target: [0, 4.0, -3] }, { position: [0, 5.2, 24.2], target: [0, 4.0, -3] }, c);
  const turn = k01(c.lt, 0, 0.5);
  const pose = mergePose(REST, { headPitch: 0.05, headYaw: Math.sin(c.lt * 0.9) * 0.3 * turn });
  return (
    <Shot mood="dawn" camera={cam} fog={[30, 200]} keyDir={[0.2, 0.5, 1]} light={0.9} shadowSize={16}>
      <DoorsSet t={c.t} open={0.12 + 0.88 * k01(c.lt, 0.3, 1.6)} />
      <Hero pose={pose} position={ME_DOOR} yaw={mix(0, Math.PI, turn)} />
    </Shot>
  );
};

// ================================================================ thumbnail

/** Kid Slavoski in bed, staring at his hands, the alarm clock ringing beside him. */
export const thumbShot: ShotFn = (c) => {
  const pose = inBed({ lean: 0.15, lShoulder: [1.0, -0.05], rShoulder: [1.0, -0.05], lElbow: 1.4, rElbow: 1.4, headPitch: -0.3, expression: "alarm" });
  const head = headPosition(pose, BED_KID, 0, KID_SCALE, KID);
  // the hook text fills the top ~37%: his face sits just below it, the ringing clock beside him
  const cam: CameraSpec = { position: [head[0] - 0.3, head[1] + 0.9, head[2] + 8.4], target: [head[0] - 0.55, head[1] + 0.3, head[2] - 0.5] };
  return (
    <Shot mood="day" camera={cam} fog={false} keyDir={[-0.9, 0.75, 0.25]} shadowSize={10}>
      <KidBedroom />
      <Sunbeam />
      <BellClock position={CLOCK_AT} t={c.t} ring={1} />
      <Hero pose={pose} position={BED_KID} scale={KID_SCALE} look={KID} />
    </Shot>
  );
};


export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldClock },
    { cue: "You're", fn: coldSitUp },
    { cue: "but you", fn: coldHands },
    { cue: "everything", fn: coldMemories },
  ],
  c1: [
    { cue: null, fn: c1School },
    { cue: "You already", fn: c1Class },
    { cue: "every answer", fn: c1Board },
    { cue: "Your teacher", fn: c1Teacher },
    { cue: "genius", fn: c1Genius },
  ],
  c2: [
    { cue: null, fn: c2Piggy },
    { cue: "birthday money", fn: c2Buy },
    { cue: "You know", fn: c2Chart },
    { cue: "where it's", fn: c2Rocket },
  ],
  c3: [
    { cue: null, fn: c3Rich },
    { cue: "millionaire", fn: c3Shades },
    { cue: "Every mistake", fn: c3Mistakes },
    { cue: "Avoided", fn: c3Banana },
  ],
  c4: [
    { cue: null, fn: c4Wrong },
    { cue: "You changed", fn: c4Domino },
    { cue: "your best", fn: c4Bench },
    { cue: "He doesn't", fn: c4Past },
  ],
  c5: [
    { cue: null, fn: c5Street },
    { cue: "You never", fn: c5Couple },
    { cue: "Different school", fn: c5Apart },
  ],
  c6: [
    { cue: null, fn: c6Hall },
    { cue: "and nobody", fn: c6Phone },
    { cue: "the real you", fn: c6Face },
  ],
  c7: [
    { cue: null, fn: c7Doors },
    { cue: "knowing", fn: c7Choose },
    { cue: "everyone", fn: c7Open },
  ],
};
