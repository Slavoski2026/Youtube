/**
 * Props for "What If Every Animal Became 100× Bigger?" (ep. 8).
 *
 * - `Insect` (ant / beetle): six two-segment legs with a tripod gait, cartoon eyes, `curl` 0..1 to slump
 *   (out of oxygen: body down on its belly, legs folded, antennae drooping).
 * - `Spider`: eight three-segment legs with high knees, banded, two big cartoon eyes plus small ones.
 * - `Elephant`: `collapse` 0..1 splays the legs outward until the belly rests on the ground; `trunk` raises it.
 * - `Whale`: faceted lathe body (dark back, pale belly), flippers, flukes beating with `swim`.
 * - `Dominoes`: a food chain of labelled dominoes falling in turn, each resting on the next (no clipping).
 * - `Kitchen`: counter, sink, running tap (murky water), rainy night window.
 * - `Garden`: lawn, fence, flower beds and the house (the cold open).
 * - `Fence`, `Seg` (a box between two points), `Glass`.
 *
 * Everything faces +Z with its feet on y = 0 at scale 1.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Ground } from "../../slavoski/city";
import { ToonEyes, type Face } from "../../slavoski/critters";
import { BoxG, ConeG, CylG, IcoG } from "../../slavoski/detail";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { LeafyTree } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { CANVAS_FONT, CanvasPanel, fitText } from "../../slavoski/screens";
import { House } from "../no-work-2036/props";

const UP = new THREE.Vector3(0, 1, 0);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** A box (or a 6-sided rod with `round`) from a to b. */
export const Seg: React.FC<{ a: V3; b: V3; w: number; d?: number; color: string; round?: boolean; shadow?: boolean }> = ({ a, b, w, d, color, round, shadow = true }) => {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = Math.max(0.001, dir.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return (
    <mesh position={mid} quaternion={q} castShadow={shadow} receiveShadow>
      {round ? <CylG args={[w / 2, (d ?? w) / 2, len, 6]} /> : <BoxG args={[w, len, d ?? w]} />}
      <Flat color={color} />
    </mesh>
  );
};

// ================================================================ insects

export type InsectKind = "ant" | "beetle";

type InsectSpec = {
  shell: string;
  dark: string;
  leg: string;
  legW: number;
  /** Hip (x, y) and per-pair hip z (front, mid, rear). */
  hip: [number, number];
  hipZ: [number, number, number];
  /** Foot spread (x) and foot z per pair. */
  footX: number;
  footZ: [number, number, number];
  kneeY: number;
  eye: number;
};

const INSECT: Record<InsectKind, InsectSpec> = {
  ant: {
    shell: "#8A3B24",
    dark: "#4E1E14",
    leg: "#5E2618",
    legW: 0.045,
    hip: [0.08, 0.33],
    hipZ: [0.1, 0.0, -0.1],
    footX: 0.5,
    footZ: [0.36, 0.0, -0.38],
    kneeY: 0.52,
    eye: 0.075,
  },
  beetle: {
    shell: "#2F5A52",
    dark: "#1B2B2A",
    leg: "#1E2A28",
    legW: 0.06,
    hip: [0.18, 0.24],
    hipZ: [0.22, 0.0, -0.24],
    footX: 0.68,
    footZ: [0.5, 0.02, -0.5],
    kneeY: 0.46,
    eye: 0.07,
  },
};

/**
 * Ant ≈ 1.0 long, 0.62 tall; beetle ≈ 1.3 long, 0.75 tall (with the horn) at scale 1.
 * `walk` is the gait phase in cycles; `curl` 0..1 slumps it (belly down, legs folded, antennae limp).
 */
export const Insect: React.FC<{
  kind: InsectKind;
  position: V3;
  yaw?: number;
  scale?: number;
  walk?: number;
  curl?: number;
  face?: Face;
  /** Lift the front of the body (rearing up), radians. */
  rear?: number;
}> = ({ kind, position, yaw = 0, scale = 1, walk = 0, curl = 0, face, rear = 0 }) => {
  const k = INSECT[kind];
  const c = ease(clamp01(curl));
  const drop = c * (kind === "ant" ? 0.17 : 0.14);
  const legs: React.ReactNode[] = [];
  [0, 1, 2].forEach((pair) => {
    [1, -1].forEach((sx) => {
      // tripod gait: L-front, R-mid, L-rear move together
      const group = (pair + (sx > 0 ? 0 : 1)) % 2;
      const ph = walk * Math.PI * 2 + group * Math.PI;
      const stride = walk ? Math.sin(ph) * 0.12 : 0;
      const lift = walk ? Math.max(0, Math.cos(ph)) * 0.08 : 0;
      const hip: V3 = [sx * k.hip[0], k.hip[1] - drop, k.hipZ[pair]];
      const footUp: V3 = [sx * k.footX, lift, k.footZ[pair] + stride];
      const footFold: V3 = [sx * k.footX * 0.55, 0.02, k.footZ[pair] * 0.55];
      const foot = lerp3(footUp, footFold, c);
      const knee: V3 = [sx * (k.footX * 0.62), lerp(k.kneeY, k.kneeY * 0.55, c), (hip[2] + foot[2]) / 2 + (pair === 0 ? 0.04 : pair === 2 ? -0.04 : 0)];
      legs.push(
        <React.Fragment key={`${pair}${sx}`}>
          <Seg a={hip} b={knee} w={k.legW * 1.2} color={k.leg} />
          <Seg a={knee} b={foot} w={k.legW} color={k.leg} />
        </React.Fragment>,
      );
    });
  });
  const droop = c;
  const antenna = (sx: number) => {
    const base: V3 = [sx * 0.06, 0.5, 0.36];
    const elbow: V3 = [sx * 0.13, lerp(0.74, 0.5, droop), lerp(0.4, 0.48, droop)];
    const tip: V3 = [sx * 0.22, lerp(0.8, 0.3, droop), lerp(0.62, 0.64, droop)];
    return (
      <React.Fragment key={sx}>
        <Seg a={base} b={elbow} w={0.03} color={k.dark} />
        <Seg a={elbow} b={tip} w={0.026} color={k.dark} />
      </React.Fragment>
    );
  };
  const blink = face?.blink ?? 0;
  const eyeFace: Face = { brow: "worried", ...face, eyeOpen: (face?.eyeOpen ?? 1) * (1 - c * 0.55), blink };
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {legs}
      <group position={[0, -drop, 0]} rotation={[-rear, 0, 0]}>
        {kind === "ant" ? (
          <>
            <mesh position={[0, 0.36, -0.42]} scale={[1, 0.85, 1.25]} castShadow receiveShadow>
              <IcoG args={[0.26, 1]} />
              <Flat color={k.shell} />
            </mesh>
            {[-0.32, -0.46].map((z, i) => (
              <mesh key={z} position={[0, 0.36 + 0.215 - i * 0.02, z]} rotation={[0.25 - i * 0.3, 0, 0]}>
                <BoxG args={[0.36, 0.02, 0.05]} />
                <Flat color={k.dark} />
              </mesh>
            ))}
            <mesh position={[0, 0.34, -0.17]} castShadow>
              <IcoG args={[0.075, 0]} />
              <Flat color={k.dark} />
            </mesh>
            <mesh position={[0, 0.37, 0.02]} scale={[0.9, 0.8, 1.6]} castShadow>
              <IcoG args={[0.15, 1]} />
              <Flat color={k.shell} />
            </mesh>
            <mesh position={[0, 0.42, 0.3]} scale={[1.05, 0.95, 1]} castShadow>
              <IcoG args={[0.17, 1]} />
              <Flat color={k.shell} />
            </mesh>
            {[1, -1].map((sx) => (
              <mesh key={sx} position={[sx * 0.06, 0.33, 0.47]} rotation={[Math.PI / 2 + 0.3, 0, sx * 0.5]} castShadow>
                <ConeG args={[0.035, 0.14, 4]} />
                <Flat color={k.dark} />
              </mesh>
            ))}
            <group position={[0, 0.47, 0.455]}>
              <ToonEyes face={eyeFace} size={k.eye} spacing={0.065} />
            </group>
          </>
        ) : (
          <>
            {/* elytra: two halves with a seam */}
            {[1, -1].map((sx) => (
              <mesh key={sx} position={[sx * 0.11, 0.38, -0.12]} scale={[0.24, 0.3, 0.6]} castShadow receiveShadow>
                <IcoG args={[1, 1]} />
                <Flat color={k.shell} />
              </mesh>
            ))}
            <mesh position={[0, 0.5, -0.12]}>
              <BoxG args={[0.025, 0.2, 1.0]} />
              <Flat color={k.dark} />
            </mesh>
            <mesh position={[0, 0.34, 0.34]} scale={[1.2, 0.8, 0.8]} castShadow>
              <IcoG args={[0.2, 1]} />
              <Flat color="#25463F" />
            </mesh>
            <mesh position={[0, 0.3, 0.55]} castShadow>
              <IcoG args={[0.13, 1]} />
              <Flat color={k.dark} />
            </mesh>
            {/* horn */}
            <Seg a={[0, 0.34, 0.62]} b={[0, 0.58, 0.82]} w={0.07} color="#3A2A20" round />
            <Seg a={[0, 0.58, 0.82]} b={[0, 0.74, 0.78]} w={0.05} color="#3A2A20" round />
            <group position={[0, 0.36, 0.665]}>
              <ToonEyes face={eyeFace} size={k.eye} spacing={0.075} />
            </group>
          </>
        )}
        {kind === "ant" ? [1, -1].map(antenna) : null}
      </group>
    </group>
  );
};

// ================================================================ spider

/** Spider ≈ 2.3 across the legs, knees ≈ 1.05 high at scale 1. */
export const Spider: React.FC<{ position: V3; yaw?: number; scale?: number; walk?: number; face?: Face; t?: number }> = ({
  position,
  yaw = 0,
  scale = 1,
  walk = 0,
  face,
  t = 0,
}) => {
  const body = "#3B3038";
  const band = "#8A6A50";
  const angles = [0.45, 1.05, 1.85, 2.5];
  const breathe = Math.sin(t * 2) * 0.01;
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {angles.flatMap((a, i) =>
        [1, -1].map((sx) => {
          const group = (i + (sx > 0 ? 0 : 1)) % 2;
          const ph = walk * Math.PI * 2 + group * Math.PI;
          const swing = walk ? Math.sin(ph) * 0.16 : 0;
          const lift = walk ? Math.max(0, Math.cos(ph)) * 0.12 : 0;
          const ang = a + swing;
          const dir = (r: number): [number, number] => [sx * Math.sin(ang) * r, Math.cos(ang) * r + 0.1];
          const at = (r: number, y: number): V3 => {
            const [x, z] = dir(r);
            return [x, y, z];
          };
          const hip = at(0.16, 0.56);
          const knee = at(0.62, 1.02 + lift * 0.6);
          const ankle = at(0.98, 0.5 + lift);
          const foot = at(1.14, lift);
          return (
            <React.Fragment key={`${i}${sx}`}>
              <Seg a={hip} b={knee} w={0.075} color={body} />
              <Seg a={knee} b={ankle} w={0.06} color={band} />
              <Seg a={ankle} b={foot} w={0.045} color={body} />
            </React.Fragment>
          );
        }),
      )}
      <mesh position={[0, 0.56 + breathe, 0.12]} scale={[1, 0.7, 1.1]} castShadow receiveShadow>
        <IcoG args={[0.22, 1]} />
        <Flat color={body} />
      </mesh>
      <mesh position={[0, 0.64 + breathe, -0.42]} scale={[1, 0.85, 1.25]} castShadow receiveShadow>
        <IcoG args={[0.34, 1]} />
        <Flat color={body} />
      </mesh>
      {/* chevrons on the abdomen */}
      {[0, 1, 2].map((i) =>
        [1, -1].map((sx) => (
          <mesh key={`${i}${sx}`} position={[sx * 0.07, 0.92 + breathe - i * 0.02, -0.28 - i * 0.14]} rotation={[0.25, 0, sx * 0.5]}>
            <BoxG args={[0.16, 0.025, 0.05]} />
            <Flat color={band} />
          </mesh>
        )),
      )}
      {/* fangs */}
      {[1, -1].map((sx) => (
        <mesh key={sx} position={[sx * 0.05, 0.44, 0.33]} rotation={[Math.PI, 0, 0]} castShadow>
          <ConeG args={[0.03, 0.12, 4]} />
          <Flat color="#1C161A" />
        </mesh>
      ))}
      <group position={[0, 0.6 + breathe, 0.355]}>
        <ToonEyes face={{ brow: "angry", ...face }} size={0.085} spacing={0.07} />
      </group>
      {[-0.12, -0.04, 0.04, 0.12].map((x) => (
        <mesh key={x} position={[x, 0.71 + breathe, 0.3]}>
          <IcoG args={[0.022, 0]} />
          <Flat color="#0E0C10" />
        </mesh>
      ))}
    </group>
  );
};

// ================================================================ elephant

export const ELEPHANT = { height: 3.3, hipY: 1.62, legLen: 1.62 };

/**
 * Elephant ≈ 3.3 tall, 3.6 long at scale 1. `collapse` 0..1 splays all four legs outward until the
 * belly rests on the ground (no leg passes under the ground or through the body).
 */
export const Elephant: React.FC<{
  position: V3;
  yaw?: number;
  scale?: number;
  walk?: number;
  collapse?: number;
  /** 0 hanging … 1 raised (trumpeting). */
  trunk?: number;
  ears?: number;
  face?: Face;
}> = ({ position, yaw = 0, scale = 1, walk = 0, collapse = 0, trunk = 0, ears = 0, face }) => {
  const skin = "#8C8892";
  const shade = "#76727C";
  const c = clamp01(collapse);
  const theta = c * 1.22; // splay angle
  const L = ELEPHANT.legLen;
  const hipY = L * Math.cos(theta);
  const bodyY = hipY + 0.42;
  const s = Math.sin(walk * Math.PI * 2);
  const legs = [
    [0.56, 0.9],
    [-0.56, 0.9],
    [0.56, -0.85],
    [-0.56, -0.85],
  ];
  // trunk (head space): 6 segments, curling forward/down at rest, up and back when raised
  const segs: V3[] = [[0, -0.25, 0.42]];
  for (let i = 0; i < 6; i++) {
    const prev = segs[segs.length - 1];
    const a = lerp(-1.35 + i * 0.12, 0.6 + i * 0.35, trunk) + (i > 3 ? 0.25 : 0) * (1 - trunk);
    const len = 0.3 - i * 0.02;
    segs.push([0, prev[1] + Math.sin(a) * len, prev[2] + Math.cos(a) * len]);
  }
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {legs.map(([x, z], i) => {
        const sx = Math.sign(x);
        const swing = walk ? s * 0.22 * (i % 3 === 0 ? 1 : -1) : 0;
        const hip: V3 = [x * 0.9, hipY, z];
        const foot: V3 = [x * 0.9 + sx * L * Math.sin(theta), 0.0, z + Math.sin(swing) * L * (1 - c)];
        return (
          <React.Fragment key={i}>
            <Seg a={hip} b={foot} w={0.56} d={0.62} color={i < 2 ? skin : shade} round />
            <mesh position={[foot[0], 0.06, foot[2]]} castShadow>
              <CylG args={[0.34, 0.36, 0.12, 8]} />
              <Flat color="#C9C2B4" />
            </mesh>
          </React.Fragment>
        );
      })}
      <mesh position={[0, bodyY, 0]} scale={[1.05, 0.95, 1.5]} castShadow receiveShadow>
        <IcoG args={[1, 2]} />
        <Flat color={skin} />
      </mesh>
      {/* tail */}
      <Seg a={[0, bodyY + 0.3, -1.42]} b={[0, bodyY - 0.6, -1.6]} w={0.08} color={shade} />
      {/* head */}
      <group position={[0, bodyY + 0.55 - c * 0.25, 1.4]} rotation={[c * 0.35, 0, 0]}>
        <mesh scale={[1, 1, 0.9]} castShadow>
          <IcoG args={[0.68, 2]} />
          <Flat color={skin} />
        </mesh>
        {[1, -1].map((sx) => (
          <group key={sx} position={[sx * 0.55, 0.05, -0.15]} rotation={[0, sx * (0.45 + ears * 0.7), 0]}>
            <mesh position={[sx * 0.48, -0.05, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.12]} castShadow>
              <CylG args={[0.62, 0.62, 1, 9]} />
              <Flat color={shade} />
            </mesh>
            <mesh position={[sx * 0.48, -0.05, 0.065]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.02]}>
              <CylG args={[0.48, 0.48, 1, 9]} />
              <Flat color="#B98E94" />
            </mesh>
          </group>
        ))}
        <group position={[0, 0.22, 0.6]}>
          <ToonEyes face={{ brow: "worried", ...face }} size={0.15} spacing={0.24} />
        </group>
        {[1, -1].map((sx) => (
          <mesh key={sx} position={[sx * 0.28, -0.38, 0.66]} rotation={[Math.PI / 2 + 0.5, 0, 0]} castShadow>
            <ConeG args={[0.07, 0.6, 6]} />
            <Flat color="#EFE8D8" />
          </mesh>
        ))}
        {segs.slice(0, -1).map((p, i) => (
          <Seg key={i} a={p} b={segs[i + 1]} w={0.36 - i * 0.04} color={skin} round />
        ))}
      </group>
    </group>
  );
};

// ================================================================ whale

const whaleGeometry = () => {
  // profile: radius along the body (z from tail -3 to nose +3)
  const prof: [number, number][] = [
    [0.02, -3.0],
    [0.16, -2.6],
    [0.32, -2.0],
    [0.55, -1.2],
    [0.72, -0.3],
    [0.78, 0.5],
    [0.74, 1.4],
    [0.6, 2.2],
    [0.36, 2.8],
    [0.02, 3.05],
  ];
  const g = new THREE.LatheGeometry(
    prof.map(([r, z]) => new THREE.Vector2(r, z)),
    9,
  ).toNonIndexed();
  g.rotateX(Math.PI / 2); // lathe axis Y → Z (nose at +Z)
  g.scale(1, 0.78, 1);
  g.computeVertexNormals();
  const pos = g.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const back = new THREE.Color("#5E7E9C");
  const belly = new THREE.Color("#D4DEE4");
  for (let i = 0; i < pos.count; i += 3) {
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const col = y < -0.22 ? belly : back;
    const j = 0.94 + random(`wh${i}`) * 0.08;
    for (let v = 0; v < 3; v++) colors.set([col.r * j, col.g * j, col.b * j], (i + v) * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
};

/** Blue whale ≈ 6 long (nose at +Z), 1.25 tall at scale 1. `swim` in cycles beats the flukes. */
export const Whale: React.FC<{ position: V3; yaw?: number; scale?: number; swim?: number; roll?: number; face?: Face }> = ({
  position,
  yaw = 0,
  scale = 1,
  swim = 0,
  roll = 0,
}) => {
  const geom = useMemo(whaleGeometry, []);
  const beat = Math.sin(swim * Math.PI * 2) * 0.35;
  return (
    <group position={position} rotation={[0, yaw, roll]} scale={scale}>
      <mesh geometry={geom} castShadow receiveShadow>
        <Flat color="#FFFFFF" vertexColors />
      </mesh>
      {/* mouth line + eyes */}
      {[1, -1].map((sx) => (
        <React.Fragment key={sx}>
          <mesh position={[sx * 0.5, -0.24, 2.0]} rotation={[0, sx * 0.35, -sx * 0.25]}>
            <BoxG args={[0.04, 0.04, 1.6]} />
            <Flat color="#1E2A36" />
          </mesh>
          <group position={[sx * 0.66, -0.04, 1.25]} rotation={[0, sx * 1.35, 0]}>
            <mesh>
              <BoxG args={[0.16, 0.14, 0.05]} />
              <Flat color={P.eyeWhite} />
            </mesh>
            <mesh position={[0.02, -0.01, 0.03]}>
              <BoxG args={[0.08, 0.08, 0.02]} />
              <Flat color={P.pupil} />
            </mesh>
          </group>
          {/* flipper */}
          <mesh position={[sx * 0.72, -0.32, 1.0]} rotation={[0.2, sx * 0.5, sx * 0.6]} castShadow>
            <BoxG args={[0.9, 0.06, 0.32]} />
            <Flat color="#3E5670" />
          </mesh>
        </React.Fragment>
      ))}
      {/* throat grooves */}
      {[-0.2, 0, 0.2].map((x) => (
        <mesh key={x} position={[x, -0.585, 1.9]}>
          <BoxG args={[0.03, 0.02, 1.4]} />
          <Flat color="#8C9AA6" />
        </mesh>
      ))}
      {/* dorsal fin */}
      <mesh position={[0, 0.46, -1.4]} rotation={[-0.6, 0, 0]} castShadow>
        <ConeG args={[0.12, 0.3, 4]} />
        <Flat color="#3E5670" />
      </mesh>
      {/* flukes, hinged at the tail */}
      <group position={[0, 0, -2.85]} rotation={[beat, 0, 0]}>
        {[1, -1].map((sx) => (
          <mesh key={sx} position={[sx * 0.42, 0, -0.18]} rotation={[0, sx * 0.45, 0]} castShadow>
            <BoxG args={[0.8, 0.05, 0.36]} />
            <Flat color="#34485E" />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// ================================================================ food-chain dominoes

export const DOMINO = { w: 2.2, h: 4.2, d: 0.55, gap: 2.4 };

/**
 * Angles (radians, forward) for a row of dominoes falling in turn. Each falls on its own clock but is
 * stopped where its top edge meets the back face of the next one (solved per frame), so none pass
 * through each other. `standLast` keeps the last one upright (it only rocks).
 */
export const dominoAngles = (n: number, t: number, opts: { step?: number; fall?: number; standLast?: boolean } = {}): number[] => {
  const { step = 0.24, fall = 0.42, standLast = false } = opts;
  const { h, d, gap } = DOMINO;
  const want = Array.from({ length: n }, (_, i) => {
    const k = clamp01((t - i * step) / fall);
    return k * k * (Math.PI / 2);
  });
  const out = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    if (i === n - 1) {
      out[i] = standLast ? Math.min(want[i], 0.06) * (1 - clamp01((t - i * step - 0.5) / 0.4)) : Math.min(want[i], Math.PI / 2);
      continue;
    }
    const phi = out[i + 1];
    // signed distance of domino i's front-top corner from domino i+1's back face (≤ 0 = clear)
    const f = (th: number) => (h * Math.sin(th) - gap + d * Math.cos(phi)) * Math.cos(phi) - (h * Math.cos(th) - d * Math.sin(phi)) * Math.sin(phi);
    let lo = 0;
    let hi = Math.PI / 2;
    if (f(hi) <= 0) lo = hi;
    else
      for (let it = 0; it < 30; it++) {
        const m = (lo + hi) / 2;
        if (f(m) <= 0) lo = m;
        else hi = m;
      }
    out[i] = Math.min(want[i], lo);
  }
  return out;
};

/** A row of labelled dominoes along +X (pivot at each one's front-bottom edge). Labels face -X (the start). */
export const Dominoes: React.FC<{ labels: string[]; t: number; position?: V3; yaw?: number; standLast?: boolean; highlight?: number }> = ({
  labels,
  t,
  position = [0, 0, 0],
  yaw = 0,
  standLast = false,
  highlight = -1,
}) => {
  const { w, h, d, gap } = DOMINO;
  const ang = dominoAngles(labels.length, t, { standLast });
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {labels.map((label, i) => (
        <group key={i} position={[i * gap, 0, 0]} rotation={[0, 0, -ang[i]]}>
          <mesh position={[-d / 2, h / 2, 0]} castShadow receiveShadow>
            <BoxG args={[d, h, w]} />
            <Flat color={i === highlight ? "#F2E2C0" : "#E8E4DA"} />
          </mesh>
          <CanvasPanel
            position={[-d - 0.012, h * 0.62, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            w={w * 0.9}
            h={1.1}
            px={512}
            draw={(ctx, W, H) => {
              ctx.fillStyle = i === highlight ? "#F2E2C0" : "#E8E4DA";
              ctx.fillRect(0, 0, W, H);
              fitText(ctx, label, W / 2, H / 2 + 4, W * 0.86, H * 0.5, i === highlight ? "#B8332A" : "#1D274B");
            }}
          />
        </group>
      ))}
    </group>
  );
};

// ================================================================ kitchen

export const KITCHEN = { counterTop: 2.15, counterZ: -1.6, wallZ: -2.8, tap: [0.9, 0, -2.25] as V3 };

/** A small kitchen: counter along the back wall (top 2.15), sink + tap at x≈0.9, a rainy night window. */
export const Kitchen: React.FC<{ t: number; water?: number }> = ({ t, water = 1 }) => {
  const { counterTop: ct, counterZ: cz, wallZ } = KITCHEN;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <Flat color="#5A4A44" />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-14 + i * 4, 0.005, 2]}>
          <planeGeometry args={[0.05, 40]} />
          <Flat color="#4A3C38" />
        </mesh>
      ))}
      {/* back wall with a window cut-out (four wall pieces around it) */}
      {[
        [-9.25, 5, 15.5, 10],
        [10.25, 5, 15.5, 10],
        [0.5, 1.6, 4, 3.2],
        [0.5, 8, 4, 4],
      ].map(([x, y, w, hh], i) => (
        <mesh key={i} position={[x, y, wallZ - 0.1]} receiveShadow>
          <BoxG args={[w, hh, 0.2]} />
          <Flat color="#CFC2A8" />
        </mesh>
      ))}
      {/* window: night sky, rain streaks, frame */}
      <mesh position={[0.5, 4.6, wallZ - 0.5]}>
        <planeGeometry args={[4.2, 3.0]} />
        <Flat color="#162238" />
      </mesh>
      {Array.from({ length: 26 }, (_, i) => {
        const x = -1.4 + random(`kr${i}`) * 3.8;
        const y = 3.3 + ((random(`ky${i}`) * 3 - t * 6 - i) % 3 + 3) % 3;
        return (
          <mesh key={i} position={[x, y, wallZ - 0.45]} rotation={[0, 0, 0.12]}>
            <planeGeometry args={[0.02, 0.5]} />
            <Glow color="#8FB3D9" opacity={0.5} />
          </mesh>
        );
      })}
      {[
        [0.5, 6.05, 4.2, 0.14],
        [0.5, 3.15, 4.2, 0.14],
        [-1.55, 4.6, 0.14, 3.0],
        [2.55, 4.6, 0.14, 3.0],
        [0.5, 4.6, 0.08, 3.0],
      ].map(([x, y, w, hh], i) => (
        <mesh key={i} position={[x, y, wallZ - 0.02]}>
          <BoxG args={[w, hh, 0.16]} />
          <Flat color="#F2EEE6" />
        </mesh>
      ))}
      {/* counter + doors + top */}
      <mesh position={[0, ct / 2 - 0.05, cz]} castShadow receiveShadow>
        <BoxG args={[12, ct - 0.1, 2.2]} />
        <Flat color="#2E5A6A" />
      </mesh>
      {[-4.5, -2.5, 2.5, 4.5].map((x) => (
        <mesh key={x} position={[x, ct / 2, cz + 1.11]}>
          <BoxG args={[0.06, ct * 0.7, 0.02]} />
          <Flat color="#24485A" />
        </mesh>
      ))}
      <mesh position={[0, ct, cz]} castShadow receiveShadow>
        <BoxG args={[12.2, 0.14, 2.4]} />
        <Flat color="#D9D3C6" />
      </mesh>
      {/* sink basin (dark inset) and tap */}
      <mesh position={[0.9, ct + 0.075, cz + 0.05]}>
        <BoxG args={[1.9, 0.02, 1.3]} />
        <Flat color="#7E848E" />
      </mesh>
      <mesh position={[0.9, ct + 0.08, cz + 0.05]}>
        <BoxG args={[1.6, 0.02, 1.0]} />
        <Flat color="#3E434E" />
      </mesh>
      <Seg a={[0.9, ct, -2.45]} b={[0.9, ct + 1.1, -2.45]} w={0.12} color="#B8BEC8" round />
      <Seg a={[0.9, ct + 1.1, -2.45]} b={[0.9, ct + 1.05, -1.75]} w={0.11} color="#B8BEC8" round />
      {water > 0 ? (
        <mesh position={[0.9, ct + 0.55, -1.75]}>
          <CylG args={[0.05 * water, 0.065 * water, 0.95, 6]} />
          <Flat color="#7A6A38" opacity={0.92} />
        </mesh>
      ) : null}
      {water > 0 ? (
        <mesh position={[0.9, ct + 0.1, -1.75]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.28 + Math.sin(t * 9) * 0.03, 8]} />
          <Flat color="#6B5E34" />
        </mesh>
      ) : null}
      {/* upper cabinets */}
      {[-4, 5].map((x) => (
        <mesh key={x} position={[x, 7.2, wallZ + 0.6]} castShadow>
          <BoxG args={[4.4, 2.4, 1.1]} />
          <Flat color="#E8E4DA" />
        </mesh>
      ))}
      {/* bits on the counter */}
      <mesh position={[-3.5, ct + 0.45, cz - 0.3]} castShadow>
        <CylG args={[0.35, 0.4, 0.8, 8]} />
        <Flat color="#C8372D" />
      </mesh>
      <mesh position={[4.2, ct + 0.3, cz - 0.2]} castShadow>
        <BoxG args={[1.2, 0.5, 0.8]} />
        <Flat color="#8C93A6" />
      </mesh>
      {/* warm ceiling lamp */}
      <mesh position={[0, 9.2, 0]}>
        <CylG args={[0.6, 1.0, 0.5, 8]} />
        <Glow color={P.lampGlow} />
      </mesh>
      <Halo position={[0, 8.9, 0]} size={4} color={P.lampGlow} opacity={0.3} />
      <pointLight position={[0, 8.6, 0.5]} color="#FFD9A0" intensity={30} distance={22} decay={2} />
    </group>
  );
};

/** A glass of murky water (sits on its base at `position`). */
export const Glass: React.FC<{ position: V3; murk?: number; rotation?: V3 }> = ({ position, murk = 1, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 0.22, 0]}>
      <CylG args={[0.17, 0.15, 0.42, 8]} />
      <Flat color={murk > 0.5 ? "#5E4E22" : "#9CC6E0"} />
    </mesh>
    <mesh position={[0, 0.3, 0]}>
      <CylG args={[0.19, 0.16, 0.6, 8]} />
      <Flat color="#DDEBF4" opacity={0.22} />
    </mesh>
  </group>
);

// ================================================================ garden

/** A low wooden fence of pickets along +X from `from`, `n` pickets. */
export const Fence: React.FC<{ from: V3; n: number; yaw?: number; color?: string }> = ({ from, n, yaw = 0, color = "#E8E4DA" }) => (
  <group position={from} rotation={[0, yaw, 0]}>
    {[0.7, 1.7].map((y) => (
      <mesh key={y} position={[(n * 0.62) / 2, y, 0]} castShadow receiveShadow>
        <BoxG args={[n * 0.62, 0.16, 0.08]} />
        <Flat color={color} />
      </mesh>
    ))}
    {Array.from({ length: n }, (_, i) => (
      <mesh key={i} position={[0.31 + i * 0.62, 1.15, 0.06]} castShadow receiveShadow>
        <BoxG args={[0.36, 2.3, 0.08]} />
        <Flat color={color} />
      </mesh>
    ))}
  </group>
);

const FLOWERS = ["#E8562E", "#FFBA58", "#E86A9A", "#F4F1EA", "#8E6AC8"];

/** A flower bed: a soil strip with seeded flower heads. */
export const FlowerBed: React.FC<{ position: V3; w: number; d?: number; seed?: string }> = ({ position, w, d = 1.2, seed = "fb" }) => (
  <group position={position}>
    <mesh position={[0, 0.06, 0]} receiveShadow>
      <BoxG args={[w, 0.12, d]} />
      <Flat color="#5A3E2E" />
    </mesh>
    {Array.from({ length: Math.round(w * 2.2) }, (_, i) => {
      const x = -w / 2 + 0.25 + random(`${seed}x${i}`) * (w - 0.5);
      const z = (random(`${seed}z${i}`) - 0.5) * (d - 0.3);
      const h = 0.4 + random(`${seed}h${i}`) * 0.4;
      return (
        <group key={i} position={[x, 0.1, z]}>
          <mesh position={[0, h / 2, 0]}>
            <CylG args={[0.025, 0.025, h, 4]} />
            <Flat color={P.leaf} />
          </mesh>
          <mesh position={[0, h, 0]}>
            <IcoG args={[0.12, 0]} />
            <Flat color={FLOWERS[Math.floor(random(`${seed}c${i}`) * FLOWERS.length)]} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/**
 * Slavoski's back garden, hero scale: lawn, his house (×1.5, front at z = -10), picket fences, flower beds,
 * a tree, and the neighbours' houses beyond. The open lawn is around the origin.
 */
export const Garden: React.FC<{ seed?: string }> = ({ seed = "garden" }) => (
  <group>
    <Ground color="#4F8F4A" size={900} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <Flat color="#5C9C50" />
    </mesh>
    {/* stepping-stone path to the house */}
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[-3 + (i % 2) * 0.4, 0.02, -1.5 - i * 1.5]} rotation={[-Math.PI / 2, 0, random(`${seed}p${i}`)]}>
        <circleGeometry args={[0.55, 6]} />
        <Flat color={P.stone} />
      </mesh>
    ))}
    <House position={[-3, 0, -16]} scale={1.5} color="#E8DCC4" roof="#C8372D" lit={false} />
    <House position={[24, 0, -30]} scale={1.4} color="#C9D6E0" roof="#5A4A78" lit={false} />
    <House position={[-30, 0, -26]} scale={1.4} color="#E6D2A8" roof="#2E5A6A" lit={false} />
    <House position={[6, 0, -52]} scale={1.3} color="#D8C6C0" roof="#566270" lit={false} />
    <Fence from={[18, 0, 8]} n={40} yaw={Math.PI / 2} />
    <Fence from={[-18, 0, 8]} n={52} yaw={Math.PI / 2} />
    <FlowerBed position={[7, 0, -7]} w={8} seed={`${seed}a`} />
    <FlowerBed position={[-12, 0, -6]} w={6} seed={`${seed}b`} />
    <LeafyTree position={[15, 0, -17]} scale={2.6} seed={`${seed}t1`} />
    <LeafyTree position={[-15, 0, -20]} scale={2.2} seed={`${seed}t2`} />
    <LeafyTree position={[30, 0, -60]} scale={3} seed={`${seed}t3`} />
    <LeafyTree position={[-40, 0, -50]} scale={3.2} seed={`${seed}t4`} />
  </group>
);

/** Amber arrows pointing up (buoyancy): cone + shaft, bobbing with `t`. */
export const UpArrow: React.FC<{ position: V3; size?: number; t?: number; color?: string }> = ({ position, size = 1, t = 0, color = P.amber }) => (
  <group position={[position[0], position[1] + Math.sin(t * 3 + position[0]) * 0.15 * size, position[2]]} scale={size}>
    <mesh position={[0, 0.5, 0]}>
      <BoxG args={[0.3, 1.0, 0.3]} />
      <Glow color={color} />
    </mesh>
    <mesh position={[0, 1.25, 0]}>
      <ConeG args={[0.5, 0.6, 4]} />
      <Glow color={color} />
    </mesh>
  </group>
);

/** A weight block (classic gym/cartoon "1,000,000" weight): trapezoid body + ring handle, label on the front. */
export const Weight: React.FC<{ position: V3; label: string; size?: number; color?: string }> = ({ position, label, size = 1, color = "#3A3F55" }) => (
  <group position={position} scale={size}>
    <mesh position={[0, 0.9, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
      <CylG args={[1.0, 1.4, 1.8, 4]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, 2.05, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <BoxG args={[0.9, 0.5, 0.25]} />
      <Flat color={color} />
    </mesh>
    <CanvasPanel
      position={[0, 0.9, 0.87]}
      rotation={[-0.156, 0, 0]}
      w={1.5}
      h={0.7}
      px={512}
      draw={(ctx, W, H) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, W, H);
        fitText(ctx, label, W / 2, H / 2 + 6, W * 0.9, H * 0.62, P.amber);
      }}
    />
  </group>
);

/** A cartoon bone (shaft + knobbly ends), lying along X, centred at `position`. Cracks show with `crack` 0..1. */
export const Bone: React.FC<{ position: V3; length?: number; crack?: number; rotation?: V3 }> = ({ position, length = 2.4, crack = 0, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <CylG args={[0.16, 0.16, length, 6]} />
      <Flat color="#F2EEE6" />
    </mesh>
    {[1, -1].flatMap((sx) =>
      [1, -1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[(sx * length) / 2, 0, sz * 0.14]} castShadow>
          <IcoG args={[0.24, 1]} />
          <Flat color="#F2EEE6" />
        </mesh>
      )),
    )}
    {crack > 0
      ? [0, 1, 2].map((i) => (
          <mesh key={i} position={[-0.1 + i * 0.12, (i % 2 ? 0.05 : -0.04) * crack, 0.165]} rotation={[0, 0, (i % 2 ? 0.9 : -0.9)]}>
            <BoxG args={[0.2 * crack, 0.03, 0.01]} />
            <Flat color="#B8332A" />
          </mesh>
        ))
      : null}
  </group>
);

/** A cube with grid lines on its faces (n×n squares per face), for the square-cube diagram. */
export const GridCube: React.FC<{ position: V3; size: number; n: number; color: string; line?: string }> = ({ position, size, n, color, line = "#1D274B" }) => {
  const s = size;
  const lines: React.ReactNode[] = [];
  for (let i = 1; i < n; i++) {
    const o = -s / 2 + (i * s) / n;
    // front face (z+), right face (x+), top face (y+)
    lines.push(
      <mesh key={`fv${i}`} position={[o, 0, s / 2 + 0.01]}>
        <BoxG args={[0.04, s, 0.01]} />
        <Flat color={line} />
      </mesh>,
      <mesh key={`fh${i}`} position={[0, o, s / 2 + 0.01]}>
        <BoxG args={[s, 0.04, 0.01]} />
        <Flat color={line} />
      </mesh>,
      <mesh key={`rv${i}`} position={[s / 2 + 0.01, 0, o]}>
        <BoxG args={[0.01, s, 0.04]} />
        <Flat color={line} />
      </mesh>,
      <mesh key={`rh${i}`} position={[s / 2 + 0.01, o, 0]}>
        <BoxG args={[0.01, 0.04, s]} />
        <Flat color={line} />
      </mesh>,
      <mesh key={`tx${i}`} position={[o, s / 2 + 0.01, 0]}>
        <BoxG args={[0.04, 0.01, s]} />
        <Flat color={line} />
      </mesh>,
      <mesh key={`tz${i}`} position={[0, s / 2 + 0.01, o]}>
        <BoxG args={[s, 0.01, 0.04]} />
        <Flat color={line} />
      </mesh>,
    );
  }
  return (
    <group position={[position[0], position[1] + s / 2, position[2]]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[s, s, s]} />
        <Flat color={color} />
      </mesh>
      {lines}
    </group>
  );
};

/** Font helper re-exported for shots that draw canvas labels. */
export { CANVAS_FONT };
