/**
 * Shots for "What If Every Human Had NINE Lives?" (ep. 8).
 * Each shot is a cue phrase (or null = the chapter start) plus a function of local time `lt`.
 * The hook opens mid-action on a city street (a falling safe, cartoon and non-graphic), not on Earth.
 * Time and weather arc: bright morning street → midday sky and rooftops → overcast registry and office →
 * night courtroom → golden sunset club → rainy night street → dawn living room → snowy dusk park → starry night roof.
 */
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, random } from "remotion";
import { Building, CityGrid, Ground, Plane, Road, StreetSet } from "../../slavoski/city";
import { BoxG, CylG } from "../../slavoski/detail";
import type { HeroLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Clouds, Rain, Snow } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { handPosition, headPosition, Hero, mergePose, REST, walkPose, type Pose } from "../../slavoski/rig/Hero";
import { sittingPose } from "../../slavoski/room";
import { CanvasPanel, fitText } from "../../slavoski/screens";
import { lerpCam, Stage, type CameraSpec } from "../../slavoski/Stage";
import { wordAt, type CuedShot } from "../../slavoski/timeline";
import { VanishPuff } from "../no-humans/props";
import { Capitol, Chair } from "../smart-animals/props";
import { Skyline } from "../no-work-2036/props";
import { SnowGround, SnowPine } from "../satellites-dark/props";
import { CITY } from "../ww3-countdown/props";
import {
  Armchair,
  BENCH,
  BOUNCER,
  Cake,
  Cane,
  ClubEntrance,
  Courtroom,
  crowdLook,
  drawLivesCard,
  drawPlain,
  DustPuff,
  Fields,
  Flashes,
  Gavel,
  GRANDPA,
  Heart,
  HEART,
  HEART_EMPTY,
  HeartRow,
  HeartSea,
  InsuranceOffice,
  JUDGE,
  Lake,
  LifeScanner,
  LivingRoom,
  LOVED,
  ParachutePack,
  PARK_BENCH,
  ParkBench,
  respawnVanish,
  RespawnBeam,
  RICH,
  RoomShell,
  Rope,
  Safe,
  SafetyGear,
  ShardBurst,
  drawHeart,
} from "./props";

export type ShotCtx = { lt: number; dur: number; t: number; words: Caption[]; width: number; height: number };
export type ShotFn = (c: ShotCtx) => React.ReactNode;

// ---------------------------------------------------------------- helpers

const LEAD = 0.12;
const span = (dur: number) => Math.min(Number.isFinite(dur) ? dur : 2.5, 4);
const move = (a: CameraSpec, b: CameraSpec, c: ShotCtx) => lerpCam(a, b, c.lt / span(c.dur));
const k01 = (lt: number, a: number, b: number) => ease(clamp01((lt - a) / (b - a)));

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

const CLOUD = { day: "#F4F6FA", sunset: "#F7C0A0", overcast: "#AEB6C2", storm: "#3E4656", snow: "#DCE3EC", dawn: "#E8C0B0" } as const;
const Sky: React.FC<{ t: number; tint: keyof typeof CLOUD; y?: number; radius?: number; count?: number; seed?: string }> = ({ t, tint, y = 45, radius = 200, count = 16, seed = "sky" }) => (
  <Clouds t={t} color={CLOUD[tint]} y={y} radius={radius} count={count} seed={seed} />
);

/** Slavoski (or anyone) with their heart row floating above the head, turned toward the camera. */
const Person: React.FC<{
  at: V3;
  cam: CameraSpec;
  t: number;
  lives: number;
  pose?: Pose;
  yaw?: number;
  look?: HeroLook;
  losing?: number;
  flicker?: number;
  gold?: boolean;
  size?: number;
  vanish?: number;
  ghost?: number;
  seed?: string;
  halo?: number;
  empties?: boolean;
  hearts?: boolean;
  heartsOpacity?: number;
  rise?: number;
  heartsAt?: V3;
}> = (p) => {
  const pose = p.pose ?? REST;
  const head = headPosition(pose, p.at, p.yaw ?? 0);
  const hc: V3 = p.heartsAt ?? [head[0], head[1] + 0.68 + 0.6 + (p.rise ?? 0), head[2]];
  return (
    <>
      {p.vanish === undefined || p.vanish < 1 ? <Hero pose={pose} position={p.at} yaw={p.yaw ?? 0} look={p.look} vanish={p.vanish ?? 0} ghost={p.ghost ?? 0} /> : null}
      {p.hearts !== false ? (
        <HeartRow
          center={hc}
          lives={p.lives}
          face={p.cam.position}
          t={p.t}
          losing={p.losing}
          flicker={p.flicker}
          gold={p.gold}
          size={p.size ?? 0.26}
          seed={p.seed ?? "p"}
          halo={p.halo}
          empties={p.empties}
          opacity={p.heartsOpacity}
        />
      ) : null}
    </>
  );
};

/** Belly-up skydiver lying back with hands behind the head ("chill"), for the top-down freefall. */
const CHILL: Pose = mergePose(REST, { lShoulder: [2.75, 0.55], rShoulder: [2.75, 0.55], lElbow: 2.0, rElbow: 2.0, lHip: [0.15, 0.12], rHip: [0.25, -0.05], lKnee: 0.5, rKnee: 0.2, expression: "smile" });
const SPREAD: Pose = mergePose(REST, { lShoulder: [0.2, 1.7], rShoulder: [0.2, 1.7], lElbow: 0.5, rElbow: 0.5, lHip: [0.2, 0.3], rHip: [0.2, 0.3], lKnee: 0.8, rKnee: 0.8, expression: "smile" });
const LEAP: Pose = mergePose(REST, { lShoulder: [0.3, 2.3], rShoulder: [0.3, 2.3], lElbow: 0.3, rElbow: 0.3, lHip: [1.0, 0.05], rHip: [-0.7, 0.05], lKnee: 0.4, rKnee: 1.1, lean: 0.15, expression: "smile" });
const BALANCE: Pose = mergePose(REST, { lShoulder: [0.15, 1.45], rShoulder: [0.15, 1.45], lElbow: 0.15, rElbow: 0.15, expression: "neutral" });

/** The safe drops onto the street: hit time from the narration ("you die"). */
const hitTime = (words: Caption[]) => wordAt(words, "you die", 1, 2.18) - LEAD + 0.6;
/** Height of the safe's base: ≈ 24 at the start of the look-up shot, ≈ 5.7 (above his hearts) at the cut. */
const safeY = (t: number, hit: number) => {
  const dt = Math.max(0, hit - t);
  return 8 * dt + 2.5 * dt * dt;
};

/** Slavoski's spot on the morning street, and where he respawns. */
const HOOK: V3 = [16.8, 0, 4];
const RESPAWN: V3 = [19.9, 0, 4];

// ---------------------------------------------------------------- cold open: the hook

/** 0 s: bright morning, Slavoski strolls along the pavement under his nine hearts. */
const coldWalk: ShotFn = (c) => {
  const z = 1.2 + c.lt * 1.9;
  const at: V3 = [HOOK[0], 0, z];
  const cam = move({ position: [15.2, 3.3, z + 10.8], target: [16.6, 3.9, z] }, { position: [15.4, 3.4, z + 9.6], target: [16.6, 4.0, z] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 400]} shadowSize={20}>
      <BigStreet seed="hook" day />
      <Sky t={c.t} tint="day" seed="hook" />
      <Person at={at} cam={cam} t={c.t} lives={9} pose={mergePose(walkPose(c.lt * 1.5, 0.8), { expression: "smile", headYaw: -0.1 })} halo={0.35} />
    </Shot>
  );
};

/** Looking up past his head: a safe plummeting from a snapped rope high above. */
const coldLookUp: ShotFn = (c) => {
  const hit = hitTime(c.words);
  // His point of view, looking straight up as the safe comes down at him.
  const y = safeY(c.t, hit);
  const cam: CameraSpec = { position: [17.3, 3.9, 6.4], target: [16.8, y + 1.1, 4], up: [0, 0, -1] };
  return (
    <Shot mood="day" camera={cam} fog={[60, 400]} shadowSize={30} shake={c.lt > 0.9 ? 0.04 : 0}>
      <BigStreet seed="hook" day />
      <Sky t={c.t} tint="day" seed="hookup" y={70} />
      <Safe position={[HOOK[0], safeY(c.t, hit), HOOK[2]]} rotation={[0.1, c.t * 0.6, 0.05]} />
    </Shot>
  );
};

/** Wide from across the street: a white flash where he stood, the safe slams down, one heart breaks off his row. */
const coldImpact: ShotFn = (c) => {
  const hit = hitTime(c.words);
  const since = c.t - hit;
  const cam = move({ position: [10.2, 4.8, 17.5], target: [17.8, 3.2, 4] }, { position: [10.6, 4.6, 16.6], target: [17.8, 3.1, 4] }, c);
  return (
    <Shot mood="day" camera={cam} fog={[60, 400]} shadowSize={30} shake={since > 0 && since < 0.35 ? 0.3 * (1 - since / 0.35) : 0}>
      <BigStreet seed="hook" day lamps={false} trees={false} />
      <Sky t={c.t} tint="day" seed="hook" />
      <Hero pose={mergePose(REST, { headPitch: 0.65, expression: "alarm" })} position={HOOK} vanish={clamp01(c.lt / 0.16)} />
      <VanishPuff center={[HOOK[0], 2.4, HOOK[2]]} progress={clamp01(c.lt / 0.7)} seed="hookpuff" />
      {c.lt < 0.25 ? <Halo position={[HOOK[0], 2.6, HOOK[2]]} size={9 * (1 - c.lt / 0.25)} color="#FFFFFF" opacity={1} /> : null}
      <Safe position={[HOOK[0], since > 0 ? 0 : safeY(c.t, hit), HOOK[2]]} rotation={[since > 0 ? 0 : 0.1, since > 0 ? hit * 0.6 : c.t * 0.6, since > 0 ? 0 : 0.05]} />
      <DustPuff center={[HOOK[0], 0, HOOK[2]]} k={clamp01(since / 1.2)} size={3.0} seed="hookdust" />
      <HeartRow center={[RESPAWN[0], 4.9, RESPAWN[2]]} lives={8} losing={clamp01(c.lt / 0.65)} face={cam.position} t={c.t} size={0.32} seed="slav" />
    </Shot>
  );
};

/** A golden beam beside the safe: Slavoski grows back out of it, completely unharmed. */
const coldRespawn: ShotFn = (c) => {
  const hit = hitTime(c.words);
  const k = clamp01(c.lt / 1.7);
  const cam = move({ position: [13.0, 4.1, 20.5], target: [18.4, 3.7, 4] }, { position: [13.6, 4.0, 18.8], target: [18.6, 3.7, 4] }, c);
  const look = c.lt < 0.9 ? 0 : c.lt < 1.5 ? 1 : 2;
  const pose =
    look === 0
      ? mergePose(REST, { expression: "awe" })
      : look === 1
        ? mergePose(REST, { lShoulder: [0.9, 0.25], rShoulder: [0.9, 0.25], lElbow: 1.3, rElbow: 1.3, headPitch: -0.45, expression: "awe" })
        : mergePose(REST, { lShoulder: [0.35, 1.0], rShoulder: [0.35, 1.0], lElbow: 0.4, rElbow: 0.4, headPitch: 0.05, expression: "relief" });
  return (
    <Shot mood="day" camera={cam} fog={[60, 400]} shadowSize={20}>
      <BigStreet seed="hook" day lamps={false} trees={false} />
      <Sky t={c.t} tint="day" seed="hook" />
      <Safe position={[HOOK[0], 0, HOOK[2]]} rotation={[0, hit * 0.6, 0]} />
      <DustPuff center={[HOOK[0], 0, HOOK[2]]} k={clamp01((c.t - hit) / 1.2)} size={3.0} seed="hookdust" />
      <RespawnBeam position={RESPAWN} k={k} height={9} radius={1.25} />
      <Person at={RESPAWN} cam={cam} t={c.t} lives={8} pose={pose} vanish={respawnVanish(k)} halo={0.35} seed="slav" />
    </Shot>
  );
};

/** A 3×3 grid of hearts popping one by one: the rule, abstracted. */
const GRID: V3[] = Array.from({ length: 9 }, (_, i) => [((i % 3) - 1) * 1.0, (1 - Math.floor(i / 3)) * 0.95, 0]);
const coldDrain: ShotFn = (c) => {
  const cam = move({ position: [0, 0.1, 8.6], target: [0, 0, 0] }, { position: [0, 0.1, 7.6], target: [0, 0, 0] }, c);
  const lastBlink = c.lt > 1.25 ? 0.4 + 0.6 * Math.abs(Math.sin(c.t * 14)) : 1;
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.9}>
      {GRID.map((p, i) => {
        if (i === 4) return <Heart key={i} position={p} size={0.72} glow={0.6 * lastBlink} halo={0.6 * lastBlink} rotation={[0, Math.sin(c.t * 1.3) * 0.15, 0]} />;
        const order = [8, 6, 2, 0, 7, 3, 5, 1].indexOf(i);
        const at = 0.12 + order * 0.15;
        const k = clamp01((c.lt - at) / 0.6);
        if (k <= 0) return <Heart key={i} position={p} size={0.72} glow={0.5} />;
        return (
          <group key={i} position={p}>
            {k < 0.5 ? <Heart size={0.72 * (1 + 0.6 * k)} color={k < 0.25 ? "#FFFFFF" : HEART} glow={1} opacity={1 - clamp01((k - 0.3) / 0.2)} /> : null}
            <ShardBurst k={clamp01((k - 0.2) / 0.8)} spread={1.6} size={0.16} seed={`grid${i}`} />
            <Heart size={0.66} color={HEART_EMPTY} glow={0.1} opacity={0.5 * clamp01((k - 0.4) / 0.4)} />
          </group>
        );
      })}
    </Shot>
  );
};

/** The last heart, alone, shatters: gone forever. */
const coldGone: ShotFn = (c) => {
  const cam = move({ position: [0, 0, 6.6], target: [0, 0, 0] }, { position: [0, 0, 5.4], target: [0, 0, 0] }, c);
  const breakAt = Math.max(0.2, wordAt(c.words, "gone forever", 6, 7.18) - (c.t - c.lt));
  const k = clamp01((c.lt - breakAt) / 1.2);
  const jitter = c.lt < breakAt ? Math.sin(c.t * 60) * 0.03 * (c.lt / breakAt) : 0;
  return (
    <Shot mood="space" camera={cam} fog={false} shadows={false} light={0.9}>
      {k <= 0 ? <Heart position={[jitter, 0, 0]} size={1.5} glow={0.5 + 0.4 * Math.abs(Math.sin(c.t * 16))} halo={0.7} /> : null}
      {k > 0 && k < 0.15 ? <Halo size={8 * (1 - k / 0.15)} color="#FFFFFF" opacity={1} /> : null}
      <ShardBurst k={k} spread={3.2} size={0.22} count={34} seed="gone" />
      <Heart size={1.38} color={HEART_EMPTY} glow={0.05} opacity={0.45 * clamp01((k - 0.2) / 0.4) * (1 - clamp01((c.lt - breakAt - 1.0) / 0.6) * 0.5)} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 01 reckless (midday)

/** Rooftop free-runners leaping a ten-storey gap at midday, hearts and all. */
const Rooftops: React.FC = () => (
  <group>
    <group scale={CITY}>
      <Building position={[-4, 0, 0]} w={5} d={7} h={12} color={P.bldgSlate} seed="ra" power={0.3} />
      <Building position={[4, 0, -1]} w={5} d={7} h={11} color={P.bldgPurple} seed="rb" power={0.3} />
      <Building position={[-12, 0, -12]} w={6} d={6} h={16} color={P.bldgTeal} seed="rc" power={0.3} />
      <Building position={[12, 0, -14]} w={6} d={6} h={14} color={P.bldgNavy} seed="rd" power={0.3} />
      <Building position={[0, 0, -24]} w={7} d={6} h={19} color={P.bldgIndigo} seed="re" power={0.3} />
      <Building position={[-6, 0, 12]} w={5} d={5} h={6} color={P.bldgNavy} seed="rf" power={0.3} />
      <Road position={[0, 0.01, 0]} width={2.6} length={200} />
    </group>
    <Ground color="#3A3F55" />
    <Skyline radius={180} count={30} seed="roofsky" arc={[Math.PI * 0.55, Math.PI * 1.45]} power={0.3} />
  </group>
);
const ROOF_A = 12.16 * CITY;
const ROOF_B = 11.16 * CITY;
const c1Leap: ShotFn = (c) => {
  const cam = move({ position: [6, 52, 52], target: [0, 36, 0] }, { position: [4, 51, 47], target: [0, 37, 0] }, c);
  const u = clamp01(c.lt / 1.5);
  const jx = -8 + 16 * u;
  const jy = ROOF_A + (ROOF_B - ROOF_A) * u + 9 * u * (1 - u) * 4 * 0.5;
  const landed = u >= 1;
  const u2 = clamp01((c.lt - 0.7) / 1.4);
  return (
    <Shot mood="day" camera={cam} fog={[90, 520]} shadowSize={60} keyDir={[0.5, 1, 0.6]}>
      <Rooftops />
      <Sky t={c.t} tint="day" seed="roofs" y={70} radius={260} />
      <Person at={[jx, jy, 4]} yaw={Math.PI / 2} cam={cam} t={c.t} lives={6} pose={landed ? mergePose(REST, { lShoulder: [0.3, 2.3], rShoulder: [0.3, 2.3], expression: "smile" }) : LEAP} size={0.42} seed="j1" />
      {u2 > 0 ? (
        <Person at={[-9 + 18 * u2, ROOF_A + (ROOF_B - ROOF_A) * u2 + 9 * u2 * (1 - u2) * 2, -6]} yaw={Math.PI / 2} cam={cam} t={c.t} lives={3} pose={LEAP} look={crowdLook(11)} size={0.42} seed="j2" />
      ) : (
        <Person at={[-9, ROOF_A, -6]} yaw={Math.PI / 2} cam={cam} t={c.t} lives={3} pose={mergePose(REST, { lean: 0.35, lKnee: 0.6, rKnee: 0.6, bob: -0.25, lShoulder: [-0.5, 0.2], rShoulder: [-0.5, 0.2] })} look={crowdLook(11)} size={0.42} seed="j2" />
      )}
      <Person at={[-12.5, ROOF_A, 8]} yaw={0.8} cam={cam} t={c.t} lives={7} pose={mergePose(REST, { rShoulder: [0.3, 2.4], rElbow: 0.3 + Math.sin(c.t * 9) * 0.3, expression: "smile" })} look={crowdLook(12)} size={0.42} seed="j3" />
    </Shot>
  );
};

/** A human cannonball fired over the street; Slavoski in the foreground can't believe it. */
const Cannon: React.FC<{ position: V3; yaw?: number; pitch?: number }> = ({ position, yaw = 0, pitch = 0.85 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <group position={[0, 2.2, 0]} rotation={[-pitch, 0, 0]}>
      <mesh position={[0, 0, 1.6]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <CylG args={[0.95, 1.2, 6.4, 12]} />
        <Flat color="#2E3440" />
      </mesh>
      <mesh position={[0, 0, 4.6]} rotation={[Math.PI / 2, 0, 0]}>
        <CylG args={[1.15, 1.15, 0.5, 12]} />
        <Flat color={P.carRed} />
      </mesh>
      <mesh position={[0, 0, 4.86]} rotation={[Math.PI / 2, 0, 0]}>
        <CylG args={[0.75, 0.75, 0.04, 12]} />
        <Flat color="#0B0B14" />
      </mesh>
    </group>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 1.5, 1.4, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <CylG args={[1.4, 1.4, 0.4, 10]} />
        <Flat color="#7A4E30" />
      </mesh>
    ))}
    <mesh position={[0, 1.4, 0]} rotation={[0, 0, Math.PI / 2]}>
      <CylG args={[0.2, 0.2, 3.4, 6]} />
      <Flat color="#2A2A30" />
    </mesh>
  </group>
);
const CANNON: V3 = [-6, 0, -26];
const CANNON_YAW = 0.35;
const MOUTH: V3 = [CANNON[0] + 3.2 * Math.sin(CANNON_YAW), 5.9, CANNON[2] + 3.2 * Math.cos(CANNON_YAW)];
const c1Cannon: ShotFn = (c) => {
  const cam = move({ position: [18.5, 4.0, 21], target: [5, 4.5, -10] }, { position: [18.2, 3.9, 19.8], target: [5, 4.7, -10] }, c);
  const fire = 0.3;
  const f = Math.max(0, c.lt - fire);
  const fly: V3 = [MOUTH[0] + 9 * f, MOUTH[1] - 2 + 22 * f - 9 * f * f, MOUTH[2] + 26 * f];
  return (
    <Shot mood="day" camera={cam} fog={[60, 420]} shadowSize={36}>
      <BigStreet seed="cannon" day cars={false} lamps={false} />
      <Sky t={c.t} tint="day" seed="cannon" y={60} />
      <Cannon position={CANNON} yaw={CANNON_YAW} />
      <DustPuff center={[MOUTH[0], MOUTH[1] - 0.6, MOUTH[2]]} k={clamp01(f / 1.0)} size={2.2} color="#C9C2B4" seed="boom" />
      {f > 0 && f < 0.12 ? <Halo position={MOUTH} size={9} color="#FFE07A" opacity={1} /> : null}
      {c.lt > fire ? <Person at={fly} cam={cam} t={c.t} lives={4} pose={SPREAD} look={crowdLook(21)} yaw={-0.6 + f * 2} size={0.36} seed="cb" /> : null}
      <Person at={[14.8, 0, 9.5]} yaw={0.3} cam={cam} t={c.t} lives={8} pose={mergePose(REST, { headPitch: 0.15 + k01(c.lt, 0.35, 1.0) * 0.5, expression: c.lt > 0.4 ? "alarm" : "neutral" })} seed="slav" />
    </Shot>
  );
};

/** Skydivers without parachutes; Slavoski clings to the door with his. */
const c1Plane: ShotFn = (c) => {
  const cam = move({ position: [-3.6, -5.2, 31], target: [-4.2, -6.4, 0] }, { position: [-3.8, -5.4, 28.5], target: [-4.2, -6.6, 0] }, c);
  const doorX = -4;
  const slavPose = mergePose(REST, { lShoulder: [0.2, 1.25], rShoulder: [0.2, 1.25], lElbow: 0.9, rElbow: 0.9, headPitch: -0.45, expression: "alarm" });
  return (
    <Shot mood="day" camera={cam} fog={[80, 900]} shadowSize={40} keyDir={[0.4, 1, 0.6]}>
      <Clouds t={c.t} color={CLOUD.day} y={-40} radius={130} count={20} seed="below" scale={1.3} />
      <group position={[0, 0, 0]}>
        <Plane position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={6} t={c.t} />
        <mesh position={[doorX, -0.2, 3.25]}>
          <boxGeometry args={[2.6, 4.4, 0.3]} />
          <Flat color="#1A1E2A" />
        </mesh>
      </group>
      <group position={[0, -420 + 0, 0]}>
        <Fields seed="ground" />
      </group>
      <Person at={[doorX, -2.4, 3.1]} cam={cam} t={c.t} lives={8} pose={slavPose} seed="slav" size={0.24} />
      <ParachutePack position={[doorX, -2.4, 3.1]} pose={slavPose} />
      {[0, 1].map((i) => {
        const lt = c.lt + 0.35 + i * 0.55;
        const p: V3 = [doorX + 0.6 - lt * 1.6 + i * 1.8, -7 - lt * lt * 4.5, 5 + i * 2.5];
        return (
          <group key={i}>
            <group position={p} rotation={[0.3 + lt * 0.6, lt * 1.5 + i, 0.2]}>
              <Hero pose={SPREAD} position={[0, -2.2, 0]} look={crowdLook(30 + i)} />
            </group>
            <HeartRow center={[p[0], p[1] + 3.4, p[2]]} lives={5 - i * 2} face={cam.position} t={c.t} size={0.26} seed={`sd${i}`} />
          </group>
        );
      })}
    </Shot>
  );
};

/** Top-down freefall: three skydivers lying back, hands behind heads, the farmland far below. */
const c1Freefall: ShotFn = (c) => {
  const cam: CameraSpec = { position: [0, 26, 0.01], target: [0, 0, -0.6], up: [0, 0, -1] };
  const divers: { p: V3; look?: HeroLook; lives: number; spin: number }[] = [
    { p: [-3.4, 0, 2.8], look: crowdLook(40), lives: 6, spin: 0.25 },
    { p: [0.2, 1, -2.6], lives: 2, look: crowdLook(41), spin: -0.2 },
    { p: [3.2, -0.5, 3.6], look: crowdLook(42), lives: 4, spin: 0.15 },
  ];
  return (
    <Shot mood="day" camera={cam} fog={[60, 700]} shadows={false} keyDir={[0.3, 1, 0.2]}>
      <group position={[0, -620 + c.lt * 40, 0]}>
        <Fields seed="drop" />
      </group>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position={[(random(`fc${i}`) - 0.5) * 30, -40 + ((c.lt * 60 + i * 13) % 70), (random(`fz${i}`) - 0.5) * 40]}>
          <mesh scale={[1, 0.5, 1]}>
            <icosahedronGeometry args={[3 + random(`fs${i}`) * 2, 1]} />
            <meshLambertMaterial color="#FFFFFF" flatShading transparent opacity={0.85} />
          </mesh>
        </group>
      ))}
      {divers.map((d, i) => (
        <group key={i} position={d.p} rotation={[0, d.spin * (c.lt + 0.5), 0]}>
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <Hero pose={CHILL} position={[0, -2.2, 0]} look={d.look} />
          </group>
          <HeartRow center={[0, 0.9, -2.9]} lives={d.lives} rotation={[-Math.PI / 2, 0, 0]} t={c.t} size={0.4} seed={`ff${i}`} />
        </group>
      ))}
    </Shot>
  );
};

/** Tightrope between two towers, 75 m up, no net. */
const TOWER_TOP = 22.16 * CITY;
const ROPE_Y = TOWER_TOP + 1.4;
const ROPE_A: V3 = [-12, ROPE_Y, 0];
const ROPE_B: V3 = [12, ROPE_Y, 0];
const ropeY = (x: number) => {
  const u = (x - ROPE_A[0]) / (ROPE_B[0] - ROPE_A[0]);
  return ROPE_Y - 0.6 * 4 * u * (1 - u);
};
const Towers: React.FC = () => (
  <group>
    <CityGrid seed="drop" blocks={10} block={14} skip={(bx, bz) => Math.abs((bx - 4.5) * 14) <= 21 && Math.abs((bz - 4.5) * 14) <= 7} />
    <group scale={CITY}>
      <Building position={[-6, 0, 0]} w={6} d={6} h={22} color={P.bldgNavy} seed="tl" power={0.3} />
      <Building position={[6, 0, 0]} w={6} d={6} h={22} color={P.bldgPurple} seed="tr" power={0.3} />
    </group>
    {[ROPE_A, ROPE_B].map((p, i) => (
      <mesh key={i} position={[p[0] + (i ? 0.4 : -0.4), TOWER_TOP + 0.75, 0]}>
        <CylG args={[0.12, 0.14, 1.5, 6]} />
        <Flat color="#C9CED8" />
      </mesh>
    ))}
    <Rope a={ROPE_A} b={ROPE_B} sag={0.6} />
    <Skyline radius={200} count={30} seed="towersky" arc={[Math.PI * 0.6, Math.PI * 1.4]} power={0.3} />
  </group>
);
const BalancePole: React.FC<{ pose: Pose; at: V3; yaw: number }> = ({ pose, at, yaw }) => {
  const l = handPosition(pose, "l", at, yaw);
  const r = handPosition(pose, "r", at, yaw);
  const mid: V3 = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2, (l[2] + r[2]) / 2];
  const ang = Math.atan2(r[0] - l[0], r[2] - l[2]);
  return (
    <mesh position={mid} rotation={[Math.PI / 2, 0, -ang]}>
      <cylinderGeometry args={[0.05, 0.05, 9, 5]} />
      <Flat color="#C9A44E" />
    </mesh>
  );
};
const c1Rope: ShotFn = (c) => {
  const cam = move({ position: [4, 96, 28], target: [-8, 71, -2] }, { position: [3, 94.5, 25.5], target: [-8, 72, -2] }, c);
  const x = -9.6 + c.lt * 0.6;
  const wob = Math.sin(c.t * 3.2) * 0.12;
  const at: V3 = [x, ropeY(x), 0];
  const pose = mergePose(BALANCE, { side: wob, lHip: [0.3 * Math.sin(c.t * 2), 0.05], rHip: [-0.3 * Math.sin(c.t * 2), 0.05], expression: "smile" });
  return (
    <Shot mood="day" camera={cam} fog={[90, 600]} shadowSize={50} keyDir={[0.5, 1, 0.5]}>
      <Towers />
      <Sky t={c.t} tint="day" seed="towers" y={90} radius={260} />
      <Person at={at} yaw={Math.PI / 2} cam={cam} t={c.t} lives={4} pose={pose} look={crowdLook(50)} size={0.32} seed="tw" />
      <BalancePole pose={pose} at={at} yaw={Math.PI / 2} />
    </Shot>
  );
};

/** He slips, blinks out mid-fall, and pops back on the roof with a thumbs-up. Again. */
const ROOF_START: V3 = [-14.2, TOWER_TOP, -1.2];
const c1Again: ShotFn = (c) => {
  const cam = move({ position: [-3, 84.5, 20], target: [-11, 78.6, 0] }, { position: [-3.4, 84, 18.6], target: [-11.2, 78.8, 0] }, c);
  const x = -8.6;
  const slip = 0.35;
  const f = Math.max(0, c.lt - slip);
  const at: V3 = [x, ropeY(x) - 0.5 * 25 * f * f, f * 4];
  const vanish = clamp01((c.lt - 0.62) / 0.18);
  const rk = clamp01((c.lt - 0.85) / 1.4);
  const pose = c.lt < slip ? mergePose(BALANCE, { side: Math.sin(c.lt * 30) * 0.3, expression: "worried" }) : mergePose(SPREAD, { expression: "alarm" });
  const up = mergePose(REST, { rShoulder: [1.2, 0.35], rElbow: 1.6, expression: "smile" });
  return (
    <Shot mood="day" camera={cam} fog={[90, 600]} shadowSize={50} keyDir={[0.5, 1, 0.5]}>
      <Towers />
      <Sky t={c.t} tint="day" seed="towers" y={90} radius={260} />
      {vanish < 1 ? (
        <>
          <Hero pose={pose} position={at} yaw={Math.PI / 2} look={crowdLook(50)} vanish={vanish} />
          {c.lt < slip ? <BalancePole pose={pose} at={at} yaw={Math.PI / 2} /> : null}
        </>
      ) : null}
      {c.lt >= slip ? (
        <mesh position={[x + (c.lt - slip) * 2, ropeY(x) - 0.5 * 25 * f * f * 1.2 + 2.4, f * 5]} rotation={[f * 3, 0, Math.PI / 2 + f * 4]}>
          <cylinderGeometry args={[0.05, 0.05, 9, 5]} />
          <Flat color="#C9A44E" />
        </mesh>
      ) : null}
      <VanishPuff center={[at[0], at[1] + 2.2, at[2]]} progress={clamp01((c.lt - 0.66) / 0.7)} seed="tightpuff" />
      <HeartRow
        center={vanish < 1 ? [at[0], at[1] + 4.9, at[2]] : [ROOF_START[0], ROOF_START[1] + 4.9, ROOF_START[2]]}
        lives={3}
        losing={clamp01((c.lt - 0.62) / 0.6)}
        face={cam.position}
        t={c.t}
        size={0.32}
        seed="tw"
      />
      <RespawnBeam position={ROOF_START} k={rk} height={9} radius={1.2} />
      {rk > 0 ? <Hero pose={up} position={ROOF_START} yaw={0.9} look={crowdLook(50)} vanish={respawnVanish(rk)} /> : null}
    </Shot>
  );
};

// ---------------------------------------------------------------- 02 counted (overcast)

const queueLook = (i: number) => crowdLook(60 + i);
const c2Registry: ShotFn = (c) => {
  const cam = move({ position: [14, 6.5, 36], target: [0, 9.5, 4] }, { position: [12.5, 6.3, 32.5], target: [0, 9.6, 4] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[70, 380]} shadowSize={50} light={0.95}>
      <Ground color="#8A8E98" />
      <Capitol position={[0, 0, -12]} scale={3} />
      <RegistryBanner />
      <Skyline radius={170} count={28} seed="regsky" arc={[Math.PI * 0.62, Math.PI * 1.38]} power={0.25} />
      <Sky t={c.t} tint="overcast" seed="reg" y={55} />
      {Array.from({ length: 7 }, (_, i) => (
        <Person
          key={i}
          at={[-1.5 + (i % 2) * 2.4, 0, 6 + i * 3.6 - c.lt * 1.0]}
          yaw={Math.PI}
          cam={cam}
          t={c.t}
          lives={[5, 9, 2, 7, 4, 8, 6][i]}
          pose={walkPose(c.lt * 1.0 + i * 0.37, 0.5)}
          look={queueLook(i)}
          size={0.32}
          seed={`q${i}`}
        />
      ))}
    </Shot>
  );
};
/** The frieze banner over the registry's colonnade (Capitol ×3: frieze front face at z ≈ 0.5). */
const RegistryBanner: React.FC = () => (
  <CanvasPanel position={[0, 18.6, 0.56]} w={36} h={1.5} px={1400} draw={drawPlain([{ text: "NATIONAL LIFE REGISTRY", y: 0.55, size: 0.62, color: "#F6EBC4" }], "#1D274B")} />
);

/** Inside the registry: a queue walks through the life scanner, each count flashed above the arch. */
const RegistryHall: React.FC<{ t: number; card: (ctx: CanvasRenderingContext2D, W: number, H: number) => void }> = ({ t, card }) => (
  <group>
    <RoomShell floor="#5A6070" wall="#AEB4C0" side="#9EA4B0" wallZ={16} sideX={-12} />
    <CanvasPanel
      position={[0, 10.2, -15.8]}
      w={16}
      h={3}
      px={1200}
      draw={drawPlain(
        [
          { text: "LIVES REMAINING NATIONWIDE", y: 0.3, size: 0.2, color: "#9AA3B0", bold: false },
          { text: (2143882117 - Math.floor(t * 3.7)).toLocaleString("en-US"), y: 0.7, size: 0.4, color: HEART },
        ],
        "#0E1430",
      )}
    />
    <LifeScanner position={[0, 0, 0]} t={t} scan={1} draw={card} />
    {[-5.5, 5.5].map((x) => (
      <mesh key={x} position={[x, 0.6, -4]}>
        <BoxG args={[0.2, 1.2, 14]} />
        <Flat color="#C9A44E" />
      </mesh>
    ))}
  </group>
);
const c2Scan: ShotFn = (c) => {
  const cam = move({ position: [8, 5.6, 14], target: [0, 4.6, -3] }, { position: [7, 5.4, 12.6], target: [0, 4.7, -3] }, c);
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 120]} shadowSize={20}>
      <RegistryHall t={c.t} card={drawLivesCard("CITIZEN #00471", 5, { sub: "5 OF 9 LIVES REMAINING" })} />
      <Person at={[0, 0, 0.4]} cam={cam} t={c.t} lives={5} look={queueLook(0)} seed="s0" size={0.24} />
      {[1, 2, 3].map((i) => (
        <Person key={i} at={[0.2 * (i % 2), 0, -3.4 * i]} cam={cam} t={c.t} lives={[9, 2, 7][i - 1]} look={queueLook(i)} seed={`s${i}`} size={0.24} pose={mergePose(REST, { headYaw: (i % 2) * 0.3 })} />
      ))}
    </Shot>
  );
};
const c2Slav: ShotFn = (c) => {
  const tilt = k01(c.lt, 0.45, 1.1);
  const cam = lerpCam({ position: [0.4, 4.3, 12.5], target: [0, 4.0, 0] }, { position: [0.3, 6.2, 11.6], target: [0, 7.3, 0] }, tilt);
  const shown = c.lt > 0.75;
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 120]} shadowSize={20}>
      <RegistryHall t={c.t} card={shown ? drawLivesCard("SLAVOSKI", 8, { sub: "8 OF 9 LIVES REMAINING", color: P.amber }) : drawLivesCard("SCANNING…", 0, { sub: " " })} />
      <Person at={[0, 0, 0.4]} cam={cam} t={c.t} lives={8} pose={mergePose(REST, { headPitch: shown ? 0.35 : 0, expression: shown ? "relief" : "worried" })} seed="slav" size={0.24} />
    </Shot>
  );
};

/** Insurance: the price of a life goes up with every one you've lost. */
const drawPriceTable = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#0E1430";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#F6EBC4";
  ctx.font = `700 ${Math.round(H * 0.09)}px "Slavoski Sans", "DejaVu Sans", sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("MONTHLY LIFE COVER", W / 2, H * 0.15);
  const rows: [number, string, string][] = [
    [9, "$12", "#7FD6A0"],
    [6, "$48", P.amber],
    [3, "$310", HEART],
  ];
  rows.forEach(([n, price, col], r) => {
    const y = H * (0.36 + r * 0.22);
    for (let i = 0; i < 9; i++) drawHeart(ctx, W * 0.08 + i * W * 0.062, y, W * 0.055, HEART, i >= n);
    ctx.fillStyle = col;
    ctx.textAlign = "right";
    ctx.font = `700 ${Math.round(H * 0.11)}px "Slavoski Sans", "DejaVu Sans", sans-serif`;
    ctx.fillText(price, W * 0.93, y + H * 0.04);
  });
};
const SEATED_CUSTOMER: V3 = [2.0, 0, 2.6];
const c2Office: ShotFn = (c) => {
  const cam = move({ position: [3.6, 4.5, 9.6], target: [-0.8, 4.1, -2.5] }, { position: [3.3, 4.5, 8.9], target: [-0.8, 4.2, -2.5] }, c);
  const agent = mergePose(REST, { rShoulder: [1.5, 0.65 + Math.sin(c.t * 3) * 0.05], rElbow: 0.25, headYaw: 0.5, expression: "smile" });
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 120]} shadowSize={16}>
      <InsuranceOffice draw={drawPriceTable} />
      <Person at={[-2.6, 0, -4.4]} yaw={0.5} cam={cam} t={c.t} lives={9} gold pose={agent} look={{ ...crowdLook(70), jacket: "#22283A", jacketShade: "#1A1F2E", jeans: "#22283A" }} size={0.22} seed="agent" />
      <Chair position={[SEATED_CUSTOMER[0], 0, SEATED_CUSTOMER[2] + 0.1]} yaw={Math.PI} seatY={0.68} />
      <Person at={SEATED_CUSTOMER} yaw={Math.PI} cam={cam} t={c.t} lives={3} hearts={false} pose={sittingPose({ headPitch: 0.25, lShoulder: [0.3, 0.1], rShoulder: [0.3, 0.1], lElbow: 1.2, rElbow: 1.2 })} look={crowdLook(71)} />
    </Shot>
  );
};
const c2Quote: ShotFn = (c) => {
  const cam = move({ position: [0.1, 5.6, 6.6], target: [0, 5.4, -5.8] }, { position: [0.1, 5.6, 5.9], target: [0, 5.4, -5.8] }, c);
  const k = k01(c.lt, 0.15, 0.9);
  const price = Math.round(49 + (490 - 49) * k);
  return (
    <Shot mood="overcast" camera={cam} fog={false} shadowSize={10}>
      <InsuranceOffice
        draw={(ctx, W, H) => {
          ctx.fillStyle = "#0E1430";
          ctx.fillRect(0, 0, W, H);
          fitText(ctx, "YOUR MONTHLY PREMIUM", W / 2, H * 0.16, W * 0.6, H * 0.08, "#9AA3B0", false);
          fitText(ctx, `$${price}`, W / 2, H * 0.45, W * 0.6, H * 0.3, k >= 1 ? HEART : "#FFFFFF");
          for (let i = 0; i < 9; i++) drawHeart(ctx, W / 2 + (i - 4) * W * 0.064, H * 0.7, W * 0.055, HEART, i >= 3);
          fitText(ctx, "3 OF 9 LIVES LEFT", W / 2, H * 0.88, W * 0.6, H * 0.08, "#F6EBC4");
        }}
      />
    </Shot>
  );
};
const c2Sweat: ShotFn = (c) => {
  const cam = move({ position: [0.3, 3.7, 16.2], target: [0, 3.4, 1.0] }, { position: [0.25, 3.65, 15.0], target: [0, 3.4, 1.0] }, c);
  const A: V3 = [-1.85, 0, 1.0];
  const B: V3 = [1.85, 0, 1.0];
  return (
    <Shot mood="overcast" camera={cam} fog={[30, 120]} shadowSize={16}>
      <InsuranceOffice draw={drawPriceTable} />
      <Chair position={[A[0], 0, A[2] - 0.1]} seatY={0.68} />
      <Chair position={[B[0], 0, B[2] - 0.1]} seatY={0.68} />
      <Person at={A} cam={cam} t={c.t} lives={3} flicker={0.6} pose={sittingPose({ headYaw: 0.2, expression: "alarm", lShoulder: [0.5, -0.1], rShoulder: [0.5, -0.1], lElbow: 1.6, rElbow: 1.6 })} look={crowdLook(71)} size={0.2} seed="cust" />
      <Person at={B} cam={cam} t={c.t} lives={8} pose={sittingPose({ headYaw: 0.45, expression: c.lt > 0.6 ? "smile" : "worried", lean: -0.08 })} size={0.2} seed="slav" />
    </Shot>
  );
};

// ---------------------------------------------------------------- 03 sentenced in lives (night courtroom)

const DEF: V3 = [2.2, 0, 3.4];
const DEF_LOOK = crowdLook(77);
const JUDGE_AT: V3 = [0, BENCH.platform, BENCH.z - 1.2];
const drawSentence = (strike: number, reveal: number) =>
  drawPlain(
    [
      { text: "SENTENCE", y: 0.16, size: 0.14, color: "#9AA3B0", bold: false },
      { text: "10 YEARS", y: 0.44, size: 0.24, color: "#C9CED8", strike },
      ...(reveal > 0 ? [{ text: "2 LIVES", y: 0.78, size: 0.3, color: HEART }] : []),
    ],
    "#14101C",
  );
const c3Court: ShotFn = (c) => {
  const cam = move({ position: [10, 6.6, 14], target: [0.6, 4.2, -1.5] }, { position: [9, 6.4, 12.8], target: [0.6, 4.3, -1.5] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[30, 120]} shadowSize={16} light={0.85}>
      <Courtroom board={drawSentence(0, 0)} />
      <Person at={JUDGE_AT} cam={cam} t={c.t} lives={9} look={JUDGE} pose={mergePose(REST, { headPitch: -0.1, rShoulder: [0.6, 0.2], rElbow: 1.0 })} size={0.22} seed="judge" />
      <Person at={DEF} yaw={Math.PI} cam={cam} t={c.t} lives={6} look={DEF_LOOK} pose={mergePose(REST, { headPitch: 0.15, expression: "worried" })} size={0.24} seed="def" />
    </Shot>
  );
};
const c3Gavel: ShotFn = (c) => {
  const cam = move({ position: [3.6, 4.5, 0.9], target: [2.3, 3.5, -2.9] }, { position: [3.5, 4.45, 0.5], target: [2.3, 3.5, -2.9] }, c);
  const swing = c.lt < 0.18 ? 0 : c.lt < 0.26 ? (c.lt - 0.18) / 0.08 : 1;
  const hit = c.lt - 0.26;
  return (
    <Shot mood="night" camera={cam} fog={[30, 120]} shadowSize={8} light={0.85} shake={hit > 0 && hit < 0.2 ? 0.06 * (1 - hit / 0.2) : 0}>
      <Courtroom board={drawSentence(0, 0)} />
      <Gavel position={[2.2, BENCH.top + 0.16, BENCH.z + 0.25]} swing={swing} yaw={-0.4} />
    </Shot>
  );
};
const c3Lives: ShotFn = (c) => {
  const cam = move({ position: [2.0, 4.3, -0.8], target: [2.2, 4.1, 3.4] }, { position: [2.05, 4.3, -0.2], target: [2.2, 4.1, 3.4] }, c);
  const lives = c.lt < 0.12 ? 6 : c.lt < 0.5 ? 5 : 4;
  const losing = c.lt < 0.12 ? 0 : c.lt < 0.5 ? (c.lt - 0.12) / 0.6 : (c.lt - 0.5) / 0.6;
  return (
    <Shot mood="night" camera={cam} fog={[30, 120]} shadowSize={10} light={0.85}>
      <Courtroom board={drawSentence(1, 1)} />
      <Person at={DEF} yaw={Math.PI} cam={cam} t={c.t} lives={lives} losing={losing} look={DEF_LOOK} pose={mergePose(REST, { headPitch: 0.1 + (c.lt > 0.5 ? 0.25 : 0), expression: c.lt > 0.15 ? "alarm" : "worried" })} size={0.26} seed="def" />
    </Shot>
  );
};
const c3Board: ShotFn = (c) => {
  const cam = move({ position: [7.3, 6.3, 7.8], target: [7.4, 6.2, -5.7] }, { position: [7.35, 6.3, 7.0], target: [7.4, 6.2, -5.7] }, c);
  return (
    <Shot mood="night" camera={cam} fog={false} shadowSize={8} light={0.85}>
      <Courtroom board={drawSentence(k01(c.lt, 0.05, 0.4), c.lt > 0.45 ? 1 : 0)} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 04 status symbol (sunset → rainy night)

const ClubSet: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Ground color="#4A4458" />
    <ClubEntrance t={t} />
    <group scale={CITY}>
      <Building position={[-6.4, 0, -1.2]} w={3.6} d={4} h={9} color={P.bldgPurple} seed="cl1" power={0.6} />
      <Building position={[6.4, 0, -1.2]} w={3.6} d={4} h={11} color={P.bldgNavy} seed="cl2" power={0.6} />
    </group>
    <Skyline radius={150} count={26} seed="clubsky" arc={[Math.PI * 0.6, Math.PI * 1.4]} power={0.7} />
  </group>
);
const RICH_AT: V3 = [0, 0, 7.5];
const richPose = (t: number) => mergePose(REST, { lShoulder: [0.1, 0.55], lElbow: 2.0, rShoulder: [0.25, 2.35], rElbow: 0.35 + Math.sin(t * 8) * 0.25, expression: "smile", headYaw: Math.sin(t * 1.2) * 0.15 });
const c4Club: ShotFn = (c) => {
  const cam = move({ position: [8, 4.6, 32], target: [0, 5.4, 5] }, { position: [7, 4.5, 29], target: [0, 5.5, 5] }, c);
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={30} keyDir={[0.8, 0.35, 0.5]}>
      <ClubSet t={c.t} />
      <Sky t={c.t} tint="sunset" seed="club" />
      <Person at={RICH_AT} cam={cam} t={c.t} lives={9} gold halo={0.4} pose={richPose(c.t)} look={RICH} size={0.3} seed="rich" />
      {[-1, 1].flatMap((s) =>
        [5, 9].map((z, i) => (
          <Person key={`${s}${z}`} at={[s * 4.6, 0, z]} yaw={s * -1.2} cam={cam} t={c.t} lives={[3, 6, 5, 2][i + (s > 0 ? 2 : 0)]} look={crowdLook(80 + i + (s > 0 ? 2 : 0))} pose={mergePose(REST, { lShoulder: [1.3, 0.2], rShoulder: [1.3, -0.1], lElbow: 1.2, rElbow: 1.2 })} size={0.22} seed={`ph${s}${z}`} />
        )),
      )}
      <Flashes t={c.t} around={[0, 3.2, 6]} spread={5} />
    </Shot>
  );
};
const c4Rich: ShotFn = (c) => {
  const a = 0.25 - c.lt * 0.12;
  const cam: CameraSpec = { position: [Math.sin(a) * 9.5, 4.4, RICH_AT[2] + Math.cos(a) * 9.5], target: [0, 4.3, RICH_AT[2]] };
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={14} keyDir={[0.8, 0.35, 0.5]}>
      <ClubSet t={c.t} />
      <Sky t={c.t} tint="sunset" seed="club" />
      <Person at={RICH_AT} cam={cam} t={c.t} lives={9} gold halo={0.55} pose={richPose(c.t)} look={RICH} size={0.28} seed="rich" />
      <Flashes t={c.t} around={[0, 3.2, 12]} spread={4} seed="cuflash" />
    </Shot>
  );
};
const c4Rope: ShotFn = (c) => {
  const cam = move({ position: [12.5, 4.2, 15.2], target: [0, 3.6, 15.0] }, { position: [11.5, 4.1, 15.2], target: [0, 3.6, 15.0] }, c);
  const bouncer = mergePose(REST, { rShoulder: [1.45, 0.1], rElbow: 0.1, expression: "neutral" });
  return (
    <Shot mood="sunset" camera={cam} fog={[60, 320]} shadowSize={16} keyDir={[0.8, 0.35, 0.5]}>
      <ClubSet t={c.t} />
      <Sky t={c.t} tint="sunset" seed="club" />
      <Person at={[0.2, 0, 13.7]} cam={cam} t={c.t} lives={9} gold pose={bouncer} look={BOUNCER} size={0.2} seed="bouncer" />
      <Person at={[0.2, 0, 16.7]} yaw={Math.PI} cam={cam} t={c.t} lives={8} pose={mergePose(REST, { headPitch: c.lt > 0.7 ? 0.45 : 0, expression: c.lt > 0.7 ? "worried" : "smile" })} size={0.2} seed="slav" />
    </Shot>
  );
};
const ONE_AT = (lt: number): V3 => [16.6, 0, 3.6 + lt * 0.55];
const onePose = (lt: number, flinch = 0) =>
  mergePose(walkPose(lt * 0.9, 0.35), { rShoulder: [0.5 + flinch * 0.6, 0.3], rElbow: 1.4, lShoulder: [0.5 + flinch * 0.6, 0.3], lElbow: 1.4, lean: 0.12 + flinch * 0.1, headYaw: Math.sin(lt * 2.4) * 0.35, expression: flinch > 0.3 ? "alarm" : "worried" });
const c4Rain: ShotFn = (c) => {
  const at = ONE_AT(c.lt);
  const cam = move({ position: [14.4, 3.9, 16.5], target: [16.6, 4.3, at[2]] }, { position: [14.6, 3.8, 15.2], target: [16.6, 4.4, at[2]] }, c);
  const pose = onePose(c.lt);
  return (
    <Shot mood="night" camera={cam} fog={[20, 160]} shadowSize={20} light={0.8}>
      <BigStreet seed="rainy" trees={false} />
      <Rain center={[cam.position[0], 6, cam.position[2] - 8]} size={[16, 14, 14]} t={c.t} count={500} thickness={0.025} opacity={0.4} />
      <Person at={at} cam={cam} t={c.t} lives={1} flicker={0.7} pose={pose} look={crowdLook(90)} rise={0.35} seed="one" halo={0.4} />
      <SafetyGear pose={pose} position={at} umbrella={false} />
    </Shot>
  );
};
const c4Fear: ShotFn = (c) => {
  const at = ONE_AT(2.4 + c.lt * 0.2);
  const flash = c.lt > 0.75 && c.lt < 1.05 ? 1 - (c.lt - 0.75) / 0.3 : 0;
  const flinch = k01(c.lt, 0.75, 0.9);
  const pose = onePose(2.4, flinch);
  const head = headPosition(pose, at, 0);
  const cam = move({ position: [head[0] - 0.4, head[1] + 0.2, head[2] + 6.8], target: [head[0], head[1] + 0.45, head[2]] }, { position: [head[0] - 0.3, head[1] + 0.2, head[2] + 6.0], target: [head[0], head[1] + 0.45, head[2]] }, c);
  return (
    <Shot
      mood="night"
      camera={cam}
      fog={[20, 160]}
      shadowSize={10}
      light={0.8 + flash * 1.4}
      shake={flinch > 0 && flinch < 1 ? 0.05 : 0}
      overlay={flash > 0 ? <AbsoluteFill style={{ background: `rgba(230,236,255,${0.55 * flash})` }} /> : null}
    >
      <BigStreet seed="rainy" trees={false} />
      <Rain center={[cam.position[0], 6, cam.position[2] - 6]} size={[12, 12, 10]} t={c.t} count={420} thickness={0.02} opacity={0.35} />
      <Person at={at} cam={cam} t={c.t} lives={1} flicker={0.6 + flinch * 0.4} pose={pose} look={crowdLook(90)} rise={0.35} seed="one" halo={0.5} />
      <SafetyGear pose={pose} position={at} umbrella={false} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 05 dying of old age (dawn)

const CHAIR_AT: V3 = [-0.8, 0, -2.0];
const CHAIR_YAW = 0.25;
const GRAMPS_SEAT: V3 = [CHAIR_AT[0] + Math.sin(CHAIR_YAW) * -0.2, 0, CHAIR_AT[2] + Math.cos(CHAIR_YAW) * -0.2];
const grampsSit = (over: Partial<Pose> = {}) => sittingPose({ lShoulder: [0.45, -0.15], rShoulder: [0.45, -0.15], lElbow: 1.25, rElbow: 1.25, ...over });
const Gramps: React.FC<{ c: ShotCtx; cam: CameraSpec; lives: number; losing?: number; pose: Pose; halo?: number }> = ({ c, cam, lives, losing, pose, halo }) => (
  <Person at={GRAMPS_SEAT} yaw={CHAIR_YAW} cam={cam} t={c.t} lives={lives} losing={losing} pose={pose} look={GRANDPA} size={0.24} seed="gramps" halo={halo} />
);
const c5Birthday: ShotFn = (c) => {
  const cam = move({ position: [4.2, 5.0, 11.5], target: [0.4, 4.6, -1.6] }, { position: [3.8, 4.9, 10.5], target: [0.4, 4.6, -1.6] }, c);
  return (
    <Shot mood="dawn" camera={cam} fog={false} shadowSize={14} keyDir={[-0.6, 0.5, 0.6]}>
      <LivingRoom />
      <Armchair position={CHAIR_AT} yaw={CHAIR_YAW} />
      <Cake position={[2.6, 1.21, -0.4]} lit={1} t={c.t} />
      <Gramps c={c} cam={cam} lives={9} pose={grampsSit({ expression: "smile", headYaw: 0.4 })} />
    </Shot>
  );
};
const c5Doze: ShotFn = (c) => {
  const cam = move({ position: [1.6, 4.1, 6.4], target: [-0.6, 3.3, -2.0] }, { position: [1.4, 4.0, 5.6], target: [-0.6, 3.3, -2.0] }, c);
  const sleep = k01(c.lt, 0.15, 0.6);
  return (
    <Shot mood="dawn" camera={cam} fog={false} shadowSize={10} keyDir={[-0.6, 0.5, 0.6]} light={1 - sleep * 0.15}>
      <LivingRoom />
      <Armchair position={CHAIR_AT} yaw={CHAIR_YAW} />
      <Cake position={[2.6, 1.21, -0.4]} lit={1 - sleep} t={c.t} />
      <Gramps c={c} cam={cam} lives={8} losing={clamp01((c.lt - 0.55) / 0.85)} pose={grampsSit({ blink: sleep, headPitch: -0.35 * sleep, headRoll: 0.18 * sleep, expression: "relief" })} />
    </Shot>
  );
};
const c5Revive: ShotFn = (c) => {
  const cam = move({ position: [1.4, 4.0, 5.6], target: [-0.6, 3.4, -2.0] }, { position: [1.3, 4.0, 5.0], target: [-0.6, 3.5, -2.0] }, c);
  const k = clamp01(c.lt / 1.9);
  const awake = k01(c.lt, 0.6, 0.9);
  return (
    <Shot mood="dawn" camera={cam} fog={false} shadowSize={10} keyDir={[-0.6, 0.5, 0.6]}>
      <LivingRoom />
      <Armchair position={CHAIR_AT} yaw={CHAIR_YAW} />
      <Cake position={[2.6, 1.21, -0.4]} lit={0} t={c.t} />
      <RespawnBeam position={GRAMPS_SEAT} k={k} height={7} radius={1.7} />
      <Gramps c={c} cam={cam} lives={8} halo={0.3 * awake} pose={grampsSit({ blink: 1 - awake, headPitch: -0.35 + 0.45 * awake, headRoll: 0.18 * (1 - awake), expression: awake > 0.5 ? "awe" : "relief" })} />
    </Shot>
  );
};
const STAND_AT: V3 = [1.2, 0, 0.9];
const c5Still80: ShotFn = (c) => {
  const cam = move({ position: [2.4, 4.6, 8.4], target: [1.2, 3.2, 0.9] }, { position: [2.35, 4.5, 7.8], target: [1.2, 3.2, 0.9] }, c);
  const pose = mergePose(REST, { lean: 0.28, headPitch: 0.3, rShoulder: [0.35, 0.35], rElbow: 0.35, lShoulder: [0.3, 0.15], lElbow: 0.6, lKnee: 0.15, rKnee: 0.15, bob: -0.05, expression: "neutral" });
  const hand = handPosition(pose, "r", STAND_AT, 0);
  return (
    <Shot mood="dawn" camera={cam} fog={false} shadowSize={12} keyDir={[-0.6, 0.5, 0.6]}>
      <LivingRoom />
      <Armchair position={CHAIR_AT} yaw={CHAIR_YAW} />
      <Cake position={[2.6, 1.21, -0.4]} lit={0} t={c.t} />
      <Person at={STAND_AT} cam={cam} t={c.t} lives={8} pose={pose} look={GRANDPA} size={0.22} seed="gramps" />
      <Cane hand={[hand[0], hand[1] - 0.1, hand[2]]} foot={[hand[0] + 0.15, 0, hand[2] + 0.25]} />
    </Shot>
  );
};
const c5Calendar: ShotFn = (c) => {
  const cam = move({ position: [5.2, 5.6, -0.4], target: [5.2, 5.5, -5.8] }, { position: [5.2, 5.6, -1.0], target: [5.2, 5.5, -5.8] }, c);
  const day = Math.min(5, c.lt * 2.6);
  const frac = day - Math.floor(day);
  return (
    <Shot mood="dawn" camera={cam} fog={false} shadowSize={8}>
      <LivingRoom day={Math.floor(day) + (frac > 0.75 ? (frac - 0.75) * 4 : 0)} />
    </Shot>
  );
};
const c5Drain: ShotFn = (c) => {
  const cam = move({ position: [3.0, 4.6, 9.0], target: [-0.4, 3.8, -1.8] }, { position: [2.7, 4.5, 8.2], target: [-0.4, 3.8, -1.8] }, c);
  const step = 0.22;
  const n = Math.min(5, Math.floor(c.lt / step));
  const lives = 8 - n;
  const losing = n < 5 ? (c.lt % step) / step : 0;
  return (
    <Shot mood="dawn" camera={cam} fog={false} shadowSize={14} keyDir={[-0.6, 0.5, 0.6]}>
      <LivingRoom day={3 + c.lt * 1.5} />
      <Armchair position={CHAIR_AT} yaw={CHAIR_YAW} />
      <Cake position={[2.6, 1.21, -0.4]} lit={0} t={c.t} />
      <Gramps c={c} cam={cam} lives={lives - (losing > 0 ? 1 : 0)} losing={losing} pose={grampsSit({ blink: Math.sin(c.t * 9) > 0.3 ? 1 : 0, headPitch: -0.2, expression: "worried" })} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 06 the last life (snowy dusk)

const SLAV_BENCH: V3 = [1.3, 0, 0.3];
const LOVED_BENCH: V3 = [-1.3, 0, 0.3];
const benchPose = (over: Partial<Pose> = {}) => {
  const p = mergePose(REST, { lHip: [1.5, 0.08], rHip: [1.5, 0.08], lKnee: 1.45, rKnee: 1.45, lShoulder: [0.45, -0.15], rShoulder: [0.45, -0.15], lElbow: 1.2, rElbow: 1.2, ...over });
  return { ...p, bob: PARK_BENCH.seatTop + 0.22 - 1.55 };
};
const Park: React.FC<{ t: number; snow?: boolean; camAt: V3 }> = ({ t, snow = true, camAt }) => (
  <group>
    <SnowGround />
    <Lake position={[0, 0.02, -8]} size={260} color="#41557A" t={t} glint="#F7C8B0" />
    <mesh position={[0, 0.03, -7.6]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[260, 1.2]} />
      <Flat color="#EEF2F8" />
    </mesh>
    <ParkBench position={[0, 0, 0]} yaw={Math.PI} />
    {[
      [-9, 2, 2.6],
      [-14, -3, 3.2],
      [9.5, 3, 2.8],
      [15, -2, 3.4],
      [-22, 6, 3.0],
      [22, 7, 3.2],
    ].map(([x, z, s], i) => (
      <SnowPine key={i} position={[x, 0, z]} scale={s} />
    ))}
    {[-40, -25, -8, 12, 30, 48].map((x, i) => (
      <SnowPine key={`f${i}`} position={[x, 0, -70 - (i % 2) * 14]} scale={4 + (i % 3)} />
    ))}
    <mesh position={[-4.2, 0, 1.4]}>
      <CylG args={[0.08, 0.1, 5.4, 6]} />
      <Flat color="#2A2E36" />
    </mesh>
    <mesh position={[-4.2, 5.5, 1.4]}>
      <BoxG args={[0.6, 0.4, 0.6]} />
      <Glow color={P.lampGlow} />
    </mesh>
    <Halo position={[-4.2, 5.4, 1.4]} size={4} color={P.lampGlow} opacity={0.7} />
    {snow ? <Snow center={[camAt[0] * 0.5, 7, camAt[2] * 0.5]} size={[26, 16, 26]} t={t} count={600} /> : null}
  </group>
);
const c6Bench: ShotFn = (c) => {
  const cam = move({ position: [-1.4, 6.4, 11.5], target: [0, 2.4, -4] }, { position: [-1.3, 6.2, 10.4], target: [0, 2.4, -4] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 220]} shadowSize={14} light={0.8} keyDir={[-0.6, 0.35, -0.7]}>
      <Park t={c.t} camAt={cam.position} />
      <Person at={SLAV_BENCH} yaw={Math.PI} cam={cam} t={c.t} lives={8} pose={benchPose({ headYaw: 0.25 })} size={0.19} seed="slav" />
      <Person at={LOVED_BENCH} yaw={Math.PI} cam={cam} t={c.t} lives={1} flicker={0.5} pose={benchPose({ headYaw: -0.2, headRoll: -0.1 })} look={LOVED} size={0.19} seed="loved" />
    </Shot>
  );
};
const c6Faces: ShotFn = (c) => {
  const cam = move({ position: [0, 3.3, -10.5], target: [0, 2.9, 0.3] }, { position: [0, 3.25, -9.6], target: [0, 2.9, 0.3] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 220]} shadowSize={12} light={0.8} keyDir={[-0.4, 0.45, -0.8]}>
      <Park t={c.t} camAt={cam.position} />
      <Person at={SLAV_BENCH} yaw={Math.PI} cam={cam} t={c.t} lives={8} pose={benchPose({ headYaw: 0.5, expression: "worried" })} size={0.18} seed="slav" />
      <Person at={LOVED_BENCH} yaw={Math.PI} cam={cam} t={c.t} lives={1} flicker={0.8} pose={benchPose({ headYaw: -0.5, expression: "smile" })} look={LOVED} size={0.18} seed="loved" />
    </Shot>
  );
};
const c6Fade: ShotFn = (c) => {
  const cam = move({ position: [-1.6, 3.4, -8.2], target: [-0.4, 2.9, 0.3] }, { position: [-1.5, 3.4, -7.4], target: [-0.4, 3.0, 0.3] }, c);
  const lose = clamp01((c.lt - 0.2) / 0.7);
  const g = clamp01((c.lt - 0.45) / 1.0);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 220]} shadowSize={12} light={0.78} keyDir={[-0.4, 0.45, -0.8]}>
      <Park t={c.t} camAt={cam.position} />
      <Person at={SLAV_BENCH} yaw={Math.PI} cam={cam} t={c.t} lives={8} pose={benchPose({ headYaw: 0.6, expression: c.lt > 0.6 ? "alarm" : "worried" })} size={0.21} seed="slav" />
      {g < 1 ? (
        <Person
          at={[LOVED_BENCH[0], g * 0.9, LOVED_BENCH[2]]}
          yaw={Math.PI}
          cam={cam}
          t={c.t}
          lives={0}
          losing={lose}
          pose={benchPose({ headYaw: -0.4, blink: g > 0 ? 1 : 0, expression: "relief" })}
          look={LOVED}
          ghost={g > 0 ? 0.75 * (1 - g) : 0}
          size={0.21}
          seed="loved"
          heartsOpacity={1 - g}
        />
      ) : null}
      <ShardBurst center={[LOVED_BENCH[0], 2.6 + g, LOVED_BENCH[2]]} k={g} color="#CFE8FF" count={18} spread={1.6} size={0.06} seed="soul" />
    </Shot>
  );
};
const c6Alone: ShotFn = (c) => {
  const cam = move({ position: [0.4, 3.4, -13.5], target: [0.2, 2.6, 0.3] }, { position: [0.4, 3.5, -12.2], target: [0.2, 2.7, 0.3] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 220]} shadowSize={14} light={0.72} keyDir={[-0.4, 0.45, -0.8]}>
      <Park t={c.t} camAt={cam.position} />
      <Person at={SLAV_BENCH} yaw={Math.PI} cam={cam} t={c.t} lives={8} pose={benchPose({ headYaw: 0.55, headPitch: -0.15, expression: "worried" })} size={0.24} seed="slav" halo={0.3} />
    </Shot>
  );
};
const c6Eight: ShotFn = (c) => {
  const pose = benchPose({ headPitch: -0.35, expression: "worried" });
  const head = headPosition(pose, SLAV_BENCH, Math.PI);
  const cam = move({ position: [head[0] + 0.6, head[1] + 0.8, head[2] - 7.4], target: [head[0], head[1] + 0.55, head[2]] }, { position: [head[0] + 0.5, head[1] + 0.8, head[2] - 6.6], target: [head[0], head[1] + 0.55, head[2]] }, c);
  return (
    <Shot mood="snow" camera={cam} fog={[30, 220]} shadowSize={10} light={0.7} keyDir={[-0.4, 0.45, -0.8]}>
      <Park t={c.t} camAt={cam.position} />
      <Person at={SLAV_BENCH} yaw={Math.PI} cam={cam} t={c.t} lives={8} pose={pose} size={0.22} seed="slav" halo={0.5} />
    </Shot>
  );
};

// ---------------------------------------------------------------- 07 the fear (starry night)

const ROOF_TOP = 16.16 * CITY;
const LEDGE = { z: 13.7, top: ROOF_TOP + 1.2 };
const SIT_AT: V3 = [0, LEDGE.top + 0.22 - 1.55, LEDGE.z];
const ledgePose = (over: Partial<Pose> = {}) =>
  mergePose(REST, { lHip: [1.45, 0.1], rHip: [1.45, 0.1], lKnee: 1.35 + 0.08, rKnee: 1.35, lShoulder: [0.15, 0.25], rShoulder: [0.15, 0.25], lElbow: 0.3, rElbow: 0.3, ...over });
const NightRoof: React.FC<{ t: number; pops?: number }> = ({ t, pops = 0 }) => (
  <group>
    <CityGrid seed="night" blocks={12} block={14} skip={(bx, bz) => Math.abs((bx - 5.5) * 14) <= 21 && Math.abs((bz - 5.5) * 14) <= 21} />
    <HeartSea blocks={12} block={14} t={t} pops={pops} size={1.5} y={2.4} count={900} />
    <group scale={CITY}>
      <Building position={[0, 0, 0]} w={8} d={8} h={16} color={P.bldgIndigo} seed="perch" />
    </group>
    <mesh position={[0, ROOF_TOP + 0.6, LEDGE.z]} castShadow receiveShadow>
      <BoxG args={[27, 1.2, 0.6]} />
      <Flat color="#2A2F4F" />
    </mesh>
    <Skyline radius={150} count={36} seed="nightsky" arc={[Math.PI * 0.55, Math.PI * 1.45]} power={1} />
    <mesh position={[-70, 150, -260]}>
      <circleGeometry args={[11, 14]} />
      <Glow color="#E8ECF4" fog={false} />
    </mesh>
    <Halo position={[-70, 150, -258]} size={70} color="#BFD0FF" opacity={0.35} />
  </group>
);
const c7Ledge: ShotFn = (c) => {
  const cam = move({ position: [11, 47, 38], target: [0, 55.5, 13.7] }, { position: [10.2, 47.6, 35.5], target: [0, 55.8, 13.7] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[160, 700]} shadowSize={20} light={0.75}>
      <NightRoof t={c.t} />
      <Person at={SIT_AT} cam={cam} t={c.t} lives={8} pose={ledgePose({ headPitch: -0.3 })} size={0.26} seed="slav" halo={0.3} />
    </Shot>
  );
};
const c7Face: ShotFn = (c) => {
  const pose = ledgePose({ headPitch: -0.45, expression: "worried" });
  const head = headPosition(pose, SIT_AT, 0);
  const cam = move({ position: [head[0] + 0.7, head[1] - 1.1, head[2] + 7.4], target: [head[0], head[1] - 0.25, head[2]] }, { position: [head[0] + 0.6, head[1] - 1.1, head[2] + 6.6], target: [head[0], head[1] - 0.25, head[2]] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[160, 700]} shadowSize={10} light={0.75}>
      <NightRoof t={c.t} />
      <Person at={SIT_AT} cam={cam} t={c.t} lives={8} pose={pose} size={0.22} seed="slav" halo={0.3} />
    </Shot>
  );
};
const c7Sea: ShotFn = (c) => {
  const cam = move({ position: [22, 96, 150], target: [10, 0, 46] }, { position: [20, 90, 140], target: [10, 0, 46] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[160, 700]} shadows={false} light={0.75}>
      <NightRoof t={c.t} pops={clamp01(c.lt / 0.8)} />
    </Shot>
  );
};
const c7Hearts: ShotFn = (c) => {
  const pose = ledgePose({ headPitch: -0.2 });
  const head = headPosition(pose, SIT_AT, 0);
  const hc: V3 = [head[0], head[1] + 1.28, head[2]];
  const cam = move({ position: [hc[0] + 1.1, hc[1] - 0.6, hc[2] + 5.0], target: [hc[0], hc[1] + 0.5, hc[2]] }, { position: [hc[0] + 0.9, hc[1] - 0.55, hc[2] + 4.3], target: [hc[0], hc[1] + 0.5, hc[2]] }, c);
  return (
    <Shot mood="night" camera={cam} fog={[160, 700]} shadowSize={10} light={0.75}>
      <NightRoof t={c.t} />
      <Person at={SIT_AT} cam={cam} t={c.t} lives={8} flicker={k01(c.lt, 0.6, 1.4) * 0.8} pose={pose} size={0.22} seed="slav" halo={0.45} />
    </Shot>
  );
};
const c7Ask: ShotFn = (c) => {
  const turn = k01(c.lt, 0.1, 0.7);
  const pose = ledgePose({ headYaw: 0.5 * turn, headPitch: -0.2 + 0.25 * turn, twist: 0.2 * turn, expression: turn > 0.5 ? "awe" : "worried" });
  const head = headPosition(pose, SIT_AT, 0);
  const cam = move({ position: [head[0] + 4.0, head[1] - 0.9, head[2] + 9.5], target: [head[0], head[1] + 0.2, head[2]] }, { position: [head[0] + 3.2, head[1] - 0.8, head[2] + 7.4], target: [head[0], head[1] + 0.25, head[2]] }, { ...c, dur: 3.5 });
  return (
    <Shot mood="night" camera={cam} fog={[160, 700]} shadowSize={14} light={0.75}>
      <NightRoof t={c.t} />
      <Person at={SIT_AT} cam={cam} t={c.t} lives={8} pose={pose} size={0.22} seed="slav" halo={0.35} />
    </Shot>
  );
};

// ---------------------------------------------------------------- thumbnail

/** Shorts cover: Slavoski on the bright street looking up in alarm, the safe right above his nine hearts. */
export const thumbShot: ShotFn = () => {
  const cam: CameraSpec = { position: [14.6, 2.4, 17.5], target: [16.6, 7.4, 2] };
  return (
    <Shot mood="day" camera={cam} fog={[60, 400]} shadowSize={30}>
      <BigStreet seed="hook" day lamps={false} trees={false} />
      <Sky t={0} tint="day" seed="thumb" y={60} />
      <Person at={HOOK} cam={cam} t={0} lives={9} halo={0.5} size={0.3} pose={mergePose(REST, { headPitch: 0.6, expression: "alarm", lShoulder: [0.2, 0.75], rShoulder: [0.2, 0.75], lElbow: 0.3, rElbow: 0.3 })} />
      <Safe position={[HOOK[0] + 1.2, 5.7, HOOK[2] - 1.0]} rotation={[0.25, 0.6, 0.15]} />
    </Shot>
  );
};

// ---------------------------------------------------------------- the list

export const SHOTS: Record<string, CuedShot<ShotFn>[]> = {
  cold: [
    { cue: null, fn: coldWalk },
    { cue: "lives", fn: coldLookUp },
    { cue: "you die", fn: coldImpact },
    { cue: "you come back", fn: coldRespawn },
    { cue: "But once", fn: coldDrain },
    { cue: "you're gone forever", fn: coldGone },
  ],
  c1: [
    { cue: null, fn: c1Leap },
    { cue: "incredibly reckless", fn: c1Cannon },
    { cue: "Extreme sports", fn: c1Plane },
    { cue: "more dangerous", fn: c1Freefall },
    { cue: "People would", fn: c1Rope },
    { cue: "never normally", fn: c1Again },
  ],
  c2: [
    { cue: null, fn: c2Registry },
    { cue: "counting", fn: c2Scan },
    { cue: "every citizen", fn: c2Slav },
    { cue: "Insurance", fn: c2Office },
    { cue: "charge more", fn: c2Quote },
    { cue: "already lost", fn: c2Sweat },
  ],
  c3: [
    { cue: null, fn: c3Court },
    { cue: "face punishments", fn: c3Gavel },
    { cue: "measured in lives", fn: c3Lives },
    { cue: "rather than years", fn: c3Board },
  ],
  c4: [
    { cue: null, fn: c4Club },
    { cue: "having nine", fn: c4Rich },
    { cue: "symbol", fn: c4Rope },
    { cue: "Meanwhile", fn: c4Rain },
    { cue: "live in constant", fn: c4Fear },
  ],
  c5: [
    { cue: null, fn: c5Birthday },
    { cue: "and dying", fn: c5Doze },
    { cue: "You come back", fn: c5Revive },
    { cue: "but you're still", fn: c5Still80 },
    { cue: "Would your", fn: c5Calendar },
    { cue: "within days", fn: c5Drain },
  ],
  c6: [
    { cue: null, fn: c6Bench },
    { cue: "watching someone", fn: c6Faces },
    { cue: "lose their final", fn: c6Fade },
    { cue: "while you", fn: c6Alone },
    { cue: "eight remaining", fn: c6Eight },
  ],
  c7: [
    { cue: null, fn: c7Ledge },
    { cue: "fear of death", fn: c7Face },
    { cue: "it would just", fn: c7Sea },
    { cue: "eight opportunities", fn: c7Hearts },
    { cue: "How many", fn: c7Ask },
  ],
};
