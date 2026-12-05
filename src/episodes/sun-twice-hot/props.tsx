/**
 * Props for "What If the Sun Became Twice as Hot?" (ep. 8): the faceted Sun (normal → white-hot),
 * Venus / Mars / a banded gas giant / an icy moon, a solar-system diagram with the habitable zone,
 * an ice cream that melts, a park, a glacier front, a drying forest that catches fire, steam,
 * cracked seabed, a stranded boat, and the thawing ice-moon surface.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Building, Lamp, PineTree } from "../../slavoski/city";
import { BoxG, CircleG, ConeG, CylG, IcoG } from "../../slavoski/detail";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { Bush, LeafyTree } from "../../slavoski/nature";
import { clamp01, ease, fbm3, noise1, type V3 } from "../../slavoski/noise";
import { mix, P } from "../../slavoski/palette";
import { CANVAS_FONT, CanvasPanel } from "../../slavoski/screens";

// ================================================================ helpers

const faceColors = (geom: THREE.BufferGeometry, colorOf: (n: THREE.Vector3, i: number) => THREE.Color) => {
  const pos = geom.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let f = 0; f < pos.count / 3; f++) {
    a.fromBufferAttribute(pos, f * 3);
    b.fromBufferAttribute(pos, f * 3 + 1);
    c.fromBufferAttribute(pos, f * 3 + 2);
    const n = a.clone().add(b).add(c).normalize();
    const col = colorOf(n, f);
    for (let k = 0; k < 3; k++) colors.set([col.r, col.g, col.b], (f * 3 + k) * 3);
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geom;
};

/** Face centre normals of an icosphere (for per-frame recolouring). */
const faceNormals = (geom: THREE.BufferGeometry) => {
  const pos = geom.getAttribute("position");
  const out: THREE.Vector3[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let f = 0; f < pos.count / 3; f++) {
    a.fromBufferAttribute(pos, f * 3);
    b.fromBufferAttribute(pos, f * 3 + 1);
    c.fromBufferAttribute(pos, f * 3 + 2);
    out.push(a.clone().add(b).add(c).normalize());
  }
  return out;
};

const C = (hex: string) => new THREE.Color(hex);

// ================================================================ the Sun

const SUN_COOL = [C("#E8541A"), C("#FA8E22"), C("#FFC24A"), C("#FFE58A")];
const SUN_HOT = [C("#FFD49A"), C("#FFF0D2"), C("#FFFFFF"), C("#B8D6FF")];

/** Colour of the Sun's light for a heat 0..1 (warm yellow → blue-white). */
export const sunLight = (heat: number) => mix("#FFC870", "#EAF3FF", clamp01(heat));

/**
 * The Sun: a faceted icosphere whose facets boil (seeded noise drifting with t), with corona spikes,
 * prominence loops and layered halos. `heat` 0 = today, 1 = twice as hot (white-blue, much brighter).
 */
export const HotSun: React.FC<{
  position?: V3;
  radius?: number;
  heat?: number;
  t: number;
  detail?: number;
  seed?: string;
  corona?: boolean;
  flares?: boolean;
  /** Halo strength multiplier. */
  glow?: number;
}> = ({ position = [0, 0, 0], radius = 1, heat = 0, t, detail = 3, seed = "sun", corona = true, flares = false, glow = 1 }) => {
  const geom = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(radius, detail);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 3), 3));
    return g;
  }, [radius, detail]);
  const normals = useMemo(() => faceNormals(geom), [geom]);
  const col = geom.getAttribute("color") as THREE.BufferAttribute;
  const h = clamp01(heat);
  const tmp = new THREE.Color();
  normals.forEach((n, f) => {
    const k = fbm3(seed, n.x * 2.6 + t * 0.35, n.y * 2.6 - t * 0.2, n.z * 2.6, 3);
    const j = random(`${seed}${f}`) * 0.25;
    const x = clamp01((k - 0.3) * 2.2 + j - 0.12);
    const i = Math.min(2, Math.floor(x * 3));
    const fr = x * 3 - i;
    const cool = SUN_COOL[i].clone().lerp(SUN_COOL[i + 1], fr);
    const hot = SUN_HOT[i].clone().lerp(SUN_HOT[i + 1], fr);
    tmp.copy(cool).lerp(hot, h);
    for (let v = 0; v < 3; v++) col.setXYZ(f * 3 + v, tmp.r, tmp.g, tmp.b);
  });
  col.needsUpdate = true;
  const halo = mix("#FFB040", "#DDEBFF", h);
  const spikes = 22;
  return (
    <group position={position}>
      <mesh geometry={geom}>
        <meshBasicMaterial vertexColors toneMapped={false} fog={false} />
      </mesh>
      {corona
        ? Array.from({ length: spikes }, (_, i) => {
            const a = (i / spikes) * Math.PI * 2 + random(`${seed}sa${i}`) * 0.2;
            const len = radius * (0.18 + random(`${seed}sl${i}`) * 0.28 + 0.14 * noise1(`${seed}sn${i}`, t * 1.6)) * (1 + h * 0.35);
            return (
              <group key={i} rotation={[0, 0, a]}>
                <mesh position={[0, radius + len / 2 - radius * 0.06, 0]}>
                  <ConeG args={[radius * 0.06, len, 4]} />
                  <Glow color={h > 0.5 ? "#F2F7FF" : i % 2 ? P.fire : P.fireCore} opacity={0.4} fog={false} additive />
                </mesh>
              </group>
            );
          })
        : null}
      {flares
        ? [0.6, 2.4, 4.1].map((a, i) => (
            <group key={i} rotation={[0, 0, a + Math.sin(t * 0.4 + i) * 0.05]}>
              <mesh position={[0, radius * 0.98, 0]} rotation={[0, 0, 0]} scale={1 + 0.15 * noise1(`${seed}fl${i}`, t)}>
                <torusGeometry args={[radius * (0.18 + i * 0.04), radius * 0.028, 5, 18, Math.PI]} />
                <Glow color={h > 0.5 ? "#FFFFFF" : P.lava} opacity={0.85} fog={false} additive />
              </mesh>
            </group>
          ))
        : null}
      <Halo size={radius * 3.2} color={halo} opacity={Math.min(1, (0.55 + h * 0.35) * glow)} />
      <Halo size={radius * (7 + h * 5)} color={halo} opacity={Math.min(1, (0.28 + h * 0.4) * glow)} />
      {h > 0 ? <Halo size={radius * (14 + h * 10)} color="#FFFFFF" opacity={0.25 * h * glow} /> : null}
    </group>
  );
};

/** A sun disc low in an Earth sky (a flat glowing circle plus halos), fog-free. */
export const SkySun: React.FC<{ position: V3; r?: number; heat?: number; glow?: number }> = ({ position, r = 8, heat = 0, glow = 1 }) => {
  const c = mix("#FFE7A8", "#FFFFFF", heat);
  const h = mix("#FFC870", "#EAF3FF", heat);
  return (
    <group position={position}>
      <mesh>
        <CircleG args={[r, 18]} />
        <Glow color={c} fog={false} />
      </mesh>
      <Halo size={r * (5 + heat * 6)} color={h} opacity={Math.min(1, (0.55 + heat * 0.4) * glow)} />
      <Halo size={r * (12 + heat * 16)} color={h} opacity={Math.min(1, (0.25 + heat * 0.45) * glow)} />
    </group>
  );
};

// ================================================================ planets

export type PlanetKind = "venus" | "mars" | "giant" | "ice";

/**
 * Faceted planets: Venus (yellow cloud bands), Mars (rust with polar caps; `heat` melts the caps and
 * adds an orange glow), a banded gas giant with a storm oval, an icy moon (cracked white-blue shell;
 * `thaw` opens the cracks into dark-blue water).
 */
export const Planet: React.FC<{
  kind: PlanetKind;
  radius?: number;
  position?: V3;
  rotation?: V3;
  detail?: number;
  seed?: string;
  heat?: number;
  thaw?: number;
  rim?: string;
}> = ({ kind, radius = 1, position = [0, 0, 0], rotation = [0, 0, 0], detail = 4, seed, heat = 0, thaw = 0, rim }) => {
  const s = seed ?? kind;
  const thawQ = Math.round(thaw * 30) / 30;
  const heatQ = Math.round(heat * 20) / 20;
  const geom = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(radius, detail);
    return faceColors(g, (n, i) => {
      const j = 1 + (random(`${s}j${i}`) - 0.5) * 0.12;
      if (kind === "venus") {
        const b = Math.sin(n.y * 9 + fbm3(s, n.x * 2, n.y * 2, n.z * 2, 3) * 5);
        const c = b > 0.4 ? C("#F0DCA0") : b > -0.3 ? C("#E0BC70") : C("#C49A52");
        return c.multiplyScalar(j);
      }
      if (kind === "mars") {
        const cap = Math.abs(n.y) > 0.88 + heatQ * 0.12;
        if (cap) return C("#F2F0EC").multiplyScalar(j);
        const d = fbm3(s, n.x * 2.2, n.y * 2.2, n.z * 2.2, 4);
        const base = d < 0.42 ? C("#7A3420") : d < 0.55 ? C("#B5502E") : C("#D07A4A");
        return base.lerp(C("#FF8A3A"), heatQ * 0.35).multiplyScalar(j);
      }
      if (kind === "giant") {
        const w = fbm3(s, n.x * 3, n.y * 3, n.z * 3, 3);
        const b = Math.sin(n.y * 14 + w * 4);
        const spot = Math.hypot(n.x - 0.55, (n.y + 0.32) * 1.8, n.z - 0.7) < 0.22;
        if (spot) return C("#C0583A").multiplyScalar(j);
        const c = b > 0.5 ? C("#F0E2C4") : b > 0 ? C("#D8B888") : b > -0.5 ? C("#B88458") : C("#9A6A46");
        return c.multiplyScalar(j);
      }
      // ice
      const k = fbm3(s, n.x * 2.4, n.y * 2.4, n.z * 2.4, 4);
      const crack = Math.abs(k - 0.5) < 0.01 + thawQ * 0.016;
      const sea = k < 0.33 + thawQ * 0.13 && thawQ > 0;
      if (crack || sea) return C(thawQ > 0 ? mix("#7A5A4A", "#1E5FA0", Math.min(1, thawQ * 2)) : "#8A6A58").multiplyScalar(j);
      return (k > 0.6 ? C("#F4F8FC") : C("#C8DCEC")).multiplyScalar(j);
    });
  }, [kind, radius, detail, s, thawQ, heatQ]);
  return (
    <group position={position}>
      <mesh geometry={geom} rotation={rotation} castShadow receiveShadow>
        <meshLambertMaterial color="#ffffff" vertexColors flatShading fog={false} emissive={kind === "mars" && heat > 0 ? mix("#000000", "#7A2A10", heat) : "#000000"} />
      </mesh>
      {rim ? <Halo size={radius * 2.6} color={rim} opacity={0.35} /> : null}
    </group>
  );
};

/** A translucent cloud/haze shell around a planet (Earth turning Venus-like). */
export const HazeShell: React.FC<{ radius: number; position?: V3; amount: number; color?: string; t?: number; glow?: boolean }> = ({ radius, position = [0, 0, 0], amount, color = "#E8C878", t = 0, glow = false }) => {
  if (amount <= 0) return null;
  return (
    <group position={position}>
      <mesh rotation={[0.2, t * 0.05, 0.1]}>
        <IcoG args={[radius * 1.035, 3]} />
        {glow ? (
          <meshBasicMaterial color={color} transparent opacity={clamp01(amount) * 0.32} depthWrite={false} fog={false} toneMapped={false} />
        ) : (
          <meshLambertMaterial color={color} flatShading transparent opacity={clamp01(amount) * 0.92} depthWrite={false} fog={false} emissive={mix("#000000", color, 0.35)} />
        )}
      </mesh>
      {glow ? null : <Halo size={radius * 2.8} color={color} opacity={0.35 * clamp01(amount)} />}
    </group>
  );
};

// ================================================================ solar system diagram

/** Diagram scale: world units per astronomical unit (not to scale with planet sizes). */
export const AU = 4.6;
export const ORBITS = { mercury: 0.39, venus: 0.72, earth: 1, mars: 1.52, jupiter: 5.2 } as const;
/** Planet position on its orbit at angle a (radians, 0 = +Z toward the camera). */
export const orbitPos = (au: number, a: number): V3 => [Math.sin(a) * au * AU, 0, Math.cos(a) * au * AU];
export const PLANET_ANGLE = { mercury: 0.9, venus: -0.55, earth: 0.32, mars: -0.2, jupiter: 0.12 } as const;

/**
 * The inner solar system seen from above: thin orbit rings, the asteroid belt, Jupiter, and the
 * habitable zone as a green band centred on `zone` AU (1 today → 4 when the Sun doubles in temperature).
 */
export const SolarDiagram: React.FC<{ t: number; zone: number; heat?: number; sunR?: number; earthHot?: number; marsHot?: number }> = ({ t, zone, heat = 0, sunR = 1.4, earthHot = 0, marsHot = 0 }) => {
  const rocks = useMemo(
    () =>
      Array.from({ length: 260 }, (_, i) => {
        const au = 2.2 + random(`belt${i}`) * 1.1;
        return { au, a: random(`ba${i}`) * Math.PI * 2, y: (random(`by${i}`) - 0.5) * 0.3, s: 0.05 + random(`bs${i}`) * 0.08 };
      }),
    [],
  );
  const inner = zone * 0.95 * AU;
  const outer = zone * 1.45 * AU;
  return (
    <group>
      <HotSun radius={sunR} heat={heat} t={t} detail={2} corona={false} flares={false} glow={0.7} />
      {(Object.keys(ORBITS) as (keyof typeof ORBITS)[]).map((k) => (
        <mesh key={k} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ORBITS[k] * AU - 0.03, ORBITS[k] * AU + 0.03, 128]} />
          <meshBasicMaterial color={P.orbitDots} transparent opacity={0.55} toneMapped={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <ringGeometry args={[inner, outer, 128]} />
        <meshBasicMaterial color="#45E08A" transparent opacity={0.28} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} fog={false} />
      </mesh>
      {[inner, outer].map((r, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.06, r + 0.06, 128]} />
          <meshBasicMaterial color="#7FF0A8" transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      {rocks.map((r, i) => {
        const a = r.a + t * 0.02;
        return (
          <mesh key={i} position={[Math.sin(a) * r.au * AU, r.y, Math.cos(a) * r.au * AU]} rotation={[i, i * 2, 0]}>
            <IcoG args={[r.s, 0]} />
            <Flat color="#8A7F72" />
          </mesh>
        );
      })}
      <mesh position={orbitPos(ORBITS.mercury, PLANET_ANGLE.mercury)}>
        <IcoG args={[0.22, 2]} />
        <Flat color="#9A8F86" />
      </mesh>
      <Planet kind="venus" radius={0.38} detail={2} position={orbitPos(ORBITS.venus, PLANET_ANGLE.venus)} />
      <group position={orbitPos(ORBITS.earth, PLANET_ANGLE.earth)}>
        <mesh>
          <IcoG args={[0.42, 2]} />
          <Flat color={mix(P.ocean, "#C9783A", earthHot)} />
        </mesh>
        <mesh position={[0.1, 0.12, 0.2]}>
          <IcoG args={[0.3, 1]} />
          <Flat color={mix(P.landGreen, "#8A5A32", earthHot)} />
        </mesh>
        {earthHot > 0 ? <Halo size={1.8} color="#FF8A3A" opacity={0.5 * earthHot} /> : null}
      </group>
      <Planet kind="mars" radius={0.32} detail={2} heat={marsHot} position={orbitPos(ORBITS.mars, PLANET_ANGLE.mars)} rim={marsHot > 0.3 ? "#FF7A3A" : undefined} />
      <Planet kind="giant" radius={1.25} detail={3} position={orbitPos(ORBITS.jupiter, PLANET_ANGLE.jupiter)} rotation={[0.1, t * 0.2, 0.05]} />
    </group>
  );
};

// ================================================================ ice cream

/**
 * An ice-cream cone held at `position` (the grip, middle of the cone), cone pointing down.
 * `melt` 0..1 slumps the scoop and runs drips down the cone (and off it).
 */
export const IceCream: React.FC<{ position: V3; melt?: number; tilt?: number; color?: string }> = ({ position, melt = 0, tilt = 0, color = "#F4A8C0" }) => {
  const m = clamp01(melt);
  return (
    <group position={position} rotation={[0, 0, tilt]}>
      <mesh rotation={[Math.PI, 0, 0]} castShadow>
        <ConeG args={[0.2, 0.62, 8]} />
        <Flat color="#D9A45A" />
      </mesh>
      {/* waffle bands */}
      {[0.12, 0.0, -0.12].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[0, i * 0.4, 0]}>
          <CylG args={[0.12 + y * 0.3 + 0.012, 0.12 + y * 0.3 + 0.012, 0.025, 8]} />
          <Flat color="#B9823E" />
        </mesh>
      ))}
      <mesh position={[0, 0.38 - m * 0.1, 0]} scale={[1 + m * 0.28, 1 - m * 0.38, 1 + m * 0.28]} rotation={[0, 0, m * 0.25]} castShadow>
        <IcoG args={[0.24, 2]} />
        <Flat color={color} />
      </mesh>
      {m > 0
        ? [0, 1, 2, 3].map((i) => {
            const a = i * 1.7 + 0.4;
            const k = clamp01(m * 1.4 - i * 0.12);
            const y = 0.3 - k * (0.38 + i * 0.1);
            const r = 0.2 - Math.max(0, 0.3 - y) * 0.25;
            return (
              <mesh key={i} position={[Math.cos(a) * Math.max(0.06, r), y, Math.sin(a) * Math.max(0.06, r)]} scale={[1, 1.6 + k, 1]}>
                <IcoG args={[0.05 + 0.02 * k, 1]} />
                <Flat color={color} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

// ================================================================ park (spring morning)

/** A park bench (seat along X, back toward -Z), base on y = 0. */
export const Bench: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[-1.6, 1.6].map((x) => (
      <mesh key={x} position={[x, 0.45, 0]} castShadow>
        <BoxG args={[0.18, 0.9, 1.1]} />
        <Flat color={P.pole} />
      </mesh>
    ))}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.95, -0.35 + i * 0.35]} castShadow receiveShadow>
        <BoxG args={[3.8, 0.1, 0.3]} />
        <Flat color="#8A5A36" />
      </mesh>
    ))}
    {[0, 1].map((i) => (
      <mesh key={i} position={[0, 1.4 + i * 0.4, -0.6]} rotation={[-0.15, 0, 0]} castShadow>
        <BoxG args={[3.8, 0.28, 0.08]} />
        <Flat color="#8A5A36" />
      </mesh>
    ))}
  </group>
);

const PARK_TREES: [number, number, number][] = [
  [-9, -6, 1.9],
  [-15, -16, 2.2],
  [-6, -26, 2.0],
  [10, -9, 2.1],
  [17, -20, 2.4],
  [7, -30, 2.0],
  [-20, -2, 2.3],
  [22, -4, 2.0],
  [-2, -40, 2.4],
  [-26, -30, 2.6],
  [28, -34, 2.5],
];

/**
 * A spring park: lawn, a curving path, leafy trees, flowering bushes, a bench, lamps (off by day),
 * distant hills and a low skyline. `dry` 0..1 browns the lawn (the heat arriving).
 */
export const ParkSet: React.FC<{ dry?: number; seed?: string }> = ({ dry = 0, seed = "park" }) => (
  <group>
    <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[600, 600]} />
      <Flat color={mix(P.grass, "#B49A5E", dry)} />
    </mesh>
    {/* the path: a curve of pale slabs */}
    {Array.from({ length: 22 }, (_, i) => {
      const z = 14 - i * 3.2;
      const x = Math.sin(i * 0.28) * 4 + 3.5;
      return (
        <mesh key={i} position={[x, -0.02, z]} rotation={[-Math.PI / 2, 0, Math.cos(i * 0.28) * 0.35]} receiveShadow>
          <planeGeometry args={[4.4, 3.4]} />
          <Flat color={mix("#CFC4A8", "#E2D2A8", dry)} />
        </mesh>
      );
    })}
    {PARK_TREES.map(([x, z, s], i) => (
      <LeafyTree key={i} position={[x, 0, z]} scale={s} seed={`${seed}t${i}`} />
    ))}
    {[
      [-5, -3],
      [8.5, -4],
      [-12, -10],
      [13, -14],
      [-3, -14],
    ].map(([x, z], i) => (
      <group key={i}>
        <Bush position={[x, 0, z]} size={1.4} seed={`${seed}b${i}`} color={mix("#3E7D45", "#7A7A3E", dry)} />
        {Array.from({ length: 5 }, (_, j) => (
          <mesh key={j} position={[x + (random(`${seed}fx${i}${j}`) - 0.5) * 1.8, 0.9 + random(`${seed}fy${i}${j}`) * 0.6, z + 0.6 + random(`${seed}fz${i}${j}`) * 0.5]}>
            <IcoG args={[0.12, 0]} />
            <Flat color={j % 2 ? "#F4B8D0" : "#FFF0A8"} />
          </mesh>
        ))}
      </group>
    ))}
    <Bench position={[-4.2, 0, -7]} yaw={0.3} />
    <Lamp position={[7.6, 0, -2]} on={false} height={5.2} />
    <Lamp position={[-1.2, 0, -18]} on={false} height={5.2} />
    {Array.from({ length: 14 }, (_, i) => {
      const a = Math.PI * 0.72 + (i / 14) * Math.PI * 0.56;
      const r = 130 + random(`${seed}sr${i}`) * 25;
      return (
        <Building
          key={i}
          position={[Math.sin(a) * r, 0, Math.cos(a) * r]}
          w={8 + random(`${seed}sw${i}`) * 6}
          d={8}
          h={16 + random(`${seed}sh${i}`) * 30}
          color={[P.bldgSlate, P.bldgTeal, P.bldgIndigo, P.bldgPurple][i % 4]}
          seed={`${seed}sk${i}`}
          power={0.3}
        />
      );
    })}
  </group>
);

// ================================================================ street temperature sign

/** A pharmacy-style LED temperature sign on a pole (CanvasPanel, so heads can pass in front). */
export const TEMP_SIGN = { y: 6.2, w: 3.4, h: 1.7 };
export const TempSign: React.FC<{ position: V3; value: number; t: number; yaw?: number }> = ({ position, value, t, yaw = 0 }) => {
  const err = value >= 100;
  const blink = Math.floor(t * 4) % 2 === 0;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, TEMP_SIGN.y / 2, -0.15]} castShadow>
        <CylG args={[0.12, 0.14, TEMP_SIGN.y, 8]} />
        <Flat color={P.pole} />
      </mesh>
      <mesh position={[0, TEMP_SIGN.y + TEMP_SIGN.h / 2 - 0.2, -0.12]} castShadow>
        <BoxG args={[TEMP_SIGN.w + 0.3, TEMP_SIGN.h + 0.3, 0.3]} />
        <Flat color="#1A1C24" />
      </mesh>
      <CanvasPanel
        position={[0, TEMP_SIGN.y + TEMP_SIGN.h / 2 - 0.2, 0.04]}
        w={TEMP_SIGN.w}
        h={TEMP_SIGN.h}
        px={512}
        draw={(ctx, W, H) => {
          ctx.fillStyle = "#0B0C10";
          ctx.fillRect(0, 0, W, H);
          // LED dot grid
          ctx.fillStyle = "rgba(255,80,40,0.08)";
          for (let x = 6; x < W; x += 12) for (let y = 6; y < H; y += 12) ctx.fillRect(x, y, 5, 5);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = CANVAS_FONT(H * 0.16, false);
          ctx.fillStyle = "rgba(255,190,120,0.75)";
          ctx.fillText("TEMP", W / 2, H * 0.16);
          const text = err ? (blink ? "ERR" : "") : `${Math.round(value)}°C`;
          ctx.font = CANVAS_FONT(H * 0.56);
          ctx.fillStyle = value > 45 ? "#FF4A2A" : "#FFB040";
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 18;
          ctx.fillText(text, W / 2, H * 0.6);
          ctx.shadowBlur = 0;
        }}
      />
      <Halo position={[0, TEMP_SIGN.y + TEMP_SIGN.h / 2 - 0.2, 0.3]} size={5} color="#FF5A2A" opacity={value > 45 ? 0.35 : 0.15} />
    </group>
  );
};

// ================================================================ glacier

const ICE = ["#E6F0F8", "#C6DCEC", "#A8C8E2", "#F4F8FC"];

/**
 * A glacier front along X at z = 0 (cliffs rising from the sea at y = 0, ice sheet behind),
 * meltwater falls pouring off the top (`melt` 0..1), and one block calving forward (`calve` 0..1).
 */
export const Glacier: React.FC<{ t: number; melt?: number; calve?: number; seed?: string }> = ({ t, melt = 0, calve = 0, seed = "glacier" }) => {
  const blocks = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        x: -72 + i * 8 + (random(`${seed}x${i}`) - 0.5) * 3,
        w: 7 + random(`${seed}w${i}`) * 4,
        h: 9 + random(`${seed}h${i}`) * 13,
        d: 10 + random(`${seed}d${i}`) * 6,
        z: (random(`${seed}z${i}`) - 0.5) * 5,
        yaw: (random(`${seed}y${i}`) - 0.5) * 0.5,
        tilt: (random(`${seed}t${i}`) - 0.5) * 0.16,
        top: 2.5 + random(`${seed}tp${i}`) * 4,
        crev: (random(`${seed}cv${i}`) - 0.5) * 0.6,
        c: ICE[Math.floor(random(`${seed}c${i}`) * ICE.length)],
      })),
    [seed],
  );
  const CALVE = 9;
  const k = ease(calve);
  return (
    <group>
      {/* ice sheet behind the front, with a faceted top */}
      <mesh position={[0, 11, -42]} receiveShadow>
        <BoxG args={[220, 22, 70]} />
        <Flat color="#DCE8F2" />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-90 + i * 14, 22, -20 - (i % 3) * 8]} scale={[1.6, 0.5, 1]} rotation={[0, i, 0]}>
          <IcoG args={[7, 0]} />
          <Flat color={i % 2 ? "#E6F0F8" : "#C6DCEC"} />
        </mesh>
      ))}
      {blocks.map((b, i) => {
        const falling = i === CALVE;
        const rot = falling ? -k * 1.3 : 0;
        const sink = falling ? Math.max(0, k - 0.55) * b.h * 0.9 : 0;
        return (
          <group key={i} position={[b.x, -sink, b.z + b.d / 2 - 4]} rotation={[rot, b.yaw, b.tilt]}>
            <mesh position={[0, b.h / 2, -b.d / 2]} castShadow receiveShadow>
              <BoxG args={[b.w, b.h, b.d]} />
              <Flat color={b.c} />
            </mesh>
            <mesh position={[b.w * 0.15, b.h + b.top / 2 - 0.3, -b.d / 2 - 1]} rotation={[0.08, 0.3, -0.1]} castShadow>
              <BoxG args={[b.w * 0.6, b.top, b.d * 0.7]} />
              <Flat color={ICE[(i + 1) % 4]} />
            </mesh>
            <mesh position={[-b.w * 0.25, b.h + 0.4, -b.d / 2]} rotation={[0.3, i, 0.2]} castShadow>
              <IcoG args={[2.2, 0]} />
              <Flat color="#F4F8FC" />
            </mesh>
            {/* crevasse down the face */}
            <mesh position={[b.crev * b.w, b.h * 0.55, 0.02]}>
              <planeGeometry args={[0.45, b.h * 0.8]} />
              <Flat color="#6E9CC4" />
            </mesh>
            <mesh position={[0, 0.9, 0.03]}>
              <planeGeometry args={[b.w, 1.8]} />
              <Flat color="#8DB8DA" />
            </mesh>
          </group>
        );
      })}
      {/* meltwater falls */}
      {melt > 0
        ? blocks
            .filter((_, i) => i % 3 === 1 && i !== CALVE)
            .map((b, i) => (
              <group key={i}>
                <mesh position={[b.x + 1, b.h / 2, b.z + b.d / 2 - 3.7]} rotation={[0, b.yaw, 0]}>
                  <planeGeometry args={[1.0 * melt + 0.3, b.h]} />
                  <Glow color="#BFE6FF" opacity={0.8 * melt} />
                </mesh>
                {Array.from({ length: 4 }, (_, j) => {
                  const kk = (t * 0.9 + j / 4) % 1;
                  return (
                    <mesh key={j} position={[b.x + 1 + (j - 1.5) * 0.4, 0.4 + kk * 1.2, b.z + b.d / 2 - 3]} scale={0.6 + kk}>
                      <IcoG args={[0.6, 0]} />
                      <Glow color="#F4FAFF" opacity={(1 - kk) * 0.8 * melt} />
                    </mesh>
                  );
                })}
              </group>
            ))
        : null}
      {/* splash where the block hits the water */}
      {k > 0.5
        ? Array.from({ length: 12 }, (_, j) => {
            const s2 = clamp01((k - 0.5) * 2);
            const a = j * 0.53;
            return (
              <mesh key={j} position={[blocks[CALVE].x + Math.cos(a) * 6 * s2, 1 + Math.abs(Math.sin(j * 1.7)) * 3 * s2 * (1.4 - s2), 8 + Math.sin(a) * 3 * s2]}>
                <IcoG args={[1.3 * (1 - s2 * 0.5), 0]} />
                <Glow color="#F4FAFF" opacity={0.85 * (1 - s2 * 0.7)} />
              </mesh>
            );
          })
        : null}
      {/* floating bergs */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[(random(`${seed}bx${i}`) - 0.5) * 140, 0.3, 12 + random(`${seed}bz${i}`) * 60]} scale={[1, 0.45, 1]} rotation={[0, i, 0]} castShadow>
          <IcoG args={[1.5 + random(`${seed}bs${i}`) * 3, 0]} />
          <Flat color={ICE[i % 4]} />
        </mesh>
      ))}
    </group>
  );
};

// ================================================================ forest: drying, then burning

/** One flickering flame (a stack of glowing icospheres), base at `position`. */
export const Flame: React.FC<{ position: V3; size?: number; t: number; seed?: string }> = ({ position, size = 1, t, seed = "fl" }) => (
  <group position={position} scale={size}>
    {[0, 1, 2, 3].map((i) => {
      const f = 0.75 + 0.35 * noise1(`${seed}${i}`, t * 7 + i);
      return (
        <mesh key={i} position={[Math.sin(t * 5 + i * 2) * 0.12, 0.45 + i * 0.55 * f, 0]} scale={[f * (1 - i * 0.2), f * (1.3 - i * 0.1), f * (1 - i * 0.2)]}>
          <IcoG args={[0.55, 0]} />
          <Glow color={[P.lava, P.meteor, P.fire, P.fireCore][i]} opacity={0.92} />
        </mesh>
      );
    })}
  </group>
);

export type ForestTree = { x: number; z: number; s: number; i: number };
export const forestTrees = (seed: string, area: [number, number, number, number], count: number): ForestTree[] =>
  Array.from({ length: count }, (_, i) => ({
    x: area[0] + random(`${seed}x${i}`) * (area[1] - area[0]),
    z: area[2] + random(`${seed}z${i}`) * (area[3] - area[2]),
    s: 2.2 + random(`${seed}s${i}`) * 1.6,
    i,
  }));

/**
 * A pine forest on rolling grass. `dry` 0..1 browns needles and grass; trees with x < `fire` burn
 * (flames, then charred); `t` drives the flames.
 */
export const Forest: React.FC<{ t: number; dry?: number; fire?: number; seed?: string; area?: [number, number, number, number]; count?: number }> = ({
  t,
  dry = 0,
  fire = -Infinity,
  seed = "forest",
  area = [-60, 60, -90, 10],
  count = 120,
}) => {
  const trees = useMemo(() => forestTrees(seed, area, count), [seed, area, count]);
  return (
    <group>
      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[700, 700]} />
        <Flat color={mix(P.grass, "#B9A064", dry)} />
      </mesh>
      {trees.map((tr) => {
        const lag = random(`${seed}lag${tr.i}`) * 6;
        const burning = tr.x < fire - lag;
        const charred = tr.x < fire - lag - 14;
        const dryC = mix(P.pine, mix("#7A6A34", "#86502A", random(`${seed}c${tr.i}`)), clamp01(dry * (0.7 + random(`${seed}d${tr.i}`) * 0.6)));
        const needle = charred ? "#241C1A" : burning ? mix(dryC, "#3A2620", 0.6) : dryC;
        return (
          <group key={tr.i}>
            <PineTree position={[tr.x, 0, tr.z]} scale={tr.s} color={needle} />
            {burning && !charred ? (
              <>
                <Flame position={[tr.x, tr.s * 0.6, tr.z + 0.4]} size={tr.s * 1.35} t={t} seed={`${seed}f${tr.i}`} />
                <Halo position={[tr.x, tr.s * 2.2, tr.z + 1]} size={tr.s * 7} color={P.fire} opacity={0.45} />
              </>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/** Rising smoke columns (looping, seeded) over an area: brown-grey icospheres that grow and fade. */
export const SmokeColumns: React.FC<{ t: number; points: V3[]; color?: string; size?: number; rise?: number; seed?: string; opacity?: number }> = ({
  t,
  points,
  color = P.smoke,
  size = 4,
  rise = 40,
  seed = "smk",
  opacity = 0.9,
}) => (
  <group>
    {points.map((p, i) =>
      Array.from({ length: 6 }, (_, j) => {
        const k = (t * 0.12 + j / 6 + random(`${seed}${i}`)) % 1;
        const s = size * (0.5 + k * 1.6);
        return (
          <mesh key={`${i}-${j}`} position={[p[0] + k * 8 + Math.sin(j + i) * 2, p[1] + s * 0.5 + k * rise, p[2]]} rotation={[j, i, 0]}>
            <IcoG args={[s, 1]} />
            <meshLambertMaterial color={j % 3 === 0 ? P.smokeDark : color} flatShading transparent opacity={opacity * (1 - k * 0.85)} depthWrite={false} />
          </mesh>
        );
      }),
    )}
  </group>
);

/** White steam rising off water: looping translucent puffs at the given points. */
export const Steam: React.FC<{ t: number; points: V3[]; size?: number; rise?: number; strength?: number; seed?: string }> = ({ t, points, size = 2, rise = 14, strength = 1, seed = "steam" }) => (
  <group>
    {points.map((p, i) =>
      Array.from({ length: 5 }, (_, j) => {
        const k = (t * 0.3 + j / 5 + random(`${seed}${i}`)) % 1;
        const s = size * (0.4 + k * 1.8);
        return (
          <mesh key={`${i}-${j}`} position={[p[0] + Math.sin(t * 0.8 + i + j) * 0.8, p[1] + k * rise, p[2]]} rotation={[j, i, 0]}>
            <IcoG args={[s, 1]} />
            <meshLambertMaterial color="#F2F4F8" flatShading transparent opacity={clamp01(strength) * 0.75 * (1 - k)} depthWrite={false} />
          </mesh>
        );
      }),
    )}
  </group>
);

// ================================================================ dry seabed, wasteland

/**
 * Cracked mud: hexagonal plates (instanced) with dark gaps, over a radius around `center`.
 * `color` tints the plates; `curl` lifts plate edges for a parched look.
 */
export const CrackedGround: React.FC<{ center?: V3; radius?: number; cell?: number; color?: string; seed?: string; y?: number }> = ({
  center = [0, 0, 0],
  radius = 80,
  cell = 2.4,
  color = "#B89868",
  seed = "crack",
  y = 0,
}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const cells = useMemo(() => {
    const out: { x: number; z: number; s: number; r: number; c: number; h: number }[] = [];
    const dx = cell * 1.732;
    for (let row = -Math.ceil(radius / (cell * 1.5)); row <= Math.ceil(radius / (cell * 1.5)); row++) {
      for (let col = -Math.ceil(radius / dx); col <= Math.ceil(radius / dx); col++) {
        const x = col * dx + (row % 2 ? dx / 2 : 0);
        const z = row * cell * 1.5;
        if (x * x + z * z > radius * radius) continue;
        const id = `${row}_${col}`;
        out.push({
          x: x + (random(`${seed}x${id}`) - 0.5) * cell * 0.25,
          z: z + (random(`${seed}z${id}`) - 0.5) * cell * 0.25,
          s: 0.78 + random(`${seed}s${id}`) * 0.12,
          r: random(`${seed}r${id}`) * 1.0,
          c: random(`${seed}c${id}`),
          h: random(`${seed}h${id}`) * 0.06,
        });
      }
    }
    return out;
  }, [radius, cell, seed]);
  React.useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const base = new THREE.Color(color);
    cells.forEach((c, i) => {
      o.position.set(center[0] + c.x, y + 0.1 + c.h, center[2] + c.z);
      o.rotation.set((c.c - 0.5) * 0.06, c.r, (c.r - 0.5) * 0.06);
      o.scale.set(cell * c.s, 1, cell * c.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, base.clone().multiplyScalar(0.85 + c.c * 0.3));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <mesh position={[center[0], y - 0.05, center[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[900, 900]} />
        <Flat color="#3E2E24" />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, cells.length]} key={cells.length} receiveShadow castShadow>
        <cylinderGeometry args={[1, 1, 0.22, 6]} />
        <meshLambertMaterial color="#ffffff" flatShading />
      </instancedMesh>
    </group>
  );
};

/** A dead tree: a bare trunk with a few crooked branches. */
export const DeadTree: React.FC<{ position: V3; scale?: number; seed?: string }> = ({ position, scale = 1, seed = "dead" }) => (
  <group position={position} scale={scale} rotation={[0, random(seed) * 6, (random(`${seed}l`) - 0.5) * 0.2]}>
    <mesh position={[0, 1.6, 0]} castShadow>
      <CylG args={[0.12, 0.24, 3.2, 6]} />
      <Flat color="#4A3628" />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[Math.cos(i * 1.9) * 0.45, 2.2 + i * 0.35, Math.sin(i * 1.9) * 0.45]} rotation={[Math.sin(i * 1.9) * 0.9, 0, -Math.cos(i * 1.9) * 0.9]} castShadow>
        <CylG args={[0.04, 0.08, 1.3 - i * 0.15, 5]} />
        <Flat color="#4A3628" />
      </mesh>
    ))}
  </group>
);

/** A small fishing boat (bow toward +Z, keel at y = 0 in its own frame, draft ≈ 0.9). */
export const BOAT_KEEL = 0;
export const Boat: React.FC<{ position: V3; yaw?: number; roll?: number; pitch?: number; color?: string; rust?: number }> = ({ position, yaw = 0, roll = 0, pitch = 0, color = "#C8372D", rust = 0 }) => (
  <group position={position} rotation={[pitch, yaw, roll]}>
    <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
      <BoxG args={[3.2, 1.6, 9]} />
      <Flat color={mix(color, P.rust, rust)} />
    </mesh>
    <mesh position={[0, 0.8, 5.2]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <BoxG args={[2.2, 1.6, 2.2]} />
      <Flat color={mix(color, P.rust, rust)} />
    </mesh>
    <mesh position={[0, 1.66, 0.4]}>
      <BoxG args={[3.3, 0.12, 10.6]} />
      <Flat color="#F2EEE6" />
    </mesh>
    <mesh position={[0, 2.7, -1.8]} castShadow>
      <BoxG args={[2.4, 2.0, 2.8]} />
      <Flat color={mix("#F2EEE6", "#C8B898", rust)} />
    </mesh>
    <mesh position={[0, 2.9, -0.38]}>
      <planeGeometry args={[2.0, 0.7]} />
      <Flat color="#22304F" />
    </mesh>
    <mesh position={[0, 4.6, -1.8]}>
      <CylG args={[0.06, 0.06, 2.0, 5]} />
      <Flat color={P.pole} />
    </mesh>
  </group>
);

// ================================================================ ice moon surface

/**
 * The surface of a frozen moon: white-blue ice plates with dark cracks, faceted ridges and a far
 * horizon. `thaw` 0..1 opens the cracks into blue water, grows meltwater pools and vents steam.
 */
export const IceMoonGround: React.FC<{ t: number; thaw?: number; seed?: string }> = ({ t, thaw = 0, seed = "ice" }) => {
  const k = clamp01(thaw);
  const pools = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        x: (random(`${seed}px${i}`) - 0.5) * 80,
        z: -8 - random(`${seed}pz${i}`) * 70,
        r: 3 + random(`${seed}pr${i}`) * 7,
        d: random(`${seed}pd${i}`) * 0.5,
      })),
    [seed],
  );
  const cracks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: (random(`${seed}cx${i}`) - 0.5) * 70,
        z: -random(`${seed}cz${i}`) * 80 + 4,
        a: random(`${seed}ca${i}`) * Math.PI,
        l: 14 + random(`${seed}cl${i}`) * 26,
      })),
    [seed],
  );
  return (
    <group>
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[900, 900]} />
        <Flat color={mix("#D6E4F0", "#BCD0E2", k * 0.5)} />
      </mesh>
      {cracks.map((c, i) => (
        <mesh key={i} position={[c.x, 0.02, c.z]} rotation={[-Math.PI / 2, 0, c.a]}>
          <planeGeometry args={[0.35 + k * 1.6, c.l]} />
          <meshBasicMaterial color={mix("#6A86A2", "#1E6FC0", k)} toneMapped={false} />
        </mesh>
      ))}
      {pools.map((p, i) => {
        const g = clamp01((k - p.d) / 0.5);
        if (g <= 0) return null;
        return (
          <mesh key={i} position={[p.x, 0.04, p.z]} rotation={[-Math.PI / 2, 0, i]}>
            <circleGeometry args={[p.r * ease(g), 9]} />
            <meshLambertMaterial color="#2C78C8" flatShading />
          </mesh>
        );
      })}
      {/* ridges and ice blocks */}
      {Array.from({ length: 26 }, (_, i) => {
        const a = random(`${seed}ra${i}`) * Math.PI * 2;
        const r = 30 + random(`${seed}rr${i}`) * 140;
        const s = 2 + random(`${seed}rs${i}`) * 9;
        return (
          <mesh key={i} position={[Math.sin(a) * r, s * 0.2, -Math.abs(Math.cos(a) * r) - 10]} scale={[1.4, 0.55, 1]} rotation={[0, a, 0]} castShadow receiveShadow>
            <IcoG args={[s, 0]} />
            <Flat color={i % 3 ? "#E8F0F8" : "#B8CCE0"} />
          </mesh>
        );
      })}
      {k > 0.05 ? <Steam t={t} points={pools.slice(0, 6).map((p) => [p.x, 0, p.z] as V3)} size={1.6} rise={10} strength={k} seed={`${seed}st`} /> : null}
    </group>
  );
};

/** A tiny green sprout (two leaves on a stem), base at `position`, `grow` 0..1. */
export const Sprout: React.FC<{ position: V3; grow: number; scale?: number }> = ({ position, grow, scale = 1 }) => {
  const g = ease(grow);
  if (g <= 0) return null;
  return (
    <group position={position} scale={scale * g}>
      <mesh position={[0, 0.2, 0]}>
        <CylG args={[0.025, 0.035, 0.4, 5]} />
        <Flat color="#4F9A4A" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.13, 0.4, 0]} rotation={[0, 0, -s * 0.8]} scale={[1, 0.35, 0.6]}>
          <IcoG args={[0.16, 1]} />
          <Flat color="#79C25C" />
        </mesh>
      ))}
    </group>
  );
};

// ================================================================ overlays

/** A white glare washing over the frame (0..1), brightest at `x`, `y` (fractions). */
export const Glare: React.FC<{ amount: number; x?: number; y?: number; color?: string }> = ({ amount, x = 0.5, y = 0.2, color = "255,250,235" }) =>
  amount > 0 ? (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background: `radial-gradient(ellipse 90% 70% at ${x * 100}% ${y * 100}%, rgba(${color},${0.95 * amount}) 0%, rgba(${color},${0.55 * amount}) 35%, rgba(${color},${0.18 * amount}) 75%)`,
      }}
    />
  ) : null;

/** A yellow-brown greenhouse haze over the whole frame (0..1). */
export const Haze: React.FC<{ amount: number; color?: string }> = ({ amount, color = "230,180,90" }) =>
  amount > 0 ? (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background: `linear-gradient(180deg, rgba(${color},${0.55 * amount}) 0%, rgba(${color},${0.35 * amount}) 55%, rgba(${color},${0.2 * amount}) 100%)`,
      }}
    />
  ) : null;
