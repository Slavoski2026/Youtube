/**
 * Props for "What If Every Ocean Drained Overnight?" (ep. 8).
 * The drained ocean floor: faceted seabed, a retreating sea, stranded fish and boats, chalk cliffs,
 * old wooden wrecks and treasure, our own four-funnel liner (no logos), deep-sea creatures, the trench,
 * a cracked field, a thermometer and signposts. Everything seeded, everything flat-shaded.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { BoxG, ConeG, CylG, IcoG } from "../../slavoski/detail";
import { FONT } from "../../slavoski/fonts";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, fbm3, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { CANVAS_FONT, CanvasPanel, fitText } from "../../slavoski/screens";

const v = (p: V3) => new THREE.Vector3(...p);
const UP = new THREE.Vector3(0, 1, 0);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A round segment between two points (arms, tentacles, poles). */
export const Seg: React.FC<{ a: V3; b: V3; r0: number; r1?: number; color: string; glow?: boolean; sides?: number }> = ({ a, b, r0, r1, color, glow, sides = 6 }) => {
  const dir = v(b).sub(v(a));
  const len = Math.max(0.001, dir.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return (
    <mesh position={mid} quaternion={q} castShadow>
      <cylinderGeometry args={[r1 ?? r0, r0, len, sides]} />
      {glow ? <Glow color={color} /> : <Flat color={color} />}
    </mesh>
  );
};

// ================================================================ ground

/**
 * Faceted ocean floor: a displaced plane with per-face colour jitter between two tones.
 * Flat (amplitude 0) inside `flat` units of the origin so heroes and props stand on y = 0.
 */
export const Seabed: React.FC<{
  size?: number;
  seg?: number;
  amp?: number;
  seed?: string;
  colors?: [string, string];
  flat?: number;
  position?: V3;
  freq?: number;
  /** Local (x, z) the flat area is centred on (default: the plane's centre). */
  flatAt?: [number, number];
}> = ({ size = 600, seg = 90, amp = 6, seed = "bed", colors = [P.seabed, P.silt], flat = 30, position = [0, 0, 0], freq = 0.018, flatAt = [0, 0] }) => {
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x - flatAt[0], z - flatAt[1]);
      const k = clamp01((r - flat) / (flat * 1.5 + 1));
      const n = fbm3(seed, x * freq, 0.5, z * freq, 4) - 0.5;
      pos.setY(i, n * amp * 2 * k * k - 0.02);
    }
    const ng = g.toNonIndexed();
    ng.computeVertexNormals();
    const p2 = ng.getAttribute("position");
    const ca = new THREE.Color(colors[0]);
    const cb = new THREE.Color(colors[1]);
    const col = new Float32Array(p2.count * 3);
    for (let f = 0; f < p2.count / 3; f++) {
      const x = p2.getX(f * 3);
      const z = p2.getZ(f * 3);
      const m = fbm3(`${seed}c`, x * 0.04, 1.5, z * 0.04, 3);
      const c = ca.clone().lerp(cb, clamp01((m - 0.35) * 2.2)).multiplyScalar(1 + (random(`${seed}j${f}`) - 0.5) * 0.12);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f * 3 + k) * 3);
    }
    ng.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return ng;
  }, [size, seg, amp, seed, colors[0], colors[1], flat, freq, flatAt[0], flatAt[1]]);
  return (
    <mesh geometry={geom} position={position} receiveShadow>
      <Flat color="#FFFFFF" vertexColors />
    </mesh>
  );
};

/** Seeded rocks half sunk in the ground. */
export const Rocks: React.FC<{ area: [number, number, number, number]; count?: number; seed?: string; size?: [number, number]; color?: string; avoid?: (x: number, z: number) => boolean }> = ({
  area,
  count = 30,
  seed = "rock",
  size = [0.4, 1.6],
  color = "#5A5450",
  avoid,
}) => (
  <group>
    {Array.from({ length: count }, (_, i) => {
      const x = lerp(area[0], area[1], random(`${seed}x${i}`));
      const z = lerp(area[2], area[3], random(`${seed}z${i}`));
      if (avoid?.(x, z)) return null;
      const s = lerp(size[0], size[1], random(`${seed}s${i}`) ** 2);
      const c = new THREE.Color(color).multiplyScalar(0.8 + random(`${seed}c${i}`) * 0.4).getStyle();
      return (
        <mesh key={i} position={[x, s * 0.15, z]} rotation={[random(`${seed}a${i}`) * 3, random(`${seed}b${i}`) * 3, 0]} scale={[1, 0.6, 1.1]} castShadow receiveShadow>
          <IcoG args={[s, 0]} />
          <Flat color={c} />
        </mesh>
      );
    })}
  </group>
);

/** Shallow puddles left behind (flat sky-coloured quads). */
export const Puddles: React.FC<{ area: [number, number, number, number]; count?: number; seed?: string; color?: string }> = ({ area, count = 14, seed = "pud", color = "#7FA3C8" }) => (
  <group>
    {Array.from({ length: count }, (_, i) => (
      <mesh
        key={i}
        position={[lerp(area[0], area[1], random(`${seed}x${i}`)), 0.03, lerp(area[2], area[3], random(`${seed}z${i}`))]}
        rotation={[-Math.PI / 2, 0, random(`${seed}r${i}`) * Math.PI]}
        scale={[1, 0.45 + random(`${seed}q${i}`) * 0.4, 1]}
      >
        <circleGeometry args={[0.8 + random(`${seed}s${i}`) * 2.4, 7]} />
        <Flat color={color} />
      </mesh>
    ))}
  </group>
);

/**
 * The sea pulling away: water from z = `edge` out to the horizon (toward -z), a foam line at the edge
 * and streaks rushing away with it. `rush` 0..1 speeds the streaks up.
 */
export const RetreatingSea: React.FC<{ edge: number; t: number; color?: string; foam?: string; width?: number; y?: number; rush?: number }> = ({
  edge,
  t,
  color = "#1C3658",
  foam = P.waterFoam,
  width = 3000,
  y = 0.12,
  rush = 1,
}) => {
  const depth = 4000;
  return (
    <group>
      <mesh position={[0, y, edge - depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <Flat color={color} />
      </mesh>
      <mesh position={[0, y + 0.03, edge - 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, 1.4]} />
        <Glow color={foam} opacity={0.85} />
      </mesh>
      <mesh position={[0, y + 0.02, edge - 3.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, 0.5]} />
        <Glow color={foam} opacity={0.45} />
      </mesh>
      {Array.from({ length: 70 }, (_, i) => {
        const zz = edge - 4 - ((random(`fz${i}`) * 220 + t * (6 + random(`fv${i}`) * 10) * rush) % 220);
        return (
          <mesh key={i} position={[(random(`fx${i}`) - 0.5) * 160, y + 0.02, zz]} rotation={[-Math.PI / 2, 0, (random(`fr${i}`) - 0.5) * 0.2]}>
            <planeGeometry args={[2 + random(`fw${i}`) * 6, 0.22]} />
            <Glow color="#6F8FB0" opacity={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};

// ================================================================ stranded life

/** A low-poly fish lying on its side (facing +z). `flop` 0..1 makes it hop and slap its tail. */
export const Fish: React.FC<{ position: V3; yaw?: number; t: number; size?: number; color?: string; seed?: string; flop?: number }> = ({
  position,
  yaw = 0,
  t,
  size = 1,
  color = "#8FA6B8",
  seed = "fish",
  flop = 1,
}) => {
  const ph = random(`${seed}p`) * 10;
  const f = 2.2 + random(`${seed}f`) * 1.6;
  const s = Math.sin((t + ph) * f * Math.PI);
  const hop = Math.max(0, s) * 0.35 * flop * size;
  const roll = Math.PI / 2 + s * 0.35 * flop;
  const tail = Math.sin((t + ph) * f * Math.PI * 2) * 0.6 * flop;
  return (
    <group position={[position[0], position[1] + 0.22 * size + hop, position[2]]} rotation={[0, yaw, 0]} scale={size}>
      <group rotation={[0, 0, roll]}>
        <mesh scale={[0.42, 0.62, 1.2]} castShadow>
          <IcoG args={[0.5, 1]} />
          <Flat color={color} />
        </mesh>
        <mesh position={[0, -0.08, 0.12]} scale={[0.36, 0.3, 0.9]}>
          <IcoG args={[0.5, 1]} />
          <Flat color="#E4E8EE" />
        </mesh>
        <group position={[0, 0, -0.55]} rotation={[0, tail, 0]}>
          <mesh position={[0, 0, -0.22]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.25, 1, 1]}>
            <ConeG args={[0.32, 0.45, 4]} />
            <Flat color={color} />
          </mesh>
        </group>
        {[1, -1].map((sd) => (
          <group key={sd} position={[0.2 * sd, 0.08, 0.36]}>
            <mesh>
              <IcoG args={[0.075, 1]} />
              <Flat color="#F4F4F0" />
            </mesh>
            <mesh position={[0.03 * sd, 0, 0.02]}>
              <IcoG args={[0.04, 0]} />
              <Flat color={P.pupil} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const FISH_COLORS = ["#8FA6B8", "#C8A05A", "#7FA88A", "#D88A5A", "#9A8FC0", "#B8B8C4"];
export const FishScatter: React.FC<{ area: [number, number, number, number]; count?: number; seed?: string; t: number; size?: [number, number]; avoid?: (x: number, z: number) => boolean }> = ({
  area,
  count = 30,
  seed = "fs",
  t,
  size = [0.6, 1.3],
  avoid,
}) => (
  <group>
    {Array.from({ length: count }, (_, i) => {
      const x = lerp(area[0], area[1], random(`${seed}x${i}`));
      const z = lerp(area[2], area[3], random(`${seed}z${i}`));
      if (avoid?.(x, z)) return null;
      return (
        <Fish
          key={i}
          position={[x, 0, z]}
          yaw={random(`${seed}y${i}`) * Math.PI * 2}
          t={t}
          size={lerp(size[0], size[1], random(`${seed}s${i}`))}
          color={FISH_COLORS[Math.floor(random(`${seed}c${i}`) * FISH_COLORS.length)]}
          seed={`${seed}${i}`}
          flop={random(`${seed}f${i}`) < 0.6 ? 1 : 0.15}
        />
      );
    })}
  </group>
);

/** A five-armed starfish lying flat. */
export const Starfish: React.FC<{ position: V3; yaw?: number; size?: number; color?: string }> = ({ position, yaw = 0, size = 1, color = "#E0704A" }) => (
  <group position={position} rotation={[0, yaw, 0]} scale={size}>
    <mesh position={[0, 0.08, 0]} scale={[1, 0.4, 1]}>
      <IcoG args={[0.2, 0]} />
      <Flat color={color} />
    </mesh>
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[Math.sin((i / 5) * Math.PI * 2) * 0.3, 0.06, Math.cos((i / 5) * Math.PI * 2) * 0.3]} rotation={[Math.PI / 2, 0, -(i / 5) * Math.PI * 2]} scale={[1, 1, 0.4]}>
        <ConeG args={[0.13, 0.45, 4]} />
        <Flat color={color} />
      </mesh>
    ))}
  </group>
);

// ================================================================ boats and ships

/**
 * Tapered half-trough hull along z (bow at +z), rim at y = 0, keel at y = -depth.
 * Open on top and seen from inside too (DoubleSide).
 */
const Hull: React.FC<{ L: number; rStern: number; rBow: number; depth: number; color: string; inner?: string; z?: number }> = ({ L, rStern, rBow, depth, color, inner, z = 0 }) => (
  <group position={[0, 0, z]} scale={[1, depth / rStern, 1]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[rBow, rStern, L, 8, 1, true, -Math.PI / 2, Math.PI]} />
      <meshLambertMaterial color={color} flatShading side={THREE.FrontSide} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} scale={0.985}>
      <cylinderGeometry args={[rBow, rStern, L, 8, 1, true, -Math.PI / 2, Math.PI]} />
      <meshLambertMaterial color={inner ?? color} flatShading side={THREE.BackSide} />
    </mesh>
  </group>
);

/** A small fishing boat lying on the mud, rolled onto its side. Origin on the ground under the keel. */
export const Boat: React.FC<{ position: V3; yaw?: number; roll?: number; color?: string; cabin?: string; scale?: number }> = ({
  position,
  yaw = 0,
  roll = 0.3,
  color = "#C8372D",
  cabin = "#E8E4DA",
  scale = 1,
}) => {
  const L = 8;
  const rS = 1.6;
  const depth = 1.4;
  // the keel touches the ground at the roll pivot; the rolled side sinks a little into the mud
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <group position={[0, depth * Math.cos(roll) - 0.15, 0]} rotation={[0, 0, roll]}>
        <Hull L={L} rStern={rS} rBow={0.55} depth={depth} color={color} inner="#6A4A34" />
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <shapeGeometry
            args={[
              new THREE.Shape([
                new THREE.Vector2(-rS * 0.96, L / 2),
                new THREE.Vector2(rS * 0.96, L / 2),
                new THREE.Vector2(0.5, -L / 2),
                new THREE.Vector2(-0.5, -L / 2),
              ]),
            ]}
          />
          <meshLambertMaterial color="#8A6A4A" flatShading side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.75, -1.6]} castShadow>
          <BoxG args={[1.9, 1.5, 2.0]} />
          <Flat color={cabin} />
        </mesh>
        <mesh position={[0, 1.1, -0.59]}>
          <planeGeometry args={[1.5, 0.5]} />
          <Flat color="#33465E" />
        </mesh>
        <mesh position={[0, 2.4, 0.6]} castShadow>
          <CylG args={[0.07, 0.09, 3.6, 5]} />
          <Flat color="#4A4F60" />
        </mesh>
        <mesh position={[0, -0.75, 0]} castShadow>
          <BoxG args={[0.18, 0.3, L * 0.92]} />
          <Flat color="#3A2E28" />
        </mesh>
      </group>
    </group>
  );
};

/** A harbour wall of big stone blocks along x (face toward +z at z = 0), `h` tall, with a ladder and tyres. */
export const HarbourWall: React.FC<{ length?: number; h?: number; seed?: string }> = ({ length = 160, h = 8, seed = "hw" }) => (
  <group>
    <mesh position={[0, h / 2, -10]} receiveShadow castShadow>
      <BoxG args={[length, h, 20]} />
      <Flat color="#6E6A66" />
    </mesh>
    {Array.from({ length: Math.floor(length / 4) }, (_, i) =>
      [0, 1, 2].map((row) => (
        <mesh key={`${i}-${row}`} position={[-length / 2 + 2 + i * 4 + (row % 2) * 2, 1 + row * 2.4, 0.05]}>
          <planeGeometry args={[3.7, 2.1]} />
          <Flat color={new THREE.Color("#7A7670").multiplyScalar(0.85 + random(`${seed}${i}${row}`) * 0.3).getStyle()} />
        </mesh>
      )),
    )}
    {/* the old tide line: green weed on the lower third, darker below */}
    <mesh position={[0, 1.2, 0.08]}>
      <planeGeometry args={[length, 2.4]} />
      <Flat color="#3E5A3A" opacity={0.85} />
    </mesh>
    {[-30, 12, 44].map((x) => (
      <group key={x} position={[x, 0, 0.3]}>
        {[-0.5, 0.5].map((dx) => (
          <mesh key={dx} position={[dx, h / 2, 0]}>
            <BoxG args={[0.12, h, 0.12]} />
            <Flat color="#2B2F3E" />
          </mesh>
        ))}
        {Array.from({ length: Math.floor(h / 0.6) }, (_, k) => (
          <mesh key={k} position={[0, 0.4 + k * 0.6, 0]}>
            <BoxG args={[1.0, 0.08, 0.08]} />
            <Flat color="#2B2F3E" />
          </mesh>
        ))}
      </group>
    ))}
    {[-48, -18, 0, 28, 60].map((x) => (
      <mesh key={x} position={[x, h * 0.62, 0.45]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.6, 0.28, 5, 8]} />
        <Flat color="#1E1E22" />
      </mesh>
    ))}
  </group>
);

// ================================================================ Dover

/** White chalk cliffs along x, face toward +z at z = 0, a grass cap on top. */
/** Block `i` of a `Cliffs` row (local to the row): centre x, z, width and top height. */
export const cliffBlock = (seed: string, h: number, length: number, i: number) => ({
  w: 11 + random(`${seed}w${i}`) * 6,
  top: h + (random(`${seed}h${i}`) - 0.5) * 12,
  x: -length / 2 + i * 12 + (random(`${seed}x${i}`) - 0.5) * 2,
  z: -10 - random(`${seed}z${i}`) * 4,
});

export const Cliffs: React.FC<{ position?: V3; length?: number; h?: number; seed?: string }> = ({ position = [0, 0, 0], length = 300, h = 48, seed = "cliff" }) => {
  const n = Math.ceil(length / 12);
  return (
    <group position={position}>
      {Array.from({ length: n }, (_, i) => {
        const { w, top: hh, x, z } = cliffBlock(seed, h, length, i);
        const shade = 0.88 + random(`${seed}c${i}`) * 0.14;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, hh / 2, 0]} castShadow receiveShadow>
              <BoxG args={[w, hh, 20]} />
              <Flat color={new THREE.Color(P.chalk).multiplyScalar(shade).getStyle()} />
            </mesh>
            <mesh position={[0, hh + 0.6, -0.6]}>
              <BoxG args={[w + 0.6, 1.4, 21.4]} />
              <Flat color={P.grass} />
            </mesh>
            {/* dark flint bands */}
            {[0.3, 0.55, 0.78].map((k) => (
              <mesh key={k} position={[0, hh * k, 10.02]}>
                <planeGeometry args={[w * 0.96, 0.35]} />
                <Flat color="#B8B2A4" />
              </mesh>
            ))}
          </group>
        );
      })}
      {Array.from({ length: 26 }, (_, i) => (
        <mesh key={`b${i}`} position={[-length / 2 + random(`${seed}bx${i}`) * length, 0.8, 1 + random(`${seed}bz${i}`) * 6]} scale={[1, 0.7, 1]} castShadow>
          <IcoG args={[1 + random(`${seed}bs${i}`) * 2.2, 0]} />
          <Flat color="#D8D2C4" />
        </mesh>
      ))}
    </group>
  );
};

/** An arrow-shaped signpost board on a post, text on its front (+z) face. `dir` 1 points +x. */
export const Signpost: React.FC<{ position: V3; yaw?: number; text: string; dir?: 1 | -1; h?: number; boardW?: number; boardH?: number; color?: string; ink?: string; lean?: number; y?: number }> = ({
  position,
  yaw = 0,
  text,
  dir = 1,
  h = 4.6,
  boardW = 5,
  boardH = 1.2,
  color = P.cream,
  ink = "#2A2018",
  lean = 0,
  y,
}) => {
  const tip = boardH * 0.55;
  const shape = useMemo(() => {
    const W = boardW / 2;
    const H = boardH / 2;
    const pts = [
      [-W, -H],
      [W - tip, -H],
      [W, 0],
      [W - tip, H],
      [-W, H],
    ].map(([x, yy]) => new THREE.Vector2(x * dir, yy));
    return new THREE.Shape(dir === 1 ? pts : pts.reverse());
  }, [boardW, boardH, tip, dir]);
  const by = y ?? h - boardH * 0.7;
  return (
    <group position={position} rotation={[0, yaw, lean]}>
      <mesh position={[0, h / 2 - 0.4, 0]} castShadow>
        <BoxG args={[0.28, h + 0.8, 0.28]} />
        <Flat color={P.woodDark} />
      </mesh>
      <group position={[(dir * (boardW / 2 - 0.4)) * 1, by, 0.16]}>
        <mesh position={[0, 0, -0.08]} castShadow>
          <extrudeGeometry args={[shape, { depth: 0.16, bevelEnabled: false }]} />
          <Flat color={color} />
        </mesh>
        <CanvasPanel
          position={[-dir * tip * 0.35, 0, 0.09]}
          w={boardW - tip - 0.3}
          h={boardH * 0.86}
          px={640}
          draw={(ctx, W, H) => {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, W, H);
            fitText(ctx, text, W / 2, H / 2 + H * 0.04, W * 0.94, H * 0.62, ink);
          }}
        />
      </group>
    </group>
  );
};

// ================================================================ wrecks and treasure

/** An old wooden shipwreck lying in the mud: a hull broken in two with ribs showing, a snapped mast. */
export const Wreck: React.FC<{ position: V3; yaw?: number; roll?: number; scale?: number; seed?: string; sink?: number }> = ({
  position,
  yaw = 0,
  roll = 0.25,
  scale = 1,
  seed = "wreck",
  sink = 0.6,
}) => {
  const L = 16;
  const r = 3;
  const gap = 3;
  return (
    <group position={[position[0], position[1] - sink, position[2]]} rotation={[0, yaw, 0]} scale={scale}>
      <group position={[0, r * 0.85, 0]} rotation={[0, 0, roll]}>
        {/* stern half and bow half, ribs in the gap */}
        <Hull L={(L - gap) / 2} rStern={r} rBow={r * 0.82} depth={r * 0.85} color={P.wood} inner={P.woodDark} z={-(L + gap) / 4} />
        <Hull L={(L - gap) / 2} rStern={r * 0.78} rBow={1.0} depth={r * 0.72} color={P.wood} inner={P.woodDark} z={(L + gap) / 4} />
        {Array.from({ length: 4 }, (_, i) => (
          <mesh key={i} position={[0, 0, -gap / 2 + 0.3 + i * 0.8]} rotation={[0, 0, Math.PI]} scale={[1, 0.82, 1]}>
            <torusGeometry args={[r * 0.8, 0.12, 4, 8, Math.PI]} />
            <Flat color={P.woodDark} />
          </mesh>
        ))}
        <mesh position={[0, -r * 0.8, 0]}>
          <BoxG args={[0.35, 0.35, L]} />
          <Flat color={P.woodDark} />
        </mesh>
        {/* broken deck planks at the stern */}
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={`p${i}`} position={[(i - 2) * 0.9, 0.02, -L / 2 + 2.4 + random(`${seed}pz${i}`) * 1.2]} rotation={[0, random(`${seed}pr${i}`) * 0.3, 0]}>
            <BoxG args={[0.8, 0.12, 3 + random(`${seed}pl${i}`) * 2]} />
            <Flat color="#8A6A48" />
          </mesh>
        ))}
        {/* snapped mast */}
        <mesh position={[0, 2.4, 2.2]} rotation={[0.3, 0, 0.5]} castShadow>
          <CylG args={[0.16, 0.22, 5, 6]} />
          <Flat color={P.woodDark} />
        </mesh>
        {/* weed and barnacles */}
        {Array.from({ length: 16 }, (_, i) => {
          const a = -Math.PI / 2 + random(`${seed}ba${i}`) * Math.PI;
          const z = (random(`${seed}bz${i}`) - 0.5) * L * 0.9;
          return (
            <mesh key={`w${i}`} position={[Math.sin(a) * r * 0.86, -Math.cos(a) * r * 0.7, z]} scale={[1, 0.5, 1]}>
              <IcoG args={[0.25 + random(`${seed}bs${i}`) * 0.3, 0]} />
              <Flat color={random(`${seed}bc${i}`) < 0.5 ? P.moss : "#C8C0B0"} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

/** A gold coin (lying flat at y = 0.015 when resting). */
const Coin: React.FC<{ position: V3; rotation?: V3; r?: number }> = ({ position, rotation = [0, 0, 0], r = 0.13 }) => (
  <mesh position={position} rotation={rotation} castShadow>
    <cylinderGeometry args={[r, r, 0.035, 8]} />
    <Flat color={P.gold} />
  </mesh>
);

/**
 * An old treasure chest (front toward +z). `open` 0..1 swings the lid back; `spill` 0..1 throws coins out
 * the front on seeded arcs that land on y = 0 and stay. Origin on the ground under the chest.
 */
export const TreasureChest: React.FC<{ position: V3; yaw?: number; open?: number; spill?: number; scale?: number; seed?: string }> = ({
  position,
  yaw = 0,
  open = 0,
  spill = 0,
  scale = 1,
  seed = "chest",
}) => {
  const W = 1.8;
  const H = 1.0;
  const D = 1.1;
  const coins = 26;
  const g = 9.8;
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <BoxG args={[W, H, D]} />
        <Flat color={P.wood} />
      </mesh>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, H / 2, 0]}>
          <BoxG args={[0.14, H + 0.04, D + 0.04]} />
          <Flat color="#3A3A42" />
        </mesh>
      ))}
      {/* gold heap inside */}
      <mesh position={[0, H - 0.05, 0]} scale={[1.4, 0.35, 0.8]}>
        <IcoG args={[0.6, 1]} />
        <Flat color={P.gold} />
      </mesh>
      {open > 0.2 ? <Halo position={[0, H + 0.4, 0]} size={3.2 * clamp01((open - 0.2) * 2)} color="#FFD27A" opacity={0.55} /> : null}
      {open > 0.2 ? <pointLight position={[0, H + 0.6, 0.6]} color="#FFC860" intensity={6 * clamp01((open - 0.2) * 2)} distance={6} decay={2} /> : null}
      {/* lid: hinged at the back top edge */}
      <group position={[0, H, -D / 2]} rotation={[-open * 1.9, 0, 0]}>
        <mesh position={[0, 0, D / 2]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[D / 2, D / 2, W, 8, 1, false, 0, Math.PI]} />
          <Flat color="#8A6040" />
        </mesh>
        <mesh position={[0, 0.2, D + 0.01]}>
          <BoxG args={[0.3, 0.36, 0.08]} />
          <Flat color={P.gold} />
        </mesh>
      </group>
      {spill > 0
        ? Array.from({ length: coins }, (_, i) => {
            const t0 = random(`${seed}t${i}`) * 0.5;
            const tt = Math.max(0, spill * 1.6 - t0);
            if (tt <= 0) return null;
            const vx = (random(`${seed}vx${i}`) - 0.5) * 4.4;
            const vz = 1.4 + random(`${seed}vz${i}`) * 2.2;
            const vy = 1.3 + random(`${seed}vy${i}`) * 1.4;
            const y0 = H + 0.1;
            const tLand = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g;
            const ts = Math.min(tt, tLand);
            const landed = tt >= tLand;
            const p: V3 = [vx * ts, landed ? 0.02 : y0 + vy * ts - 0.5 * g * ts * ts, D / 2 + vz * ts];
            return <Coin key={i} position={p} rotation={landed ? [0, 0, 0] : [tt * 9 + i, tt * 5, 0]} />;
          })
        : null}
    </group>
  );
};

// ================================================================ the liner

const LINER = { L: 60, W: 7.2, hull: 7, red: 1.6 };

/**
 * Our own four-funnel ocean liner standing upright on the seabed (bow toward +z), rusted.
 * Origin on the ground under the keel; `sink` pushes it into the mud. No names, flags or logos.
 */
export const Liner: React.FC<{ position: V3; yaw?: number; sink?: number; scale?: number; roll?: number }> = ({ position, yaw = 0, sink = 1.2, scale = 1, roll = 0.04 }) => {
  const { L, W, hull, red } = LINER;
  const plan = useMemo(() => {
    const s = new THREE.Shape();
    // shape y maps to world -z after the rotation below: y = -L/2 is the bow
    s.moveTo(-W / 2, L / 2);
    s.lineTo(W / 2, L / 2);
    s.lineTo(W / 2, -L / 2 + 10);
    s.quadraticCurveTo(W / 2, -L / 2 + 3, 0, -L / 2);
    s.quadraticCurveTo(-W / 2, -L / 2 + 3, -W / 2, -L / 2 + 10);
    s.closePath();
    return s;
  }, [L, W]);
  const funnels = [12.5, 4.5, -3.5, -11.5];
  return (
    <group position={[position[0], position[1] - sink, position[2]]} rotation={[0, yaw, roll]} scale={scale}>
      {/* red bottom, black hull */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <extrudeGeometry args={[plan, { depth: red, bevelEnabled: false, curveSegments: 4 }]} />
        <Flat color="#7A2A22" />
      </mesh>
      <mesh position={[0, red, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <extrudeGeometry args={[plan, { depth: hull - red, bevelEnabled: false, curveSegments: 4 }]} />
        <Flat color="#1E1F26" />
      </mesh>
      {/* gold line, portholes */}
      {[1, -1].map((sd) => (
        <group key={sd}>
          <mesh position={[(W / 2 + 0.02) * sd, hull - 0.5, -2]} rotation={[0, (Math.PI / 2) * sd, 0]}>
            <planeGeometry args={[L - 14, 0.12]} />
            <Flat color="#C8A050" />
          </mesh>
          {[2.6, 4.2].map((y) =>
            Array.from({ length: 22 }, (_, i) => (
              <mesh key={`${y}-${i}`} position={[(W / 2 + 0.03) * sd, y + red * 0.2, -L / 2 + 4 + i * 2.1]} rotation={[0, (Math.PI / 2) * sd, 0]}>
                <circleGeometry args={[0.16, 6]} />
                <Flat color="#5C5A52" />
              </mesh>
            )),
          )}
          {/* rust streaks */}
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={`r${i}`} position={[(W / 2 + 0.04) * sd, hull - 1.6 - random(`lr${sd}${i}`) * 1.4, -L / 2 + 6 + i * 5.4 + random(`lz${i}`) * 2]} rotation={[0, (Math.PI / 2) * sd, 0]}>
              <planeGeometry args={[0.5 + random(`lw${i}`) * 0.6, 2.2 + random(`lh${i}`) * 1.8]} />
              <Flat color="#7A4228" opacity={0.85} />
            </mesh>
          ))}
        </group>
      ))}
      {/* white superstructure: two decks */}
      <mesh position={[0, hull + 0.9, -1]} castShadow receiveShadow>
        <BoxG args={[W * 0.9, 1.8, L * 0.66]} />
        <Flat color="#E4DFD4" />
      </mesh>
      <mesh position={[0, hull + 2.6, -1.5]} castShadow>
        <BoxG args={[W * 0.78, 1.6, L * 0.56]} />
        <Flat color="#EDE9E0" />
      </mesh>
      {[1, -1].map((sd) => (
        <group key={`w${sd}`}>
          {[hull + 0.9, hull + 2.6].map((y, k) => (
            <mesh key={y} position={[(W * (k ? 0.39 : 0.45) + 0.02) * sd, y, -1.2]} rotation={[0, (Math.PI / 2) * sd, 0]}>
              <planeGeometry args={[L * (k ? 0.54 : 0.64), 0.45]} />
              <Flat color="#3A4458" />
            </mesh>
          ))}
        </group>
      ))}
      {/* bridge */}
      <mesh position={[0, hull + 4.0, 15.5]} castShadow>
        <BoxG args={[W * 0.86, 1.2, 2.4]} />
        <Flat color="#EDE9E0" />
      </mesh>
      {/* four raked funnels, buff with black tops */}
      {funnels.map((z, i) => (
        <group key={i} position={[0, hull + 3.4, z]} rotation={[-0.12, 0, 0]}>
          <mesh position={[0, 3.4, 0]} castShadow>
            <CylG args={[1.05, 1.15, 6.8, 10]} />
            <Flat color="#C48A3C" />
          </mesh>
          <mesh position={[0, 7.3, 0]} castShadow>
            <CylG args={[1.06, 1.06, 1.0, 10]} />
            <Flat color="#1E1F26" />
          </mesh>
          <mesh position={[0, 2.2 + random(`fu${i}`), 1.06]}>
            <planeGeometry args={[0.5, 2.4]} />
            <Flat color="#7A4228" opacity={0.8} />
          </mesh>
        </group>
      ))}
      {/* masts */}
      {[24, -24].map((z, i) => (
        <mesh key={z} position={[0, hull + 7 - i * 1.5, z]} rotation={[-0.08, 0, 0]} castShadow>
          <CylG args={[0.14, 0.2, 14 - i * 3, 6]} />
          <Flat color="#C8A878" />
        </mesh>
      ))}
      {/* rusticles hanging from the rail */}
      {[1, -1].map((sd) =>
        Array.from({ length: 12 }, (_, i) => (
          <mesh key={`ru${sd}${i}`} position={[(W / 2 + 0.1) * sd, hull - 0.4, -L / 2 + 8 + i * 4 + random(`rz${sd}${i}`) * 2]} rotation={[Math.PI, 0, 0]}>
            <ConeG args={[0.18, 0.8 + random(`rh${sd}${i}`) * 1.2, 4]} />
            <Flat color="#9A5228" />
          </mesh>
        )),
      )}
    </group>
  );
};

/** World height of the liner's top deck (for camera framing). */
export const linerDeckY = (scale: number, sink = 1.2) => (LINER.hull + 3.4) * scale - sink;

// ================================================================ deep-sea creatures

/** Points along a curling arm lying on the ground, from `start` along `angle`, wiggling with t. */
const armPath = (start: V3, angle: number, len: number, n: number, curl: number, phase: number, t: number, wiggle: number): V3[] => {
  const pts: V3[] = [start];
  let a = angle;
  let p = new THREE.Vector3(...start);
  const step = len / n;
  for (let k = 1; k <= n; k++) {
    a += curl * (k / n) + Math.sin(k * 0.9 + phase + t * 2.4) * 0.18 * wiggle;
    p = p.clone().add(new THREE.Vector3(Math.sin(a) * step, 0, Math.cos(a) * step));
    pts.push([p.x, start[1] * (1 - (k / n) * 0.6), p.z]);
  }
  return pts;
};

/** A giant squid sprawled on the mud: long mantle toward -z, eight arms and two long tentacles toward +z. */
export const GiantSquid: React.FC<{ position: V3; yaw?: number; t: number; scale?: number; twitch?: number; color?: string }> = ({
  position,
  yaw = 0,
  t,
  scale = 1,
  twitch = 1,
  color = "#C4524A",
}) => {
  const light = new THREE.Color(color).lerp(new THREE.Color("#F0B0A0"), 0.35).getStyle();
  const arms = Array.from({ length: 8 }, (_, i) => armPath([0, 0.32, 1.2], -0.9 + (i / 7) * 1.8, 4.2 + random(`sq${i}`) * 1.2, 7, (random(`sqc${i}`) - 0.5) * 1.6, i * 1.3, t, twitch));
  const tentacles = [-1, 1].map((sd) => armPath([0.3 * sd, 0.26, 1.2], 0.35 * sd, 9, 10, -0.5 * sd, sd * 2, t, twitch));
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {/* mantle */}
      <mesh position={[0, 0.85, -3.4]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.78]} castShadow>
        <cylinderGeometry args={[1.05, 0.35, 6.2, 8]} />
        <Flat color={color} />
      </mesh>
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[0.9 * sd, 0.5, -6.0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.15]}>
          <ConeG args={[1.0, 2.2, 3]} />
          <Flat color={color} />
        </mesh>
      ))}
      {/* head with the huge eye */}
      <mesh position={[0, 0.85, 0.3]} scale={[1, 0.85, 1.1]} castShadow>
        <IcoG args={[1.0, 1]} />
        <Flat color={light} />
      </mesh>
      {[1, -1].map((sd) => (
        <group key={`e${sd}`} position={[1.01 * sd, 0.98, 0.3]} rotation={[0, (Math.PI / 2) * sd, 0]}>
          <mesh>
            <circleGeometry args={[0.46, 10]} />
            <Flat color="#F2F0E6" />
          </mesh>
          <mesh position={[0, -0.02, 0.01]}>
            <circleGeometry args={[0.28, 10]} />
            <Flat color="#1A1A24" />
          </mesh>
          <mesh position={[0.09, 0.08, 0.02]}>
            <circleGeometry args={[0.07, 6]} />
            <Flat color="#FFFFFF" />
          </mesh>
        </group>
      ))}
      {arms.map((pts, i) =>
        pts.slice(0, -1).map((a, k) => <Seg key={`${i}-${k}`} a={a} b={pts[k + 1]} r0={0.3 * (1 - k / 8) + 0.04} r1={0.3 * (1 - (k + 1) / 8) + 0.04} color={k % 2 ? color : light} />),
      )}
      {tentacles.map((pts, i) => (
        <group key={`t${i}`}>
          {pts.slice(0, -1).map((a, k) => (
            <Seg key={k} a={a} b={pts[k + 1]} r0={0.12} color={color} sides={5} />
          ))}
          <mesh position={pts[pts.length - 1]} scale={[0.6, 0.4, 1.3]}>
            <IcoG args={[0.4, 0]} />
            <Flat color={light} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * An anglerfish lying on its belly (mouth toward +z): dark lumpy body, needle teeth, a glowing lure on a stalk.
 * `jaw` 0..1 opens the mouth; `lure` 0..1 is the lure's glow.
 */
export const Anglerfish: React.FC<{ position: V3; yaw?: number; t: number; scale?: number; jaw?: number; lure?: number }> = ({ position, yaw = 0, t, scale = 1, jaw = 0.4, lure = 1 }) => {
  const body = "#3E3A4C";
  const stalk: V3[] = [
    [0, 1.55, 0.3],
    [0, 2.35, 0.65],
    [0, 2.6, 1.35],
    [0, 2.3 + Math.sin(t * 3) * 0.08, 1.95],
  ];
  const bulb = stalk[3];
  const glow = "#9CF0FF";
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, 1.0, -0.2]} scale={[0.95, 0.9, 1.15]} castShadow>
        <IcoG args={[1.1, 1]} />
        <Flat color={body} />
      </mesh>
      {/* tail */}
      <mesh position={[0, 0.9, -1.75]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.25, 1, 1]}>
        <ConeG args={[0.9, 1.2, 4]} />
        <Flat color="#2E2A3A" />
      </mesh>
      {/* lower jaw drops open */}
      <group position={[0, 0.7, 0.6]} rotation={[jaw * 0.55, 0, 0]}>
        <mesh position={[0, -0.1, 0.35]} scale={[0.95, 0.35, 0.75]}>
          <IcoG args={[1.0, 1]} />
          <Flat color="#4A4458" />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[(i - 4) * 0.2, 0.25, 0.95 - Math.abs(i - 4) * 0.07]} rotation={[0.2, 0, 0]}>
            <ConeG args={[0.06, 0.42, 3]} />
            <Flat color="#ECE6D8" />
          </mesh>
        ))}
      </group>
      {/* mouth inside and upper teeth */}
      <mesh position={[0, 0.85, 0.95]} scale={[0.75, 0.3 + jaw * 0.25, 0.25]}>
        <IcoG args={[0.8, 1]} />
        <Flat color="#120E18" />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`u${i}`} position={[(i - 4) * 0.2, 0.95, 1.08 - Math.abs(i - 4) * 0.07]} rotation={[Math.PI - 0.2, 0, 0]}>
          <ConeG args={[0.06, 0.48, 3]} />
          <Flat color="#ECE6D8" />
        </mesh>
      ))}
      {/* small mean eyes */}
      {[1, -1].map((sd) => (
        <group key={sd} position={[0.62 * sd, 1.55, 0.55]}>
          <mesh>
            <IcoG args={[0.14, 1]} />
            <Flat color="#D8E4C8" />
          </mesh>
          <mesh position={[0.03 * sd, 0, 0.09]}>
            <IcoG args={[0.07, 0]} />
            <Flat color={P.pupil} />
          </mesh>
        </group>
      ))}
      {stalk.slice(0, -1).map((a, k) => (
        <Seg key={k} a={a} b={stalk[k + 1]} r0={0.06} color="#4A4458" sides={4} />
      ))}
      <mesh position={bulb}>
        <IcoG args={[0.2, 1]} />
        <Glow color={new THREE.Color("#2A3A40").lerp(new THREE.Color(glow), lure).getStyle()} />
      </mesh>
      {lure > 0.05 ? <Halo position={bulb} size={2.6 * lure} color={glow} opacity={0.8} /> : null}
      {lure > 0.05 ? <pointLight position={[bulb[0], bulb[1], bulb[2] + 0.3]} color={glow} intensity={5 * lure} distance={5} decay={2} /> : null}
      {/* side fins */}
      {[1, -1].map((sd) => (
        <mesh key={`f${sd}`} position={[1.0 * sd, 0.45, -0.2]} rotation={[0, 0, sd * 1.2]} scale={[0.2, 1, 0.7]}>
          <ConeG args={[0.5, 0.8, 3]} />
          <Flat color="#2E2A3A" />
        </mesh>
      ))}
    </group>
  );
};

// ================================================================ the trench

/**
 * A vertical faceted rock wall: width `w`, from y = 0 down to y = -h, facing +z, its face displaced
 * by noise and darkening with depth. Origin at the rim centre.
 */
export const TrenchWall: React.FC<{ position: V3; yaw?: number; w?: number; h?: number; seed?: string; top?: string; bottom?: string }> = ({
  position,
  yaw = 0,
  w = 300,
  h = 260,
  seed = "tw",
  top = P.seabed,
  bottom = "#0C0C14",
}) => {
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 40, 34);
    g.translate(0, -h / 2, 0);
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const edge = y > -0.5 ? 0 : 1;
      pos.setZ(i, (fbm3(seed, x * 0.05, y * 0.05, 0.3, 3) - 0.5) * 22 * edge);
    }
    const ng = g.toNonIndexed();
    ng.computeVertexNormals();
    const p2 = ng.getAttribute("position");
    const ct = new THREE.Color(top);
    const cb = new THREE.Color(bottom);
    const col = new Float32Array(p2.count * 3);
    for (let f = 0; f < p2.count / 3; f++) {
      const y = (p2.getY(f * 3) + p2.getY(f * 3 + 1) + p2.getY(f * 3 + 2)) / 3;
      const c = ct.clone().lerp(cb, clamp01(-y / (h * 0.55)) ** 0.8).multiplyScalar(1 + (random(`${seed}${f}`) - 0.5) * 0.16);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f * 3 + k) * 3);
    }
    ng.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return ng;
  }, [w, h, seed, top, bottom]);
  return (
    <mesh geometry={geom} position={position} rotation={[0, yaw, 0]} receiveShadow>
      <Flat color="#FFFFFF" vertexColors />
    </mesh>
  );
};

/** Unit: 3 world units per km in the trench diagram. */
export const KM = 3;
/** The trench cross-section (front face toward +z): seabed at y = 0, the trench floor at -11 km. */
export const TrenchSection: React.FC<{ depthKm?: number; topW?: number; bottomW?: number }> = ({ depthKm = 11, topW = 46, bottomW = 22 }) => {
  const D = depthKm * KM;
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    const ext = 70;
    const base = -D - 14;
    s.moveTo(-ext, base);
    s.lineTo(-ext, 0);
    s.lineTo(-topW / 2 - 6, 0.6);
    s.lineTo(-topW / 2, 0);
    s.lineTo(-topW / 2 + 4, -D * 0.35);
    s.lineTo(-bottomW / 2 - 2, -D * 0.8);
    s.lineTo(-bottomW / 2, -D);
    s.lineTo(bottomW / 2, -D);
    s.lineTo(bottomW / 2 + 3, -D * 0.75);
    s.lineTo(topW / 2 - 3, -D * 0.3);
    s.lineTo(topW / 2, 0);
    s.lineTo(topW / 2 + 8, -0.4);
    s.lineTo(ext, 0);
    s.lineTo(ext, base);
    s.closePath();
    return s;
  }, [D, topW, bottomW]);
  return (
    <group>
      <mesh position={[0, 0, -8]} castShadow receiveShadow>
        <extrudeGeometry args={[shape, { depth: 8, bevelEnabled: false }]} />
        <Flat color={P.seabed} />
      </mesh>
      {/* strata lines on the front face */}
      {[-6, -14, -22, -30, -38].map((y, i) => (
        <mesh key={y} position={[0, y, 0.02]}>
          <planeGeometry args={[140, 0.5]} />
          <Flat color={i % 2 ? "#5A4E42" : "#7A6A56"} />
        </mesh>
      ))}
      {/* the dark trench interior, a backdrop behind the cut */}
      <mesh position={[0, -D / 2, -7.9]}>
        <planeGeometry args={[topW, D]} />
        <Flat color="#0E0E18" />
      </mesh>
    </group>
  );
};

/** A tall vertical ruler with ticks (glowing), from y0 to y1 at x, z. */
export const Ruler: React.FC<{ x: number; z: number; y0: number; y1: number; ticks?: number; color?: string; progress?: number }> = ({ x, z, y0, y1, ticks = 11, color = P.amber, progress = 1 }) => {
  const top = lerp(y0, y1, clamp01(progress));
  return (
    <group>
      <mesh position={[x, (y0 + top) / 2, z]}>
        <boxGeometry args={[0.35, Math.max(0.01, Math.abs(top - y0)), 0.35]} />
        <Glow color={color} fog={false} />
      </mesh>
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const y = lerp(y0, y1, i / ticks);
        if ((y1 > y0 && y > top + 0.01) || (y1 < y0 && y < top - 0.01)) return null;
        return (
          <mesh key={i} position={[x + 0.6, y, z]}>
            <boxGeometry args={[i % 5 === 0 ? 1.6 : 0.9, 0.22, 0.22]} />
            <Glow color={color} fog={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ================================================================ week 1: town, weather, river

/** The weather map on a big screen: our own invented continents, sun icons everywhere, no rain. */
export const drawNoRain = (t: number) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#123A6A";
  ctx.fillRect(0, 0, W, H);
  // invented landmasses (no real map)
  const blobs: [number, number, number, number][] = [
    [0.22, 0.42, 0.16, 0.2],
    [0.48, 0.36, 0.12, 0.14],
    [0.62, 0.55, 0.2, 0.16],
    [0.82, 0.38, 0.1, 0.18],
    [0.35, 0.7, 0.12, 0.1],
  ];
  ctx.fillStyle = "#B89A62";
  blobs.forEach(([x, y, rx, ry], i) => {
    ctx.beginPath();
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const r = 0.8 + random(`nr${i}${k}`) * 0.4;
      const px = (x + Math.cos(a) * rx * r) * W;
      const py = (y + Math.sin(a) * ry * r) * H;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });
  // suns everywhere
  const suns: [number, number][] = [
    [0.2, 0.4],
    [0.47, 0.34],
    [0.62, 0.55],
    [0.83, 0.36],
    [0.35, 0.68],
    [0.12, 0.62],
    [0.72, 0.28],
    [0.9, 0.62],
    [0.52, 0.66],
  ];
  suns.forEach(([x, y], i) => {
    const r = H * 0.045 * (1 + Math.sin(t * 4 + i) * 0.06);
    ctx.save();
    ctx.translate(x * W, y * H);
    ctx.rotate(t * 0.6 + i);
    ctx.fillStyle = "#FFC23A";
    for (let k = 0; k < 8; k++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(r * 1.15, -r * 0.12, r * 0.55, r * 0.24);
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  // banner
  ctx.fillStyle = "rgba(10,14,30,0.85)";
  ctx.fillRect(0, H * 0.82, W, H * 0.18);
  ctx.fillStyle = "#E8344A";
  ctx.fillRect(0, H * 0.82, W * 0.025, H * 0.18);
  fitText(ctx, "NO RAIN FORECAST… ANYWHERE", W / 2, H * 0.915, W * 0.88, H * 0.1, "#FFFFFF");
  ctx.fillStyle = "rgba(10,14,30,0.85)";
  ctx.fillRect(W * 0.03, H * 0.05, W * 0.3, H * 0.11);
  ctx.font = CANVAS_FONT(H * 0.06);
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("WEATHER", W * 0.05, H * 0.105);
};

/** A river in a channel along z (banks at |x| = w/2), its water narrowing to a trickle as `dry` goes 0 → 1. */
export const River: React.FC<{ dry: number; w?: number; length?: number; t: number; seed?: string }> = ({ dry, w = 18, length = 400, t, seed = "riv" }) => {
  const water = lerp(w * 0.92, 0.9, clamp01(dry));
  const level = lerp(-0.6, -2.6, clamp01(dry));
  return (
    <group>
      {/* banks */}
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[sd * (w / 2 + 50), -0.5, 0]} receiveShadow>
          <BoxG args={[100, 1, length]} />
          <Flat color="#7E8C4E" />
        </mesh>
      ))}
      {[1, -1].map((sd) => (
        <mesh key={`s${sd}`} position={[sd * (w / 2 - 1.2), -1.6, 0]} rotation={[0, 0, sd * 0.55]} receiveShadow>
          <BoxG args={[3.6, 0.6, length]} />
          <Flat color={P.dryEarth} />
        </mesh>
      ))}
      {/* riverbed: cracked mud and stones, revealed as the water drops */}
      <mesh position={[0, -3.0, 0]} receiveShadow>
        <BoxG args={[w, 0.4, length]} />
        <Flat color="#8E7656" />
      </mesh>
      <group position={[0, -2.8, 0]}>
        <Rocks area={[-w / 2 + 1, w / 2 - 1, -length / 2, length / 2]} count={140} seed={seed} size={[0.3, 0.9]} color="#8A8478" avoid={(x) => Math.abs(x) < water / 2 + 0.2} />
      </group>
      <mesh position={[0, level, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[water, length]} />
        <Flat color="#3A76A8" />
      </mesh>
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={`r${i}`} position={[(random(`${seed}rx${i}`) - 0.5) * water * 0.8, level + 0.02, ((random(`${seed}rz${i}`) * length + t * 4) % length) - length / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[Math.min(water * 0.5, 0.3 + random(`${seed}rw${i}`)), 2]} />
          <Glow color="#9FC8E8" opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/** A simple stone road bridge across the river (deck along x at height y, at z). */
export const Bridge: React.FC<{ z: number; span?: number; y?: number }> = ({ z, span = 26, y = 0.6 }) => (
  <group position={[0, 0, z]}>
    <mesh position={[0, y, 0]} castShadow receiveShadow>
      <BoxG args={[span, 1.0, 7]} />
      <Flat color="#8A8478" />
    </mesh>
    {[-1, 1].map((sd) => (
      <mesh key={sd} position={[0, y + 0.9, sd * 3.3]} castShadow>
        <BoxG args={[span, 0.8, 0.4]} />
        <Flat color="#9A948A" />
      </mesh>
    ))}
    {[-4.5, 4.5].map((x) => (
      <mesh key={x} position={[x, -1.4, 0]} castShadow>
        <BoxG args={[1.6, 3.6, 6]} />
        <Flat color="#7A746A" />
      </mesh>
    ))}
  </group>
);

// ================================================================ month 1: cracked field

/**
 * A dried-out field: raised earth tiles separated by dark cracks (seeded jittered grid), dead crop stalks
 * in rows. `frost` 0..1 whitens it for the freezing night.
 */
export const CrackedField: React.FC<{ size?: number; tile?: number; seed?: string; frost?: number; crops?: boolean; clear?: number }> = ({
  size = 140,
  tile = 3.2,
  seed = "crack",
  frost = 0,
  crops = true,
  clear = 0,
}) => {
  const n = Math.floor(size / tile);
  const fq = Math.round(frost * 10) / 10;
  const geom = useMemo(() => {
    const parts: number[] = [];
    const cols: number[] = [];
    const base = new THREE.Color(P.dryEarth);
    const ice = new THREE.Color(P.frost);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const cx = -size / 2 + (i + 0.5) * tile;
        const cz = -size / 2 + (j + 0.5) * tile;
        const corners: [number, number][] = [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ].map(([a, b], k) => [cx + (a + (random(`${seed}${i}${j}${k}a`) - 0.5) * 0.25) * tile * 0.88, cz + (b + (random(`${seed}${i}${j}${k}b`) - 0.5) * 0.25) * tile * 0.88]);
        const h = 0.08 + random(`${seed}${i}${j}h`) * 0.12;
        const c = base.clone().multiplyScalar(0.85 + random(`${seed}${i}${j}c`) * 0.25).lerp(ice, fq * (0.7 + random(`${seed}${i}${j}f`) * 0.3));
        // top as two triangles (curled edges: centre a touch higher)
        const ctr: [number, number, number] = [cx, h + 0.06, cz];
        for (let k = 0; k < 4; k++) {
          const a = corners[k];
          const b = corners[(k + 1) % 4];
          parts.push(ctr[0], ctr[1], ctr[2], b[0], h, b[1], a[0], h, a[1]);
          const shade = 0.92 + (k % 2) * 0.08;
          for (let q = 0; q < 3; q++) cols.push(c.r * shade, c.g * shade, c.b * shade);
          // side wall down to the crack floor
          parts.push(a[0], h, a[1], b[0], h, b[1], b[0], -0.05, b[1], a[0], h, a[1], b[0], -0.05, b[1], a[0], -0.05, a[1]);
          for (let q = 0; q < 6; q++) cols.push(c.r * 0.7, c.g * 0.7, c.b * 0.7);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(parts, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [n, size, tile, seed, fq]);
  return (
    <group>
      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size, size]} />
        <Flat color="#3E3026" />
      </mesh>
      <mesh geometry={geom} receiveShadow castShadow>
        <Flat color="#FFFFFF" vertexColors />
      </mesh>
      {crops
        ? Array.from({ length: 16 }, (_, r) =>
            Array.from({ length: 26 }, (_, k) => {
              const x = -size / 2 + 6 + k * ((size - 12) / 25) + (random(`${seed}sx${r}${k}`) - 0.5) * 1.2;
              const z = -size / 2 + 6 + r * ((size - 12) / 15);
              if (Math.hypot(x, z) < clear) return null;
              const hh = 0.9 + random(`${seed}sh${r}${k}`) * 0.8;
              const bend = 0.4 + random(`${seed}sb${r}${k}`) * 0.9;
              return (
                <group key={`${r}-${k}`} position={[x, 0, z]} rotation={[0, random(`${seed}sy${r}${k}`) * 6, bend]}>
                  <mesh position={[0, hh / 2, 0]}>
                    <BoxG args={[0.08, hh, 0.08]} />
                    <Flat color={new THREE.Color(P.deadCrop).lerp(new THREE.Color(P.frost), fq * 0.6).getStyle()} />
                  </mesh>
                  <mesh position={[0, hh, 0]} rotation={[0, 0, 0.5]} scale={[1, 1, 0.3]}>
                    <ConeG args={[0.18, 0.5, 3]} />
                    <Flat color="#8A6A3A" />
                  </mesh>
                </group>
              );
            }),
          )
        : null}
    </group>
  );
};

/** A big roadside thermometer on a post (face toward +z): the red/blue column tracks `temp` (°C). */
export const Thermometer: React.FC<{ position: V3; yaw?: number; temp: number; h?: number }> = ({ position, yaw = 0, temp, h = 6.4 }) => {
  const k = clamp01((temp + 20) / 70);
  const hot = temp > 15;
  const color = hot ? "#E8392A" : "#3A9BFF";
  const tubeH = h * 0.62;
  const tube0 = 1.4;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.9, -0.1]} castShadow>
        <BoxG args={[0.3, 1.8, 0.3]} />
        <Flat color="#4A4F60" />
      </mesh>
      <mesh position={[0, 1.8 + h / 2, -0.12]} castShadow>
        <BoxG args={[2.2, h, 0.22]} />
        <Flat color="#ECE8DC" />
      </mesh>
      <CanvasPanel
        position={[0, 1.8 + h / 2, 0.005]}
        w={2.0}
        h={h - 0.2}
        px={360}
        draw={(ctx, W, H) => {
          ctx.fillStyle = "#ECE8DC";
          ctx.fillRect(0, 0, W, H);
          // scale -20 .. 50 along the tube
          const yOf = (c: number) => H - ((tube0 - 0.1 + ((c + 20) / 70) * tubeH) / (h - 0.2)) * H;
          ctx.fillStyle = "#2A2A30";
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.font = CANVAS_FONT(W * 0.13);
          for (let c = -20; c <= 50; c += 10) {
            const y = yOf(c);
            ctx.fillRect(W * 0.58, y - 2, W * 0.12, 4);
            ctx.fillText(`${c}`, W * 0.52, y);
          }
          // the big readout at the top
          ctx.fillStyle = "#14141C";
          ctx.fillRect(W * 0.06, H * 0.015, W * 0.88, H * 0.12);
          fitText(ctx, `${Math.round(temp)}°C`, W / 2, H * 0.078, W * 0.8, H * 0.08, hot ? "#FF6A4A" : "#7FC4FF");
        }}
      />
      {/* glass tube, column and bulb */}
      <mesh position={[W_TUBE_X, 1.8 + tube0 + tubeH / 2, 0.15]}>
        <CylG args={[0.14, 0.14, tubeH, 8]} />
        <meshLambertMaterial color="#F4F8FF" transparent opacity={0.55} />
      </mesh>
      <mesh position={[W_TUBE_X, 1.8 + tube0 + (tubeH * k) / 2, 0.15]}>
        <CylG args={[0.09, 0.09, Math.max(0.02, tubeH * k), 6]} />
        <Glow color={color} />
      </mesh>
      <mesh position={[W_TUBE_X, 1.8 + tube0 - 0.2, 0.15]}>
        <IcoG args={[0.3, 1]} />
        <Glow color={color} />
      </mesh>
      <Halo position={[W_TUBE_X, 1.8 + tube0 - 0.2, 0.4]} size={1.6} color={color} opacity={0.5} />
    </group>
  );
};
const W_TUBE_X = 0.45;

// ================================================================ year 10

/** Tiny glowing ocean plants (diatoms, chains, star shapes) drifting; `fade` 0..1 greys and sinks them. */
export const Plankton: React.FC<{ t: number; fade?: number; count?: number; seed?: string; spread?: [number, number, number] }> = ({
  t,
  fade = 0,
  count = 60,
  seed = "pk",
  spread = [10, 16, 8],
}) => {
  const live = new THREE.Color("#5CE0A0");
  const dead = new THREE.Color("#6A6250");
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const kind = Math.floor(random(`${seed}k${i}`) * 3);
        const x = (random(`${seed}x${i}`) - 0.5) * spread[0] + Math.sin(t * 0.5 + i) * 0.15;
        const y = (random(`${seed}y${i}`) - 0.5) * spread[1] + Math.cos(t * 0.4 + i * 1.7) * 0.2 - fade * fade * (2 + random(`${seed}s${i}`) * 3);
        const z = (random(`${seed}z${i}`) - 0.5) * spread[2];
        const s = 0.25 + random(`${seed}r${i}`) * 0.4;
        const c = live.clone().lerp(dead, clamp01(fade * 1.3 - random(`${seed}f${i}`) * 0.3)).getStyle();
        const rot: V3 = [t * 0.3 + i, t * 0.2 + i * 2, 0];
        return (
          <group key={i} position={[x, y, z]} rotation={rot} scale={s}>
            {kind === 0 ? (
              <mesh scale={[1, 0.35, 1]}>
                <CylG args={[1, 1, 0.6, 8]} />
                <Glow color={c} opacity={0.85} />
              </mesh>
            ) : kind === 1 ? (
              [0, 1, 2, 3].map((q) => (
                <mesh key={q} position={[(q - 1.5) * 0.9, 0, 0]} scale={[0.5, 1, 0.5]}>
                  <IcoG args={[0.7, 0]} />
                  <Glow color={c} opacity={0.85} />
                </mesh>
              ))
            ) : (
              [0, 1, 2, 3, 4, 5].map((q) => (
                <mesh key={q} rotation={[0, 0, (q / 6) * Math.PI * 2]} position={[0, 0, 0]}>
                  <boxGeometry args={[0.18, 2.2, 0.18]} />
                  <Glow color={c} opacity={0.85} />
                </mesh>
              ))
            )}
          </group>
        );
      })}
    </group>
  );
};

/** A small red planet (Mars stand-in): faceted, rusty, with a darker band of craters. */
export const RedPlanet: React.FC<{ position: V3; radius?: number; rotation?: V3 }> = ({ position, radius = 1, rotation = [0, 0, 0] }) => {
  const geom = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(radius, 3);
    const pos = g.getAttribute("position");
    const col = new Float32Array(pos.count * 3);
    const a = new THREE.Color(P.marsRed);
    const b = new THREE.Color(P.marsDark);
    const p = new THREE.Vector3();
    for (let f = 0; f < pos.count / 3; f++) {
      p.fromBufferAttribute(pos, f * 3).normalize();
      const m = fbm3("mars", p.x * 2, p.y * 2, p.z * 2, 3);
      const c = a.clone().lerp(b, clamp01((m - 0.42) * 3)).multiplyScalar(1 + (random(`mj${f}`) - 0.5) * 0.12);
      if (Math.abs(p.y) > 0.94) c.set(P.ice);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f * 3 + k) * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [radius]);
  return (
    <mesh geometry={geom} position={position} rotation={rotation}>
      <Flat color="#FFFFFF" vertexColors />
    </mesh>
  );
};

// ================================================================ overlays

/** A stamp ("DAY / 1", "WEEK / 1", "YEAR / 10") that slams in at a chapter start. */
export const TimeStamp: React.FC<{ label: string; value: string; lt: number }> = ({ label, value, lt }) => {
  if (lt > 1.3 || lt < 0) return null;
  const inK = clamp01(lt / 0.12);
  const out = clamp01((lt - 1.0) / 0.3);
  const scale = 1.25 - 0.25 * inK;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontFamily: FONT, opacity: inK * (1 - out), transform: `scale(${scale})`, transformOrigin: "50% 0", pointerEvents: "none" }}>
      <div style={{ display: "inline-block", padding: "8px 40px 10px", background: "rgba(8,8,14,0.72)", border: `4px solid ${P.amber}` }}>
        <div style={{ fontSize: 24, letterSpacing: "0.4em", color: "rgba(255,255,255,0.75)" }}>{label}</div>
        <div style={{ fontWeight: 700, fontSize: 110, lineHeight: 1, color: P.amber }}>{value}</div>
      </div>
    </div>
  );
};

/** A centred two-line label (big value, small caption) at a given y, fading in from `k`. */
export const BigLabel: React.FC<{ value: string; caption?: string; y: number; k: number; color?: string; size?: number }> = ({ value, caption, y, k, color = P.amber, size = 84 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: FONT, opacity: clamp01(k), transform: `translateY(${(1 - clamp01(k)) * 20}px)`, pointerEvents: "none" }}>
    <div style={{ fontWeight: 700, fontSize: size, lineHeight: 1, color, textShadow: "0 4px 18px rgba(0,0,0,0.55), 0 0 2px rgba(0,0,0,0.9)" }}>{value}</div>
    {caption ? <div style={{ marginTop: 10, fontSize: 24, letterSpacing: "0.22em", color: "rgba(255,255,255,0.85)", textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>{caption}</div> : null}
  </div>
);
