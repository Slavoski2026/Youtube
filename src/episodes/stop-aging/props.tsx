/**
 * Props for "What If Humans Stopped Aging at 25?" (ep. 8). Hero scale throughout (Slavoski ≈ 4.2 tall),
 * unless a prop says it is in kit units.
 */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { crowdLook, SLAVOSKI, type HeroLook } from "../../slavoski/hero";
import { BoxG, ConeG, CylG, IcoG, CircleG } from "../../slavoski/detail";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, ease, noise1, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { heroParts, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel, CANVAS_FONT, fitText } from "../../slavoski/screens";

// ================================================================ looks

/** Grandpa before the change: bald crown, grey hair at the sides, glasses, moustache, wrinkles, cardigan. */
export const GRANDPA_OLD: HeroLook = {
  skin: "#D9A47E",
  skinShade: "#B8835F",
  hair: "#C9C9C6",
  jacket: "#A8916A",
  jacketShade: "#8E7956",
  zipper: "#E8DCC4",
  jeans: "#5A5E6E",
  shoe: "#5A4034",
  glasses: "#2A2A30",
  hairTop: 0,
  moustache: "#D8D8D4",
  wrinkles: true,
};
/** Grandpa at 25: full dark hair, no glasses, no wrinkles. */
export const GRANDPA_YOUNG: HeroLook = { ...GRANDPA_OLD, hair: "#2E1E14", glasses: undefined, hairTop: 1, moustache: undefined, wrinkles: false };

export const GRANDMA_OLD: HeroLook = {
  skin: "#E6B894",
  skinShade: "#C79A76",
  hair: "#E2E2E0",
  jacket: "#9A7AB0",
  jacketShade: "#82669A",
  zipper: "#F0E6F4",
  jeans: "#4A4258",
  shoe: "#C9B8D6",
  glasses: "#8A3A5A",
  bun: true,
  wrinkles: true,
};
export const GRANDMA_YOUNG: HeroLook = { ...GRANDMA_OLD, hair: "#5A3420", glasses: undefined, wrinkles: false };

/** A townsperson who is (or looks) 25: crowdLook without grey hair. */
export const youngLook = (seed: number): HeroLook => {
  const l = crowdLook(seed);
  return l.hair === "#8A8A8A" || l.hair === "#C9A46A" ? { ...l, hair: "#3A2A1E" } : l;
};

// ================================================================ fire and candles

/** A candle flame. Freeze it by passing a fixed `t`; `ice` 0..1 adds a cold cyan rim (the moment time stops). */
export const Flame: React.FC<{ position: V3; t: number; seed?: string; size?: number; ice?: number; halo?: number }> = ({ position, t, seed = "fl", size = 1, ice = 0, halo = 0.7 }) => {
  const fl = noise1(`${seed}f`, t * 9);
  const sway = noise1(`${seed}s`, t * 6) * 0.18;
  const sy = 1 + fl * 0.22;
  const outer = new THREE.Color(P.fire).lerp(new THREE.Color("#BFF4FF"), ice * 0.35).getStyle();
  return (
    <group position={position} scale={size}>
      <group rotation={[0, 0, sway]} scale={[1 - fl * 0.08, sy, 1 - fl * 0.08]}>
        <mesh position={[0, 0.07, 0]}>
          <IcoG args={[0.075, 1]} />
          <Glow color={outer} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <ConeG args={[0.072, 0.24, 7]} />
          <Glow color={outer} />
        </mesh>
        <mesh position={[0, 0.09, 0.02]}>
          <IcoG args={[0.045, 1]} />
          <Glow color={P.fireCore} />
        </mesh>
        <mesh position={[0, 0.17, 0.02]}>
          <ConeG args={[0.042, 0.14, 6]} />
          <Glow color={P.fireCore} />
        </mesh>
      </group>
      <Halo position={[0, 0.14, 0]} size={0.9 * (1 + fl * 0.1)} color="#FFB45A" opacity={halo} />
      {ice > 0 ? <Halo position={[0, 0.14, 0.01]} size={1.3} color="#9FEFFF" opacity={0.5 * ice} /> : null}
    </group>
  );
};

/** Seven-segment digit made of chamfered bars, standing on y = 0 (number candles, balloons). */
const SEGS: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd" };
export const Digit: React.FC<{ d: string; position?: V3; w?: number; h?: number; bar?: number; color: string; glow?: boolean }> = ({ d, position = [0, 0, 0], w = 0.5, h = 0.85, bar = 0.13, color, glow = false }) => {
  const seg = SEGS[d] ?? "";
  const bars: Record<string, [number, number, number, number]> = {
    a: [0, h - bar / 2, w, bar],
    d: [0, bar / 2, w, bar],
    g: [0, h / 2, w, bar],
    f: [-w / 2 + bar / 2, (3 * h) / 4, bar, h / 2 + bar / 2],
    b: [w / 2 - bar / 2, (3 * h) / 4, bar, h / 2 + bar / 2],
    e: [-w / 2 + bar / 2, h / 4, bar, h / 2 + bar / 2],
    c: [w / 2 - bar / 2, h / 4, bar, h / 2 + bar / 2],
  };
  return (
    <group position={position}>
      {seg.split("").map((s) => {
        const [x, y, sw, sh] = bars[s];
        return (
          <mesh key={s} position={[x, y, 0]} castShadow>
            <BoxG args={[sw, sh, bar]} />
            {glow ? <Glow color={color} /> : <Flat color={color} />}
          </mesh>
        );
      })}
    </group>
  );
};

/** The birthday cake: two tiers, drips, sprinkles, "2" and "5" number candles plus small candles. Design size; use `scale`. */
export const CAKE = { top: 1.11, digitH: 0.85, flameY: 1.11 + 0.85 + 0.1, digitX: 0.32 };
export const Cake: React.FC<{ position: V3; scale?: number; t: number; candles?: boolean; ice?: number; digits?: string }> = ({ position, scale = 1, t, candles = true, ice = 0, digits = "25" }) => {
  const drips = 18;
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <CylG args={[1.85, 1.85, 0.06, 16]} />
        <Flat color="#E8EEF5" />
      </mesh>
      <mesh position={[0, 0.06 + 0.3, 0]} castShadow receiveShadow>
        <CylG args={[1.5, 1.5, 0.6, 16]} />
        <Flat color="#F2C6D2" />
      </mesh>
      <mesh position={[0, 0.66 + 0.225, 0]} castShadow receiveShadow>
        <CylG args={[1.1, 1.1, 0.45, 14]} />
        <Flat color="#F6EBC4" />
      </mesh>
      {/* icing rims and drips */}
      <mesh position={[0, 0.66, 0]}>
        <CylG args={[1.53, 1.53, 0.08, 16]} />
        <Flat color="#FFFFFF" />
      </mesh>
      {Array.from({ length: drips }, (_, i) => {
        const a = (i / drips) * Math.PI * 2;
        const len = 0.12 + random(`drip${i}`) * 0.22;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.5, 0.64 - len / 2, Math.sin(a) * 1.5]} rotation={[0, -a, 0]}>
            <BoxG args={[0.08, len, 0.12]} />
            <Flat color="#FFFFFF" />
          </mesh>
        );
      })}
      {Array.from({ length: 26 }, (_, i) => {
        const a = random(`spr${i}`) * Math.PI * 2;
        const r = 0.2 + random(`sprr${i}`) * 0.75;
        const cols = ["#FF6FB0", "#7FE8FF", "#FFBA58", "#9CE07A", "#B58CFF"];
        return (
          <mesh key={`s${i}`} position={[Math.cos(a) * r, CAKE.top + 0.01, Math.sin(a) * r]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.1, 0.03, 0.03]} />
            <Flat color={cols[i % cols.length]} />
          </mesh>
        );
      })}
      {candles ? (
        <>
          {digits.split("").map((d, i) => {
            const x = (i - (digits.length - 1) / 2) * CAKE.digitX * 2;
            return (
              <group key={i}>
                <Digit d={d} position={[x, CAKE.top, 0]} color={i === 0 ? "#7FD6FF" : "#FF8FB8"} />
                <mesh position={[x, CAKE.top + CAKE.digitH + 0.04, 0]}>
                  <boxGeometry args={[0.02, 0.08, 0.02]} />
                  <Flat color="#2A2A30" />
                </mesh>
                <Flame position={[x, CAKE.top + CAKE.digitH + 0.06, 0]} t={t} seed={`dig${i}`} ice={ice} />
              </group>
            );
          })}
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + 0.2;
            const x = Math.cos(a) * 1.3;
            const z = Math.sin(a) * 1.3;
            return (
              <group key={`c${i}`} position={[x, 0.66, z]}>
                <mesh position={[0, 0.22, 0]}>
                  <CylG args={[0.04, 0.04, 0.44, 6]} />
                  <Flat color={i % 2 ? "#FFBA58" : "#7FE8FF"} />
                </mesh>
                <Flame position={[0, 0.46, 0]} t={t} seed={`sc${i}`} size={0.6} ice={ice} halo={0.45} />
              </group>
            );
          })}
        </>
      ) : null}
    </group>
  );
};

/** Expanding ring of cold light (the moment time stops), lying flat at `position`. */
export const FreezeRing: React.FC<{ position: V3; k: number; radius: number; color?: string; thickness?: number }> = ({ position, k, radius, color = "#9FEFFF", thickness = 0.06 }) => {
  if (k <= 0 || k >= 1) return null;
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]} scale={0.05 + k * radius}>
      <torusGeometry args={[1, thickness, 4, 64]} />
      <meshBasicMaterial color={color} transparent opacity={(1 - k) * 0.9} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
};

/** A tall glowing cylinder wall sweeping outward (the "stop aging" pulse over the city). */
export const PulseWall: React.FC<{ center: V3; r: number; h: number; opacity?: number; color?: string }> = ({ center, r, h, opacity = 0.35, color = "#9FEFFF" }) => (
  <group position={center}>
    <mesh position={[0, h / 2, 0]}>
      <cylinderGeometry args={[r, r, h, 64, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>
    <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r, 0.9, 4, 96]} />
      <meshBasicMaterial color="#E8FCFF" transparent opacity={Math.min(1, opacity * 2.2)} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </mesh>
  </group>
);

/** Glowing sparkles spiralling up around a point (the glow-up). k 0..1 = progress. */
export const Sparkles: React.FC<{ center: V3; k: number; count?: number; radius?: number; height?: number; seed?: string; color?: string }> = ({ center, k, count = 26, radius = 1.4, height = 4.4, seed = "spk", color = "#FFF2B0" }) => {
  if (k <= 0 || k >= 1) return null;
  return (
    <group position={center}>
      {Array.from({ length: count }, (_, i) => {
        const o = random(`${seed}o${i}`);
        const u = clamp01(k * 1.3 - o * 0.3);
        if (u <= 0 || u >= 1) return null;
        const a = random(`${seed}a${i}`) * Math.PI * 2 + u * 5;
        const r = radius * (0.6 + 0.4 * random(`${seed}r${i}`)) * (1 - u * 0.3);
        const s = 0.08 + random(`${seed}s${i}`) * 0.1;
        return (
          <mesh key={i} position={[Math.cos(a) * r, u * height, Math.sin(a) * r]} rotation={[a, a * 2, 0]} scale={s * Math.sin(u * Math.PI) * 1.6}>
            <octahedronGeometry args={[1, 0]} />
            <Glow color={i % 3 ? color : "#FFFFFF"} />
          </mesh>
        );
      })}
    </group>
  );
};

// ================================================================ the midnight kitchen

/** A string of triangle flags between two points, sagging in the middle. */
export const Bunting: React.FC<{ from: V3; to: V3; count?: number; sag?: number; size?: number; colors?: string[] }> = ({ from, to, count = 14, sag = 0.8, size = 0.55, colors = ["#FF6FB0", "#FFBA58", "#7FE8FF", "#9CE07A", "#B58CFF"] }) => {
  const pt = (u: number): V3 => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * sag, from[2] + (to[2] - from[2]) * u];
  const yaw = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const p = pt((i + 0.5) / count);
        return (
          <mesh key={i} position={[p[0], p[1] - size * 0.45, p[2]]} rotation={[0, yaw, Math.PI]}>
            <ConeG args={[size * 0.5, size, 3]} />
            <Flat color={colors[i % colors.length]} />
          </mesh>
        );
      })}
      {Array.from({ length: 24 }, (_, i) => {
        const a = pt(i / 24);
        const b = pt((i + 1) / 24);
        const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        return (
          <mesh key={`l${i}`} position={mid} rotation={[0, yaw, Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))]}>
            <boxGeometry args={[len, 0.03, 0.03]} />
            <Flat color="#E8E4DA" />
          </mesh>
        );
      })}
    </group>
  );
};

/** Warm fairy lights: halos along a sagging line (bokeh in close-ups). */
export const FairyLights: React.FC<{ from: V3; to: V3; count?: number; sag?: number; size?: number; color?: string }> = ({ from, to, count = 16, sag = 0.6, size = 0.9, color = "#FFC870" }) => (
  <group>
    {Array.from({ length: count }, (_, i) => {
      const u = (i + 0.5) / count;
      const p: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * sag, from[2] + (to[2] - from[2]) * u];
      return (
        <group key={i} position={p}>
          <mesh>
            <IcoG args={[0.07, 0]} />
            <Glow color={color} />
          </mesh>
          <Halo size={size} color={color} opacity={0.55} />
        </group>
      );
    })}
  </group>
);

/** An analog wall clock facing +Z (hours 0..12 + minutes). */
export const WallClock: React.FC<{ position: V3; hours: number; minutes: number; r?: number }> = ({ position, hours, minutes, r = 0.8 }) => {
  const ha = -((hours % 12) + minutes / 60) / 12 * Math.PI * 2;
  const ma = -(minutes / 60) * Math.PI * 2;
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <CylG args={[r + 0.1, r + 0.1, 0.16, 16]} />
        <Flat color="#2A2A30" />
      </mesh>
      <mesh position={[0, 0, 0.085]}>
        <CircleG args={[r, 24]} />
        <Flat color="#F4F1E8" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.09]} rotation={[0, 0, -a]}>
            <boxGeometry args={[0.05, i % 3 === 0 ? 0.18 : 0.1, 0.01]} />
            <Flat color="#2A2A30" />
          </mesh>
        );
      })}
      <group position={[0, 0, 0.1]} rotation={[0, 0, ha]}>
        <mesh position={[0, r * 0.25, 0]}>
          <boxGeometry args={[0.08, r * 0.55, 0.02]} />
          <Flat color="#1A1A22" />
        </mesh>
      </group>
      <group position={[0, 0, 0.12]} rotation={[0, 0, ma]}>
        <mesh position={[0, r * 0.36, 0]}>
          <boxGeometry args={[0.05, r * 0.78, 0.02]} />
          <Flat color="#1A1A22" />
        </mesh>
      </group>
    </group>
  );
};

/**
 * A wall with a rectangular window hole (the Stage sky shows through it), facing +Z at z = `z`.
 * Spans x0..x1 and 0..h; the hole is centred at (wx, wy) with size ww × wh.
 */
export const WindowWall: React.FC<{ z: number; x0: number; x1: number; h: number; wx: number; wy: number; ww: number; wh: number; color: string; frame?: string; bars?: boolean }> = ({ z, x0, x1, h, wx, wy, ww, wh, color, frame = "#E8E4DA", bars = true }) => {
  const l = wx - ww / 2;
  const r = wx + ww / 2;
  const b = wy - wh / 2;
  const t = wy + wh / 2;
  const box = (cx: number, cy: number, w: number, hh: number, key: string) => (
    <mesh key={key} position={[cx, cy, z]} receiveShadow castShadow>
      <BoxG args={[w, hh, 0.3]} />
      <Flat color={color} />
    </mesh>
  );
  return (
    <group>
      {box((x0 + l) / 2, h / 2, l - x0, h, "L")}
      {box((r + x1) / 2, h / 2, x1 - r, h, "R")}
      {box(wx, b / 2, ww, b, "B")}
      {box(wx, (t + h) / 2, ww, h - t, "T")}
      {/* frame */}
      {[
        [wx, t, ww + 0.3, 0.18],
        [wx, b, ww + 0.3, 0.24],
        [l, wy, 0.18, wh],
        [r, wy, 0.18, wh],
        ...(bars ? [[wx, wy, 0.12, wh], [wx, wy, ww, 0.12]] : []),
      ].map(([x, y, w, hh], i) => (
        <mesh key={`f${i}`} position={[x, y, z + 0.12]}>
          <BoxG args={[w, hh, 0.22]} />
          <Flat color={frame} />
        </mesh>
      ))}
    </group>
  );
};

/** Night kitchen with a party set up: table (top at 1.6), counter, fridge, window, clock at 00:00, bunting. */
export const KITCHEN = { tableTop: 1.6, tableZ: 0.5, cake: [0, 1.6, 0.8] as V3, cakeScale: 0.62, clock: [-1.2, 5.1, -5.82] as V3 };
export const Kitchen: React.FC<{ clock?: [number, number] }> = ({ clock = [0, 0] }) => (
  <group>
    <mesh position={[0, -0.05, 1]} receiveShadow>
      <BoxG args={[20, 0.1, 16]} />
      <Flat color="#5A4A3E" />
    </mesh>
    <WindowWall z={-6} x0={-10} x1={10} h={9} wx={-4.6} wy={4.6} ww={3.8} wh={3.0} color="#3E4A6A" />
    {[-10, 10].map((x) => (
      <mesh key={x} position={[x, 4.5, 1]} receiveShadow>
        <BoxG args={[0.3, 9, 16]} />
        <Flat color="#36405E" />
      </mesh>
    ))}
    {/* counter and cabinets */}
    <mesh position={[5, 0.85, -5.1]} castShadow receiveShadow>
      <BoxG args={[7.6, 1.7, 1.5]} />
      <Flat color="#2E5A6A" />
    </mesh>
    <mesh position={[5, 1.76, -5.05]} castShadow receiveShadow>
      <BoxG args={[7.8, 0.14, 1.65]} />
      <Flat color="#C9C2B4" />
    </mesh>
    <mesh position={[5.4, 5.3, -5.4]} castShadow>
      <BoxG args={[6.8, 1.8, 0.9]} />
      <Flat color="#2E5A6A" />
    </mesh>
    {[2.6, 4.3, 6.0, 7.7].map((x) => (
      <mesh key={x} position={[x, 5.3, -4.94]}>
        <boxGeometry args={[0.06, 0.5, 0.04]} />
        <Flat color="#C9C2B4" />
      </mesh>
    ))}
    {/* kettle and jars on the counter */}
    <mesh position={[3.2, 2.2, -5.1]} castShadow>
      <CylG args={[0.32, 0.38, 0.75, 10]} />
      <Flat color="#C8372D" />
    </mesh>
    {[5.2, 5.8, 6.4].map((x, i) => (
      <mesh key={x} position={[x, 2.1, -5.3]} castShadow>
        <CylG args={[0.22, 0.22, 0.55 + i * 0.1, 8]} />
        <Flat color={["#E8E4DA", "#B8AE98", "#8FB3D9"][i]} />
      </mesh>
    ))}
    {/* fridge */}
    <mesh position={[-8.2, 2.7, -4.9]} castShadow receiveShadow>
      <BoxG args={[2.4, 5.4, 1.8]} />
      <Flat color="#C9D2DE" />
    </mesh>
    <mesh position={[-7.2, 3.3, -3.97]}>
      <boxGeometry args={[0.1, 1.6, 0.1]} />
      <Flat color="#8A8E98" />
    </mesh>
    {/* table */}
    <mesh position={[0, KITCHEN.tableTop - 0.08, KITCHEN.tableZ]} castShadow receiveShadow>
      <BoxG args={[4.8, 0.16, 3.0]} />
      <Flat color="#8A5A3A" />
    </mesh>
    {[-2.1, 2.1].flatMap((x) =>
      [-1.2, 1.2].map((dz) => (
        <mesh key={`${x}${dz}`} position={[x, (KITCHEN.tableTop - 0.16) / 2, KITCHEN.tableZ + dz]} castShadow>
          <BoxG args={[0.18, KITCHEN.tableTop - 0.16, 0.18]} />
          <Flat color="#6A4228" />
        </mesh>
      )),
    )}
    {/* plates */}
    {[-1.6, 1.6].map((x) => (
      <mesh key={x} position={[x, KITCHEN.tableTop + 0.02, KITCHEN.tableZ + 0.9]}>
        <CylG args={[0.38, 0.38, 0.04, 12]} />
        <Flat color="#E8EEF5" />
      </mesh>
    ))}
    <WallClock position={KITCHEN.clock} hours={clock[0]} minutes={clock[1]} r={0.75} />
    <Bunting from={[-9.6, 7.8, -5.7]} to={[9.6, 7.8, -5.7]} count={20} sag={1.0} />
    <FairyLights from={[-9.6, 7.2, -5.6]} to={[9.6, 7.0, -5.6]} count={22} sag={0.9} />
    {/* balloons */}
    {[
      [7.6, 6.2, -3.6, "#FF6FB0"],
      [8.4, 5.6, -2.8, "#FFBA58"],
      [-6.0, 6.6, -4.2, "#7FE8FF"],
    ].map(([x, y, z, c], i) => (
      <group key={i}>
        <mesh position={[x as number, y as number, z as number]} scale={[1, 1.15, 1]} castShadow>
          <IcoG args={[0.6, 1]} />
          <Flat color={c as string} />
        </mesh>
        <mesh position={[x as number, (y as number) / 2 - 0.35, z as number]}>
          <boxGeometry args={[0.02, (y as number) - 0.7, 0.02]} />
          <Flat color="#E8E4DA" />
        </mesh>
      </group>
    ))}
    {/* the night city through the window */}
    {[-16, -10, -4, 2, 8].map((x, i) => (
      <mesh key={`b${i}`} position={[x, 6 + (i % 3) * 3, -30 - (i % 2) * 6]}>
        <BoxG args={[5, 12 + (i % 3) * 6, 5]} />
        <Flat color={i % 2 ? P.bldgNavy : P.bldgIndigo} />
      </mesh>
    ))}
    {Array.from({ length: 30 }, (_, i) => (
      <mesh key={`w${i}`} position={[-17 + random(`kw${i}`) * 26, 3 + random(`kwy${i}`) * 14, -27.3]}>
        <planeGeometry args={[0.6, 0.8]} />
        <Glow color={random(`kwc${i}`) < 0.7 ? P.windowLit : P.windowUnlit} />
      </mesh>
    ))}
  </group>
);

// ================================================================ the grandparents' bedroom

export const BED = { x: -0.5, w: 5.0, top: 1.0, headZ: -4.6, footZ: 0.2, blanketFrom: -3.1, sitZ: -3.2 };
/** Sunrise bedroom: striped wallpaper, window (sky shows through), double bed, bedside tables, a cane. */
export const GrannyRoom: React.FC = () => (
  <group>
    <mesh position={[0, -0.05, 1]} receiveShadow>
      <BoxG args={[18, 0.1, 14]} />
      <Flat color="#8A6A4E" />
    </mesh>
    <mesh position={[-0.5, 0.01, -1.4]} receiveShadow>
      <boxGeometry args={[8, 0.02, 5]} />
      <Flat color="#B85A5A" />
    </mesh>
    <WindowWall z={-5} x0={-9} x1={9} h={9} wx={BED.x} wy={5.9} ww={3.2} wh={2.4} color="#D8C8A8" frame="#F4F1E8" />
    {/* wallpaper stripes */}
    {Array.from({ length: 22 }, (_, i) => -8.6 + i * 0.8)
      .filter((x) => x < BED.x - 1.9 || x > BED.x + 1.9)
      .map((x) => (
        <mesh key={x} position={[x, 4.5, -4.84]}>
          <planeGeometry args={[0.22, 9]} />
          <Flat color="#C7B48E" />
        </mesh>
      ))}
    {[-9, 9].map((x) => (
      <mesh key={x} position={[x, 4.5, 1]} receiveShadow>
        <BoxG args={[0.3, 9, 14]} />
        <Flat color="#CDBB98" />
      </mesh>
    ))}
    {/* bed */}
    <mesh position={[BED.x, 1.5, BED.headZ - 0.1]} castShadow receiveShadow>
      <BoxG args={[BED.w + 0.4, 3.0, 0.3]} />
      <Flat color="#6A4228" />
    </mesh>
    <mesh position={[BED.x, 0.75, BED.footZ + 0.1]} castShadow receiveShadow>
      <BoxG args={[BED.w + 0.4, 1.5, 0.3]} />
      <Flat color="#6A4228" />
    </mesh>
    <mesh position={[BED.x, BED.top - 0.3, (BED.headZ + BED.footZ) / 2]} castShadow receiveShadow>
      <BoxG args={[BED.w, 0.6, BED.footZ - BED.headZ]} />
      <Flat color="#F4F1E8" />
    </mesh>
    {[-1.2, 1.2].map((dx) => (
      <mesh key={dx} position={[BED.x + dx, BED.top + 0.28, BED.headZ + 0.55]} rotation={[0.35, 0, 0]} castShadow>
        <BoxG args={[2.0, 0.55, 0.9]} />
        <Flat color="#FFFFFF" />
      </mesh>
    ))}
    <mesh position={[BED.x, BED.top + 0.32, (BED.blanketFrom + BED.footZ) / 2]} castShadow receiveShadow>
      <BoxG args={[BED.w + 0.1, 0.64, BED.footZ - BED.blanketFrom]} />
      <Flat color="#5A7AB0" />
    </mesh>
    <mesh position={[BED.x, BED.top + 0.645, BED.blanketFrom + 0.35]}>
      <boxGeometry args={[BED.w + 0.12, 0.02, 0.6]} />
      <Flat color="#F4F1E8" />
    </mesh>
    {/* bedside tables, lamps, a glass, the cane */}
    {[-1, 1].map((s) => {
      const x = BED.x + s * (BED.w / 2 + 1.0);
      return (
        <group key={s}>
          <mesh position={[x, 0.8, -4.2]} castShadow receiveShadow>
            <BoxG args={[1.4, 1.6, 1.2]} />
            <Flat color="#7A5236" />
          </mesh>
          <mesh position={[x, 1.95, -4.3]} castShadow>
            <CylG args={[0.12, 0.2, 0.7, 8]} />
            <Flat color="#C9C2B4" />
          </mesh>
          <mesh position={[x, 2.55, -4.3]} castShadow>
            <CylG args={[0.3, 0.45, 0.5, 8]} />
            <Flat color="#F2E2B8" />
          </mesh>
          <mesh position={[x + s * 0.35, 1.85, -3.85]}>
            <CylG args={[0.13, 0.11, 0.5, 8]} />
            <meshLambertMaterial color="#CFE8F6" transparent opacity={0.6} flatShading />
          </mesh>
        </group>
      );
    })}
    <group position={[BED.x + BED.w / 2 + 1.75, 0, -3.7]} rotation={[0, 0, -0.16]}>
      <mesh position={[0, 1.3, 0]} castShadow>
        <CylG args={[0.06, 0.06, 2.6, 6]} />
        <Flat color="#5A3A28" />
      </mesh>
      <mesh position={[-0.18, 2.6, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <CylG args={[0.06, 0.06, 0.42, 6]} />
        <Flat color="#5A3A28" />
      </mesh>
    </group>
    {/* slippers */}
    {[-0.3, 0.3].map((dx) => (
      <mesh key={dx} position={[BED.x - 1.2 + dx, 0.1, 1.2]} castShadow>
        <BoxG args={[0.45, 0.2, 0.8]} />
        <Flat color="#B58CFF" />
      </mesh>
    ))}
    {/* outside the window: garden trees and a neighbour's house */}
    <mesh position={[0, -0.1, -24]}>
      <BoxG args={[60, 0.2, 30]} />
      <Flat color={P.grass} />
    </mesh>
    {[
      [-3.2, -14, 1.6],
      [1.8, -18, 2.0],
      [-7.5, -12, 1.4],
    ].map(([x, z, s], i) => (
      <group key={i} position={[x, 0, z]} scale={s}>
        <mesh position={[0, 1.4, 0]}>
          <CylG args={[0.18, 0.26, 2.8, 6]} />
          <Flat color={P.bark} />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <IcoG args={[1.5, 1]} />
          <Flat color={i % 2 ? P.leafDark : P.leaf} />
        </mesh>
      </group>
    ))}
    <mesh position={[-1.5, 3, -32]}>
      <BoxG args={[8, 6, 6]} />
      <Flat color="#E8DCC4" />
    </mesh>
    <mesh position={[-1.5, 7.6, -32]} rotation={[0, Math.PI / 4, 0]}>
      <ConeG args={[6, 3.4, 4]} />
      <Flat color="#C8372D" />
    </mesh>
    <mesh position={[2.5, 9.5, -60]}>
      <circleGeometry args={[2.6, 20]} />
      <Glow color="#FFE2A8" fog={false} />
    </mesh>
    <Halo position={[2.5, 9.5, -58]} size={26} color="#FFB27A" opacity={0.55} />
  </group>
);

/** Sitting up in bed, legs straight under the blanket; `slump` 0..1 = asleep and bent (old) → upright. */
export const bedSitPose = (over: Partial<Pose> = {}, slump = 0): Pose => ({
  bob: -0.33,
  lean: 0.05 + slump * 0.28,
  twist: 0,
  side: slump * 0.05,
  headYaw: 0,
  headPitch: -slump * 0.4,
  headRoll: slump * 0.12,
  lShoulder: [0.35 + slump * 0.2, 0.12],
  rShoulder: [0.35 + slump * 0.2, 0.12],
  lElbow: 0.5,
  rElbow: 0.5,
  lHip: [1.52, 0.04],
  rHip: [1.52, 0.04],
  lKnee: 0.04,
  rKnee: 0.04,
  expression: "neutral",
  blink: slump > 0.5 ? 1 : 0,
  ...over,
});

// ================================================================ the pharmacy (day 1)

/** A pink jar of anti-aging cream (design: hero scale). */
const Jar: React.FC<{ position: V3; color?: string; rotation?: V3; scale?: number }> = ({ position, color = "#F2A6C0", rotation = [0, 0, 0], scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, 0.13, 0]} castShadow>
      <CylG args={[0.2, 0.2, 0.26, 10]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, 0.3, 0]} castShadow>
      <CylG args={[0.21, 0.21, 0.1, 10]} />
      <Flat color="#F4F1E8" />
    </mesh>
    <mesh position={[0, 0.13, 0.201]}>
      <planeGeometry args={[0.22, 0.12]} />
      <Flat color="#FFFFFF" />
    </mesh>
  </group>
);
export { Jar };

/** Shelf unit along Z (inner face toward the aisle at x = ±3.4). `cream` fills a section with jars. */
const SHELF_YS = [0.45, 1.45, 2.45, 3.45, 4.45];
const ShelfUnit: React.FC<{ x: number; side: 1 | -1; z0: number; z1: number; seed: string; cream?: [number, number] }> = ({ x, side, z0, z1, seed, cream }) => {
  const face = x - side * 0.6;
  const items: React.ReactNode[] = [];
  SHELF_YS.slice(0, 4).forEach((y, li) => {
    for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.5) {
      const k = `${seed}${li}:${z.toFixed(1)}`;
      const inCream = cream && z > cream[0] && z < cream[1];
      if (inCream) {
        items.push(<Jar key={k} position={[face + side * 0.32, y + 0.06, z]} rotation={[0, -side * Math.PI / 2, 0]} />);
      } else if (random(k) < 0.85) {
        const h = 0.4 + random(`${k}h`) * 0.4;
        const cols = ["#E8E4DA", "#8FB3D9", "#9CE07A", "#FFBA58", "#E86A5A", "#B58CFF", "#F4F1E8"];
        items.push(
          <mesh key={k} position={[face + side * 0.35, y + 0.06 + h / 2, z]} castShadow>
            <BoxG args={[0.4, h, 0.38]} />
            <Flat color={cols[Math.floor(random(`${k}c`) * cols.length)]} />
          </mesh>,
        );
      }
    }
  });
  return (
    <group>
      <mesh position={[x, 2.5, (z0 + z1) / 2]} castShadow receiveShadow>
        <BoxG args={[0.3, 5.0, z1 - z0]} />
        <Flat color="#C9D2DE" />
      </mesh>
      {SHELF_YS.map((y) => (
        <mesh key={y} position={[x - side * 0.35, y, (z0 + z1) / 2]} castShadow receiveShadow>
          <BoxG args={[1.0, 0.1, z1 - z0]} />
          <Flat color="#E8EEF5" />
        </mesh>
      ))}
      {items}
    </group>
  );
};

/** Bright, empty pharmacy: two shelf aisles (cream section on the right), counter, green cross. */
export const PHARMACY = { creamZ: [-3.2, 0.2] as [number, number], creamFace: 3.4, sign: [3.3, 4.25, -1.5] as V3 };
export const Pharmacy: React.FC = () => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <BoxG args={[26, 0.1, 22]} />
      <Flat color="#E3E8EC" />
    </mesh>
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} position={[-11 + i * 2, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.05, 22]} />
        <Flat color="#C9D2DE" />
      </mesh>
    ))}
    <mesh position={[0, 5, -8]} receiveShadow>
      <BoxG args={[26, 10, 0.3]} />
      <Flat color="#D6EAE2" />
    </mesh>
    {[-12, 12].map((x) => (
      <mesh key={x} position={[x, 5, 0]} receiveShadow>
        <BoxG args={[0.3, 10, 22]} />
        <Flat color="#CFE2DA" />
      </mesh>
    ))}
    {/* green cross */}
    <group position={[0, 7.4, -7.75]}>
      <mesh>
        <boxGeometry args={[0.7, 2.0, 0.2]} />
        <Glow color="#3CCB6A" />
      </mesh>
      <mesh>
        <boxGeometry args={[2.0, 0.7, 0.2]} />
        <Glow color="#3CCB6A" />
      </mesh>
      <Halo position={[0, 0, 0.3]} size={5} color="#5CFF8A" opacity={0.35} />
    </group>
    <CanvasPanel position={[0, 5.6, -7.82]} w={6} h={0.9} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = "#1E6A42";
      ctx.fillRect(0, 0, W, H);
      fitText(ctx, "PHARMACY", W / 2, H / 2 + H * 0.04, W * 0.9, H * 0.62, "#FFFFFF");
    }} />
    {/* counter */}
    <mesh position={[0, 0.9, -6.4]} castShadow receiveShadow>
      <BoxG args={[7, 1.8, 1.2]} />
      <Flat color="#2E5A6A" />
    </mesh>
    <mesh position={[0, 1.86, -6.4]} castShadow>
      <BoxG args={[7.2, 0.12, 1.4]} />
      <Flat color="#E8EEF5" />
    </mesh>
    <mesh position={[2, 2.3, -6.5]} castShadow>
      <BoxG args={[0.9, 0.8, 0.7]} />
      <Flat color="#2A2A30" />
    </mesh>
    <ShelfUnit x={4} side={1} z0={-5.4} z1={5} seed="shR" cream={PHARMACY.creamZ} />
    <ShelfUnit x={-4} side={-1} z0={-5.4} z1={5} seed="shL" />
    <ShelfUnit x={8.6} side={-1} z0={-5.4} z1={5} seed="shR2" />
    <ShelfUnit x={-8.6} side={1} z0={-5.4} z1={5} seed="shL2" />
    {/* the cream section header */}
    <CanvasPanel position={[PHARMACY.creamFace - 0.02, 5.25, (PHARMACY.creamZ[0] + PHARMACY.creamZ[1]) / 2]} rotation={[0, -Math.PI / 2, 0]} w={3.4} h={0.7} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = "#F2A6C0";
      ctx.fillRect(0, 0, W, H);
      fitText(ctx, "ANTI-AGING CREAM", W / 2, H / 2 + H * 0.04, W * 0.92, H * 0.6, "#5A1E3A");
    }} />
    {/* ceiling lights */}
    {[-6, 0, 6].map((z) => (
      <mesh key={z} position={[0, 9.8, z]}>
        <boxGeometry args={[1.2, 0.1, 4]} />
        <Glow color="#F4F8FF" />
      </mesh>
    ))}
  </group>
);

/** The "99% OFF" tag hanging on two strings; `drop` 0..1 swings it in from above. */
export const SaleSign: React.FC<{ position: V3; yaw: number; drop: number; t: number }> = ({ position, yaw, drop, t }) => {
  const k = ease(drop);
  const swing = drop >= 1 ? 0 : Math.sin(drop * 14) * (1 - drop) * 0.35;
  const y = (1 - k) * 2.2;
  return (
    <group position={[position[0], position[1] + y, position[2]]} rotation={[0, yaw, swing + Math.sin(t * 2) * 0.01]}>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.85, 0]}>
          <boxGeometry args={[0.02, 0.9, 0.02]} />
          <Flat color="#E8E4DA" />
        </mesh>
      ))}
      <CanvasPanel position={[0, 0, 0.01]} w={2.6} h={1.1} px={1024} draw={(ctx, W, H) => {
        ctx.fillStyle = "#E8342A";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "#FFE07A";
        ctx.lineWidth = H * 0.06;
        ctx.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
        fitText(ctx, "99% OFF", W / 2, H / 2 + H * 0.05, W * 0.84, H * 0.66, "#FFE07A");
      }} />
    </group>
  );
};

/** A wire basket overflowing with cream jars. */
export const JarBin: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.75, 0.7, Math.sin(a) * 0.75]}>
          <boxGeometry args={[0.04, 1.4, 0.04]} />
          <Flat color="#8A8E98" />
        </mesh>
      );
    })}
    {[0.05, 1.38].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.75, 0.04, 4, 20]} />
        <Flat color="#8A8E98" />
      </mesh>
    ))}
    {Array.from({ length: 16 }, (_, i) => (
      <Jar
        key={`j${i}`}
        position={[(random(`bj${i}x`) - 0.5) * 1.0, 1.2 + random(`bj${i}y`) * 0.45, (random(`bj${i}z`) - 0.5) * 1.0]}
        rotation={[random(`bj${i}a`) * 2, random(`bj${i}b`) * 3, random(`bj${i}c`) * 2]}
      />
    ))}
  </group>
);

// ================================================================ year 1: snow, prams, the care home, the cemetery

/** A pram facing +Z with a baby in it. The handle grips are at local (±0.32, 1.75, -1.05). */
export const PRAM_HANDLE: V3 = [0, 1.75, -1.05];
export const Pram: React.FC<{ position: V3; yaw?: number; color?: string; t?: number; seed?: string }> = ({ position, yaw = 0, color = "#2E5A6A", t = 0, seed = "pram" }) => {
  const spin = t * 6;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 1.05, 0]} castShadow>
        <BoxG args={[0.85, 0.65, 1.3]} />
        <Flat color={color} />
      </mesh>
      {/* hood */}
      <mesh position={[0, 1.38, -0.32]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.86, 10, 1, false, 0, Math.PI]} />
        <Flat color={color} side={THREE.DoubleSide} />
      </mesh>
      {/* baby: blanket and head */}
      <mesh position={[0, 1.4, 0.2]}>
        <BoxG args={[0.6, 0.12, 0.7]} />
        <Flat color={random(seed) < 0.5 ? "#F6C6D8" : "#BFE3FF"} />
      </mesh>
      <mesh position={[0, 1.48, -0.18]}>
        <IcoG args={[0.17, 1]} />
        <Flat color="#E8B48E" />
      </mesh>
      {/* frame and handle */}
      {[-0.32, 0.32].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.42, -0.85]} rotation={[0.55, 0, 0]}>
            <CylG args={[0.035, 0.035, 0.9, 6]} />
            <Flat color="#C9D2DE" />
          </mesh>
          <mesh position={[x, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <CylG args={[0.03, 0.03, 1.2, 6]} />
            <Flat color="#C9D2DE" />
          </mesh>
        </group>
      ))}
      <mesh position={PRAM_HANDLE} rotation={[0, 0, Math.PI / 2]}>
        <CylG args={[0.05, 0.05, 0.8, 6]} />
        <Flat color="#2A2A30" />
      </mesh>
      {[-0.42, 0.42].flatMap((x) =>
        [-0.5, 0.5].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.28, z]} rotation={[spin, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <CylG args={[0.28, 0.28, 0.1, 10]} />
              <Flat color="#2A2A30" />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <CylG args={[0.1, 0.1, 0.12, 6]} />
              <Flat color="#C9D2DE" />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

/** Window grid on a facade facing +Z at z, seeded lit/unlit panes. */
export const WindowGrid: React.FC<{ x0: number; x1: number; y0: number; y1: number; z: number; cols: number; rows: number; w?: number; h?: number; seed: string; lit?: number; unlit?: string }> = ({ x0, x1, y0, y1, z, cols, rows, w = 1.2, h = 1.4, seed, lit = 0.5, unlit = P.windowUnlit }) => (
  <group>
    {Array.from({ length: cols * rows }, (_, i) => {
      const cx = x0 + ((i % cols) + 0.5) * ((x1 - x0) / cols);
      const cy = y0 + (Math.floor(i / cols) + 0.5) * ((y1 - y0) / rows);
      const on = random(`${seed}${i}`) < lit;
      return (
        <mesh key={i} position={[cx, cy, z]}>
          <planeGeometry args={[w, h]} />
          {on ? <Glow color={P.windowLit} /> : <Flat color={unlit} />}
        </mesh>
      );
    })}
  </group>
);

/** Snowy hospital front: window grid, entrance canopy, glowing doors, MATERNITY sign, a blue H. Front face z = 0. */
export const Hospital: React.FC = () => (
  <group>
    <mesh position={[0, 10, -7]} castShadow receiveShadow>
      <BoxG args={[40, 20, 14]} />
      <Flat color="#D8DEE6" />
    </mesh>
    <mesh position={[0, 20.25, -7]}>
      <BoxG args={[40.4, 0.5, 14.4]} />
      <Flat color="#F2F6FA" />
    </mesh>
    <WindowGrid x0={-19} x1={19} y0={7.5} y1={19} z={0.02} cols={12} rows={4} w={1.6} h={1.6} seed="hosp" lit={0.55} />
    <WindowGrid x0={-19} x1={-6} y0={1.5} y1={5.5} z={0.02} cols={4} rows={1} w={1.8} h={2} seed="hospL" lit={0.7} />
    <WindowGrid x0={6} x1={19} y0={1.5} y1={5.5} z={0.02} cols={4} rows={1} w={1.8} h={2} seed="hospR" lit={0.7} />
    {/* doors */}
    <mesh position={[0, 2.3, 0.03]}>
      <planeGeometry args={[5, 4.6]} />
      <Glow color="#CFEFFF" />
    </mesh>
    <mesh position={[0, 2.3, 0.05]}>
      <boxGeometry args={[0.12, 4.6, 0.04]} />
      <Flat color="#5A6270" />
    </mesh>
    <Halo position={[0, 2.3, 0.6]} size={9} color="#CFEFFF" opacity={0.3} />
    {/* canopy */}
    <mesh position={[0, 5.4, 2.4]} castShadow receiveShadow>
      <BoxG args={[9, 0.45, 4.8]} />
      <Flat color="#566270" />
    </mesh>
    <mesh position={[0, 5.72, 2.4]}>
      <BoxG args={[9.1, 0.22, 4.9]} />
      <Flat color="#F2F6FA" />
    </mesh>
    {[-4.1, 4.1].map((x) => (
      <mesh key={x} position={[x, 2.7, 4.5]} castShadow>
        <BoxG args={[0.3, 5.4, 0.3]} />
        <Flat color="#566270" />
      </mesh>
    ))}
    <CanvasPanel position={[0, 6.85, 0.05]} w={8.4} h={1.3} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = "#F6C6D8";
      ctx.fillRect(0, 0, W, H);
      fitText(ctx, "MATERNITY", W / 2, H / 2 + H * 0.04, W * 0.9, H * 0.66, "#7A1E4A");
    }} />
    <group position={[14, 22.6, -0.5]}>
      <CanvasPanel position={[0, 0, 0]} w={3.6} h={3.6} px={256} draw={(ctx, W, H) => {
        ctx.fillStyle = "#1F5FC8";
        ctx.fillRect(0, 0, W, H);
        fitText(ctx, "H", W / 2, H / 2 + H * 0.05, W * 0.8, H * 0.82, "#FFFFFF");
      }} />
      <Halo position={[0, 0, 0.3]} size={7} color="#6FB8FF" opacity={0.3} />
      <mesh position={[0, -2.4, -0.2]}>
        <BoxG args={[0.3, 1.6, 0.3]} />
        <Flat color="#566270" />
      </mesh>
    </group>
    {/* path, snow banks */}
    <mesh position={[0, 0.01, 18]} receiveShadow>
      <boxGeometry args={[6, 0.04, 36]} />
      <Flat color="#7A8294" />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 3.6, 0.2, 18]} scale={[1, 0.35, 1]}>
        <BoxG args={[1.4, 1.1, 36]} />
        <Flat color="#F2F6FA" />
      </mesh>
    ))}
  </group>
);

/** A painted sign board on two posts (front faces +Z); `bg`/`fg` colours, text shrunk to fit. */
export const PostSign: React.FC<{ position: V3; yaw?: number; w: number; h: number; lines: string[]; bg: string; fg: string; postH?: number; snow?: boolean }> = ({ position, yaw = 0, w, h, lines, bg, fg, postH = 2.0, snow = false }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * (w / 2 - 0.3), (postH + h) / 2, -0.12]} castShadow>
        <BoxG args={[0.22, postH + h, 0.22]} />
        <Flat color="#6A4A34" />
      </mesh>
    ))}
    <mesh position={[0, postH + h / 2, -0.06]} castShadow>
      <BoxG args={[w + 0.2, h + 0.2, 0.12]} />
      <Flat color="#4A3428" />
    </mesh>
    <CanvasPanel position={[0, postH + h / 2, 0.01]} w={w} h={h} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const n = lines.length;
      lines.forEach((l, i) => fitText(ctx, l, W / 2, (H * (i + 0.5)) / n + H * 0.03, W * 0.9, (H / n) * 0.6, fg));
    }} />
    {snow ? (
      <mesh position={[0, postH + h + 0.16, -0.06]}>
        <BoxG args={[w + 0.3, 0.16, 0.3]} />
        <Flat color="#F2F6FA" />
      </mesh>
    ) : null}
  </group>
);

/** A two-storey care home with a pitched roof (front face z = 0), snow on the roof. */
export const CareHome: React.FC = () => (
  <group>
    <mesh position={[0, 5, -6]} castShadow receiveShadow>
      <BoxG args={[26, 10, 12]} />
      <Flat color="#E8D6B4" />
    </mesh>
    <mesh position={[0, 13.6, -6]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[7.2, 7.2, 27, 3, 1, false, Math.PI / 2, Math.PI * 2]} />
      <Flat color="#8A3A3A" />
    </mesh>
    <WindowGrid x0={-12} x1={12} y0={1.2} y1={9.4} z={0.02} cols={8} rows={2} w={1.6} h={2.0} seed="care" lit={0.65} />
    <mesh position={[0, 1.8, 0.04]}>
      <planeGeometry args={[2.4, 3.6]} />
      <Flat color="#5A3E2E" />
    </mesh>
  </group>
);

/** Rounded gravestone with a snow cap. */
const Gravestone: React.FC<{ position: V3; yaw?: number; h?: number }> = ({ position, yaw = 0, h = 1.8 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, h / 2 - 0.3, 0]} castShadow receiveShadow>
      <BoxG args={[1.4, h - 0.6, 0.35]} />
      <Flat color="#8A8E98" />
    </mesh>
    <mesh position={[0, h - 0.6, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.7, 0.7, 0.35, 12, 1, false, -Math.PI / 2, Math.PI]} />
      <Flat color="#8A8E98" />
    </mesh>
    <mesh position={[0, h + 0.08, 0]} scale={[1, 0.3, 1]}>
      <IcoG args={[0.55, 1]} />
      <Flat color="#F2F6FA" />
    </mesh>
  </group>
);

/** A bare winter tree. */
export const BareTree: React.FC<{ position: V3; scale?: number; seed?: string }> = ({ position, scale = 1, seed = "bare" }) => (
  <group position={position} scale={scale} rotation={[0, random(seed) * 6, 0]}>
    <mesh position={[0, 2.5, 0]} castShadow>
      <CylG args={[0.18, 0.32, 5, 6]} />
      <Flat color="#4A3428" />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + random(`${seed}${i}`);
      return (
        <mesh key={i} position={[Math.cos(a) * 0.6, 4.2 + (i % 3) * 0.5, Math.sin(a) * 0.6]} rotation={[Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]} castShadow>
          <CylG args={[0.05, 0.11, 1.8, 5]} />
          <Flat color="#4A3428" />
        </mesh>
      );
    })}
  </group>
);

/** Snowy cemetery: iron fence with a chained gate (CLOSED), gravestones, bare trees. Fence line at z = 0. */
export const Cemetery: React.FC = () => (
  <group>
    {Array.from({ length: 40 }, (_, i) => {
      const x = -20 + i;
      if (Math.abs(x) < 1.8) return null;
      return (
        <mesh key={i} position={[x, 1.3, 0]} castShadow>
          <boxGeometry args={[0.1, 2.6, 0.1]} />
          <Flat color="#22262E" />
        </mesh>
      );
    })}
    {[0.5, 2.3].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <boxGeometry args={[40, 0.12, 0.12]} />
        <Flat color="#22262E" />
      </mesh>
    ))}
    {[-1.9, 1.9].map((x) => (
      <group key={x} position={[x, 0, 0]}>
        <mesh position={[0, 1.8, 0]} castShadow>
          <BoxG args={[0.5, 3.6, 0.5]} />
          <Flat color="#6A6E78" />
        </mesh>
        <mesh position={[0, 3.75, 0]} scale={[1, 0.35, 1]}>
          <IcoG args={[0.4, 1]} />
          <Flat color="#F2F6FA" />
        </mesh>
      </group>
    ))}
    {/* the gate: two leaves of bars, a chain and padlock */}
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={`g${i}`} position={[-1.5 + i * 0.27, 1.4, 0.05]}>
        <boxGeometry args={[0.07, 2.8, 0.07]} />
        <Flat color="#1A1D24" />
      </mesh>
    ))}
    {[0.6, 2.5].map((y) => (
      <mesh key={`gb${y}`} position={[0, y, 0.05]}>
        <boxGeometry args={[3.2, 0.1, 0.08]} />
        <Flat color="#1A1D24" />
      </mesh>
    ))}
    {[-0.6, -0.3, 0, 0.3, 0.6].map((x, i) => (
      <mesh key={`c${i}`} position={[x, 1.55 + (i % 2) * 0.05, 0.14]} rotation={[0, 0, i % 2 ? 0.4 : -0.4]}>
        <torusGeometry args={[0.1, 0.03, 4, 8]} />
        <Flat color="#8A8E98" />
      </mesh>
    ))}
    <mesh position={[0, 1.35, 0.18]}>
      <BoxG args={[0.3, 0.32, 0.12]} />
      <Flat color="#C9A43A" />
    </mesh>
    <CanvasPanel position={[0, 2.1, 0.2]} w={2.2} h={0.8} px={512} draw={(ctx, W, H) => {
      ctx.fillStyle = "#F4F1E8";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#C8372D";
      ctx.lineWidth = H * 0.08;
      ctx.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
      fitText(ctx, "CLOSED", W / 2, H / 2 + H * 0.05, W * 0.8, H * 0.62, "#C8372D");
    }} />
    {Array.from({ length: 18 }, (_, i) => {
      const row = Math.floor(i / 6);
      const x = -12 + (i % 6) * 4.6 + (row % 2) * 2 + (random(`gs${i}`) - 0.5) * 0.8;
      if (Math.abs(x) < 2.2 && row === 0) return null;
      return <Gravestone key={`s${i}`} position={[x, 0, -4 - row * 4.5]} yaw={(random(`gy${i}`) - 0.5) * 0.3} h={1.6 + random(`gh${i}`) * 0.6} />;
    })}
    {[-16, -7, 9, 17].map((x, i) => (
      <BareTree key={x} position={[x, 0, -10 - (i % 2) * 6]} scale={1.6 + (i % 2) * 0.4} seed={`bt${i}`} />
    ))}
  </group>
);

/** A park/garden bench (seat top at `seatY`), facing +Z. */
export const Bench: React.FC<{ position: V3; yaw?: number; seatY?: number; w?: number; snow?: boolean }> = ({ position, yaw = 0, seatY = 1.0, w = 3.2, snow = false }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, seatY - 0.08, 0]} castShadow receiveShadow>
      <BoxG args={[w, 0.16, 1.1]} />
      <Flat color="#7A5236" />
    </mesh>
    <mesh position={[0, seatY + 0.6, -0.5]} rotation={[-0.15, 0, 0]} castShadow>
      <BoxG args={[w, 0.9, 0.12]} />
      <Flat color="#7A5236" />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * (w / 2 - 0.2), (seatY - 0.16) / 2, 0]} castShadow>
        <BoxG args={[0.14, seatY - 0.16, 1.0]} />
        <Flat color="#2A2A30" />
      </mesh>
    ))}
    {snow ? (
      <mesh position={[0, seatY + 1.08, -0.56]}>
        <BoxG args={[w, 0.1, 0.22]} />
        <Flat color="#F2F6FA" />
      </mesh>
    ) : null}
  </group>
);

/** A spade leaning back at `lean` radians. */
export const Spade: React.FC<{ position: V3; lean?: number; yaw?: number }> = ({ position, lean = 0.25, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, lean]}>
    <mesh position={[0, 1.6, 0]} castShadow>
      <CylG args={[0.05, 0.05, 2.6, 6]} />
      <Flat color="#8A5A3A" />
    </mesh>
    <mesh position={[0, 2.95, 0]} rotation={[0, 0, Math.PI / 2]}>
      <CylG args={[0.05, 0.05, 0.4, 6]} />
      <Flat color="#2A2A30" />
    </mesh>
    <mesh position={[0, 0.25, 0]} castShadow>
      <BoxG args={[0.5, 0.6, 0.06]} />
      <Flat color="#8A8E98" />
    </mesh>
  </group>
);

// ================================================================ year 20: crowds and the estate agent

export type CrowdSpot = { x: number; z: number; y?: number; yaw?: number; seed: number };

const tmpO = new THREE.Object3D();
/**
 * Thousands of cheap people (instanced): legs, jacket, head, hair, with seeded crowdLook colours.
 * `scale` 1 = hero size. Each figure bobs gently (or walks with `walk`).
 */
export const CrowdField: React.FC<{ spots: CrowdSpot[]; t: number; scale?: number; walk?: number; castShadow?: boolean }> = ({ spots, t, scale = 1, walk = 0, castShadow = false }) => {
  const legs = useRef<THREE.InstancedMesh>(null);
  const body = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const hair = useRef<THREE.InstancedMesh>(null);
  const looks = useMemo(() => spots.map((s) => youngLook(s.seed)), [spots]);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    spots.forEach((s, i) => {
      const ph = random(`cf${s.seed}`) * 6.28;
      const bob = walk ? Math.abs(Math.sin(t * 5 * walk + ph)) * 0.12 : Math.max(0, Math.sin(t * 2.2 + ph)) * 0.05;
      const sway = Math.sin(t * 1.6 + ph) * 0.05;
      const y0 = s.y ?? 0;
      const place = (m: THREE.InstancedMesh | null, y: number, sx: number, sy: number, sz: number, color: string) => {
        if (!m) return;
        tmpO.position.set(s.x, y0 + (y + bob) * scale, s.z);
        tmpO.rotation.set(0, s.yaw ?? 0, sway);
        tmpO.scale.set(sx * scale, sy * scale, sz * scale);
        tmpO.updateMatrix();
        m.setMatrixAt(i, tmpO.matrix);
        m.setColorAt(i, c.set(color));
      };
      const l = looks[i];
      place(legs.current, 0.78, 1.0, 1.56, 0.55, l.jeans);
      place(body.current, 2.15, 1.42, 1.3, 0.74, l.jacket);
      place(head.current, 3.5, 1, 1.05, 0.95, l.skin);
      place(hair.current, 4.02, 1.25, 0.4, 1.22, l.hair);
    });
    for (const m of [legs.current, body.current, head.current, hair.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });
  const n = spots.length;
  return (
    <group>
      {[legs, body, hair].map((r, i) => (
        <instancedMesh key={`${i}:${n}`} ref={r} args={[undefined, undefined, n]} castShadow={castShadow} receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
      ))}
      <instancedMesh key={`h:${n}`} ref={head} args={[undefined, undefined, n]} castShadow={castShadow}>
        <icosahedronGeometry args={[0.66, 1]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
    </group>
  );
};

/** Grid of crowd spots over a rectangle, jittered (spacing in world units). */
export const crowdSpots = (x0: number, x1: number, z0: number, z1: number, gap: number, seed: string, y = 0, skip?: (x: number, z: number) => boolean): CrowdSpot[] => {
  const out: CrowdSpot[] = [];
  let i = 0;
  for (let x = x0; x <= x1; x += gap)
    for (let z = z0; z <= z1; z += gap * 0.8) {
      i++;
      const jx = x + (random(`${seed}x${i}`) - 0.5) * gap * 0.35;
      const jz = z + (random(`${seed}z${i}`) - 0.5) * gap * 0.3;
      if (skip?.(jx, jz)) continue;
      out.push({ x: jx, z: jz, y, yaw: (random(`${seed}y${i}`) - 0.5) * 2.4, seed: Math.floor(random(`${seed}s${i}`) * 100000) });
    }
  return out;
};

/** A listing card: picture on top, title, price. */
export const drawListing = (title: string, price: string, pic: "flat" | "shed" | "parking" | "cupboard" | "tent") => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#FBFAF6";
  ctx.fillRect(0, 0, W, H);
  const ph = H * 0.55;
  ctx.fillStyle = "#DCE6F0";
  ctx.fillRect(W * 0.06, H * 0.05, W * 0.88, ph);
  const px = W * 0.06;
  const py = H * 0.05;
  const pw = W * 0.88;
  ctx.save();
  ctx.translate(px, py);
  if (pic === "flat") {
    // a tiny room: a bed squeezed wall to wall, one small window
    ctx.fillStyle = "#E8D6B4";
    ctx.fillRect(pw * 0.08, ph * 0.12, pw * 0.84, ph * 0.8);
    ctx.fillStyle = "#8FB3D9";
    ctx.fillRect(pw * 0.62, ph * 0.2, pw * 0.16, ph * 0.18);
    ctx.fillStyle = "#5A7AB0";
    ctx.fillRect(pw * 0.08, ph * 0.55, pw * 0.84, ph * 0.37);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(pw * 0.1, ph * 0.5, pw * 0.2, ph * 0.12);
  } else if (pic === "shed") {
    ctx.fillStyle = "#8A5A3A";
    ctx.fillRect(pw * 0.3, ph * 0.4, pw * 0.4, ph * 0.5);
    ctx.beginPath();
    ctx.moveTo(pw * 0.25, ph * 0.42);
    ctx.lineTo(pw * 0.5, ph * 0.18);
    ctx.lineTo(pw * 0.75, ph * 0.42);
    ctx.fill();
  } else if (pic === "parking") {
    ctx.fillStyle = "#4A5468";
    ctx.fillRect(pw * 0.1, ph * 0.2, pw * 0.8, ph * 0.7);
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = pw * 0.02;
    ctx.strokeRect(pw * 0.3, ph * 0.3, pw * 0.4, ph * 0.55);
    fitText(ctx, "P", pw / 2, ph * 0.58, pw * 0.3, ph * 0.4, "#FFFFFF");
  } else if (pic === "cupboard") {
    ctx.fillStyle = "#C9A46A";
    ctx.fillRect(pw * 0.36, ph * 0.12, pw * 0.28, ph * 0.8);
    ctx.fillStyle = "#2A2A30";
    ctx.fillRect(pw * 0.58, ph * 0.5, pw * 0.03, ph * 0.08);
  } else {
    ctx.fillStyle = "#566270";
    ctx.fillRect(0, ph * 0.75, pw, ph * 0.25);
    ctx.fillStyle = "#E8862A";
    ctx.beginPath();
    ctx.moveTo(pw * 0.3, ph * 0.75);
    ctx.lineTo(pw * 0.5, ph * 0.35);
    ctx.lineTo(pw * 0.7, ph * 0.75);
    ctx.fill();
  }
  ctx.restore();
  fitText(ctx, title, W / 2, H * 0.7, W * 0.86, H * 0.11, "#1D274B");
  fitText(ctx, price, W / 2, H * 0.86, W * 0.9, H * 0.16, "#C8372D");
};

/** Estate agent shop front (front face z = 0): fascia sign, window full of listing cards. Main card centred at MAIN. */
export const AGENT = { main: [0, 4.2, -0.12] as V3, mainW: 4.0, mainH: 3.4 };
export const EstateAgent: React.FC = () => (
  <group>
    <mesh position={[0, 6.5, -1.9]} castShadow receiveShadow>
      <BoxG args={[17, 13, 3]} />
      <Flat color="#1D274B" />
    </mesh>
    <mesh position={[0, 3.7, -0.35]}>
      <planeGeometry args={[14, 6.6]} />
      <Flat color="#2A2F48" />
    </mesh>
    <CanvasPanel position={[0, 9.6, -0.38]} w={12} h={1.6} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = "#FFBA58";
      ctx.fillRect(0, 0, W, H);
      fitText(ctx, "ESTATE AGENT", W / 2, H / 2 + H * 0.04, W * 0.9, H * 0.6, "#1D274B");
    }} />
    <CanvasPanel position={AGENT.main} w={AGENT.mainW} h={AGENT.mainH} px={768} draw={drawListing("1-BED FLAT", "£4,000,000", "flat")} />
    {(
      [
        [-4.9, 5.4, "PARKING SPACE", "£950,000", "parking"],
        [4.9, 5.4, "GARDEN SHED", "£1,800,000", "shed"],
        [-4.9, 2.0, "CUPBOARD", "£600,000", "cupboard"],
        [4.9, 2.0, "ROOF TENT", "£350,000", "tent"],
      ] as const
    ).map(([x, y, t, p, pic]) => (
      <CanvasPanel key={t} position={[x, y, -0.2]} w={3.2} h={2.7} px={512} draw={drawListing(t, p, pic)} />
    ))}
    {/* window frame and glass glints */}
    {[
      [0, 7.1, 14.4, 0.3],
      [0, 0.3, 14.4, 0.6],
      [-7.1, 3.7, 0.3, 7.0],
      [7.1, 3.7, 0.3, 7.0],
    ].map(([x, y, w, h], i) => (
      <mesh key={i} position={[x, y, 0.05]} castShadow>
        <BoxG args={[w, h, 0.3]} />
        <Flat color="#E8E4DA" />
      </mesh>
    ))}
    {[-4, 2.5].map((x) => (
      <mesh key={x} position={[x, 3.8, 0.0]} rotation={[0, 0, 0.6]}>
        <planeGeometry args={[0.35, 9]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.08} depthWrite={false} toneMapped={false} />
      </mesh>
    ))}
  </group>
);

// ================================================================ year 80: the garden, the pension office, the office

/** An autumn tree (orange/yellow crown). */
export const AutumnTree: React.FC<{ position: V3; scale?: number; seed?: string }> = ({ position, scale = 1, seed = "aut" }) => (
  <group position={position} scale={scale} rotation={[0, random(seed) * 6, 0]}>
    <mesh position={[0, 1.5, 0]} castShadow>
      <CylG args={[0.2, 0.3, 3, 6]} />
      <Flat color={P.bark} />
    </mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[(random(`${seed}x${i}`) - 0.5) * 1.3, 3.4 + i * 0.6, (random(`${seed}z${i}`) - 0.5) * 1.3]} castShadow>
        <IcoG args={[1.4 - i * 0.25, 1]} />
        <Flat color={["#D9822B", "#E8B13A", "#C8562A"][i]} />
      </mesh>
    ))}
  </group>
);

/** Tripod camera facing +Z (lens at y ≈ 3.7), with a blinking self-timer light. */
export const TripodCamera: React.FC<{ position: V3; yaw?: number; blink?: boolean; flash?: number }> = ({ position, yaw = 0, blink = false, flash = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.sin(a) * 0.35, 1.6, Math.cos(a) * 0.35]} rotation={[Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2]} castShadow>
          <CylG args={[0.035, 0.035, 3.3, 5]} />
          <Flat color="#2A2A30" />
        </mesh>
      );
    })}
    <mesh position={[0, 3.6, 0]} castShadow>
      <BoxG args={[0.9, 0.6, 0.5]} />
      <Flat color="#1A1A22" />
    </mesh>
    <mesh position={[0, 3.6, 0.38]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <CylG args={[0.2, 0.22, 0.35, 10]} />
      <Flat color="#2A2A30" />
    </mesh>
    <mesh position={[0.3, 3.82, 0.26]}>
      <boxGeometry args={[0.1, 0.1, 0.02]} />
      {blink ? <Glow color="#FF3A2A" /> : <Flat color="#5A1A1A" />}
    </mesh>
    {blink ? <Halo position={[0.3, 3.82, 0.3]} size={0.6} color="#FF3A2A" opacity={0.6} /> : null}
    {flash > 0 ? <Halo position={[0, 3.6, 0.6]} size={6 * flash} color="#FFFFFF" opacity={flash} /> : null}
  </group>
);

/** A civic building in the rain (front face z = 0): columns, steps, PENSION OFFICE sign; `board` 0..1 slams on the CLOSED FOREVER board. */
export const PensionOffice: React.FC<{ board: number }> = ({ board }) => {
  const k = clamp01(board);
  const drop = (1 - ease(k)) * 6;
  const bounce = k >= 1 ? 0 : Math.abs(Math.sin(k * 9)) * (1 - k) * 0.25;
  return (
    <group>
      <mesh position={[0, 6, -5]} castShadow receiveShadow>
        <BoxG args={[22, 12, 10]} />
        <Flat color="#9C9488" />
      </mesh>
      <mesh position={[0, 9.4, 1.4]} castShadow>
        <BoxG args={[16, 1.4, 3.2]} />
        <Flat color="#B0A898" />
      </mesh>
      <CanvasPanel position={[0, 9.4, 3.02]} w={12} h={1.0} px={1024} draw={(ctx, W, H) => {
        ctx.fillStyle = "#B0A898";
        ctx.fillRect(0, 0, W, H);
        fitText(ctx, "PENSION OFFICE", W / 2, H / 2 + H * 0.05, W * 0.9, H * 0.7, "#2A2A30");
      }} />
      {[-6.5, -3.0, 3.0, 6.5].map((x) => (
        <mesh key={x} position={[x, 4.6, 2.2]} castShadow>
          <CylG args={[0.45, 0.5, 7.9, 10]} />
          <Flat color="#C9C2B4" />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.15 + i * 0.3, 3.4 - i * 0.6]} receiveShadow castShadow>
          <BoxG args={[16 - i * 0.6, 0.3, 1.2 + i * 0.0]} />
          <Flat color="#B0A898" />
        </mesh>
      ))}
      <mesh position={[0, 0.45, 1.4]} receiveShadow>
        <BoxG args={[15, 0.9, 3]} />
        <Flat color="#A8A090" />
      </mesh>
      {/* doors */}
      <mesh position={[0, 3.5, 0.02]}>
        <planeGeometry args={[3.4, 5.2]} />
        <Flat color="#4A3428" />
      </mesh>
      <mesh position={[0, 3.5, 0.04]}>
        <boxGeometry args={[0.08, 5.2, 0.04]} />
        <Flat color="#2A1E18" />
      </mesh>
      <WindowGrid x0={-10.5} x1={-8} y0={2} y1={10} z={0.02} cols={1} rows={3} w={1.6} h={1.8} seed="poL" lit={0.2} />
      <WindowGrid x0={8} x1={10.5} y0={2} y1={10} z={0.02} cols={1} rows={3} w={1.6} h={1.8} seed="poR" lit={0.2} />
      {/* the board */}
      <group position={[0, 3.9 + drop + bounce, 0.25]} rotation={[0, 0, -0.12]}>
        {[-2.4, 2.4].map((x) => (
          <mesh key={x} position={[x, 0, 0.08]}>
            <IcoG args={[0.09, 0]} />
            <Flat color="#C9C2B4" />
          </mesh>
        ))}
        <mesh position={[0, 0, -0.04]} castShadow>
          <BoxG args={[5.8, 1.9, 0.1]} />
          <Flat color="#8A5A3A" />
        </mesh>
        <CanvasPanel position={[0, 0, 0.02]} w={5.5} h={1.65} px={1024} draw={(ctx, W, H) => {
          ctx.fillStyle = "#C8372D";
          ctx.fillRect(0, 0, W, H);
          fitText(ctx, "CLOSED FOREVER", W / 2, H / 2 + H * 0.05, W * 0.9, H * 0.6, "#FFFFFF");
        }} />
      </group>
    </group>
  );
};

/** Puddles on the ground (rain shots). */
export const Puddles: React.FC<{ area: [number, number, number, number]; count?: number; seed?: string; y?: number }> = ({ area, count = 10, seed = "pud", y = 0.02 }) => (
  <group>
    {Array.from({ length: count }, (_, i) => (
      <mesh key={i} position={[area[0] + random(`${seed}x${i}`) * (area[1] - area[0]), y, area[2] + random(`${seed}z${i}`) * (area[3] - area[2])]} rotation={[-Math.PI / 2, 0, random(`${seed}r${i}`) * 3]} scale={[1.6, 1, 1]}>
        <CircleG args={[0.6 + random(`${seed}s${i}`) * 1.0, 10]} />
        <meshLambertMaterial color="#5A6E8A" flatShading />
      </mesh>
    ))}
  </group>
);

/** Office corner for "80 years at work": desk (top 1.6), monitor to the side, paper stacks, banner wall, rainy window. */
export const WORKDESK = { top: 1.6, z: 1.2, chair: [0, 0, -0.4] as V3 };
export const WorkOffice: React.FC<{ t: number; seatTop?: number }> = ({ t, seatTop = 1.175 }) => (
  <group>
    <mesh position={[0, -0.05, 2]} receiveShadow>
      <BoxG args={[20, 0.1, 14]} />
      <Flat color="#4A5468" />
    </mesh>
    <WindowWall z={-4} x0={-10} x1={10} h={10} wx={-5.2} wy={4.6} ww={3.6} wh={3.4} color="#7A8294" frame="#C9D2DE" />
    <CanvasPanel position={[0.4, 5.5, -3.82]} w={5.4} h={2.2} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = "#FFBA58";
      ctx.fillRect(0, 0, W, H);
      fitText(ctx, "HAPPY 80 YEARS", W / 2, H * 0.3, W * 0.9, H * 0.36, "#1D274B");
      fitText(ctx, "AT WORK!", W / 2, H * 0.72, W * 0.9, H * 0.36, "#C8372D");
    }} />
    <Bunting from={[-3.4, 6.8, -3.7]} to={[6.2, 6.8, -3.7]} count={12} sag={0.4} size={0.5} />
    {/* desk */}
    <mesh position={[0, WORKDESK.top - 0.08, WORKDESK.z]} castShadow receiveShadow>
      <BoxG args={[5.6, 0.16, 2.2]} />
      <Flat color="#C9C2B4" />
    </mesh>
    {[-2.6, 2.6].map((x) => (
      <mesh key={x} position={[x, (WORKDESK.top - 0.16) / 2, WORKDESK.z]} castShadow>
        <BoxG args={[0.16, WORKDESK.top - 0.16, 2.0]} />
        <Flat color="#5A6270" />
      </mesh>
    ))}
    {/* monitor to the left, angled toward the chair */}
    <group position={[-2.0, WORKDESK.top, WORKDESK.z - 0.2]} rotation={[0, 0.9, 0]}>
      <mesh position={[0, 0.5, 0]}>
        <BoxG args={[0.2, 1.0, 0.2]} />
        <Flat color="#2A2A30" />
      </mesh>
      <mesh position={[0, 1.35, 0]} castShadow>
        <BoxG args={[1.9, 1.2, 0.12]} />
        <Flat color="#1A1A22" />
      </mesh>
      <mesh position={[0, 1.35, -0.07]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.7, 1.0]} />
        <Glow color="#8FB3D9" />
      </mesh>
    </group>
    {/* paper towers */}
    {[
      [1.6, 1.4, 0.0],
      [2.2, 2.2, 0.15],
      [1.0, 0.8, -0.1],
    ].map(([x, h, r], i) => (
      <mesh key={i} position={[x, WORKDESK.top + h / 2, WORKDESK.z - 0.4 + i * 0.25]} rotation={[0, r, 0]} castShadow>
        <BoxG args={[0.75, h, 0.95]} />
        <Flat color="#F4F1E8" />
      </mesh>
    ))}
    {/* a tiny cake with one candle */}
    <group position={[-0.6, WORKDESK.top, WORKDESK.z + 0.55]}>
      <Cake position={[0, 0, 0]} scale={0.22} t={t} candles={false} />
      <mesh position={[0, 0.3, 0]}>
        <CylG args={[0.03, 0.03, 0.3, 6]} />
        <Flat color="#7FE8FF" />
      </mesh>
      <Flame position={[0, 0.45, 0]} t={t} seed="office" size={0.7} halo={0.5} />
    </group>
    {/* chair back behind him */}
    <mesh position={[0, seatTop + 1.2, WORKDESK.chair[2] - 0.75]} castShadow>
      <BoxG args={[1.8, 2.2, 0.25]} />
      <Flat color="#2A2A30" />
    </mesh>
    <mesh position={[0, seatTop - 0.125, WORKDESK.chair[2]]} castShadow>
      <BoxG args={[1.8, 0.25, 1.6]} />
      <Flat color="#2A2A30" />
    </mesh>
    <mesh position={[0, (seatTop - 0.25) / 2, WORKDESK.chair[2]]}>
      <CylG args={[0.12, 0.12, seatTop - 0.25, 6]} />
      <Flat color="#5A6270" />
    </mesh>
    {/* the rainy city outside */}
    {[-12, -6, -1].map((x, i) => (
      <mesh key={i} position={[x, 8, -26 - i * 3]}>
        <BoxG args={[5, 16 + i * 4, 5]} />
        <Flat color="#5A6270" />
      </mesh>
    ))}
  </group>
);

// ================================================================ year 500: safety gear, the crossing

/** Bubble pattern texture (shared). */
let bubbleTex: THREE.CanvasTexture | null = null;
const bubbleMap = () => {
  if (bubbleTex) return bubbleTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(220,238,255,0.55)";
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const cx = 16 + x * 32 + (y % 2) * 16;
      const cy = 16 + y * 32;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,1)";
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  bubbleTex = new THREE.CanvasTexture(c);
  bubbleTex.colorSpace = THREE.SRGBColorSpace;
  return bubbleTex;
};

const WRAP = ["pelvis", "torso", "lUpperArm", "rUpperArm", "lForearm", "rForearm", "lThigh", "rThigh", "lShin", "rShin"];
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const HELMET = new THREE.SphereGeometry(0.8, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);
/**
 * Safety gear drawn on the hero's own body transforms: a hard helmet (any colour), optional bubble wrap
 * around torso and limbs, optional goggles. Draw it with the same pose/position/yaw/scale as the Hero.
 */
export const HeroGear: React.FC<{ pose: Pose; position?: V3; yaw?: number; scale?: number; look?: HeroLook; helmet?: string; bubble?: boolean; goggles?: boolean }> = ({
  pose,
  position = [0, 0, 0],
  yaw = 0,
  scale = 1,
  look = SLAVOSKI,
  helmet,
  bubble = false,
  goggles = false,
}) => {
  const parts = heroParts(pose, look);
  const head = parts.find((p) => p.name === "head")!.matrix;
  const S = (x: number, y: number, z: number) => new THREE.Matrix4().makeScale(x, y, z);
  const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {helmet ? (
        <>
          <mesh geometry={HELMET} matrix={head.clone().multiply(T(0, 0.2, -0.03)).multiply(S(1.02, 0.95, 1.02))} matrixAutoUpdate={false} castShadow>
            <Flat color={helmet} />
          </mesh>
          <mesh geometry={UNIT_BOX} matrix={head.clone().multiply(T(0, 0.22, 0.72)).multiply(S(1.3, 0.12, 0.3))} matrixAutoUpdate={false}>
            <Flat color={helmet} />
          </mesh>
          <mesh geometry={UNIT_BOX} matrix={head.clone().multiply(T(0, 0.86, -0.05)).multiply(S(0.18, 0.1, 1.3))} matrixAutoUpdate={false}>
            <Flat color="#FFFFFF" />
          </mesh>
          {[1, -1].map((sx) => (
            <mesh key={sx} geometry={UNIT_BOX} matrix={head.clone().multiply(T(sx * 0.7, -0.2, 0.15)).multiply(S(0.05, 0.75, 0.06))} matrixAutoUpdate={false}>
              <Flat color="#2A2A30" />
            </mesh>
          ))}
        </>
      ) : null}
      {goggles ? (
        <>
          {[1, -1].map((sx) => (
            <mesh key={sx} geometry={UNIT_BOX} matrix={head.clone().multiply(T(sx * 0.21, 0.1, 0.7)).multiply(S(0.34, 0.3, 0.1))} matrixAutoUpdate={false}>
              <meshLambertMaterial color="#7FE8FF" transparent opacity={0.55} flatShading />
            </mesh>
          ))}
          <mesh geometry={UNIT_BOX} matrix={head.clone().multiply(T(0, 0.1, 0.66)).multiply(S(0.9, 0.1, 0.06))} matrixAutoUpdate={false}>
            <Flat color="#2A2A30" />
          </mesh>
        </>
      ) : null}
      {bubble
        ? parts
            .filter((p) => WRAP.includes(p.name))
            .map((p) => (
              <mesh key={p.name} geometry={UNIT_BOX} matrix={p.matrix.clone().multiply(S(1.32, 1.1, 1.36))} matrixAutoUpdate={false} renderOrder={5}>
                <meshLambertMaterial map={bubbleMap()} color="#EAF6FF" transparent opacity={0.8} depthWrite={false} flatShading />
              </mesh>
            ))
        : null}
    </group>
  );
};

/** Zebra crossing across a road that runs along Z (stripes span |x| < half), at z0. */
export const Zebra: React.FC<{ z0: number; half?: number; y?: number }> = ({ z0, half = 12, y = 0.02 }) => (
  <group>
    {Array.from({ length: Math.floor((half * 2) / 2.2) }, (_, i) => (
      <mesh key={i} position={[-half + 1.1 + i * 2.2, y, z0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.2, 6]} />
        <Flat color="#F4F1E8" />
      </mesh>
    ))}
  </group>
);

/** Pedestrian signal on a pole (head faces +Z rotated by yaw): red standing man or green walking man. */
export const PedLight: React.FC<{ position: V3; yaw?: number; green: boolean }> = ({ position, yaw = 0, green }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 3.3, 0]} castShadow>
      <CylG args={[0.14, 0.18, 6.6, 6]} />
      <Flat color="#2B2F3E" />
    </mesh>
    <mesh position={[0, 7.0, 0.1]} castShadow>
      <BoxG args={[1.2, 2.4, 0.6]} />
      <Flat color="#15161C" />
    </mesh>
    {[0, 1].map((i) => {
      const on = i === 0 ? !green : green;
      const col = i === 0 ? "#FF4A3A" : "#45E08A";
      return (
        <group key={i} position={[0, 7.55 - i * 1.1, 0.42]}>
          <CanvasPanel position={[0, 0, 0]} w={0.9} h={0.9} px={128} draw={(ctx, W, H) => {
            ctx.fillStyle = "#101014";
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = on ? col : "#2A2A30";
            ctx.beginPath();
            ctx.arc(W * 0.5, H * 0.2, W * 0.1, 0, Math.PI * 2);
            ctx.fill();
            if (i === 0) {
              ctx.fillRect(W * 0.38, H * 0.32, W * 0.24, H * 0.36);
              ctx.fillRect(W * 0.38, H * 0.66, W * 0.09, H * 0.26);
              ctx.fillRect(W * 0.53, H * 0.66, W * 0.09, H * 0.26);
            } else {
              ctx.save();
              ctx.translate(W * 0.5, H * 0.5);
              ctx.rotate(0.15);
              ctx.fillRect(-W * 0.1, -H * 0.18, W * 0.2, H * 0.34);
              ctx.restore();
              ctx.save();
              ctx.translate(W * 0.45, H * 0.72);
              ctx.rotate(0.5);
              ctx.fillRect(-W * 0.05, -H * 0.06, W * 0.09, H * 0.26);
              ctx.restore();
              ctx.save();
              ctx.translate(W * 0.58, H * 0.72);
              ctx.rotate(-0.5);
              ctx.fillRect(-W * 0.04, -H * 0.06, W * 0.09, H * 0.26);
              ctx.restore();
            }
          }} />
          {on ? <Halo position={[0, 0, 0.2]} size={2.2} color={col} opacity={0.5} /> : null}
        </group>
      );
    })}
  </group>
);

/** A traffic cone (hero scale, 1.3 tall). */
export const Cone: React.FC<{ position: V3; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.05, 0]} castShadow>
      <BoxG args={[0.9, 0.1, 0.9]} />
      <Flat color="#E8862A" />
    </mesh>
    <mesh position={[0, 0.65, 0]} castShadow>
      <ConeG args={[0.36, 1.2, 8]} />
      <Flat color="#F2832A" />
    </mesh>
    <mesh position={[0, 0.7, 0]}>
      <CylG args={[0.22, 0.27, 0.18, 8]} />
      <Flat color="#F4F1E8" />
    </mesh>
  </group>
);

/** A padded bollard: post wrapped in a fat orange foam sleeve. */
export const PaddedBollard: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 1.0, 0]} castShadow>
      <CylG args={[0.55, 0.6, 2.0, 10]} />
      <Flat color="#F2832A" />
    </mesh>
    <mesh position={[0, 2.05, 0]} scale={[1, 0.5, 1]}>
      <IcoG args={[0.56, 1]} />
      <Flat color="#F2832A" />
    </mesh>
    <mesh position={[0, 1.2, 0]}>
      <CylG args={[0.61, 0.61, 0.25, 10]} />
      <Flat color="#F4F1E8" />
    </mesh>
  </group>
);

/** A floating holographic warning sign (unlit, glowing frame). */
export const HoloSign: React.FC<{ position: V3; yaw?: number; w: number; h: number; text: string; t: number; color?: string }> = ({ position, yaw = 0, w, h, text, t, color = "#FFBA58" }) => (
  <group position={[position[0], position[1] + Math.sin(t * 1.5) * 0.12, position[2]]} rotation={[0, yaw, 0]}>
    <CanvasPanel position={[0, 0, 0]} w={w} h={h} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = "#14121E";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = color;
      ctx.lineWidth = H * 0.07;
      ctx.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
      ctx.fillStyle = color;
      ctx.font = CANVAS_FONT(H * 0.4);
      fitText(ctx, text, W / 2, H / 2 + H * 0.04, W * 0.86, H * 0.5, color);
    }} />
    <Halo position={[0, 0, 0.2]} size={Math.max(w, h) * 1.3} color={color} opacity={0.22} />
  </group>
);

/** A banana peel on the ground. */
export const BananaPeel: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[Math.cos(i * 2.1) * 0.2, 0.06, Math.sin(i * 2.1) * 0.2]} rotation={[-Math.PI / 2 + 0.2, 0, i * 2.1]} castShadow>
        <BoxG args={[0.18, 0.55, 0.06]} />
        <Flat color="#F2D23A" />
      </mesh>
    ))}
  </group>
);

// ================================================================ the choice

/** A big arcade button on a pedestal (top of the dome at ≈ 3.75), sign board above at signY. */
export const BigButton: React.FC<{ position: V3; color: string; label: string; press?: number; t: number; signY?: number }> = ({ position, color, label, press = 0, t, signY = 5.8 }) => (
  <group position={position}>
    <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
      <BoxG args={[1.8, 3.0, 1.8]} />
      <Flat color="#2A2F48" />
    </mesh>
    <mesh position={[0, 2.4, 0.91]}>
      <planeGeometry args={[1.5, 0.12]} />
      <Glow color={color} />
    </mesh>
    <mesh position={[0, 3.1, 0]} castShadow>
      <CylG args={[0.9, 0.95, 0.2, 14]} />
      <Flat color="#C9D2DE" />
    </mesh>
    <mesh position={[0, 3.2 - press * 0.15, 0]} scale={[1, 0.55, 1]} castShadow>
      <sphereGeometry args={[0.72, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshLambertMaterial color={color} emissive={color} emissiveIntensity={0.25 + 0.1 * Math.sin(t * 4)} flatShading />
    </mesh>
    <Halo position={[0, 3.5, 0]} size={3.2} color={color} opacity={0.35} />
    {/* sign on a post */}
    <mesh position={[0, (3 + signY) / 2, -0.7]} castShadow>
      <BoxG args={[0.18, signY - 3, 0.18]} />
      <Flat color="#2B2F3E" />
    </mesh>
    <mesh position={[0, signY, -0.66]} castShadow>
      <BoxG args={[2.9, 1.25, 0.14]} />
      <Flat color="#15161C" />
    </mesh>
    <CanvasPanel position={[0, signY, -0.58]} w={2.7} h={1.05} px={1024} draw={(ctx, W, H) => {
      ctx.fillStyle = "#15161C";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = color;
      ctx.lineWidth = H * 0.07;
      ctx.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
      fitText(ctx, label, W / 2, H / 2 + H * 0.05, W * 0.84, H * 0.52, "#FFFFFF");
    }} />
  </group>
);
