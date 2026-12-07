/**
 * Props for "What If Every Volcano Erupted at Once?" (ep. 8).
 * The star is `BigVolcano`: a faceted, jittered cone with a concave profile (green slopes in summer, ash
 * grey or snow later), a glowing crater, an `AshColumn`, a lava fountain and lava rivers that follow
 * the jittered surface. Everything is driven by explicit props and seeded noise.
 */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Plane } from "../../slavoski/city";
import { BoxG, CircleG, ConeG, CylG, IcoG } from "../../slavoski/detail";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, ease, fbm3, type V3 } from "../../slavoski/noise";
import { mix, P } from "../../slavoski/palette";
import { CANVAS_FONT, CanvasPanel } from "../../slavoski/screens";
import { PalmTree } from "../gta-24h/props";

const tmp = new THREE.Object3D();
const q = (x: number, step = 0.05) => Math.round(x / step) * step;

// ================================================================ volcano

/** Colours of a volcano's slopes. */
const ROCK = "#6A5850";
const ROCK_DARK = "#3E3236";
const SLOPE_GREEN = "#4F8A4A";
const ASH_GREY = "#7C7672";
const SNOW_WHITE = "#EEF2F8";

/** Radial factor and height for a point on the volcano at angle `a`, height fraction `k` (0 base → 1 rim). */
const surface = (seed: string, r: number, h: number, crater: number, a: number, k: number) => {
  const n = fbm3(seed, Math.cos(a) * 1.6, k * 2.4, Math.sin(a) * 1.6, 3) - 0.5;
  const profile = crater + (1 - crater) * Math.pow(1 - k, 1.45);
  const jag = k > 0.98 ? 0.4 : 1;
  const rad = r * profile * (1 + n * 0.34 * jag);
  const y = k * h + (k > 0.02 && k < 0.98 ? n * h * 0.05 : 0);
  return { rad, y };
};

export const BigVolcano: React.FC<{
  position: V3;
  r?: number;
  h?: number;
  seed?: string;
  /** Crater radius as a share of the base radius. */
  crater?: number;
  /** 0..1 vegetation on the lower slopes (summer). */
  green?: number;
  /** 0..1 grey ash coating. */
  ash?: number;
  /** 0..1 snow cover. */
  snow?: number;
  /** 0..1 ash column growth. */
  erupt?: number;
  /** 0..1 lava fountain strength. */
  fountain?: number;
  /** 0..1 lava rivers running down from the rim. */
  lava?: number;
  /** Ash column height and base radius (defaults scale with the volcano). */
  plumeH?: number;
  plumeR?: number;
  /** 0..1 orange under-glow on the column (night). */
  glow?: number;
  /** 0..1 white steam wisps (dormant). */
  steam?: number;
  /** Wind shear on the column. */
  drift?: number;
  rivers?: number;
  t: number;
  fog?: boolean;
}> = ({
  position,
  r = 60,
  h = 40,
  seed = "volc",
  crater = 0.14,
  green = 0,
  ash = 0,
  snow = 0,
  erupt = 0,
  fountain = 0,
  lava = 0,
  plumeH,
  plumeR,
  glow = 0,
  steam = 0,
  drift = 0.25,
  rivers = 4,
  t,
}) => {
  const qg = q(green), qa = q(ash), qs = q(snow);
  const geom = useMemo(() => {
    const radial = 16, rings = 8;
    const g = new THREE.CylinderGeometry(1, 1, 1, radial, rings, true).toNonIndexed();
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const k = y + 0.5;
      const s = surface(seed, r, h, crater, a, k);
      pos.setXYZ(i, Math.cos(a) * s.rad, s.y, Math.sin(a) * s.rad);
    }
    // per-face colours by height band
    const cols = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let f = 0; f < pos.count / 3; f++) {
      const ky = (pos.getY(f * 3) + pos.getY(f * 3 + 1) + pos.getY(f * 3 + 2)) / 3 / h;
      const j = 1 + (random(`${seed}j${f}`) - 0.5) * 0.16;
      let col = ky > 0.72 ? ROCK_DARK : ky > 0.38 ? ROCK : mix(ROCK, SLOPE_GREEN, qg * (ky < 0.2 ? 1 : 0.7));
      if (qg > 0 && ky < 0.5 && random(`${seed}gg${f}`) < qg * 0.4) col = mix(SLOPE_GREEN, P.leafDark, 0.5);
      col = mix(col, ASH_GREY, qa * (0.7 + random(`${seed}a${f}`) * 0.3));
      const snowLine = 1 - qs * 1.15;
      if (qs > 0 && ky > snowLine && random(`${seed}s${f}`) < 0.85 + qs * 0.1) col = SNOW_WHITE;
      c.set(col).multiplyScalar(j);
      for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (f * 3 + k) * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [seed, r, h, crater, qg, qa, qs]);

  const rc = r * crater;
  const ph = plumeH ?? h * 3.2;
  const pr = plumeR ?? rc * 1.6;
  const riverGeoms = useMemo(() => {
    if (rivers <= 0) return [];
    return Array.from({ length: rivers }, (_, i) => {
      const a0 = random(`${seed}ra${i}`) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 24; s++) {
        const k = 1 - s / 24;
        const a = a0 + Math.sin(s * 0.55 + i * 2) * 0.09;
        // lift the river onto the highest of the surface samples around it, plus its own thickness
        const samples = [-0.06, 0, 0.06].map((da) => surface(seed, r, h, crater, a + da, k));
        const rad = Math.max(...samples.map((x) => x.rad)) + r * 0.012;
        const y = Math.max(...samples.map((x) => x.y)) + h * 0.01;
        pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(curve, 48, r * 0.013 * (0.8 + random(`${seed}rw${i}`) * 0.5), 5, false);
    });
  }, [seed, r, h, crater, rivers]);
  riverGeoms.forEach((g, i) => {
    const k = clamp01(lava * 1.15 - i * 0.05);
    g.setDrawRange(0, Math.floor(k * 48) * 5 * 6);
  });
  const hot = Math.max(erupt, fountain, lava);

  return (
    <group position={position}>
      <mesh geometry={geom} castShadow receiveShadow>
        <Flat color="#ffffff" vertexColors side={THREE.DoubleSide} />
      </mesh>
      {/* crater floor */}
      <mesh position={[0, h * 0.96, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <CircleG args={[rc * 1.02, 12]} />
        {hot > 0 ? <Glow color={mix("#8A2A10", P.lava, clamp01(hot * 1.5))} /> : <Flat color={ROCK_DARK} />}
      </mesh>
      {hot > 0 ? <Halo position={[0, h * 1.02, 0]} size={rc * 7 * (0.5 + hot)} color={P.meteor} opacity={0.5 * clamp01(hot * 2)} /> : null}
      {lava > 0
        ? riverGeoms.map((g, i) => (
            <group key={i}>
              <mesh geometry={g}>
                <Glow color={i % 2 ? P.lava : P.meteor} />
              </mesh>
            </group>
          ))
        : null}
      {fountain > 0 ? <LavaFountain position={[0, h, 0]} size={rc} strength={fountain} t={t} seed={`${seed}f`} /> : null}
      {erupt > 0 ? <AshColumn position={[0, h * 0.97, 0]} height={ph} radius={pr} rise={erupt} t={t} seed={`${seed}c`} glow={glow} drift={drift} /> : null}
      {steam > 0 && erupt <= 0 ? <Steam position={[0, h, 0]} size={rc} t={t} amount={steam} seed={`${seed}st`} /> : null}
    </group>
  );
};

const ASH_COLS = ["#4C3F3E", "#5A4C4A", "#6E625E", "#625652", "#7A6E68"];

/**
 * A rising eruption column: a stem of boiling faceted puffs that widens with height, topped by a
 * mushrooming head. `rise` 0..1 grows it from the crater; `glow` tints the base orange (night).
 */
export const AshColumn: React.FC<{ position: V3; height: number; radius: number; rise: number; t: number; seed?: string; glow?: number; drift?: number; count?: number; color?: string }> = ({
  position,
  height,
  radius,
  rise,
  t,
  seed = "col",
  glow = 0,
  drift = 0.25,
  count = 26,
  color,
}) => {
  const R = clamp01(rise);
  if (R <= 0) return null;
  const top = height * ease(R);
  const head = 5 + Math.round(R * 4);
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, i) => {
        const f = (i + 0.5) / count;
        const y = f * top;
        const rad = radius * (0.65 + 1.5 * f);
        const ax = (random(`${seed}x${i}`) - 0.5) * rad * 0.7 + Math.sin(t * 0.8 + i * 1.7) * rad * 0.06 + f * f * top * drift;
        const az = (random(`${seed}z${i}`) - 0.5) * rad * 0.7 + Math.cos(t * 0.7 + i * 1.3) * rad * 0.06;
        const s = rad * (0.55 + random(`${seed}s${i}`) * 0.35) * (1 + Math.sin(t * 1.3 + i) * 0.05);
        const base = color ?? ASH_COLS[i % ASH_COLS.length];
        const col = glow > 0 && f < 0.3 ? mix(base, "#C2562A", glow * (1 - f / 0.3) * 0.85) : base;
        return (
          <mesh key={i} position={[ax, y, az]} rotation={[i, i * 2.1, 0]} castShadow>
            <IcoG args={[s, 1]} />
            <Flat color={col} />
          </mesh>
        );
      })}
      {Array.from({ length: head }, (_, i) => {
        const a = (i / head) * Math.PI * 2 + random(`${seed}ha${i}`);
        const hr = radius * (1.6 + 1.6 * R);
        const d = hr * (0.55 + random(`${seed}hd${i}`) * 0.3);
        const s = hr * (0.5 + random(`${seed}hs${i}`) * 0.25) * (1 + Math.sin(t * 1.1 + i * 2) * 0.04);
        return (
          <mesh key={`h${i}`} position={[Math.cos(a) * d + top * drift, top + (random(`${seed}hy${i}`) - 0.3) * hr * 0.35, Math.sin(a) * d]} rotation={[i, i, 0]} castShadow>
            <IcoG args={[s, 1]} />
            <Flat color={color ?? ASH_COLS[(i + 2) % ASH_COLS.length]} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Lava bombs arcing out of the crater on looping ballistic paths. */
export const LavaFountain: React.FC<{ position: V3; size: number; strength: number; t: number; seed?: string; count?: number }> = ({ position, size, strength, t, seed = "lf", count = 16 }) => (
  <group position={position}>
    {Array.from({ length: count }, (_, i) => {
      const life = 1.4 + random(`${seed}l${i}`) * 0.6;
      const k = ((t + random(`${seed}o${i}`) * life) % life) / life;
      const a = random(`${seed}a${i}`) * Math.PI * 2;
      const sp = size * (1.2 + random(`${seed}s${i}`) * 2.2) * strength;
      const up = size * (6 + random(`${seed}u${i}`) * 6) * strength;
      const y = up * (4 * k * (1 - k)) - size * 0.4 * k;
      return (
        <mesh key={i} position={[Math.cos(a) * k * sp, y, Math.sin(a) * k * sp]} rotation={[k * 6, i, 0]}>
          <IcoG args={[size * 0.16 * (1 - k * 0.4), 0]} />
          <Glow color={i % 3 ? P.lava : P.fireCore} />
        </mesh>
      );
    })}
  </group>
);

/** Thin white steam wisps rising from a dormant crater (small, faint puffs that drift off downwind). */
export const Steam: React.FC<{ position: V3; size: number; t: number; amount?: number; seed?: string }> = ({ position, size, t, amount = 1, seed = "steam" }) => (
  <group position={position}>
    {Array.from({ length: 9 }, (_, i) => {
      const k = (t * 0.22 + i / 9 + random(`${seed}o${i}`) * 0.05) % 1;
      const s = size * (0.14 + k * 0.32);
      return (
        <mesh key={i} position={[Math.sin(i * 2.3) * size * 0.25 + k * size * 1.6, k * size * 4, Math.cos(i * 1.7) * size * 0.25]} rotation={[i, i * 1.3, 0]}>
          <IcoG args={[s, 0]} />
          <meshLambertMaterial color="#F2F4F8" flatShading transparent opacity={(1 - k) * 0.3 * amount} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

// ================================================================ backyard (the hook, and the bookends)

/** A kettle barbecue: bowl top at y ≈ 2.0, lid propped open behind. `fire` lights coals and flames. */
export const GRILL = { top: 2.0, r: 1.05 };
export const Grill: React.FC<{ position: V3; yaw?: number; fire?: number; snow?: number; t: number; sausages?: boolean }> = ({ position, yaw = 0, fire = 0, snow = 0, t, sausages = true }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.55]} rotation={[Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18]} castShadow>
          <CylG args={[0.05, 0.05, 1.6, 5]} />
          <Flat color="#2B2F3E" />
        </mesh>
      );
    })}
    <mesh position={[0, GRILL.top - 0.02, 0]} rotation={[Math.PI, 0, 0]} castShadow receiveShadow>
      <sphereGeometry args={[GRILL.r, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshLambertMaterial color="#1E2230" flatShading side={THREE.DoubleSide} />
    </mesh>
    {/* lid, hinged open at the back */}
    <group position={[0, GRILL.top + 0.02, -GRILL.r]} rotation={[-1.9, 0, 0]}>
      <mesh position={[0, 0, GRILL.r]} castShadow>
        <sphereGeometry args={[GRILL.r, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshLambertMaterial color="#C8372D" flatShading side={THREE.DoubleSide} />
      </mesh>
    </group>
    {/* grate */}
    {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
      <mesh key={x} position={[x, GRILL.top - 0.05, 0]}>
        <BoxG args={[0.04, 0.04, 2.0 * Math.sqrt(Math.max(0.05, 1 - (x / GRILL.r) ** 2)) * GRILL.r]} />
        <Flat color="#8E96A6" />
      </mesh>
    ))}
    {sausages && snow < 0.5
      ? [-0.35, 0, 0.35].map((x, i) => (
          <mesh key={x} position={[x, GRILL.top + 0.05, 0.1 - i * 0.12]} rotation={[0, 0.2 * i, Math.PI / 2]} castShadow>
            <CylG args={[0.09, 0.09, 0.7, 6]} />
            <Flat color="#9A4A2E" />
          </mesh>
        ))
      : null}
    {fire > 0 ? (
      <group position={[0, GRILL.top - 0.1, 0]}>
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2;
          const fl = 0.5 + 0.5 * Math.sin(t * 9 + i * 2.1);
          const s = (0.22 + 0.16 * fl) * fire;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.4, 0.15 + s * 1.2, Math.sin(a) * 0.4]} scale={[1, 1.8, 1]}>
              <IcoG args={[s, 0]} />
              <Glow color={i % 2 ? P.fire : P.meteor} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.35 * fire + 0.2, 0]} scale={[1, 2, 1]}>
          <IcoG args={[0.28 * fire, 0]} />
          <Glow color={P.fireCore} />
        </mesh>
        <Halo position={[0, 0.8, 0]} size={5 * fire} color={P.fire} opacity={0.55} />
        <pointLight position={[0, 1.2, 0.6]} color="#FFA24A" intensity={22 * fire} distance={9} decay={2} />
      </group>
    ) : null}
    {snow > 0 && fire <= 0 ? (
      <mesh position={[0, GRILL.top + 0.02, 0]} scale={[1, 0.35 * snow, 1]}>
        <sphereGeometry args={[GRILL.r * 0.98, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Flat color={SNOW_WHITE} />
      </mesh>
    ) : null}
  </group>
);

/** Garden table: top surface at y = TABLE.top. */
export const TABLE = { top: 1.75, w: 3.0, d: 1.9 };
export const GardenTable: React.FC<{ position: V3; snow?: number }> = ({ position, snow = 0 }) => (
  <group position={position}>
    <mesh position={[0, TABLE.top - 0.07, 0]} castShadow receiveShadow>
      <BoxG args={[TABLE.w, 0.14, TABLE.d]} />
      <Flat color="#E8E2D2" />
    </mesh>
    {[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[sx * (TABLE.w / 2 - 0.2), (TABLE.top - 0.14) / 2, sz * (TABLE.d / 2 - 0.2)]} castShadow>
          <BoxG args={[0.12, TABLE.top - 0.14, 0.12]} />
          <Flat color="#C9C2B4" />
        </mesh>
      )),
    )}
    {snow > 0 ? (
      <mesh position={[0, TABLE.top + 0.18 * snow, 0]}>
        <BoxG args={[TABLE.w + 0.05, 0.36 * snow, TABLE.d + 0.05]} />
        <Flat color={SNOW_WHITE} />
      </mesh>
    ) : null}
  </group>
);

/** A tall glass of lemonade standing on y = 0 (0.36 wide, 0.62 tall), with ripples (0..1) on its surface. */
export const GLASS = { r: 0.18, h: 0.62, level: 0.48 };
export const Lemonade: React.FC<{ position: V3; ripple?: number; t: number; jitter?: number }> = ({ position, ripple = 0, t, jitter = 0 }) => {
  const jx = Math.sin(t * 61) * 0.006 * jitter;
  return (
    <group position={[position[0] + jx, position[1], position[2]]}>
      <mesh position={[0, GLASS.level / 2, 0]}>
        <CylG args={[GLASS.r * 0.96, GLASS.r * 0.9, GLASS.level, 14]} />
        <meshLambertMaterial color="#F4DC6A" flatShading transparent opacity={0.88} />
      </mesh>
      <mesh position={[0, GLASS.h / 2, 0]}>
        <CylG args={[GLASS.r, GLASS.r * 0.92, GLASS.h, 14, 1, true]} />
        <meshLambertMaterial color="#DDEEFF" flatShading transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, GLASS.level + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <CircleG args={[GLASS.r * 0.95, 14]} />
        <Flat color="#F8E68A" />
      </mesh>
      {/* ripple rings spreading from the centre */}
      {ripple > 0
        ? [0, 1, 2].map((i) => {
            const k = (t * 2.2 + i / 3) % 1;
            return (
              <mesh key={i} position={[0, GLASS.level + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[GLASS.r * 0.9 * k, GLASS.r * 0.9 * k + 0.012, 24]} />
                <meshBasicMaterial color="#FFFFFF" transparent opacity={ripple * (1 - k) * 0.9} toneMapped={false} />
              </mesh>
            );
          })
        : null}
      {/* ice cubes bobbing */}
      {[0, 1].map((i) => (
        <mesh key={i} position={[(i ? -1 : 1) * 0.06, GLASS.level - 0.02 + Math.sin(t * 14 + i * 2) * 0.012 * (0.3 + ripple), (i ? 0.04 : -0.05)]} rotation={[0.3 + i, i * 0.8 + t * ripple * 0.6, 0.2]}>
          <BoxG args={[0.09, 0.09, 0.09]} />
          <meshLambertMaterial color="#F2FAFF" flatShading transparent opacity={0.85} />
        </mesh>
      ))}
      {/* lemon slice on the rim and a straw */}
      <mesh position={[GLASS.r * 0.95, GLASS.h - 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
        <CylG args={[0.11, 0.11, 0.025, 10]} />
        <Flat color="#F2D23A" />
      </mesh>
      <mesh position={[-0.05, GLASS.h * 0.75, 0.02]} rotation={[0, 0, 0.22]}>
        <CylG args={[0.014, 0.014, GLASS.h * 0.9, 5]} />
        <Flat color="#E8344A" />
      </mesh>
    </group>
  );
};

/** A garden thermometer on a post (board 1.1 × 3.0, centre at y ≈ 3.2). `c` in °C, scale −20…40. */
export const THERMO = { y: 3.2, w: 1.1, h: 3.0, min: -20, max: 40 };
const thermoFrac = (c: number) => clamp01((c - THERMO.min) / (THERMO.max - THERMO.min));
export const Thermometer: React.FC<{ position: V3; yaw?: number; c: number; snow?: number }> = ({ position, yaw = 0, c, snow = 0 }) => {
  const tubeH = THERMO.h * 0.72;
  const tubeY0 = THERMO.y - tubeH / 2;
  const fill = thermoFrac(c) * tubeH;
  const draw = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    ctx.fillStyle = "#F6EBC4";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#2B2F3E";
    ctx.lineWidth = W * 0.02;
    ctx.strokeRect(W * 0.03, H * 0.012, W * 0.94, H * 0.976);
    ctx.fillStyle = "#2B2F3E";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let v = THERMO.min; v <= THERMO.max; v += 10) {
      const yy = H * (0.5 + 0.36) - (thermoFrac(v) * H * 0.72);
      ctx.fillRect(W * 0.6, yy - H * 0.003, W * 0.16, H * 0.006);
      ctx.font = CANVAS_FONT(H * 0.045);
      ctx.fillText(`${v}°`, W * 0.4, yy);
    }
    ctx.textAlign = "center";
    ctx.font = CANVAS_FONT(H * 0.05);
    ctx.fillText("°C", W * 0.5, H * 0.06);
  };
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, (THERMO.y - THERMO.h / 2) / 2, -0.12]} castShadow>
        <BoxG args={[0.22, THERMO.y - THERMO.h / 2 + 0.2, 0.22]} />
        <Flat color="#7A5A3E" />
      </mesh>
      <mesh position={[0, THERMO.y, -0.08]} castShadow>
        <BoxG args={[THERMO.w + 0.12, THERMO.h + 0.12, 0.1]} />
        <Flat color="#5A3E2E" />
      </mesh>
      <CanvasPanel position={[0, THERMO.y, -0.025]} w={THERMO.w} h={THERMO.h} px={256} draw={draw} />
      {/* glass tube, red column and bulb */}
      <mesh position={[THERMO.w * 0.18, THERMO.y, 0.03]}>
        <BoxG args={[0.1, tubeH, 0.06]} />
        <meshLambertMaterial color="#E8F0FA" flatShading transparent opacity={0.6} />
      </mesh>
      <mesh position={[THERMO.w * 0.18, tubeY0 + fill / 2, 0.05]}>
        <boxGeometry args={[0.06, Math.max(0.02, fill), 0.05]} />
        <Glow color="#E8344A" />
      </mesh>
      <mesh position={[THERMO.w * 0.18, tubeY0 - 0.08, 0.05]}>
        <IcoG args={[0.11, 1]} />
        <Glow color="#E8344A" />
      </mesh>
      {snow > 0 ? (
        <mesh position={[0, THERMO.y + THERMO.h / 2 + 0.1 + 0.08 * snow, -0.06]}>
          <BoxG args={[THERMO.w + 0.2, 0.18 * snow, 0.24]} />
          <Flat color={SNOW_WHITE} />
        </mesh>
      ) : null}
    </group>
  );
};

/** A wooden fence along X at z (posts every 2.4, height 2.4). */
export const Fence: React.FC<{ x0: number; x1: number; z: number; snow?: number; color?: string }> = ({ x0, x1, z, snow = 0, color = "#A87A52" }) => {
  const n = Math.round((x1 - x0) / 2.4);
  return (
    <group>
      {Array.from({ length: n + 1 }, (_, i) => (
        <mesh key={i} position={[x0 + i * 2.4, 1.2, z]} castShadow>
          <BoxG args={[0.24, 2.4, 0.24]} />
          <Flat color={mix(color, "#5A3E2E", 0.2)} />
        </mesh>
      ))}
      {[0.7, 1.8].map((y) => (
        <mesh key={y} position={[(x0 + x1) / 2, y, z + 0.14]} castShadow receiveShadow>
          <BoxG args={[x1 - x0, 0.32, 0.08]} />
          <Flat color={color} />
        </mesh>
      ))}
      {snow > 0 ? (
        <mesh position={[(x0 + x1) / 2, 2.4 + 0.12 * snow, z + 0.07]}>
          <BoxG args={[x1 - x0, 0.24 * snow, 0.4]} />
          <Flat color={SNOW_WHITE} />
        </mesh>
      ) : null}
    </group>
  );
};

/** A simple house (walls 6 × 7 × 7, pitched roof) whose roof turns white with `snow`. */
export const SnowHouse: React.FC<{ position: V3; yaw?: number; color?: string; roof?: string; snow?: number; lit?: boolean; scale?: number }> = ({
  position,
  yaw = 0,
  color = "#E8DCC4",
  roof = "#C8372D",
  snow = 0,
  lit = false,
  scale = 1,
}) => (
  <group position={position} rotation={[0, yaw, 0]} scale={scale}>
    <mesh position={[0, 3, 0]} castShadow receiveShadow>
      <BoxG args={[7, 6, 7]} />
      <Flat color={color} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 1.85, 7.25, 0]} rotation={[0, 0, s * -0.68]} castShadow>
        <BoxG args={[5.2, 0.4, 7.6]} />
        <Flat color={mix(roof, SNOW_WHITE, snow)} />
      </mesh>
    ))}
    <mesh position={[0, 1.7, 3.51]}>
      <planeGeometry args={[1.6, 3.4]} />
      <Flat color="#5A3E2E" />
    </mesh>
    {[-2.3, 2.3].map((x) => (
      <mesh key={x} position={[x, 3.8, 3.51]}>
        <planeGeometry args={[1.5, 1.4]} />
        {lit ? <Glow color={P.windowLit} /> : <Flat color={P.windowUnlit} />}
      </mesh>
    ))}
  </group>
);

/** Round deciduous tree (a few faceted leaf clumps) that can be green, autumn-brown or bare and snowy. */
export const GardenTree: React.FC<{ position: V3; scale?: number; seed?: string; season?: number; snow?: number }> = ({ position, scale = 1, seed = "gt", season = 0, snow = 0 }) => {
  const leaf = season < 0.5 ? mix(P.leaf, "#9A7A3A", season * 2) : mix("#9A7A3A", "#6E5A44", (season - 0.5) * 2);
  const leaves = season < 0.9;
  return (
    <group position={position} scale={scale} rotation={[0, random(`${seed}y`) * 6, 0]}>
      <mesh position={[0, 2.2, 0]} castShadow>
        <CylG args={[0.25, 0.4, 4.4, 6]} />
        <Flat color={P.bark} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={`b${i}`} position={[Math.cos(i * 1.6) * 0.7, 4.6 + (i % 2) * 0.5, Math.sin(i * 1.6) * 0.7]} rotation={[Math.sin(i * 1.6) * 0.7, 0, -Math.cos(i * 1.6) * 0.7]} castShadow>
          <CylG args={[0.08, 0.14, 1.8, 5]} />
          <Flat color={P.bark} />
        </mesh>
      ))}
      {leaves
        ? [0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[(random(`${seed}x${i}`) - 0.5) * 2.2, 5.4 + i * 0.5, (random(`${seed}z${i}`) - 0.5) * 2.2]} castShadow>
              <IcoG args={[1.7 - i * 0.2, 0]} />
              <Flat color={i === 1 ? mix(leaf, P.leafDark, 0.4) : leaf} />
            </mesh>
          ))
        : null}
      {snow > 0
        ? [0, 1, 2, 3].map((i) => (
            <mesh key={`s${i}`} position={[Math.cos(i * 1.6) * 1.3, 5.6 + (i % 2) * 0.6, Math.sin(i * 1.6) * 1.3]} scale={[1, 0.4, 1]}>
              <IcoG args={[0.45 * snow, 0]} />
              <Flat color={SNOW_WHITE} />
            </mesh>
          ))
        : null}
    </group>
  );
};

/**
 * Slavoski's backyard on a hillside above town, the volcano on the horizon (behind −Z).
 * Lawn, garden table (with lemonade) at TABLE_AT, barbecue at GRILL_AT, thermometer at THERMO_AT,
 * fence along z = −16, the house to the left, the town and hills below. `snow` 0..1 buries it all.
 */
export const TABLE_AT: V3 = [-3.6, 0, 1.2];
export const GRILL_AT: V3 = [3.2, 0, -1.6];
export const THERMO_AT: V3 = [6.6, 0, -4.2];
export const YARD_VOLCANO: V3 = [60, -14, -360];
export const Backyard: React.FC<{
  t: number;
  snow?: number;
  /** Faded summer: 0 lush green, 1 grey-brown (ash, frost). */
  fade?: number;
  temp?: number;
  grillFire?: number;
  lemonade?: boolean;
  ripple?: number;
  volcano?: Partial<React.ComponentProps<typeof BigVolcano>>;
  /** Ash dusting on everything (grey). */
  ash?: number;
}> = ({ t, snow = 0, fade = 0, temp = 31, grillFire = 0, lemonade = true, ripple = 0, volcano = {}, ash = 0 }) => {
  const lawn = mix(mix("#5E9A4A", "#7A7A5A", fade), SNOW_WHITE, snow);
  const town = mix(mix("#4F7A4A", "#6A6A58", fade), "#E4EAF2", snow);
  return (
    <group>
      <mesh position={[0, -0.05, 22]} receiveShadow>
        <BoxG args={[260, 0.1, 76]} />
        <Flat color={lawn} />
      </mesh>
      {/* the hill falls away beyond the fence (a slope down to the town 14 below) */}
      <mesh position={[0, -7, -28]} rotation={[Math.atan2(14, 24), 0, 0]} receiveShadow>
        <BoxG args={[260, 0.2, Math.hypot(14, 24) + 0.6]} />
        <Flat color={mix(lawn, town, 0.4)} />
      </mesh>
      <mesh position={[0, -14.05, -360]} receiveShadow>
        <BoxG args={[1600, 0.1, 680]} />
        <Flat color={town} />
      </mesh>
      {snow > 0.3 ? <SnowDrifts seed="yard" snow={snow} /> : null}
      <Fence x0={-30} x1={30} z={-16} snow={snow} />
      <SnowHouse position={[-17, 0, -4]} yaw={Math.PI / 2} scale={1.35} color="#E8D6B8" roof="#B8473A" snow={snow} lit={snow > 0.5} />
      <GardenTable position={TABLE_AT} snow={snow} />
      {lemonade && snow <= 0 ? <Lemonade position={[TABLE_AT[0] + 0.5, TABLE.top, TABLE_AT[2] + 0.3]} ripple={ripple} t={t} jitter={ripple} /> : null}
      <Grill position={GRILL_AT} fire={grillFire} snow={snow} t={t} />
      <Thermometer position={THERMO_AT} c={temp} snow={snow} yaw={-0.35} />
      <GardenTree position={[-11, 0, -11]} seed="gt1" scale={1.2} season={Math.max(fade, snow)} snow={snow} />
      <GardenTree position={[13, 0, -10]} seed="gt2" scale={1.05} season={Math.max(fade, snow)} snow={snow} />
      {/* town below and beyond */}
      {Array.from({ length: 22 }, (_, i) => {
        const x = -150 + (i % 11) * 30 + random(`twx${i}`) * 12;
        const z = -60 - Math.floor(i / 11) * 45 - random(`twz${i}`) * 20;
        return (
          <SnowHouse
            key={i}
            position={[x, -14, z]}
            yaw={random(`twy${i}`) * 0.8 - 0.4}
            scale={1.4}
            color={["#E8D6B8", "#C9D2DE", "#E8C0A0", "#D8E2C8"][i % 4]}
            roof={["#B8473A", "#566270", "#8A4A2C", "#2E5A6A"][i % 4]}
            snow={snow}
            lit={snow > 0.5}
          />
        );
      })}
      {Array.from({ length: 16 }, (_, i) => (
        <GardenTree key={`tt${i}`} position={[-160 + i * 21 + random(`ttx${i}`) * 8, -14, -40 - random(`ttz${i}`) * 80]} seed={`tt${i}`} scale={1.6} season={Math.max(fade, snow)} snow={snow} />
      ))}
      <BigVolcano position={YARD_VOLCANO} r={190} h={130} seed="yardv" green={(1 - fade) * (1 - snow)} snow={snow} ash={Math.max(ash, fade * 0.6)} t={t} plumeH={520} plumeR={60} {...volcano} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[YARD_VOLCANO[0] + s * 260, -24, YARD_VOLCANO[2] + 60]} scale={[1, 0.35, 1]}>
          <IcoG args={[150, 1]} />
          <Flat color={mix(mix("#4F7A5A", "#6A6A58", fade), "#E4EAF2", snow)} />
        </mesh>
      ))}
    </group>
  );
};

/** Low white drifts over a ground area (snowed-in sets). */
export const SnowDrifts: React.FC<{ seed?: string; snow?: number; area?: [number, number, number, number] }> = ({ seed = "drift", snow = 1, area = [-40, 40, -60, 20] }) => (
  <group>
    {Array.from({ length: 16 }, (_, i) => (
      <mesh key={i} position={[area[0] + random(`${seed}x${i}`) * (area[1] - area[0]), -0.3, area[2] + random(`${seed}z${i}`) * (area[3] - area[2])]} scale={[1, 0.22 * snow, 1]} receiveShadow>
        <IcoG args={[2 + random(`${seed}s${i}`) * 3, 1]} />
        <Flat color={SNOW_WHITE} />
      </mesh>
    ))}
  </group>
);

// ================================================================ ranges, islands, globe

/** A chain of volcanoes receding into the distance (zig-zag in depth, so a 9:16 frame holds them all), each with its own timing. */
export type RangeSpec = { x: number; z: number; r: number; h: number; seed: string };
export const RANGE: RangeSpec[] = [
  { x: -60, z: -170, r: 75, h: 55, seed: "rg0" },
  { x: 85, z: -290, r: 95, h: 72, seed: "rg1" },
  { x: -110, z: -420, r: 120, h: 92, seed: "rg2" },
  { x: 55, z: -560, r: 130, h: 104, seed: "rg3" },
  { x: -50, z: -720, r: 150, h: 118, seed: "rg4" },
  { x: 140, z: -880, r: 160, h: 125, seed: "rg5" },
  { x: -170, z: -1000, r: 170, h: 130, seed: "rg6" },
];
export const VolcanoRange: React.FC<{
  t: number;
  /** Time (s, in `t`) when they start erupting; each is offset by `stagger`. Infinity = dormant. */
  at?: number;
  stagger?: number;
  green?: number;
  ash?: number;
  snow?: number;
  lava?: number;
  glow?: number;
  steam?: number;
  rise?: number;
}> = ({ t, at = Infinity, stagger = 0.06, green = 0.6, ash = 0, snow = 0, lava = 0, glow = 0, steam = 0, rise = 1.2 }) => (
  <group>
    {RANGE.map((v, i) => {
      const k = clamp01((t - at - i * stagger) / rise);
      return (
        <BigVolcano
          key={v.seed}
          position={[v.x, 0, v.z]}
          r={v.r}
          h={v.h}
          seed={v.seed}
          green={green}
          ash={ash}
          snow={snow}
          erupt={k}
          fountain={k > 0 ? 0.6 + lava * 0.4 : 0}
          lava={lava * k}
          glow={glow}
          steam={steam}
          t={t + i}
          plumeH={v.h * 4.2}
          plumeR={v.r * 0.22}
          drift={0.18}
        />
      );
    })}
  </group>
);

/** Seeded points on a unit sphere, half of them along a tilted "ring" band (plate boundaries). */
export const volcanoSites = (n: number, seed = "sites"): THREE.Vector3[] =>
  Array.from({ length: n }, (_, i) => {
    if (i % 2 === 0) {
      const a = random(`${seed}a${i}`) * Math.PI * 2;
      const lat = (random(`${seed}l${i}`) - 0.5) * 0.35;
      const v = new THREE.Vector3(Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat));
      return v.applyAxisAngle(new THREE.Vector3(1, 0, 0.4).normalize(), 1.05).normalize();
    }
    const u = random(`${seed}u${i}`) * 2 - 1;
    const th = random(`${seed}t${i}`) * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    return new THREE.Vector3(s * Math.cos(th), u * 0.85, s * Math.sin(th)).normalize();
  });

/**
 * Volcano markers on a globe of radius `r`: pins pop in with `k` (0..1); `erupt` turns each into a glowing
 * vent with a dark plume sticking out of the atmosphere.
 */
export const GlobeVolcanoes: React.FC<{ r: number; k: number; erupt?: number; count?: number; seed?: string; plume?: number }> = ({ r, k, erupt = 0, count = 140, seed = "sites", plume = 0 }) => {
  const sites = useMemo(() => volcanoSites(count, seed), [count, seed]);
  const up = new THREE.Vector3(0, 1, 0);
  return (
    <group>
      {sites.map((n, i) => {
        const pop = clamp01((k * count - i) / 3);
        if (pop <= 0) return null;
        const quat = new THREE.Quaternion().setFromUnitVectors(up, n);
        const s = ease(pop);
        const ph = plume * r * (0.05 + random(`${seed}ph${i}`) * 0.05);
        return (
          <group key={i} position={n.clone().multiplyScalar(r).toArray() as V3} quaternion={quat}>
            {erupt > 0 ? (
              <>
                {/* a low dark mound with a glowing vent (no spikes) */}
                <mesh position={[0, r * 0.006, 0]} scale={[s, s * 0.45, s]}>
                  <ConeG args={[r * 0.026, r * 0.03, 6]} />
                  <Flat color="#3E3236" />
                </mesh>
                <mesh position={[0, r * 0.016, 0]}>
                  <IcoG args={[r * 0.011 * (1 + erupt * 0.6), 0]} />
                  <Glow color={P.lava} />
                </mesh>
              </>
            ) : (
              <mesh position={[0, r * 0.025 * s, 0]} scale={s}>
                <ConeG args={[r * 0.022, r * 0.05, 5]} />
                <Flat color="#E8344A" />
              </mesh>
            )}
            {/* the plume: two or three ash puffs stacked along the normal, widening with height */}
            {ph > 0
              ? [0, 1, 2].map((j) => (
                  <mesh key={j} position={[0, r * 0.02 + ph * (0.2 + j * 0.38), 0]} rotation={[j, i, 0]}>
                    <IcoG args={[r * (0.014 + j * 0.008) * (0.6 + plume * 0.4), 0]} />
                    <Flat color={["#6E625E", "#857A74", "#A09690"][j]} />
                  </mesh>
                ))
              : null}
          </group>
        );
      })}
    </group>
  );
};

/** A translucent haze shell around a globe (ash brown, or sulphur yellow). */
export const HazeShell: React.FC<{ r: number; opacity: number; color?: string; scale?: number }> = ({ r, opacity, color = "#B8A06A", scale = 1.07 }) =>
  opacity <= 0 ? null : (
    <group>
      <mesh scale={scale}>
        <IcoG args={[r, 4]} />
        <meshLambertMaterial color={color} flatShading transparent opacity={opacity} depthWrite={false} />
      </mesh>
      <mesh scale={scale * 1.025}>
        <IcoG args={[r, 3]} />
        <meshBasicMaterial color={color} transparent opacity={opacity * 0.35} depthWrite={false} toneMapped={false} side={THREE.BackSide} />
      </mesh>
    </group>
  );

// ================================================================ under the sea

const seabedGeom = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const p = new THREE.PlaneGeometry(240, 240, 40, 40).toNonIndexed();
    const pos = p.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, (fbm3("seabed", x * 0.03, y * 0.03, 0, 3) - 0.5) * 6);
    }
    p.computeVertexNormals();
    g = p;
    return g;
  };
})();

/** A dark faceted seabed with rocks (y ≈ 0). */
export const Seabed: React.FC = () => (
  <group>
    <mesh geometry={seabedGeom()} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <Flat color="#24384A" />
    </mesh>
    {Array.from({ length: 18 }, (_, i) => (
      <mesh key={i} position={[(random(`rk${i}`) - 0.5) * 80, 0, -random(`rkz${i}`) * 60 + 10]} scale={[1, 0.6, 1]} castShadow>
        <IcoG args={[0.8 + random(`rks${i}`) * 2.2, 0]} />
        <Flat color={i % 2 ? "#2E4256" : "#1C2C3A"} />
      </mesh>
    ))}
  </group>
);

/** A seafloor vent: a dark faceted cone with a glowing mouth and a stream of rising bubbles. */
export const Vent: React.FC<{ position: V3; size?: number; t: number; heat?: number; seed?: string }> = ({ position, size = 3, t, heat = 1, seed = "vent" }) => (
  <group position={position}>
    <mesh position={[0, size * 0.6, 0]} castShadow>
      <CylG args={[size * 0.28, size, size * 1.2, 9, 2, true]} />
      <meshLambertMaterial color="#2A2228" flatShading side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, size * 1.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <CircleG args={[size * 0.28, 9]} />
      <Glow color={mix("#6A2A10", P.lava, heat)} />
    </mesh>
    <Halo position={[0, size * 1.4, 0]} size={size * 3.2 * heat} color={P.meteor} opacity={0.45 * heat} />
    <Bubbles position={[0, size * 1.2, 0]} t={t} height={size * 9} spread={size * 0.5} seed={seed} count={14} size={size * 0.07} />
  </group>
);

/** Rising bubbles, looping (seeded). */
export const Bubbles: React.FC<{ position: V3; t: number; height: number; spread: number; count?: number; size?: number; seed?: string; speed?: number }> = ({ position, t, height, spread, count = 14, size = 0.2, seed = "bub", speed = 0.35 }) => (
  <group position={position}>
    {Array.from({ length: count }, (_, i) => {
      const k = (random(`${seed}o${i}`) + t * speed * (0.7 + random(`${seed}v${i}`) * 0.6)) % 1;
      const wob = Math.sin(t * 3 + i) * spread * 0.2;
      return (
        <mesh key={i} position={[(random(`${seed}x${i}`) - 0.5) * spread * (1 + k) + wob, k * height, (random(`${seed}z${i}`) - 0.5) * spread * (1 + k)]}>
          <IcoG args={[size * (0.6 + random(`${seed}s${i}`) * 0.8) * (0.6 + k * 0.6), 1]} />
          <meshBasicMaterial color="#BFE3FF" transparent opacity={0.55 * (1 - k * 0.6)} toneMapped={false} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Light shafts from the surface (additive, angled planes). */
export const LightShafts: React.FC<{ t: number; y?: number; count?: number }> = ({ t, y = 40, count = 6 }) => (
  <group>
    {Array.from({ length: count }, (_, i) => (
      <mesh key={i} position={[-30 + i * 12 + Math.sin(t * 0.4 + i) * 1.5, y / 2, -20 - (i % 3) * 10]} rotation={[0, 0, 0.35]}>
        <planeGeometry args={[2.5 + (i % 2) * 2, y * 1.3]} />
        <meshBasicMaterial color="#6FB8FF" transparent opacity={0.08} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

/** An underwater eruption: a glowing dome swelling at the vent, a shock ring and a cloud of steam bubbles. */
export const SeaBlast: React.FC<{ position: V3; k: number; t: number; size?: number }> = ({ position, k, t, size = 6 }) => {
  if (k <= 0) return null;
  const g = ease(clamp01(k / 0.5));
  return (
    <group position={position}>
      <mesh position={[0, size * 0.5, 0]} scale={[g, g * 1.25, g]}>
        <IcoG args={[size * 1.3, 1]} />
        <Glow color={P.meteor} opacity={0.75 * (1 - clamp01((k - 0.6) / 0.4))} />
      </mesh>
      <mesh position={[0, size * 0.6, 0]} scale={g}>
        <IcoG args={[size * 0.7, 1]} />
        <Glow color={P.fireCore} opacity={0.9 * (1 - k * 0.7)} />
      </mesh>
      <Halo position={[0, size, 0]} size={size * 9 * g} color={P.fire} opacity={0.7 * (1 - k * 0.5)} />
      <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[size * 4 * g * 0.92, size * 4 * g, 40]} />
        <meshBasicMaterial color="#BFE3FF" transparent opacity={0.6 * (1 - k)} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Bubbles position={[0, size, 0]} t={t} height={size * 8 * (0.4 + g)} spread={size * 2.2 * g} count={40} size={size * 0.12} seed="blast" speed={0.7} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const d = size * 1.8 * g;
        return (
          <mesh key={i} position={[Math.cos(a) * d, size * (0.8 + g * 2 + (i % 3) * 0.6), Math.sin(a) * d]} scale={g}>
            <IcoG args={[size * 0.7, 1]} />
            <Flat color="#6A7A88" opacity={0.75} />
          </mesh>
        );
      })}
    </group>
  );
};

// ================================================================ coast and tsunami

/**
 * A tsunami wave travelling toward +Z: a long faceted wall of water (crest height `h`) with a white crest
 * and a foaming toe. Local origin at the crest's base; the wall spans x in ±w/2.
 */
export const TsunamiWave: React.FC<{ position: V3; h?: number; w?: number; t: number; seed?: string }> = ({ position, h = 18, w = 400, t, seed = "tsu" }) => {
  const geom = useMemo(() => {
    const prof: [number, number][] = [
      [-60, 0],
      [-32, 0.35],
      [-14, 0.78],
      [-5, 0.97],
      [0, 1],
      [3.5, 0.93],
      [5.5, 0.76],
      [5.0, 0.55],
      [6.5, 0.3],
      [9.5, 0.06],
      [12, 0],
    ];
    const nx = 60;
    const verts: number[] = [];
    const cols: number[] = [];
    const deep = new THREE.Color("#1E4E6E"), face = new THREE.Color("#1F5E78"), foam = new THREE.Color("#E8F4FF");
    const at = (ix: number, ip: number): V3 => {
      const x = -w / 2 + (ix / nx) * w;
      const var_ = 0.75 + (fbm3(seed, x * 0.01, 0, 0, 3) - 0.3) * 0.7;
      const [z, y] = prof[ip];
      return [x, y * h * var_, z * (0.8 + var_ * 0.3)];
    };
    for (let ix = 0; ix < nx; ix++)
      for (let ip = 0; ip < prof.length - 1; ip++) {
        const a = at(ix, ip), b = at(ix + 1, ip), c = at(ix + 1, ip + 1), d = at(ix, ip + 1);
        // white crest on top, a dark teal face below it, a little foam only at the toe
        const col = ip >= 3 && ip <= 5 ? foam : ip >= 9 ? face.clone().lerp(foam, 0.45) : ip >= 6 ? face : deep;
        for (const v of [a, b, c, a, c, d]) {
          verts.push(...v);
          cols.push(col.r, col.g, col.b);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [h, w, seed]);
  return (
    <group position={position}>
      <mesh geometry={geom} castShadow receiveShadow>
        <meshLambertMaterial vertexColors flatShading side={THREE.DoubleSide} />
      </mesh>
      {/* spray along the crest */}
      {Array.from({ length: 30 }, (_, i) => {
        const x = -w / 2 + ((i + 0.5) / 30) * w;
        const k = (t * 0.9 + random(`${seed}sp${i}`)) % 1;
        return (
          <mesh key={i} position={[x, h * (0.95 + k * 0.25), 2 + k * 4]}>
            <IcoG args={[1.2 * (1 - k * 0.5), 0]} />
            <meshLambertMaterial color="#F2F8FF" flatShading transparent opacity={0.85 * (1 - k)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** A small coastal town on a quay above the sea at z ≈ 0 (houses step back up the hill toward −Z... facing +Z). */
export const CoastTown: React.FC<{ seed?: string; ash?: number }> = ({ seed = "coast", ash = 0 }) => (
  <group>
    <mesh position={[0, 1.2, -60]} receiveShadow>
      <BoxG args={[600, 2.6, 120]} />
      <Flat color={mix("#8E96A6", ASH_GREY, ash)} />
    </mesh>
    {Array.from({ length: 14 }, (_, i) => (
      <SnowHouse
        key={i}
        position={[-84 + i * 13 + random(`${seed}x${i}`) * 4, 2.5, -10 - (i % 3) * 13 - random(`${seed}z${i}`) * 4]}
        yaw={Math.PI}
        scale={1.2}
        color={["#E8D6B8", "#C9D2DE", "#E8C0A0", "#D8E2C8", "#F2EEE6"][i % 5]}
        roof={["#B8473A", "#566270", "#8A4A2C", "#2E5A6A"][i % 4]}
        snow={ash * 0.6}
      />
    ))}
  </group>
);

// ================================================================ fields, beach, airport

/** A wheat field (instanced stalks): golden and upright → brown, bent and frosted as `wither` goes 0 → 1. */
export const WheatField: React.FC<{ center: V3; size?: [number, number]; wither: number; frost?: number; t: number; count?: number; seed?: string }> = ({
  center,
  size = [40, 30],
  wither,
  frost = 0,
  t,
  count = 1400,
  seed = "wheat",
}) => {
  const stalks = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (random(`${seed}x${i}`) - 0.5) * size[0],
        z: (random(`${seed}z${i}`) - 0.5) * size[1],
        h: 1.4 + random(`${seed}h${i}`) * 0.5,
        y: random(`${seed}y${i}`) * Math.PI * 2,
        p: random(`${seed}p${i}`),
      })),
    [count, size, seed],
  );
  useLayoutEffect(() => {
    const sm = stalks.current, hm = heads.current;
    if (!sm || !hm) return;
    const gold = new THREE.Color("#D9B44A"), brown = new THREE.Color("#7A6A4A"), white = new THREE.Color(SNOW_WHITE);
    const stem = new THREE.Color("#A8A04A");
    items.forEach((it, i) => {
      const w = clamp01(wither * (0.7 + it.p * 0.6));
      const bend = 0.08 + Math.sin(t * 1.6 + it.x * 0.3) * 0.05 * (1 - w) + w * (0.9 + it.p * 0.6);
      const hh = it.h * (1 - w * 0.25);
      tmp.position.set(center[0] + it.x, center[1], center[2] + it.z);
      tmp.rotation.set(bend, it.y, 0, "YXZ");
      tmp.scale.set(1, hh, 1);
      tmp.updateMatrix();
      sm.setMatrixAt(i, tmp.matrix);
      sm.setColorAt(i, stem.clone().lerp(brown, w).lerp(white, frost * 0.5));
      // head at the stalk tip
      const tip = new THREE.Vector3(0, hh, 0).applyEuler(new THREE.Euler(bend, it.y, 0, "YXZ"));
      tmp.position.set(center[0] + it.x + tip.x, center[1] + tip.y, center[2] + it.z + tip.z);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      hm.setMatrixAt(i, tmp.matrix);
      hm.setColorAt(i, gold.clone().lerp(brown, w).lerp(white, frost * (0.4 + it.p * 0.6)));
    });
    sm.instanceMatrix.needsUpdate = true;
    hm.instanceMatrix.needsUpdate = true;
    if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    if (hm.instanceColor) hm.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={stalks} args={[undefined, undefined, items.length]} key={`s${items.length}`} castShadow>
        <boxGeometry args={[0.05, 1, 0.05]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, items.length]} key={`h${items.length}`} castShadow>
        <boxGeometry args={[0.13, 0.42, 0.13]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
    </group>
  );
};

/** A beach umbrella (pole + faceted canopy), standing on y = 0, with an optional snow cap. */
export const Umbrella: React.FC<{ position: V3; color?: string; snow?: number; tilt?: number }> = ({ position, color = "#E8344A", snow = 0, tilt = 0.1 }) => (
  <group position={position} rotation={[tilt, 0, tilt * 0.6]}>
    <mesh position={[0, 2.2, 0]} castShadow>
      <CylG args={[0.06, 0.06, 4.4, 5]} />
      <Flat color="#E8E2D2" />
    </mesh>
    <mesh position={[0, 4.4, 0]} castShadow>
      <ConeG args={[2.4, 0.9, 8]} />
      <Flat color={color} />
    </mesh>
    {snow > 0 ? (
      <mesh position={[0, 4.5 + 0.1 * snow, 0]}>
        <ConeG args={[2.2, 0.9 + 0.3 * snow, 8]} />
        <Flat color={SNOW_WHITE} />
      </mesh>
    ) : null}
  </group>
);

/** Palm tree with a snow cap on the fronds. */
export const SnowPalm: React.FC<{ position: V3; height?: number; seed?: string; snow?: number }> = ({ position, height = 9, seed = "sp", snow = 1 }) => (
  <group>
    <PalmTree position={position} height={height} seed={seed} />
    {snow > 0 ? (
      <mesh position={[position[0] + height * 0.12, position[1] + height * 0.97, position[2]]} scale={[1.4, 0.35, 1.4]}>
        <IcoG args={[1.1 * snow, 1]} />
        <Flat color={SNOW_WHITE} />
      </mesh>
    ) : null}
  </group>
);

/** A parked airliner: kit Plane at `scale` with landing gear down to y = 0. Nose toward +Z by default. */
export const ParkedPlane: React.FC<{ position: V3; yaw?: number; scale?: number; ash?: number }> = ({ position, yaw = 0, scale = 3, ash = 0 }) => {
  const cy = 1.5 * scale;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <Plane position={[0, cy, 0]} scale={scale} />
      {[
        [0, 3.1],
        [-1.2, -0.2],
        [1.2, -0.2],
      ].map(([x, z], i) => (
        <group key={i}>
          <mesh position={[x * scale, (cy - 0.5 * scale) / 2, z * scale]}>
            <CylG args={[0.08 * scale, 0.08 * scale, cy - 0.5 * scale, 5]} />
            <Flat color="#5A5E68" />
          </mesh>
          <mesh position={[x * scale, 0.22 * scale, z * scale]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <CylG args={[0.22 * scale, 0.22 * scale, 0.2 * scale, 8]} />
            <Flat color="#1E2230" />
          </mesh>
        </group>
      ))}
      {ash > 0 ? (
        <mesh position={[0, cy + 0.55 * scale, 0]} scale={[0.55 * scale, 0.08 * scale * ash, 3.6 * scale]}>
          <BoxG args={[1, 1, 1]} />
          <Flat color={ASH_GREY} />
        </mesh>
      ) : null}
    </group>
  );
};

/** "ALL FLIGHTS CANCELLED" departures board. */
export const drawCancelled = (k: number) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#0B0E18";
  ctx.fillRect(0, 0, W, H);
  const pad = W * 0.05;
  ctx.textBaseline = "middle";
  ctx.font = CANVAS_FONT(H * 0.1);
  ctx.fillStyle = "#E8E4DA";
  ctx.textAlign = "left";
  ctx.fillText("DEPARTURES", pad, H * 0.12);
  const rows = ["SK 101", "SK 214", "SK 330", "SK 412", "SK 508"];
  rows.forEach((code, i) => {
    const y = H * 0.3 + i * H * 0.14;
    const gone = k * rows.length > i + 0.1;
    ctx.font = CANVAS_FONT(H * 0.08);
    ctx.textAlign = "left";
    ctx.fillStyle = "#E8D27A";
    ctx.fillText(code, pad, y);
    ctx.textAlign = "right";
    ctx.fillStyle = gone ? "#FF5A4A" : "#7FE08A";
    ctx.fillText(gone ? "CANCELLED" : "ON TIME", W - pad, y);
  });
};

/** An airport terminal front (glass band, roof slab) with a departures board on its face. Front faces +Z at z. */
export const TERMINAL_BOARD = { c: [0, 14, 0.6] as V3, w: 16, h: 9.5 };
export const TerminalFront: React.FC<{ z?: number; ash?: number; board: number }> = ({ z = -40, ash = 0, board }) => (
  <group position={[0, 0, z]}>
    <mesh position={[0, 9, -10]} castShadow receiveShadow>
      <BoxG args={[160, 18, 20]} />
      <Flat color={mix("#C9D2DE", ASH_GREY, ash * 0.5)} />
    </mesh>
    <mesh position={[0, 6, 0.05]}>
      <planeGeometry args={[160, 7]} />
      <Flat color="#5A7A9A" />
    </mesh>
    <mesh position={[0, 18.6, -9]} castShadow>
      <BoxG args={[166, 1.2, 24]} />
      <Flat color={mix("#566270", ASH_GREY, ash)} />
    </mesh>
    <mesh position={[TERMINAL_BOARD.c[0], TERMINAL_BOARD.c[1], TERMINAL_BOARD.c[2] - 0.3]}>
      <BoxG args={[TERMINAL_BOARD.w + 0.8, TERMINAL_BOARD.h + 0.8, 0.4]} />
      <Flat color="#15161C" />
    </mesh>
    <CanvasPanel position={TERMINAL_BOARD.c} w={TERMINAL_BOARD.w} h={TERMINAL_BOARD.h} draw={drawCancelled(board)} />
    <Halo position={[TERMINAL_BOARD.c[0], TERMINAL_BOARD.c[1], TERMINAL_BOARD.c[2] + 1]} size={30} color="#FF5A4A" opacity={0.18 * board} />
  </group>
);

// ================================================================ the sun and the particle layer

/**
 * The particle layer diagram: sun above, a band of tiny glowing sulphate droplets, rays coming down;
 * most bounce back up, a few get through (dimmer). `k` 0..1 thickens the layer and bends more rays back.
 */
export const ReflectLayer: React.FC<{ t: number; k: number; y?: number; seed?: string }> = ({ t, k, y = 0, seed = "lay" }) => {
  const drops = Math.round(60 + k * 420);
  const ref = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(
    () =>
      Array.from({ length: 480 }, (_, i) => ({
        x: (random(`${seed}x${i}`) - 0.5) * 34,
        y: (random(`${seed}y${i}`) - 0.5) * 1.6,
        z: (random(`${seed}z${i}`) - 0.5) * 10,
        s: 0.05 + random(`${seed}s${i}`) * 0.07,
        w: random(`${seed}w${i}`) * 6,
      })),
    [seed],
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    pts.forEach((p, i) => {
      const on = i < drops;
      tmp.position.set(p.x + Math.sin(t * 0.6 + p.w) * 0.15, y + p.y + Math.cos(t * 0.5 + p.w) * 0.08, p.z);
      tmp.scale.setScalar(on ? p.s / 0.1 : 0.0001);
      tmp.rotation.set(p.w, t * 0.3, 0);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  const rays = 7;
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, pts.length]}>
        <IcoG args={[0.1, 0]} />
        <meshBasicMaterial color="#F2E08A" toneMapped={false} />
      </instancedMesh>
      <mesh position={[0, y, -5.5]}>
        <planeGeometry args={[40, 2.2]} />
        <meshBasicMaterial color="#E8D27A" transparent opacity={0.08 + k * 0.14} depthWrite={false} toneMapped={false} />
      </mesh>
      {Array.from({ length: rays }, (_, i) => {
        const x0 = -9 + i * 3;
        const top: V3 = [x0 - 3, y + 9.5, 0];
        const hit: V3 = [x0, y + 0.4, 0];
        const back = random(`${seed}rb${i}`) < 0.25 + k * 0.6;
        const out: V3 = back ? [x0 + 3, y + 9.5, 0] : [x0 + 2.2, y - 7.5, 0];
        const seg = (a: V3, b: V3, op: number, key: string) => {
          const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          return (
            <mesh key={key} position={mid} rotation={[0, 0, ang]}>
              <planeGeometry args={[len, 0.14]} />
              <meshBasicMaterial color="#FFE07A" transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          );
        };
        // a photon pulse travelling down then out
        const ph = (t * 0.55 + i / rays) % 1;
        const pp: V3 =
          ph < 0.5
            ? [top[0] + (hit[0] - top[0]) * ph * 2, top[1] + (hit[1] - top[1]) * ph * 2, 0]
            : [hit[0] + (out[0] - hit[0]) * (ph - 0.5) * 2, hit[1] + (out[1] - hit[1]) * (ph - 0.5) * 2, 0];
        return (
          <group key={i}>
            {seg(top, hit, 0.55, "in")}
            {seg(hit, out, back ? 0.5 : 0.18, "out")}
            <mesh position={pp}>
              <IcoG args={[0.22, 1]} />
              <Glow color={ph > 0.5 && !back ? "#C9A85A" : "#FFF4C8"} />
            </mesh>
            <Halo position={pp} size={1.4} color="#FFE07A" opacity={ph > 0.5 && !back ? 0.2 : 0.55} />
          </group>
        );
      })}
    </group>
  );
};

/** A pale sun disc in a hazy sky (dimming with `dim` 0..1). */
export const HazySun: React.FC<{ position: V3; size?: number; dim?: number; color?: string }> = ({ position, size = 10, dim = 0, color = "#FFF1C8" }) => (
  <group>
    <mesh position={position}>
      <CircleG args={[size, 20]} />
      <Glow color={mix(color, "#C9A08A", dim)} opacity={1 - dim * 0.45} fog={false} />
    </mesh>
    <Halo position={[position[0], position[1], position[2] + 1]} size={size * (8 - dim * 4)} color={mix("#FFE9C0", "#B08A7A", dim)} opacity={0.55 - dim * 0.3} />
  </group>
);

/** A low ceiling of ash cloud (faceted brown-grey puffs at height y) covering the sky. */
export const AshCeiling: React.FC<{ y?: number; t: number; color?: string; radius?: number; count?: number; seed?: string; opacity?: number }> = ({ y = 70, t, color = "#5A4C4A", radius = 300, count = 60, seed = "ceil", opacity = 1 }) => (
  <group>
    {Array.from({ length: count }, (_, i) => {
      const a = random(`${seed}a${i}`) * Math.PI * 2;
      const d = Math.sqrt(random(`${seed}d${i}`)) * radius;
      const s = 18 + random(`${seed}s${i}`) * 26;
      return (
        <mesh key={i} position={[Math.cos(a) * d + t * 1.5, y + random(`${seed}y${i}`) * 14, Math.sin(a) * d]} scale={[1, 0.45, 1]}>
          <IcoG args={[s, 1]} />
          <meshLambertMaterial color={mix(color, "#3E3236", random(`${seed}c${i}`) * 0.4)} flatShading fog={false} transparent={opacity < 1} opacity={opacity} />
        </mesh>
      );
    })}
  </group>
);

/** Pale ash layer covering the ground up to `level` (a big grey slab). */
export const AshLayer: React.FC<{ level: number; size?: number; color?: string }> = ({ level, size = 600, color = "#9A948E" }) =>
  level <= 0 ? null : (
    <mesh position={[0, level / 2 - 0.02, 0]} receiveShadow>
      <boxGeometry args={[size, level, size]} />
      <Flat color={color} />
    </mesh>
  );

/** A frozen town for aerials: snowy-roofed houses and snowy pines on white ground. */
export const FrozenTown: React.FC<{ seed?: string; lit?: number }> = ({ seed = "ft", lit = 0.3 }) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <BoxG args={[900, 0.1, 900]} />
      <Flat color="#E4EAF2" />
    </mesh>
    {Array.from({ length: 48 }, (_, i) => {
      const gx = (i % 8) - 3.5, gz = Math.floor(i / 8) - 3;
      const x = gx * 22 + (random(`${seed}x${i}`) - 0.5) * 8;
      const z = gz * 22 + (random(`${seed}z${i}`) - 0.5) * 8;
      return random(`${seed}e${i}`) < 0.18 ? null : (
        <SnowHouse key={i} position={[x, 0, z]} yaw={random(`${seed}y${i}`) < 0.5 ? 0 : Math.PI / 2} scale={1.3} color={["#E8D6B8", "#C9D2DE", "#E8C0A0", "#D8E2C8"][i % 4]} snow={1} lit={random(`${seed}l${i}`) < lit} />
      );
    })}
    {Array.from({ length: 30 }, (_, i) => (
      <group key={`p${i}`} position={[(random(`${seed}px${i}`) - 0.5) * 200, 0, (random(`${seed}pz${i}`) - 0.5) * 200]}>
        <mesh position={[0, 3, 0]} castShadow>
          <ConeG args={[2.2, 6, 7]} />
          <Flat color={mix(P.pine, SNOW_WHITE, 0.55)} />
        </mesh>
      </group>
    ))}
    {/* roads, ploughed lanes */}
    {[-1, 0, 1].map((i) => (
      <mesh key={`r${i}`} position={[i * 66 + 11, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5, 600]} />
        <Flat color="#B8C2D0" />
      </mesh>
    ))}
  </group>
);
