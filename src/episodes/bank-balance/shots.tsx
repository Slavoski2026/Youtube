/**
 * Shots for "What If Everyone Could See Your Bank Balance?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook opens mid-street: balances pop up over every commuter, Slavoski's rolls like a slot
 * machine and lands on £12.47. Time and weather: clear morning → hot midday → golden-hour café →
 * overcast street → rainy night alley → storm over the bank (a sunbeam on "except you") → night rooftop.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Car, StreetSet } from "../../slavoski/city";
import { BoxG, CylG } from "../../slavoski/detail";
import { crowdLook, suitLook, type HeroLook } from "../../slavoski/hero";
import { Flat, Halo } from "../../slavoski/materials";
import { Clouds, Rain } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { CardLine } from "../../slavoski/Overlays";
import { P } from "../../slavoski/palette";
import { groundedBob, handPosition, Hero, lerpPose, mergePose, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { type CuedShot } from "../../slavoski/timeline";
import { Skyline } from "../no-work-2036/props";
import { CITY, Phone3D, PHONE } from "../ww3-countdown/props";
import { MINE } from "./narration";
import {
  Alley,
  armsCrossed,
  BalanceTag,
  Bank,
  BankStreet,
  BigButton,
  Broom,
  CafeChair,
  CafeFront,
  CafeTable,
  CashCase,
  CLEANER,
  DATE,
  DESIGNER,
  GoldStack,
  Leaves,
  money,
  Person,
  pointLaugh,
  reachC,
  richLook,
  rollText,
  runPose,
  seated,
  shrugPose,
  stareAt,
  StringLights,
  SunBeam,
  tagAt,
  thiefLook,
  townLook,
  WALK,
  walkAt,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));
const pop = (t: number, at: number) => clamp01((t - at) / 0.3);
/** Top of the BigStreet pavement (kit kerb 0.12 × 3.5). */
const PY = 0.12 * CITY;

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

const CLOUD = { day: "#F4F6FA", sunset: "#F7C0A0", storm: "#3E4656", overcast: "#AEB6C2" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

type Body = { pos: V3; yaw: number; pose: Pose; look: HeroLook; value: number | null; text?: string; pop?: number; size?: number; color?: string };
const People: React.FC<{ list: Body[] }> = ({ list }) => (
  <>
    {list.map((b, i) => (
      <Person key={i} pose={b.pose} position={b.pos} yaw={b.yaw} look={b.look} value={b.value} text={b.text} pop={b.pop} tagSize={b.size} tagColor={b.color} />
    ))}
  </>
);

/** A balance counting down to zero: eased, starting at `at`, over `dur` seconds. */
const draining = (v0: number, lt: number, at: number, dur = 0.8) => {
  const k = clamp01((lt - at) / dur);
  if (k >= 1) return 0;
  const v = v0 * (1 - ease(k));
  return v >= 1000 ? Math.round(v) : Math.round(v * 100) / 100;
};

// ---------------------------------------------------------------- cold open: the morning street

/** Commuters in lanes on both pavements (lanes never cross; same-lane walkers keep 14+ apart). */
type Lane = { x: number; z0: number; dir: 1 | -1; seed: number; value: number };
const MORNING: Lane[] = [
  { x: 15.0, z0: -14, dir: 1, seed: 11, value: 56.03 },
  { x: 15.0, z0: -30, dir: 1, seed: 12, value: 340 },
  { x: 17.4, z0: -22, dir: 1, seed: 13, value: 23400 },
  { x: 19.8, z0: 10, dir: -1, seed: 14, value: 1240.1 },
  { x: 19.8, z0: -4, dir: -1, seed: 15, value: -214.6 },
  { x: 19.8, z0: -18, dir: -1, seed: 16, value: 615.25 },
  { x: 19.8, z0: -34, dir: -1, seed: 17, value: 4210.66 },
  { x: -15.0, z0: 2, dir: -1, seed: 18, value: 129000 },
  { x: -15.0, z0: -18, dir: -1, seed: 19, value: 2.8 },
  { x: -18.5, z0: -8, dir: 1, seed: 20, value: 950 },
  { x: -18.5, z0: -28, dir: 1, seed: 21, value: 17.4 },
  { x: -18.5, z0: 8, dir: 1, seed: 22, value: 8912.55 },
];
const ME_X = 17.4;
/** Slavoski walks up the right pavement and stops dead on "Yours says" (t = 3.4 s). */
const myZ = (t: number) => -6 + Math.min(t, 3.4) * WALK.speed;
const STOP: V3 = [ME_X, PY, myZ(3.4)];

const commuters = (t: number, size = 2.2): Body[] =>
  MORNING.map((m, i) => {
    const yaw = m.dir > 0 ? 0 : Math.PI;
    return {
      pos: walkAt([m.x, PY, m.z0], yaw, t),
      yaw,
      pose: walkPose(t * WALK.cadence + m.seed * 0.37),
      look: townLook(m.seed),
      value: m.value,
      pop: pop(t, 0.22 + i * 0.05),
      size,
    };
  });

const Morning: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <BigStreet seed="morning" day lamps={false} trees={false} />
    <Sky t={t} tint="day" seed="morning" y={60} radius={260} />
    {children}
  </>
);
const MORNING_SUN: V3 = [0.8, 0.5, 0.55];

/** 0 s: walking to work. Balances pop up over every commuter… everyone's but his. */
const coldStreet: ShotFn = (c) => {
  const z = myZ(c.t);
  const cam: CameraSpec = { position: [15.6, 3.5, z + 12], target: [17.8, 4.4, z - 20] };
  const look = k01(c.lt, 0.55, 0.95);
  const pose = mergePose(walkPose(c.t * WALK.cadence), { headYaw: 0.5 * look, headPitch: 0.25 * look, expression: look > 0.5 ? "awe" : "neutral" });
  return (
    <Shot mood="day" keyDir={MORNING_SUN} camera={cam} fog={[80, 420]} shadowSize={40}>
      <Morning t={c.t}>
        <People list={commuters(c.t)} />
        <Hero pose={pose} position={[ME_X, PY, z]} />
      </Morning>
    </Shot>
  );
};

/** High and wide over the whole street: a number over every head (the title comes in here). */
const coldWide: ShotFn = (c) => {
  const cam = move({ position: [10.5, 11, 19], target: [17.5, 3, -14] }, { position: [11.5, 10.5, 16], target: [17.5, 3, -14] }, c);
  return (
    <Shot mood="day" keyDir={MORNING_SUN} camera={cam} fog={[90, 460]} shadowSize={60}>
      <Morning t={c.t}>
        <People list={commuters(c.t, 3.4)} />
        <Hero pose={walkPose(c.t * WALK.cadence)} position={[ME_X, PY, myZ(c.t)]} />
      </Morning>
    </Shot>
  );
};

/** "Yours says…": he stops and looks up. His number spins like a slot machine. */
const coldRoll: ShotFn = (c) => {
  const cam = move({ position: [17.0, 1.8, STOP[2] + 8.4], target: [ME_X, 3.95, STOP[2]] }, { position: [17.1, 1.9, STOP[2] + 7.6], target: [ME_X, 4.0, STOP[2]] }, c);
  const landed = c.t >= 4.22;
  const pose = mergePose(REST, { headPitch: 0.5, expression: landed ? "alarm" : "awe", lShoulder: [0.1, 0.2], rShoulder: [0.1, 0.2] });
  return (
    <Shot mood="day" keyDir={MORNING_SUN} camera={cam} fog={[80, 420]} shadowSize={30}>
      <Morning t={c.t}>
        <People list={commuters(c.t)} />
        <Person pose={pose} position={STOP} value={MINE} text={rollText(money(MINE), landed ? 1 : 0, c.t, "mine")} pop={pop(c.lt, 0.02)} tagColor={landed ? undefined : P.cream} />
      </Morning>
    </Shot>
  );
};

/** "…twelve pounds forty-seven." Push in on the number and his horrified face. */
const coldFace: ShotFn = (c) => {
  const cam = move({ position: [ME_X - 0.7, 3.95, STOP[2] + 6.2], target: [ME_X, 3.98, STOP[2]] }, { position: [ME_X - 0.5, 3.95, STOP[2] + 5.3], target: [ME_X, 4.0, STOP[2]] }, c);
  const pose = mergePose(REST, { headPitch: 0.22, expression: "alarm", lShoulder: [0.3, 0.36], rShoulder: [0.3, 0.36], lElbow: 0.7, rElbow: 0.7 });
  return (
    <Shot mood="day" keyDir={MORNING_SUN} camera={cam} fog={[80, 420]} shadowSize={20}>
      <Morning t={c.t}>
        <People list={commuters(c.t)} />
        <Person pose={pose} position={STOP} value={MINE} />
      </Morning>
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 fake rich (hot midday)

const NOON: V3 = [0.35, 1, 0.4];
const CAR_AT: V3 = [9.4, 0, -2];
/** A sports car at hero scale: body top at his hip, roof at his chest. */
const CAR_SCALE = 2.3;
/** The "rich" guy stands on the pavement with his back to his sports car (body side at x = 11.1). */
const POSER: V3 = [12.9, PY, -1.0];
const POSER_YAW = 1.0;
const smug = (k = 0) => armsCrossed({ headPitch: 0.12 + 0.04 * Math.sin(k * 3), expression: "smile", lean: -0.05 });

const Posh: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <BigStreet seed="posh" day lamps={false} trees={false} />
    <Sky t={t} tint="day" seed="noon" y={60} radius={260} count={10} />
    <group position={CAR_AT} scale={CAR_SCALE}>
      <Car position={[0, 0, 0]} color={P.carRed} sporty lights={false} />
    </group>
    {children}
  </>
);

/** "Day one: that guy…": a low glide along the gleaming sports car. */
const c1Car: ShotFn = (c) => {
  const cam = move({ position: [2.0, 3.4, 12], target: [11.8, 2.6, -1.8] }, { position: [2.8, 3.2, 10.4], target: [11.8, 2.6, -1.8] }, c);
  return (
    <Shot mood="day" keyDir={NOON} camera={cam} fog={[80, 420]} shadowSize={20}>
      <Posh t={c.t}>
        <Hero pose={smug()} position={POSER} yaw={POSER_YAW} look={DESIGNER} />
      </Posh>
      <Halo position={[8.0, 2.4, 1.6]} size={1.4} color="#FFFFFF" opacity={0.5 * Math.max(0, Math.sin(c.lt * 2.4))} />
    </Shot>
  );
};

/** "…with the designer clothes": white blazer, gold chain, shades, gold shoes. */
const c1Clothes: ShotFn = (c) => {
  const cam = move({ position: [19.6, 3.0, 6.4], target: [13.0, 2.7, -1.0] }, { position: [19.0, 3.0, 5.8], target: [13.0, 2.7, -1.0] }, c);
  return (
    <Shot mood="day" keyDir={NOON} camera={cam} fog={[80, 420]} shadowSize={20}>
      <Posh t={c.t}>
        <Hero pose={smug(c.lt)} position={POSER} yaw={POSER_YAW} look={DESIGNER} />
      </Posh>
    </Shot>
  );
};

/** "…and the sports car?": high from the pavement: him posing, the whole car behind him. */
const c1Roof: ShotFn = (c) => {
  const cam = move({ position: [16.5, 7.8, 13], target: [11.0, 2.0, -2], fov: 44 }, { position: [15.8, 7.2, 11.6], target: [11.0, 2.0, -2], fov: 44 }, c);
  return (
    <Shot mood="day" keyDir={NOON} camera={cam} fog={[80, 420]} shadowSize={20}>
      <Posh t={c.t}>
        <Hero pose={smug(c.lt + 1)} position={POSER} yaw={POSER_YAW} look={DESIGNER} />
      </Posh>
    </Shot>
  );
};

/** "Three pounds twelve.": tilt up to his number. The smile drops. */
const c1Reveal: ShotFn = (c) => {
  const cam = move({ position: [17.2, 4.1, 3.2], target: [12.9, 3.9, -1.0] }, { position: [17.0, 4.2, 3.0], target: [12.9, 4.32, -1.0] }, c);
  const shock = c.lt > 0.75;
  const pose = shock ? armsCrossed({ headPitch: 0.4, expression: "alarm", lean: 0.04 }) : smug(c.lt);
  return (
    <Shot mood="day" keyDir={NOON} camera={cam} fog={[80, 420]} shadowSize={20}>
      <Posh t={c.t}>
        <Person pose={pose} position={POSER} yaw={POSER_YAW} look={DESIGNER} value={3.12} pop={pop(c.lt, 0.15)} />
      </Posh>
    </Shot>
  );
};

/** "Fake rich people…": passers-by point and laugh. */
const c1Laugh: ShotFn = (c) => {
  const cam = move({ position: [14.6, 10.5, 16.5], target: [14.8, 2.6, -2.5], fov: 46 }, { position: [14.6, 10.0, 15.2], target: [14.8, 2.6, -2.5], fov: 46 }, c);
  const aim = (from: V3) => Math.atan2(POSER[0] - from[0], POSER[2] - from[2]);
  const A: V3 = [14.2, PY, -7.0];
  const B: V3 = [17.6, PY, -2.4];
  return (
    <Shot mood="day" keyDir={NOON} camera={cam} fog={[80, 420]} shadowSize={30}>
      <Posh t={c.t}>
        <Person pose={armsCrossed({ headPitch: -0.2, expression: "worried", lean: 0.12 })} position={POSER} yaw={POSER_YAW} look={DESIGNER} value={3.12} />
        <People
          list={[
            { pos: A, yaw: aim(A), pose: pointLaugh(c.lt), look: townLook(31), value: 18250 },
            { pos: B, yaw: aim(B) + 0.15, pose: pointLaugh(c.lt + 0.3, "l"), look: townLook(32), value: 742.5 },
          ]}
        />
      </Posh>
    </Shot>
  );
};

/** Two designer shopping bags hanging from a fist. */
const Bags: React.FC<{ hand: V3 }> = ({ hand }) => (
  <>
    {[
      [0, "#E8E4DA"],
      [0.34, "#1A1A22"],
    ].map(([dz, col], i) => (
      <group key={i} position={[hand[0], hand[1] - 0.2, hand[2] + (dz as number) - 0.17]}>
        <mesh position={[0, -0.55, 0]} castShadow>
          <BoxG args={[0.18, 0.8, 0.62]} />
          <Flat color={col as string} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <BoxG args={[0.05, 0.22, 0.3]} />
          <Flat color="#C9A13A" />
        </mesh>
      </group>
    ))}
  </>
);

/** "…get exposed everywhere.": down the boulevard, more flashy people's numbers pop: all tiny. */
const c1Everywhere: ShotFn = (c) => {
  const cam = move({ position: [2.0, 13, 20], target: [14, 3.0, -18] }, { position: [2.6, 12.2, 17], target: [14, 3.0, -19] }, c);
  const W: V3 = [14.6, PY, -16];
  const M: V3 = [14.0, PY, -30];
  const aimAt = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
  const bag = mergePose(REST, { rShoulder: [0.2, 0.3], rElbow: 0.3, expression: c.lt > 0.5 ? "alarm" : "smile", headPitch: 0.1 });
  return (
    <Shot mood="day" keyDir={NOON} camera={cam} fog={[90, 460]} shadowSize={50}>
      <Posh t={c.t}>
        <Person pose={armsCrossed({ headPitch: -0.2, expression: "worried", lean: 0.12 })} position={POSER} yaw={POSER_YAW} look={DESIGNER} value={3.12} tagSize={2.6} />
        <Bags hand={handPosition(bag, "r", W, -0.9)} />
        <group position={[9.4, 0, -31]} scale={CAR_SCALE}>
          <Car position={[0, 0, 0]} color={P.carTeal} sporty lights={false} />
        </group>
        <People
          list={[
            { pos: W, yaw: -0.9, pose: bag, look: { ...townLook(4), shades: "#101014", chain: "#F2C230", jacket: "#E8E4DA", jacketShade: "#CFCAC0" }, value: 9.4, pop: pop(c.lt, 0.15), size: 2.8 },
            { pos: M, yaw: -1.0, pose: armsCrossed({ expression: c.lt > 0.8 ? "alarm" : "smile" }), look: { ...DESIGNER, jacket: "#5A4A78", jacketShade: "#4A3C64" }, value: -2350, pop: pop(c.lt, 0.5), size: 2.8 },
            { pos: [19.0, PY, -12.5], yaw: aimAt([19.0, PY, -12.5], W), pose: pointLaugh(c.lt), look: townLook(41), value: 1480, size: 2.8 },
            { pos: [19.4, PY, -26], yaw: aimAt([19.4, PY, -26], M), pose: pointLaugh(c.lt + 0.4, "l"), look: townLook(42), value: 266.3, size: 2.8 },
            { pos: [-15.5, PY, -14], yaw: aimAt([-15.5, PY, -14], W), pose: pointLaugh(c.lt + 0.2), look: townLook(43), value: 3105, size: 2.8 },
            { pos: [-17.5, PY, -24], yaw: aimAt([-17.5, PY, -24], M), pose: pointLaugh(c.lt + 0.6, "l"), look: townLook(44), value: 57.8, size: 2.8 },
          ]}
        />
      </Posh>
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 dating by numbers (golden hour)

/** Table centres; each diner sits 1.75 from the centre, facing it. */
const T1: V3 = [0, 0, 0];
const T2: V3 = [-9, 0, -0.5];
const T3: V3 = [9, 0, 0.5];
const R_SEAT = 1.75;
const diner = (table: V3, side: 1 | -1): { pos: V3; yaw: number } => ({ pos: [table[0], 0, table[2] + side * R_SEAT], yaw: side > 0 ? Math.PI : 0 });
const ME_SEAT = diner(T1, 1);
const HER_SEAT = diner(T1, -1);
const HER_VALUE = 24900;

const Chairs: React.FC = () => (
  <>
    {[T1, T2, T3].flatMap((tb, i) =>
      ([1, -1] as const).map((side) => {
        const d = diner(tb, side);
        // the seat sits under the pelvis and thighs (0.2 forward of the hips)
        const fwd = side > 0 ? -0.2 : 0.2;
        return <CafeChair key={`${i}${side}`} position={[d.pos[0], 0, d.pos[2] + fwd]} yaw={d.yaw} color={side > 0 ? "#2E5A6A" : "#5A4A78"} />;
      }),
    )}
    {[T1, T2, T3].map((tb, i) => (
      <CafeTable key={i} position={tb} candle={i === 0} />
    ))}
  </>
);

const Terrace: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <mesh position={[0, -0.06, 4]} receiveShadow>
      <BoxG args={[160, 0.12, 60]} />
      <Flat color="#4A4048" />
    </mesh>
    <CafeFront position={[0, 0, -7]} />
    <group scale={CITY}>
      {/* the street behind the terrace (seen in reverse shots) */}
      <mesh position={[0, 0.002, 5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 4]} />
        <Flat color={P.road} />
      </mesh>
    </group>
    <Skyline radius={60} count={18} seed="cafeback" arc={[-Math.PI * 0.4, Math.PI * 0.4]} power={0.6} />
    <StringLights a={[-13, 8.6, 3.5]} b={[0, 8.8, 4.5]} />
    <StringLights a={[0, 8.8, 4.5]} b={[13, 8.6, 3.5]} />
    {[-13, 13].map((x) => (
      <mesh key={x} position={[x, 4.4, 3.5]} castShadow>
        <CylG args={[0.09, 0.09, 8.8, 6]} />
        <Flat color={P.pole} />
      </mesh>
    ))}
    <Chairs />
    <Sky t={t} tint="sunset" seed="cafe" y={40} radius={220} count={12} />
    {children}
  </>
);

/** The other couples on the terrace (T2, T3). */
const OTHERS: { table: V3; side: 1 | -1; look: HeroLook; value: number }[] = [
  { table: T2, side: 1, look: crowdLook(51), value: -1200 },
  { table: T2, side: -1, look: { ...crowdLook(52), hairStyle: "bun" }, value: 6340 },
  { table: T3, side: 1, look: { ...crowdLook(53), hairStyle: "long" }, value: 510.2 },
  { table: T3, side: -1, look: crowdLook(54), value: 41000 },
];
/** `tags`: which of them show their number (background diners drop theirs where it would sit on top of a foreground tag). */
const OtherDiners: React.FC<{ tags?: boolean; skip?: V3 }> = ({ tags = true, skip }) => (
  <>
    {OTHERS.filter((o) => o.table !== skip).map((o, i) => {
      const d = diner(o.table, o.side);
      return <Person key={i} pose={seated({ expression: i % 2 ? "smile" : "neutral" })} position={d.pos} yaw={d.yaw} look={o.look} value={tags ? o.value : null} />;
    })}
  </>
);

const meSeated = (over: Partial<Pose> = {}) => seated({ expression: "smile", ...over });
const herSeated = (over: Partial<Pose> = {}) => seated({ expression: "smile", ...over });

/** "Week one: dating changes overnight.": the terrace at golden hour, everyone on dates. */
const c2Terrace: ShotFn = (c) => {
  const cam = move({ position: [12, 8.5, 20], target: [-1, 2.6, -1] }, { position: [10.5, 7.8, 17.5], target: [-1, 2.6, -1.2] }, c);
  const wave = Math.sin(c.lt * 7) * 0.25;
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 300]} shadowSize={30}>
      <Terrace t={c.t}>
        <Person pose={meSeated()} position={ME_SEAT.pos} yaw={ME_SEAT.yaw} value={MINE} />
        <Person pose={herSeated({ rShoulder: [0.6, 1.9 + wave], rElbow: 0.9 })} position={HER_SEAT.pos} yaw={HER_SEAT.yaw} look={DATE} value={HER_VALUE} />
        <OtherDiners />
      </Terrace>
    </Shot>
  );
};

/** "…changes overnight.": the next table. Her eyes go up to his -£1,200; the smile goes. */
const c2Other: ShotFn = (c) => {
  const cam = move({ position: [-24, 4.6, 3.0], target: [-9, 3.3, -0.5] }, { position: [-23, 4.5, 2.7], target: [-9, 3.3, -0.5] }, c);
  const look = k01(c.lt, 0.2, 0.45);
  const her = herSeated({ headPitch: 0.42 * look, expression: look > 0.6 ? "worried" : "smile", lean: -0.08 * look });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 300]} shadowSize={30}>
      <Terrace t={c.t}>
        <Person pose={seated({ expression: "smile" })} position={diner(T2, 1).pos} yaw={diner(T2, 1).yaw} look={crowdLook(51)} value={-1200} tagSize={1.9} />
        <Person pose={her} position={diner(T2, -1).pos} yaw={diner(T2, -1).yaw} look={{ ...crowdLook(52), hairStyle: "bun" }} value={6340} tagSize={1.9} />
        <Person pose={meSeated()} position={ME_SEAT.pos} yaw={ME_SEAT.yaw} value={null} />
        <Person pose={herSeated()} position={HER_SEAT.pos} yaw={HER_SEAT.yaw} look={DATE} value={null} />
        <OtherDiners tags={false} skip={T2} />
      </Terrace>
    </Shot>
  );
};

/** "People check your number…": over his shoulder, her eyes flick up to his £12.47. */
const c2Check: ShotFn = (c) => {
  const cam = move({ position: [2.0, 3.1, 4.9], target: [-0.1, 3.25, -1.75] }, { position: [1.8, 3.1, 4.4], target: [-0.1, 3.25, -1.75] }, c);
  const look = k01(c.lt, 0.15, 0.35);
  const her = herSeated({ headPitch: 0.5 * look, expression: look > 0.6 ? "awe" : "smile" });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 300]} shadowSize={20}>
      <Terrace t={c.t}>
        <Person pose={meSeated()} position={ME_SEAT.pos} yaw={ME_SEAT.yaw} value={null} />
        <Person pose={her} position={HER_SEAT.pos} yaw={HER_SEAT.yaw} look={DATE} value={HER_VALUE} />
        <OtherDiners tags={false} />
      </Terrace>
    </Shot>
  );
};

/** "…before your face.": she checks her phone, gets up and leaves. He's left with £12.47. */
const c2Leave: ShotFn = (c) => {
  const cam = move({ position: [16, 5.2, 7.0], target: [-0.8, 3.0, -0.2] }, { position: [15.2, 5.0, 6.6], target: [-0.8, 3.0, -0.2] }, c);
  const phoneK = k01(c.lt, 0.0, 0.25) * (1 - k01(c.lt, 0.42, 0.55));
  const standK = k01(c.lt, 0.45, 0.8);
  const walking = c.lt > 0.8;
  let her: Pose;
  let pos: V3 = HER_SEAT.pos;
  let yaw = HER_SEAT.yaw;
  if (!walking) {
    const sit = herSeated({ expression: "neutral", headPitch: -0.3 * phoneK });
    const withPhone = phoneK > 0 ? reachC(sit, "r", [-0.1, 1.95, 0.85]) : sit;
    const p = lerpPose(lerpPose(sit, withPhone, phoneK), mergePose(REST, { expression: "neutral" }), standK);
    her = { ...p, bob: groundedBob(p) };
    pos = [HER_SEAT.pos[0] - 1.5 * standK, 0, HER_SEAT.pos[2] - 0.3 * standK];
  } else {
    const w = c.lt - 0.8;
    yaw = -Math.PI / 2 - 0.3;
    pos = walkAt([HER_SEAT.pos[0] - 1.5, 0, HER_SEAT.pos[2] - 0.3], yaw, w, 3.0);
    her = mergePose(walkPose(w * 1.1), { expression: "neutral" });
  }
  const phone = phoneK > 0.05 && !walking ? handPosition(her, "r", pos, yaw) : null;
  const sad = c.lt > 0.6;
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 300]} shadowSize={20}>
      <Terrace t={c.t}>
        <Person pose={meSeated({ expression: sad ? "worried" : "smile", headYaw: sad ? -0.5 : 0, headPitch: sad ? -0.15 : 0 })} position={ME_SEAT.pos} yaw={ME_SEAT.yaw} value={MINE} />
        <Person pose={her} position={pos} yaw={yaw} look={DATE} value={HER_VALUE} />
        <OtherDiners tags={false} />
        {phone ? <Phone3D position={[phone[0], phone[1] + 0.15 + PHONE.h / 2 - 0.1, phone[2] + 0.06]} rotation={[-0.5, yaw, 0]} glow="#8FB3D9" /> : null}
      </Terrace>
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 the quiet millionaire (overcast)

const CLEANER_AT: V3 = [16.5, PY, -4];
const CLEANER_YAW = 0.5;
const SWEEP: Record<"a" | "b", Pose> = (() => {
  const base = mergePose(REST, { lean: 0.22, headPitch: -0.25, expression: "smile" });
  const hold = (s: number) => {
    const bottom: V3 = [s * 0.55, 0.17, 1.55];
    const top: V3 = [-0.25, 3.5, 0.25];
    const at = (k: number): V3 => [bottom[0] + (top[0] - bottom[0]) * k, bottom[1] + (top[1] - bottom[1]) * k, bottom[2] + (top[2] - bottom[2]) * k];
    return reachC(reachC(base, "r", at(0.42)), "l", at(0.74));
  };
  return { a: hold(-1), b: hold(1) };
})();
/** The cleaner sweeping: a pose between the two holds, and the broom drawn through both hands to the ground. */
const sweeping = (t: number, over: Partial<Pose> = {}) => {
  const s = 0.5 + 0.5 * Math.sin(t * 4.2);
  const pose = mergePose(lerpPose(SWEEP.a, SWEEP.b, s), over);
  const lo = handPosition(pose, "r", CLEANER_AT, CLEANER_YAW);
  const hi = handPosition(pose, "l", CLEANER_AT, CLEANER_YAW);
  const dir = [lo[0] - hi[0], lo[1] - hi[1], lo[2] - hi[2]];
  const k = (lo[1] - (PY + 0.17)) / Math.max(0.01, -dir[1]);
  const bottom: V3 = [lo[0] + dir[0] * k, PY + 0.17, lo[2] + dir[2] * k];
  const top: V3 = [hi[0] - dir[0] * 0.5, hi[1] - dir[1] * 0.5, hi[2] - dir[2] * 0.5];
  return { pose, bottom, top };
};
const Cleaner: React.FC<{ t: number; value: number | null; pop?: number; over?: Partial<Pose>; size?: number }> = ({ t, value, pop: p = 1, over, size }) => {
  const { pose, bottom, top } = sweeping(t, over);
  return (
    <>
      <Person pose={pose} position={CLEANER_AT} yaw={CLEANER_YAW} look={CLEANER} value={value} pop={p} tagSize={size} />
      <Broom top={top} bottom={bottom} />
    </>
  );
};
const MILLION = 2000000;

const Quiet: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <BigStreet seed="quiet" day lamps={false} trees={false} />
    <Leaves area={[12.6, 21, -12, 4]} count={90} y={PY + 0.02} seed="sweep" />
    <Sky t={t} tint="overcast" seed="quiet" y={50} radius={240} count={22} />
    {children}
  </>
);

/** Everyone on the street in week two, walking (lanes as in the cold open). */
const QUIET_LANES: Lane[] = [
  { x: 19.8, z0: -2, dir: -1, seed: 61, value: 1420 },
  { x: 19.8, z0: -18, dir: -1, seed: 62, value: 312.5 },
  { x: 14.2, z0: -26, dir: 1, seed: 63, value: 9870 },
  { x: 14.2, z0: -10, dir: 1, seed: 64, value: 48200 },
  { x: -15.0, z0: 4, dir: -1, seed: 65, value: 2.1 },
  { x: -15.0, z0: -16, dir: -1, seed: 66, value: 760 },
  { x: -18.5, z0: -6, dir: 1, seed: 67, value: 15300 },
  { x: -18.5, z0: -26, dir: 1, seed: 68, value: 88.9 },
];
const quietWalkers = (t: number, size = 2.2): Body[] =>
  QUIET_LANES.map((m) => {
    const yaw = m.dir > 0 ? 0 : Math.PI;
    return { pos: walkAt([m.x, PY, m.z0], yaw, t - 19), yaw, pose: walkPose(t * WALK.cadence + m.seed * 0.37), look: m.seed % 2 ? richLook(m.seed) : townLook(m.seed), value: m.value, size };
  });

/** "Week two: the richest person on your street?": a slow drone pass over everyone's numbers. */
const c3Search: ShotFn = (c) => {
  const cam = move({ position: [6, 12, 14], target: [15, 2.5, -14] }, { position: [8, 11, 10], target: [15, 2.5, -14] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[70, 380]} shadowSize={50}>
      <Quiet t={c.t}>
        <People list={quietWalkers(c.t, 3.2)} />
        <Cleaner t={c.t} value={null} />
      </Quiet>
    </Shot>
  );
};

/** "The quiet cleaner…": sweeping leaves; tilt up to the number. £2,000,000. */
const c3Cleaner: ShotFn = (c) => {
  const cam = move({ position: [19.6, 1.8, 3.8], target: [16.5, 3.2, -4] }, { position: [19.4, 2.4, 3.4], target: [16.5, 4.6, -4] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[70, 380]} shadowSize={20}>
      <Quiet t={c.t}>
        <Cleaner t={c.t} value={MILLION} pop={pop(c.lt, 0.28)} />
        <pointLight position={[16.5, 6.4, -3]} color="#FFD35A" intensity={30 * pop(c.lt, 0.28)} distance={9} decay={2} />
      </Quiet>
    </Shot>
  );
};

/** The street freezes and stares. Even the traffic stops. */
const FROZEN: { at: V3; value: number; seed: number }[] = [
  { at: [12.6, PY, -9.5], value: 1420, seed: 61 },
  { at: [14.8, PY, -11.5], value: 312.5, seed: 62 },
  { at: [13.0, PY, -16.5], value: 9870, seed: 63 },
  { at: [16.6, PY, -19], value: 48200, seed: 64 },
  { at: [10.6, 0, -19], value: 2.1, seed: 65 },
  { at: [12.2, PY, -25], value: 760, seed: 66 },
  { at: [15.0, PY, -29], value: 15300, seed: 67 },
  { at: [8.6, 0, -27], value: 88.9, seed: 68 },
];
const c3Freeze: ShotFn = (c) => {
  const cam = move({ position: [14.4, 3.2, 10.5], target: [15.3, 4.2, -10], fov: 44 }, { position: [14.4, 3.2, 9.5], target: [15.3, 4.2, -10], fov: 44 }, c);
  const target: V3 = [CLEANER_AT[0], 3.9, CLEANER_AT[2]];
  return (
    <Shot mood="overcast" camera={cam} fog={[70, 380]} shadowSize={40}>
      <Quiet t={c.t}>
        <Cleaner t={c.t} value={MILLION} />
        <pointLight position={[16.5, 6.4, -3]} color="#FFD35A" intensity={30} distance={9} decay={2} />
        <People
          list={FROZEN.map((f) => {
            const yaw = Math.atan2(target[0] - f.at[0], target[2] - f.at[2]) + (random(`fz${f.seed}`) - 0.5) * 0.5;
            return { pos: f.at, yaw, pose: stareAt(f.at, yaw, target, { lShoulder: [0.08, 0.3], rShoulder: [0.08, 0.3] }), look: f.seed % 2 ? richLook(f.seed) : townLook(f.seed), value: f.value };
          })}
        />
      </Quiet>
    </Shot>
  );
};

/** "…forty years.": Slavoski, jaw on the floor, lit gold. */
const c3Jaw: ShotFn = (c) => {
  const me: V3 = [15.0, PY, -14];
  const cam = move({ position: [14.4, 4.38, me[2] + 6.0], target: [15.0, 4.38, me[2]] }, { position: [14.5, 4.38, me[2] + 5.3], target: [15.0, 4.4, me[2]] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[70, 380]} shadowSize={20}>
      <Quiet t={c.t}>
        <Person pose={mergePose(REST, { expression: "awe", headYaw: 0.35, headPitch: 0.12, lShoulder: [0.1, 0.25], rShoulder: [0.1, 0.25] })} position={me} yaw={0.12} value={MINE} />
        <pointLight position={[17, 6, me[2] + 5]} color="#FFD35A" intensity={22} distance={12} decay={2} />
      </Quiet>
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 big number, big target (rainy night)

const C4 = 25.16;
/** The man with £85,000: walks up the alley, glances back, then runs. */
const manZ = (ct: number) => (ct < 2.3 ? -24 + 2.4 * ct : -24 + 2.4 * 2.3 + 6.5 * (ct - 2.3));
const manPose = (ct: number): Pose => {
  if (ct >= 2.3) return runPose((ct - 2.3) * 1.5);
  const glance = k01(ct, 1.9, 2.15);
  return mergePose(walkPose(ct * WALK.cadence), { headYaw: 1.1 * glance, twist: 0.35 * glance, expression: glance > 0.5 ? "alarm" : "neutral" });
};
const MAN_X = 0.6;
const RICH_MAN = suitLook(7);
const THIEVES = [
  { x: -2.6, lag: 0, seed: 1, value: 0.4 },
  { x: 0.4, lag: 0.25, seed: 2, value: 2.15 },
  { x: 3.0, lag: 0.1, seed: 3, value: 1.08 },
];
const thiefZ = (ct: number, lag: number) => {
  const s = ct - 1.0 - lag;
  if (s <= 0) return -38;
  return s < 1.4 ? -38 + 2.6 * s : -38 + 2.6 * 1.4 + 6.2 * (s - 1.4);
};
const thiefPose = (ct: number, lag: number): Pose => {
  const s = ct - 1.0 - lag;
  if (s >= 1.4) return { ...runPose(s * 1.5 + lag), expression: "neutral" };
  return mergePose(walkPose(Math.max(0, s) * 0.8, 0.7), { lean: 0.22, headPitch: -0.05 });
};

const AlleyScene: React.FC<{ ct: number; t: number; rainAt: V3 }> = ({ ct, t, rainAt }) => {
  const mz = manZ(ct);
  const manPos: V3 = [MAN_X, 0, mz];
  const mp = manPose(ct);
  const tg = tagAt(mp, manPos, 0);
  return (
    <>
      <Alley />
      <Person pose={mp} position={manPos} look={RICH_MAN} value={85000} />
      <pointLight position={[tg[0], tg[1] + 0.2, tg[2] + 1.4]} color="#5CF29A" intensity={10} distance={8} decay={2} />
      {THIEVES.map((th) => {
        const z = thiefZ(ct, th.lag);
        const out = clamp01((ct - 1.0 - th.lag) / 0.5);
        // they step out of the doorways (x ±5) into the alley
        const x = th.x + (th.x < 0 ? -2 : 2) * (1 - out);
        return <Person key={th.seed} pose={thiefPose(ct, th.lag)} position={[x, 0, z]} look={thiefLook(th.seed)} value={th.value} tagSize={1.8} />;
      })}
      <Rain center={rainAt} size={[13, 16, 22]} t={t} count={900} seed="alley" speed={20} thickness={0.02} opacity={0.5} />
    </>
  );
};

/** "Month one:": the rainy alley. A man walks home under a big green £85,000. */
const c4Alley: ShotFn = (c) => {
  const ct = c.t - C4;
  const cam = move({ position: [1.6, 3.2, -8.5], target: [0, 4.4, -40] }, { position: [1.4, 3.2, -9.5], target: [0, 4.4, -40] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[18, 90]} shadowSize={24} light={0.75}>
      <AlleyScene ct={ct} t={c.t} rainAt={[0, 7, -18]} />
    </Shot>
  );
};

/** "…thieves start following…": hoods step out of the dark behind him. */
const c4Follow: ShotFn = (c) => {
  const ct = c.t - C4;
  const cam = move({ position: [-2.4, 2.4, -49], target: [0.2, 3.3, -20] }, { position: [-2.2, 2.4, -47.6], target: [0.2, 3.3, -19] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[18, 90]} shadowSize={24} light={0.75}>
      <AlleyScene ct={ct} t={c.t} rainAt={[0, 7, -40]} />
    </Shot>
  );
};

/** "…anyone with a big number.": he looks back and runs for it. */
const c4Run: ShotFn = (c) => {
  const ct = c.t - C4;
  const mz = manZ(ct);
  const cam: CameraSpec = { position: [1.4, 3.7, mz + 9.5], target: [0.2, 3.7, mz - 4] };
  return (
    <Shot mood="night" camera={cam} fog={[18, 90]} shadowSize={24} light={0.75} shake={ct > 2.3 ? 0.05 : 0} shakeSeed="run">
      <AlleyScene ct={ct} t={c.t} rainAt={[0, 7, mz + 2]} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 the bank run (storm)

const STORM_KEY: V3 = [-0.4, 1, 0.5];
const QUEUE_VALUES = [85000, 240000, 1200000, 56000, 33750, 910000, 12400, 4700000, 67000, 150000, 23000, 380000, 2100000, 99000];
const DOOR: V3 = [0, 1.5, -2.4];
const queueAt = (i: number): V3 => [3 + i * 1.9, 0, 7.2 + i * 1.1];
const queue = (lt: number, drain: (i: number, at: V3) => number | null = () => null, size = 2.2): Body[] =>
  QUEUE_VALUES.map((v, i) => {
    const at = queueAt(i);
    const yaw = Math.atan2(DOOR[0] - at[0], DOOR[2] - at[2]);
    const d = drain(i, at);
    return {
      pos: at,
      yaw,
      pose: mergePose(REST, { headYaw: Math.sin(lt * 1.3 + i) * 0.2, expression: d === 0 ? "alarm" : "neutral" }),
      look: richLook(80 + i),
      value: d ?? v,
      size,
    };
  });

const Plaza: React.FC<{ t: number; closed?: number; children?: React.ReactNode }> = ({ t, closed = 0, children }) => (
  <>
    <BankStreet />
    <Bank closed={closed} />
    <Sky t={t} tint="storm" seed="bankrun" y={42} radius={200} count={26} />
    {children}
  </>
);

/** A man who already withdrew everything, walking off with his cash case. */
const Leaver: React.FC<{ lt: number }> = ({ lt }) => {
  const at: V3 = walkAt([-5.5, 0, 6.5], 0.35, lt, 2.2);
  const pose = mergePose(walkPose(lt * 0.9), { rShoulder: [0.05, 0.22], rElbow: 0.1, expression: "smile" });
  const hand = handPosition(pose, "r", at, 0.35);
  return (
    <>
      <Person pose={pose} position={at} yaw={0.35} look={suitLook(95)} value={0} />
      <CashCase position={[hand[0], hand[1] + 0.05, hand[2]]} yaw={0.35 + Math.PI / 2} />
    </>
  );
};

/** "So the rich pull all their money…": a queue of big numbers all the way to the bank's doors. */
const c5Queue: ShotFn = (c) => {
  const cam = move({ position: [30, 15, 33], target: [3, 2.5, 3] }, { position: [29, 14.4, 31.6], target: [3, 2.5, 3] }, c);
  return (
    <Shot mood="storm" keyDir={STORM_KEY} camera={cam} fog={[60, 300]} shadowSize={50} light={1.15}>
      <Plaza t={c.t}>
        <People list={queue(c.lt)} />
        <Leaver lt={c.lt} />
      </Plaza>
    </Shot>
  );
};

/** "…out of the banks.": a cash case walks out; its owner's number drains to £0; the door sign spins to CLOSED. */
const c5Out: ShotFn = (c) => {
  const cam = move({ position: [-0.7, 3.5, 12.8], target: [-0.3, 3.7, -1.5] }, { position: [-0.6, 3.5, 11.8], target: [-0.3, 3.7, -1.5] }, c);
  const A: V3 = [-1.1, BANK_TOP, -1.9 + Math.min(c.lt, 1.4) * 2.0];
  const aPose = mergePose(walkPose(c.lt * 1.0, 0.8), { rShoulder: [0.05, 0.22], rElbow: 0.1, expression: "smile" });
  const aHand = handPosition(aPose, "r", A);
  return (
    <Shot mood="storm" keyDir={STORM_KEY} camera={cam} fog={[60, 300]} shadowSize={20} light={1.15}>
      <Plaza t={c.t} closed={k01(c.lt, 0.55, 0.85)}>
        <Person pose={aPose} position={A} look={{ ...richLook(90), hairStyle: "bun" }} value={draining(1200000, c.lt, 0.15)} tagSize={1.8} />
        <CashCase position={[aHand[0], aHand[1] + 0.05, aHand[2]]} yaw={Math.PI / 2} />
      </Plaza>
    </Shot>
  );
};
const BANK_TOP = 1.5;
/** Carrying a gold stack in both hands in front of the chest. */
const GOLD_HOLD: Partial<Pose> = { lShoulder: [0.85, 0.02], rShoulder: [0.85, 0.02], lElbow: 1.15, rElbow: 1.15 };
const GoldInHands: React.FC<{ pose: Pose; at: V3; yaw?: number }> = ({ pose, at, yaw = 0 }) => {
  const l = handPosition(pose, "l", at, yaw);
  const r = handPosition(pose, "r", at, yaw);
  return <GoldStack position={[(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - 0.05, (l[2] + r[2]) / 2]} yaw={yaw} />;
};

/** Extra people on the plaza (not in the queue). */
const PLAZA: { at: V3; value: number; seed: number }[] = [
  { at: [-6, 0, 10], value: 640000, seed: 101 },
  { at: [-10, 0, 15], value: 72000, seed: 102 },
  { at: [-3, 0, 17], value: 18500, seed: 103 },
  { at: [-14, 0, 9], value: 3300000, seed: 104 },
  { at: [1, 0, 21], value: 45000, seed: 105 },
  { at: [-8, 0, 22], value: 260000, seed: 106 },
  { at: [12, 0, 22.5], value: 8800, seed: 107 },
];

/** "Every number drops to zero…": a wave of £0 rolling out from the bank. */
const c5Zero: ShotFn = (c) => {
  const cam = move({ position: [-18, 21, 38], target: [6, 2, 6] }, { position: [-16, 19, 34], target: [6, 2, 6.5] }, c);
  const drop = (at: V3, v: number) => draining(v, c.lt, 0.15 + Math.hypot(at[0] - DOOR[0], at[2] - DOOR[2]) / 34, 0.7);
  return (
    <Shot mood="storm" keyDir={STORM_KEY} camera={cam} fog={[70, 320]} shadowSize={60} light={1.15}>
      <Plaza t={c.t} closed={1}>
        <People list={queue(c.lt, (i, at) => drop(at, QUEUE_VALUES[i]), 3.2)} />
        <People
          list={PLAZA.map((p) => ({ pos: p.at, yaw: Math.atan2(DOOR[0] - p.at[0], DOOR[2] - p.at[2]), pose: mergePose(REST, { expression: "awe", headPitch: 0.3 }), look: townLook(p.seed), value: drop(p.at, p.value), size: 3.2 }))}
        />
      </Plaza>
    </Shot>
  );
};

/** "…and nobody knows who's really rich anymore.": the banker and the busker, both £0. */
const c5Nobody: ShotFn = (c) => {
  const cam = move({ position: [3.9, 4.0, 27.5], target: [3.7, 3.55, 14.5] }, { position: [3.8, 3.95, 26.2], target: [3.7, 3.55, 14.5] }, c);
  const L: V3 = [2.2, 0, 14.5];
  const R: V3 = [5.2, 0, 14.5];
  const shrug = k01(c.lt, 0.9, 1.3);
  const rich = mergePose(REST, { ...GOLD_HOLD, headYaw: -0.5 + 0.3 * shrug, headPitch: 0.25 * shrug, expression: "worried" });
  const poor = shrugPose(shrug, { headYaw: 0.55, expression: "awe" });
  return (
    <Shot mood="storm" keyDir={STORM_KEY} camera={cam} fog={[60, 300]} shadowSize={30} light={1.15}>
      <Plaza t={c.t} closed={1}>
        <People list={queue(c.lt, () => 0)} />
        <Person pose={rich} position={L} yaw={0.25} look={suitLook(93)} value={0} />
        <GoldInHands pose={rich} at={L} yaw={0.25} />
        <Person pose={poor} position={R} yaw={-0.25} look={{ ...crowdLook(94), cap: "#8A3A3A", jacket: "#7A6A5A", jacketShade: "#64564A" }} value={0} />
      </Plaza>
    </Shot>
  );
};

/** Slavoski in the middle of the plaza after the run. */
const ME_PLAZA: V3 = [2, 0, 12];
const MILLING: { at: V3; seed: number }[] = [
  { at: [-2.6, 0, 10], seed: 111 },
  { at: [-1.2, 0, 16.6], seed: 112 },
  { at: [6.2, 0, 16.2], seed: 113 },
  { at: [6.6, 0, 9.8], seed: 114 },
  { at: [-5.8, 0, 14], seed: 115 },
  { at: [9.8, 0, 13.4], seed: 116 },
  { at: [3, 0, 6.6], seed: 117 },
  { at: [-4.4, 0, 5.8], seed: 118 },
  { at: [10.4, 0, 7.2], seed: 119 },
  { at: [0.4, 0, 21], seed: 120 },
  { at: [7.4, 0, 21], seed: 121 },
  { at: [-7.8, 0, 19.6], seed: 122 },
];
const milling = (lt: number, size?: number): Body[] =>
  MILLING.map((m) => {
    const yaw = random(`mill${m.seed}`) * Math.PI * 2;
    return { pos: m.at, yaw, pose: mergePose(REST, { headYaw: Math.sin(lt * 1.6 + m.seed) * 0.6, headPitch: 0.15, expression: "worried" }), look: m.seed % 2 ? richLook(m.seed) : townLook(m.seed), value: 0, size };
  });

/** "Except you.": a sea of grey £0… and one red £12.47. The clouds part. */
const c5Except: ShotFn = (c) => {
  const cam = move({ position: [2, 15, 33], target: [2, 3, 12] }, { position: [2, 12, 26.5], target: [2, 3.2, 12] }, c);
  const beam = k01(c.lt, 0.1, 0.7);
  return (
    <Shot mood="storm" keyDir={STORM_KEY} camera={cam} fog={[60, 300]} shadowSize={40} light={1.15}>
      <Plaza t={c.t} closed={1}>
        <People list={milling(c.lt, 2.6)} />
        <Person pose={mergePose(REST, { headPitch: 0.3, expression: "awe" })} position={ME_PLAZA} value={MINE} tagSize={2.6} />
        <SunBeam at={ME_PLAZA} opacity={0.22 * beam} radius={3.2} />
        <pointLight position={[2, 9, 14]} color="#FFE2A8" intensity={40 * beam} distance={16} decay={2} />
      </Plaza>
    </Shot>
  );
};

/** "Still twelve forty-seven.": he looks up at it… and shrugs. */
const c5Shrug: ShotFn = (c) => {
  const cam = move({ position: [1.2, 3.75, ME_PLAZA[2] + 8.8], target: [2, 3.6, ME_PLAZA[2]] }, { position: [1.3, 3.75, ME_PLAZA[2] + 8.0], target: [2, 3.6, ME_PLAZA[2]] }, c);
  const s = k01(c.lt, 0.7, 1.05);
  const pose = shrugPose(s, { headPitch: 0.3 * (1 - s) + 0.05, expression: s > 0.5 ? "smile" : "neutral" });
  return (
    <Shot mood="storm" keyDir={STORM_KEY} camera={cam} fog={[60, 300]} shadowSize={20} light={1.15}>
      <Plaza t={c.t} closed={1}>
        <People list={milling(c.lt)} />
        <Person pose={pose} position={ME_PLAZA} value={MINE} />
        <SunBeam at={ME_PLAZA} opacity={0.2} radius={3.2} />
        <pointLight position={[2, 9, 14]} color="#FFE2A8" intensity={40} distance={16} decay={2} />
      </Plaza>
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 show or hide? (night rooftop)

const BTN_X = 1.85;
const BTN_Z = 0.8;
/** Floating numbers over the night city behind the rooftop. */
const CITY_TAGS = Array.from({ length: 40 }, (_, i) => ({
  at: [(random(`ct${i}x`) - 0.5) * 150, -6 + random(`ct${i}y`) * 22, -55 - random(`ct${i}z`) * 110] as V3,
  value: [12.47, 850, 3.2, 64000, 1250, 2000000, 7.9, 18300, 420, 95000][i % 10] * (0.5 + random(`ct${i}v`)),
}));

const Rooftop: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <>
    <mesh position={[0, -0.1, -2]} receiveShadow>
      <BoxG args={[70, 0.2, 26]} />
      <Flat color={P.roof} />
    </mesh>
    <mesh position={[0, 0.6, -14.6]} castShadow receiveShadow>
      <BoxG args={[70, 1.2, 0.6]} />
      <Flat color="#3A3F55" />
    </mesh>
    {[
      [-9, -6, 2.6],
      [10, -4, 2.0],
    ].map(([x, z, h], i) => (
      <mesh key={i} position={[x, h / 2, z]} castShadow>
        <BoxG args={[3.4, h, 2.6]} />
        <Flat color="#4A5064" />
      </mesh>
    ))}
    <group position={[0, -24, -40]}>
      <Skyline radius={120} count={34} seed="night" arc={[Math.PI * 0.72, Math.PI * 1.28]} power={1} />
      <Skyline radius={70} count={20} seed="night2" arc={[Math.PI * 0.78, Math.PI * 1.22]} power={1} />
    </group>
    {CITY_TAGS.map((ct, i) => (
      <BalanceTag key={i} position={ct.at} value={Math.round(ct.value * 100) / 100} size={5.2} glow={0.8} />
    ))}
    {children}
  </>
);

/** Both arms out, hands hovering over the two buttons (cached reaches). */
const choosePose = (show: number, hide: number, over: Partial<Pose> = {}): Pose => {
  let p = mergePose(REST, { expression: "smile", ...over });
  const hover = (x: number, k: number): V3 => [x, 2.8 + 0.25 * (1 - k), BTN_Z];
  p = reachC(p, "r", hover(-BTN_X, Math.round(show * 4) / 4));
  p = reachC(p, "l", hover(BTN_X, Math.round(hide * 4) / 4));
  return p;
};

const Choice: React.FC<{ c: ShotCtx; show: number; hide: number; pose: Pose }> = ({ c, show, hide, pose }) => (
  <>
    <Rooftop>
      <Person pose={pose} position={[0, 0, 0]} value={MINE} />
      <BigButton position={[-BTN_X, 0, BTN_Z]} color="#3FD47A" lines={["SHOW MY", "NUMBER"]} lit={show} />
      <BigButton position={[BTN_X, 0, BTN_Z]} color="#E8484A" lines={["HIDE MY", "NUMBER"]} lit={hide} />
    </Rooftop>
  </>
);

const question = (c: ShotCtx) => <CardLine text="WOULD YOU SHOW YOURS?" y={330} appearFrame={Math.round((c.t - c.lt + 0.25) * 30)} />;

/** "So… would you want your number on show,": the two buttons. SHOW lights up. */
const c6Show: ShotFn = (c) => {
  const cam = move({ position: [0, 3.4, 14.5], target: [0, 3.0, 0] }, { position: [0, 3.35, 13.2], target: [0, 3.0, 0] }, c);
  const show = k01(c.t, 41.2, 41.6);
  return (
    <Shot mood="night" camera={cam} fog={[40, 260]} shadowSize={16} light={0.8} overlay={question(c)}>
      <Choice c={c} show={0.25 + 0.75 * show} hide={0.2} pose={choosePose(show, 0, { headYaw: -0.45 * show, headPitch: -0.1 * show })} />
    </Shot>
  );
};

/** "…or hidden forever?": HIDE lights up; he looks from one to the other, then at us. */
const c6Hide: ShotFn = (c) => {
  const cam = move({ position: [0, 3.3, 13.4], target: [0, 3.05, 0] }, { position: [0, 3.25, 12.6], target: [0, 3.05, 0] }, c);
  const hide = k01(c.lt, 0.0, 0.35);
  const back = k01(c.lt, 1.0, 1.4);
  const pose = choosePose(1 - hide * 0.6, hide, { headYaw: 0.45 * hide * (1 - back), headPitch: -0.1 * (1 - back), expression: back > 0.5 ? "smile" : "worried" });
  return (
    <Shot mood="night" camera={cam} fog={[40, 260]} shadowSize={16} light={0.8} overlay={<CardLine text="WOULD YOU SHOW YOURS?" y={330} />}>
      <Choice c={c} show={0.4 + 0.6 * (1 - hide) + 0.3 * back * (0.5 + 0.5 * Math.sin(c.lt * 9))} hide={0.25 + 0.75 * hide} pose={pose} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Shorts cover: the busy morning street, everyone's number up, Slavoski staring up at his £12.47. */
export const thumbShot: ShotFn = () => {
  const t = 4.6;
  // his tag sits just under the hook text (~40%), his face below it (~58%)
  const cam: CameraSpec = { position: [ME_X - 1.6, 3.6, STOP[2] + 10.9], target: [ME_X + 0.2, 4.56, STOP[2]] };
  return (
    <Shot mood="day" keyDir={MORNING_SUN} camera={cam} fog={[80, 420]} shadowSize={30}>
      <Morning t={t}>
        {/* minus the walker whose £1,240 would sit across his tag */}
        <People list={commuters(t, 2.6).filter((_, i) => i !== 3)} />
        <Person pose={mergePose(REST, { headPitch: 0.45, expression: "alarm", lShoulder: [0.3, 0.36], rShoulder: [0.3, 0.36], lElbow: 0.7, rElbow: 0.7 })} position={STOP} value={MINE} tagSize={3.0} />
      </Morning>
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldStreet },
    { cue: "bank balance", fn: coldWide },
    { cue: "Yours says", fn: coldRoll },
    { cue: "forty-seven", fn: coldFace },
  ],
  c1: [
    { cue: null, fn: c1Car },
    { cue: "designer clothes", fn: c1Clothes },
    { cue: "sports car", fn: c1Roof },
    { cue: "Three pounds", fn: c1Reveal },
    { cue: "Fake rich", fn: c1Laugh },
    { cue: "get exposed", fn: c1Everywhere },
  ],
  c2: [
    { cue: null, fn: c2Terrace },
    { cue: "changes overnight", fn: c2Other },
    { cue: "People check", fn: c2Check },
    { cue: "before your face", fn: c2Leave },
  ],
  c3: [
    { cue: null, fn: c3Search },
    { cue: "The quiet cleaner", fn: c3Cleaner },
    { cue: "who's been saving", fn: c3Freeze },
    { cue: "forty years", fn: c3Jaw },
  ],
  c4: [
    { cue: null, fn: c4Alley },
    { cue: "thieves start", fn: c4Follow },
    { cue: "anyone with", fn: c4Run },
  ],
  c5: [
    { cue: null, fn: c5Queue },
    { cue: "money out", fn: c5Out },
    { cue: "Every number", fn: c5Zero },
    { cue: "and nobody", fn: c5Nobody },
    { cue: "Except you", fn: c5Except },
    { cue: "Still twelve", fn: c5Shrug },
  ],
  c6: [
    { cue: null, fn: c6Show },
    { cue: "hidden forever", fn: c6Hide },
  ],
};
