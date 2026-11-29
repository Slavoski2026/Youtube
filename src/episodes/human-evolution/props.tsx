/**
 * Props for "What Will Humans Look Like in a Million Years?" (ep. 8).
 * Evolved humans are Slavoski's rig with a `BodyShape` (see rig/Hero.tsx): they differ in body shape,
 * never by skin colour (skins come from the shared, varied crowd palette in every population).
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { BoxG, ConeG, CylG, IcoG } from "../../slavoski/detail";
import { crowdLook, type HeroLook } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { Hero, heroParts, mergePose, REST, type BodyShape, type Pose } from "../../slavoski/rig/Hero";
import { CANVAS_FONT, CanvasPanel, fitText } from "../../slavoski/screens";
import { Strut } from "../no-work-2036/props";

// ================================================================ bodies and looks

/** The descendant body plans. Heights: plain hero ≈ 4.2. */
export const SHAPES = {
  /** Hot climates: tall, thin, long limbs and big ears (more skin to shed heat). */
  heat: { legs: 1.28, arms: 1.25, torso: [0.8, 1.15, 0.78], limbs: 0.76, ears: 1.9 } as BodyShape,
  /** High altitude: a deep barrel chest, shorter sturdy limbs. */
  altitude: { legs: 0.9, arms: 0.95, torso: [1.18, 0.98, 1.55], limbs: 1.14 } as BodyShape,
  /** Mars-born: very tall and slender in low gravity, big eyes, a long neck. */
  mars: { legs: 1.55, arms: 1.45, torso: [0.74, 1.35, 0.7], limbs: 0.62, head: [1.08, 1.22, 1.08], eyes: 1.55, neck: 0.3, bald: true } as BodyShape,
  /** The far future: an enormous domed head. */
  brain: { head: [1.38, 1.58, 1.4], eyes: 1.3, torso: [0.86, 1.0, 0.86], limbs: 0.82, neck: 0.1, bald: true } as BodyShape,
  /** "Nothing like humans": a luminous, elongated being. */
  being: { legs: 1.4, arms: 1.35, torso: [0.7, 1.4, 0.62], limbs: 0.55, head: [1.15, 1.45, 1.15], eyes: 1.9, neck: 0.35, bald: true, ears: 0.01 } as BodyShape,
  /** An early human for the museum diorama (a standard museum reconstruction). */
  early: { torso: [1.1, 0.92, 1.12], legs: 0.86, arms: 1.12, head: [1.02, 0.94, 1.05], brow: 1, limbs: 1.15 } as BodyShape,
};

const withClothes = (seed: number, c: Partial<HeroLook>): HeroLook => ({ ...crowdLook(seed), ...c });
/** Light linen for the desert. */
export const heatLook = (seed: number) => withClothes(seed, { jacket: "#EDE2C8", jacketShade: "#D3C6A8", zipper: "#C9A46A", jeans: "#CDB892", shoe: "#8A6A4A" });
/** Padded mountain coats. */
export const altLook = (seed: number) =>
  withClothes(seed, { jacket: seed % 2 ? "#B8433A" : "#2E7A8A", jacketShade: seed % 2 ? "#963630" : "#246270", zipper: "#E8D6A8", jeans: "#3A3440", shoe: "#4A3A2E" });
/** Pale colony jumpsuits with a teal stripe. */
export const marsLook = (seed: number) => withClothes(seed, { jacket: "#DCE6EE", jacketShade: "#B8C6D2", zipper: "#3FC8C0", jeans: "#C9D4DE", shoe: "#7A8494" });
/** Far-future suits with a glowing seam. */
export const futureLook = (seed: number) => withClothes(seed, { jacket: seed % 2 ? "#2C3550" : "#3A2E58", jacketShade: "#22283E", zipper: "#7FE8FF", jeans: "#232A40", shoe: "#1A1E2A" });
export const BEING: HeroLook = { skin: "#CFF6FF", skinShade: "#A8E4F4", hair: "#CFF6FF", jacket: "#A8E8FF", jacketShade: "#8ED8F8", zipper: "#FFFFFF", jeans: "#8ED8F8", shoe: "#BFF4FF", eyeWhite: "#FFFFFF" };
export const EARLY: HeroLook = { skin: "#B07A52", skinShade: "#93603F", hair: "#2A1E18", jacket: "#7A5A3E", jacketShade: "#5E442E", zipper: "#7A5A3E", jeans: "#6A4A30", shoe: "#93603F" };

/** World position of a part of a shaped figure (`lFist`, `head`, `lEye` …). */
export const shapedPart = (name: string, pose: Pose, look: HeroLook, shape: BodyShape | undefined, position: V3 = [0, 0, 0], yaw = 0, scale = 1): V3 => {
  const part = heroParts(pose, look, shape).find((p) => p.name === name);
  if (!part) return position;
  const root = new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(scale, scale, scale));
  const v = new THREE.Vector3().applyMatrix4(root.multiply(part.matrix));
  return [v.x, v.y, v.z];
};

// ================================================================ the mirror room (cold open)

/** A morning bedroom with a floor-to-ceiling mirror on the wall at z = 0 (the room is z > 0). */
export const ROOM = { x: 6.5, d: 12, h: 9.5, mirror: { x0: -2.4, x1: 2.4, y0: 0.4, y1: 8.0 } };
const WALL = "#D9CDB2";
const WALL_SHADE = "#C8BA9C";
const WOOD = "#8A6446";

/** Everything in the room except the mirror wall: drawn once for real and once mirrored behind the glass. */
const RoomContents: React.FC<{ t: number }> = ({ t }) => {
  const { x, d, h } = ROOM;
  return (
    <group>
      {/* floor planks */}
      <mesh position={[0, -0.05, d / 2]} receiveShadow>
        <BoxG args={[x * 2, 0.1, d]} />
        <Flat color={WOOD} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-x + 0.7 + i * 1.45, 0.005, d / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.04, d]} />
          <Flat color="#6E4E36" />
        </mesh>
      ))}
      {/* rug */}
      <mesh position={[0.4, 0.02, 4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.2, 3.4]} />
        <Flat color="#5A6E8A" />
      </mesh>
      <mesh position={[0.4, 0.025, 4.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.4, 2.6]} />
        <Flat color="#C9A46A" />
      </mesh>
      {/* walls: left, right (with the window), back (with the door) and ceiling; none cast shadows so the sun lights the room */}
      <mesh position={[-x, h / 2, d / 2]} receiveShadow>
        <BoxG args={[0.2, h, d]} />
        <Flat color={WALL} />
      </mesh>
      <mesh position={[x, h / 2, d / 2]} receiveShadow>
        <BoxG args={[0.2, h, d]} />
        <Flat color={WALL_SHADE} />
      </mesh>
      <mesh position={[0, h / 2, d]} receiveShadow>
        <BoxG args={[x * 2, h, 0.2]} />
        <Flat color={WALL} />
      </mesh>
      <mesh position={[0, h, d / 2]}>
        <BoxG args={[x * 2, 0.2, d]} />
        <Flat color="#E8E0CC" />
      </mesh>
      {/* skirting */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (x - 0.12), 0.25, d / 2]}>
          <BoxG args={[0.06, 0.5, d]} />
          <Flat color="#F2ECDC" />
        </mesh>
      ))}
      {/* window on the right wall: a morning sky, frame and sill, a glow */}
      <group position={[x - 0.12, 4.6, 6.2]} rotation={[0, -Math.PI / 2, 0]}>
        <CanvasPanel position={[0, 0, 0]} w={3.6} h={3.4} px={256} draw={drawMorningSky(t)} />
        {[[-1.85, 0, 0.2, 3.7], [1.85, 0, 0.2, 3.7], [0, 1.75, 3.9, 0.2], [0, -1.75, 3.9, 0.2], [0, 0, 0.12, 3.4], [0, 0, 3.6, 0.12]].map(([px, py, w, hh], i) => (
          <mesh key={i} position={[px, py, 0.06]}>
            <BoxG args={[w, hh, 0.16]} />
            <Flat color="#F4F0E6" />
          </mesh>
        ))}
        <mesh position={[0, -1.95, 0.25]}>
          <BoxG args={[4.2, 0.18, 0.6]} />
          <Flat color="#F4F0E6" />
        </mesh>
        <Halo position={[0, 0, 0.8]} size={9} color="#FFE8C0" opacity={0.35} />
      </group>
      {/* a plant on the sill */}
      <group position={[x - 0.5, 2.85, 5.1]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <CylG args={[0.32, 0.24, 0.6, 8]} />
          <Flat color="#C8643A" />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.sin(i * 1.3) * 0.25, 0.9 + i * 0.12, Math.cos(i * 1.3) * 0.25]} rotation={[Math.sin(i) * 0.5, i, Math.cos(i) * 0.5]} castShadow>
            <ConeG args={[0.22, 0.9, 4]} />
            <Flat color={i % 2 ? P.leaf : P.grass} />
          </mesh>
        ))}
      </group>
      {/* dresser on the left wall with a lamp and a small frame */}
      <group position={[-x + 1.0, 0, 7.6]}>
        <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
          <BoxG args={[1.8, 3.0, 3.2]} />
          <Flat color="#6E4E36" />
        </mesh>
        {[0.75, 1.75, 2.6].map((y) => (
          <mesh key={y} position={[0.91, y, 0]}>
            <BoxG args={[0.04, 0.7, 2.9]} />
            <Flat color="#7E5C40" />
          </mesh>
        ))}
        <mesh position={[0, 3.45, -0.8]} castShadow>
          <CylG args={[0.12, 0.2, 0.9, 6]} />
          <Flat color="#3A3A44" />
        </mesh>
        <mesh position={[0, 4.1, -0.8]}>
          <ConeG args={[0.5, 0.6, 8, 1, true]} />
          <Flat color="#F2E2B8" />
        </mesh>
      </group>
      {/* back wall: a door and a poster (seen in the mirror) */}
      <group position={[2.2, 0, d - 0.12]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 3.3, 0]}>
          <BoxG args={[2.8, 6.6, 0.12]} />
          <Flat color="#F2ECDC" />
        </mesh>
        <mesh position={[-1.0, 3.2, 0.1]}>
          <IcoG args={[0.14, 1]} />
          <Flat color="#C9A46A" />
        </mesh>
      </group>
      <group position={[-3.2, 5.0, d - 0.12]} rotation={[0, Math.PI, 0]}>
        <CanvasPanel position={[0, 0, 0.02]} w={2.2} h={3.0} px={220} draw={drawPoster} />
        <mesh position={[0, 0, -0.02]}>
          <BoxG args={[2.4, 3.2, 0.06]} />
          <Flat color="#2A2A30" />
        </mesh>
      </group>
      {/* a coat hook with Slavoski's spare jacket, near the door */}
      <group position={[4.6, 0, d - 0.3]}>
        <mesh position={[0, 6.0, 0]}>
          <BoxG args={[1.4, 0.2, 0.2]} />
          <Flat color="#6E4E36" />
        </mesh>
        <mesh position={[0, 5.0, -0.1]} castShadow>
          <BoxG args={[1.2, 1.8, 0.3]} />
          <Flat color={P.jacket} />
        </mesh>
      </group>
    </group>
  );
};

const drawMorningSky = (t: number) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#6FA6DC");
  g.addColorStop(0.7, "#CDE4F4");
  g.addColorStop(1, "#F6E6C8");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  const cx = ((t * 6) % (W + 120)) - 60;
  [[cx, H * 0.3, 40], [cx + 36, H * 0.27, 30], [cx - 30, H * 0.32, 26]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#4F7A5A";
  ctx.fillRect(0, H * 0.82, W, H * 0.18);
};

const drawPoster = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#1D274B";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = P.amber;
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.42, W * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9AA1B0";
  ctx.beginPath();
  ctx.arc(W * 0.7, H * 0.25, W * 0.08, 0, Math.PI * 2);
  ctx.fill();
  fitText(ctx, "SPACE", W / 2, H * 0.82, W * 0.8, H * 0.1, "#F6EBC4");
};

/**
 * The mirror wall (z = 0) with a hole for the glass, the real room, and a mirrored copy of the room
 * behind it. `reflection` is drawn inside the mirrored world in real-room coordinates: put a figure at
 * the same position as the real one (facing the mirror, yaw π) and it shows up as its reflection.
 */
export const MirrorRoom: React.FC<{ t: number; reflection?: React.ReactNode; glow?: number; children?: React.ReactNode }> = ({ t, reflection, glow = 0, children }) => {
  const { x, h, mirror: m } = ROOM;
  const mw = m.x1 - m.x0;
  const mh = m.y1 - m.y0;
  const mx = (m.x0 + m.x1) / 2;
  const my = (m.y0 + m.y1) / 2;
  const wallPieces: [number, number, number, number][] = [
    [(-x + m.x0) / 2, h / 2, m.x0 + x, h],
    [(x + m.x1) / 2, h / 2, x - m.x1, h],
    [mx, m.y0 / 2, mw, m.y0],
    [mx, (m.y1 + h) / 2, mw, h - m.y1],
  ];
  return (
    <group>
      <RoomContents t={t} />
      {wallPieces.map(([px, py, w, hh], i) => (
        <mesh key={i} position={[px, py, -0.15]} receiveShadow>
          <BoxG args={[w, hh, 0.3]} />
          <Flat color={WALL} />
        </mesh>
      ))}
      {/* frame */}
      {[
        [mx, m.y1 + 0.14, mw + 0.56, 0.28],
        [mx, m.y0 - 0.1, mw + 0.56, 0.2],
        [m.x0 - 0.14, my, 0.28, mh + 0.4],
        [m.x1 + 0.14, my, 0.28, mh + 0.4],
      ].map(([px, py, w, hh], i) => (
        <mesh key={`f${i}`} position={[px, py, 0.06]} castShadow>
          <BoxG args={[w, hh, 0.24]} />
          <Flat color="#5A3E2A" />
        </mesh>
      ))}
      {/* the mirrored world */}
      <group scale={[1, 1, -1]}>
        <RoomContents t={t} />
        {reflection}
      </group>
      {/* glass sheen */}
      <mesh position={[mx, my, 0.01]}>
        <planeGeometry args={[mw, mh]} />
        <meshBasicMaterial color={glow > 0 ? "#9FEFFF" : "#DDEEF6"} transparent opacity={0.05 + glow * 0.12} depthWrite={false} toneMapped={false} />
      </mesh>
      {[0.25, 0.42].map((k, i) => (
        <mesh key={`s${i}`} position={[m.x0 + mw * k, my + 1.2, 0.012]} rotation={[0, 0, -0.6]}>
          <planeGeometry args={[0.18 + i * 0.14, mh * 0.9]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.05} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {glow > 0 ? <pointLight position={[mx, 4.5, 1.2]} color="#9FEFFF" intensity={glow * 14} distance={9} decay={2} /> : null}
      {children}
    </group>
  );
};

// ================================================================ DNA helix

const BASES = [P.amber, "#3FC8C0", "#F6EBC4", "#E8604A"];
/** A low-poly double helix standing on y = 0..height, turning with `spin`. `palette` swaps the base colours. */
export const Dna: React.FC<{ position?: V3; rotation?: V3; spin: number; height?: number; radius?: number; rungs?: number; palette?: string[]; strand?: string; seed?: string; scale?: number }> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  spin,
  height = 9,
  radius = 1.5,
  rungs = 20,
  palette = BASES,
  strand = "#DCE6EE",
  seed = "dna",
  scale = 1,
}) => {
  const pts = Array.from({ length: rungs }, (_, i) => {
    const a = (i / rungs) * Math.PI * 4 + spin;
    const y = (i / (rungs - 1)) * height;
    const A: V3 = [Math.cos(a) * radius, y, Math.sin(a) * radius];
    const B: V3 = [-Math.cos(a) * radius, y, -Math.sin(a) * radius];
    return { A, B };
  });
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {pts.map(({ A, B }, i) => {
        const c1 = palette[Math.floor(random(`${seed}${i}`) * palette.length)];
        const c2 = palette[(palette.indexOf(c1) + 1) % palette.length];
        const M: V3 = [(A[0] + B[0]) / 2, A[1], (A[2] + B[2]) / 2];
        return (
          <group key={i}>
            <Strut a={A} b={M} w={0.22} color={c1} />
            <Strut a={M} b={B} w={0.22} color={c2} />
            <mesh position={A}>
              <IcoG args={[0.3, 1]} />
              <Flat color={strand} />
            </mesh>
            <mesh position={B}>
              <IcoG args={[0.3, 1]} />
              <Flat color={strand} />
            </mesh>
            {i > 0 ? (
              <>
                <Strut a={pts[i - 1].A} b={A} w={0.18} color={strand} />
                <Strut a={pts[i - 1].B} b={B} w={0.18} color={strand} />
              </>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

// ================================================================ HUD bits

/** "EVOLUTION SPEED" gauge: a log dial from ×1 to ×1,000 (k = 0..1). */
export const SpeedDial: React.FC<{ k: number; y?: number }> = ({ k, y = 430 }) => {
  const a0 = -210;
  const a1 = 30;
  const ang = a0 + (a1 - a0) * k;
  const val = Math.round(10 ** (3 * k));
  const R = 120;
  const ticks = [0, 1 / 3, 2 / 3, 1];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center" }}>
      <div style={{ width: 340, padding: "22px 0 18px", borderRadius: 22, background: "rgba(8,10,24,0.66)", border: `2px solid ${k > 0.95 ? "#FF6A4A" : P.amber}`, textAlign: "center", fontFamily: "Slavoski Sans, DejaVu Sans, sans-serif", color: "#fff" }}>
        <div style={{ fontSize: 19, letterSpacing: "0.18em", opacity: 0.7 }}>EVOLUTION SPEED</div>
        <svg width={300} height={190} viewBox="-150 -140 300 190" style={{ marginTop: 6 }}>
          <path d={`M ${Math.cos((a0 * Math.PI) / 180) * R} ${Math.sin((a0 * Math.PI) / 180) * R} A ${R} ${R} 0 1 1 ${Math.cos((a1 * Math.PI) / 180) * R} ${Math.sin((a1 * Math.PI) / 180) * R}`} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={14} />
          <path
            d={`M ${Math.cos((a0 * Math.PI) / 180) * R} ${Math.sin((a0 * Math.PI) / 180) * R} A ${R} ${R} 0 ${ang - a0 > 180 ? 1 : 0} 1 ${Math.cos((ang * Math.PI) / 180) * R} ${Math.sin((ang * Math.PI) / 180) * R}`}
            fill="none"
            stroke={k > 0.95 ? "#FF6A4A" : P.amber}
            strokeWidth={14}
          />
          {ticks.map((tk, i) => {
            const ta = ((a0 + (a1 - a0) * tk) * Math.PI) / 180;
            return (
              <text key={i} x={Math.cos(ta) * (R - 34)} y={Math.sin(ta) * (R - 34) + 7} fill="#fff" fontSize={20} fontWeight={700} textAnchor="middle" opacity={0.8}>
                ×{[1, 10, 100, 1000][i]}
              </text>
            );
          })}
          <line x1={0} y1={0} x2={Math.cos((ang * Math.PI) / 180) * (R - 8)} y2={Math.sin((ang * Math.PI) / 180) * (R - 8)} stroke="#fff" strokeWidth={6} strokeLinecap="round" />
          <circle r={12} fill="#fff" />
        </svg>
        <div style={{ marginTop: -18, fontSize: 56, fontWeight: 700, color: k > 0.95 ? "#FF8A6A" : P.amber, fontVariantNumeric: "tabular-nums" }}>×{val.toLocaleString("en-US")}</div>
      </div>
    </div>
  );
};

// ================================================================ effects on a figure

/** Breath puffs leaving a mouth toward `dir` (cold, thin air). */
export const Breath: React.FC<{ mouth: V3; dir: V3; t: number; rate?: number; seed?: string }> = ({ mouth, dir, t, rate = 1.6, seed = "br" }) => (
  <group>
    {[0, 1, 2].map((i) => {
      const k = ((t * rate + i / 3) % 1 + 1) % 1;
      const s = 0.08 + k * 0.3;
      return (
        <mesh key={i} position={[mouth[0] + dir[0] * k * 1.4, mouth[1] + k * 0.35 + (random(`${seed}${i}`) - 0.5) * 0.1, mouth[2] + dir[2] * k * 1.4]}>
          <IcoG args={[s, 1]} />
          <meshLambertMaterial color="#FFFFFF" flatShading transparent opacity={(1 - k) * 0.5} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Sweat drops running off a head (centre `head`, radius r). */
export const Sweat: React.FC<{ head: V3; t: number; r?: number }> = ({ head, t, r = 0.72 }) => (
  <group>
    {[0, 1, 2, 3].map((i) => {
      const k = ((t * 1.3 + i / 4) % 1 + 1) % 1;
      const side = i % 2 ? 1 : -1;
      return (
        <mesh key={i} position={[head[0] + side * (r + 0.05), head[1] + 0.3 - k * 0.9, head[2] + 0.25 + (i > 1 ? 0.15 : 0)]} scale={[0.8, 1.4, 0.8]}>
          <IcoG args={[0.07, 1]} />
          <meshBasicMaterial color="#BFE8FF" transparent opacity={1 - k * 0.6} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);

// ================================================================ desert (heat)

/** An adobe house (walls `h` tall, flat roof with a parapet, dark doorway and windows). Front faces +Z. */
export const Adobe: React.FC<{ position: V3; w?: number; d?: number; h?: number; yaw?: number; color?: string }> = ({ position, w = 8, d = 7, h = 6, yaw = 0, color = "#D9A877" }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
      <BoxG args={[w, h, d]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, h + 0.3, 0]} castShadow>
      <BoxG args={[w + 0.3, 0.6, d + 0.3]} />
      <Flat color="#C99566" />
    </mesh>
    <mesh position={[0, h + 0.62, 0]}>
      <BoxG args={[w - 0.8, 0.1, d - 0.8]} />
      <Flat color="#B8845A" />
    </mesh>
    <mesh position={[-w * 0.2, 1.8, d / 2 + 0.01]}>
      <planeGeometry args={[1.6, 3.6]} />
      <Flat color="#3A2418" />
    </mesh>
    {[w * 0.22].map((x) => (
      <mesh key={x} position={[x, h * 0.6, d / 2 + 0.01]}>
        <planeGeometry args={[1.2, 1.2]} />
        <Flat color="#2A1E18" />
      </mesh>
    ))}
    {/* cloth awning */}
    <mesh position={[-w * 0.2, 3.9, d / 2 + 0.9]} rotation={[0.35, 0, 0]} castShadow>
      <BoxG args={[2.6, 0.08, 1.9]} />
      <Flat color={yaw > 0 ? "#3FA0A8" : "#C8503A"} />
    </mesh>
  </group>
);

/** Sand to the horizon: dunes, red mesas, an adobe town and palms. The town centre is around (0, 0, -40). */
export const Desert: React.FC<{ town?: boolean }> = ({ town = true }) => (
  <group>
    <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[1400, 1400]} />
      <Flat color={P.sand} />
    </mesh>
    {Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2 + random(`dn${i}`) * 0.3;
      const r = 90 + random(`dr${i}`) * 140;
      const s = 22 + random(`ds${i}`) * 30;
      return (
        <mesh key={i} position={[Math.cos(a) * r, -1, Math.sin(a) * r]} scale={[1.6, 0.22 + random(`dh${i}`) * 0.12, 1]} rotation={[0, a, 0]} receiveShadow>
          <IcoG args={[s, 1]} />
          <Flat color={i % 3 ? P.sand : P.sandShade} />
        </mesh>
      );
    })}
    {Array.from({ length: 7 }, (_, i) => {
      const a = Math.PI * (1.15 + i * 0.12) + random(`ma${i}`) * 0.1;
      const r = 360 + random(`mr${i}`) * 120;
      const h = 22 + random(`mh${i}`) * 22;
      const rad = 50 + random(`mw${i}`) * 40;
      return (
        <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
          <mesh position={[0, h / 2, 0]}>
            <CylG args={[rad * 0.86, rad, h, 7]} />
            <Flat color="#A4502E" />
          </mesh>
          <mesh position={[0, h + 0.8, 0]}>
            <CylG args={[rad * 0.86, rad * 0.86, 1.6, 7]} />
            <Flat color="#B8643A" />
          </mesh>
        </group>
      );
    })}
    {town ? (
      <group>
        <Adobe position={[-16, 0, -36]} yaw={0.3} />
        <Adobe position={[-4, 0, -50]} w={10} h={7.5} />
        <Adobe position={[10, 0, -42]} yaw={-0.25} w={7} h={5.5} color="#E0B488" />
        <Adobe position={[24, 0, -58]} yaw={-0.4} w={9} h={6.5} color="#CF9A6A" />
        <Adobe position={[-30, 0, -60]} yaw={0.5} w={8} h={8} color="#E0B488" />
        <Adobe position={[2, 0, -72]} w={12} h={9} color="#CF9A6A" />
      </group>
    ) : null}
  </group>
);

// ================================================================ high altitude

/** A string of small coloured flags between two points (a generic festive line, sagging). */
export const FlagLine: React.FC<{ a: V3; b: V3; n?: number; t: number }> = ({ a, b, n = 12, t }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const k = (i + 0.5) / n;
      const sag = Math.sin(k * Math.PI) * 1.4;
      const p: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag, a[2] + (b[2] - a[2]) * k];
      return (
        <mesh key={i} position={[p[0], p[1] - 0.45, p[2]]} rotation={[0, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, Math.sin(t * 6 + i) * 0.12]}>
          <planeGeometry args={[0.8, 0.9]} />
          <meshLambertMaterial color={["#2E7ACC", "#F2F2EA", "#D8403A", "#3FA05A", "#F2C43A"][i % 5]} side={THREE.DoubleSide} flatShading />
        </mesh>
      );
    })}
  </group>
);

// ================================================================ Mars

/** A faceted planet: per-face colour jitter between `base` and `dark`, with patches (`patch`). */
export const FacetedPlanet: React.FC<{ radius: number; position?: V3; rotation?: V3; base: string; dark: string; patch?: string; detail?: number; seed?: string; fog?: boolean; emissive?: string }> = ({
  radius,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  base,
  dark,
  patch,
  detail = 3,
  seed = "pl",
  fog = false,
  emissive = "#000000",
}) => {
  const geom = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(radius, detail).toNonIndexed();
    const pos = g.getAttribute("position");
    const colors = new Float32Array(pos.count * 3);
    const cb = new THREE.Color(base);
    const cd = new THREE.Color(dark);
    const cp = new THREE.Color(patch ?? dark);
    for (let f = 0; f < pos.count / 3; f++) {
      const n = new THREE.Vector3();
      for (let k = 0; k < 3; k++) n.add(new THREE.Vector3(pos.getX(f * 3 + k), pos.getY(f * 3 + k), pos.getZ(f * 3 + k)));
      n.normalize();
      const blob = Math.sin(n.x * 4.1 + random(`${seed}a`) * 6) * Math.cos(n.y * 3.3) + Math.sin(n.z * 5.2 + n.x * 2);
      const j = (random(`${seed}${f}`) - 0.5) * 0.18;
      const c = (blob > 0.9 ? cp.clone() : cb.clone().lerp(cd, clamp01(0.3 + blob * 0.25))).multiplyScalar(1 + j);
      if (Math.abs(n.y) > 0.9) c.set("#F2F4F8");
      for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], (f * 3 + k) * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, [radius, detail, base, dark, patch, seed]);
  return (
    <mesh geometry={geom} position={position} rotation={rotation} castShadow receiveShadow>
      <meshLambertMaterial color="#ffffff" vertexColors flatShading fog={fog} emissive={emissive} />
    </mesh>
  );
};

/** A glass dome (half icosphere) on a ring footing, with plants and warm light inside. */
export const Dome: React.FC<{ position: V3; r?: number; lit?: number; plants?: boolean }> = ({ position, r = 14, lit = 0.6, plants = true }) => (
  <group position={position}>
    <mesh position={[0, 0.6, 0]} receiveShadow>
      <CylG args={[r + 0.6, r + 0.9, 1.2, 20]} />
      <Flat color="#D8DCE4" />
    </mesh>
    <mesh position={[0, 1.2, 0]}>
      <sphereGeometry args={[r, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshLambertMaterial color="#CFEAF5" transparent opacity={0.22} flatShading depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    {/* ribs */}
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={i} position={[0, 1.2, 0]} rotation={[0, (i / 8) * Math.PI, 0]}>
        <torusGeometry args={[r, 0.12, 4, 24, Math.PI]} />
        <Flat color="#E8ECF2" />
      </mesh>
    ))}
    {Array.from({ length: plants ? 9 : 0 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const rr = r * (0.3 + random(`dm${i}`) * 0.45);
      return (
        <mesh key={`p${i}`} position={[Math.cos(a) * rr, 2.2 + random(`dmh${i}`), Math.sin(a) * rr]} castShadow>
          <IcoG args={[1.2 + random(`dms${i}`) * 1.4, 1]} />
          <Flat color={i % 2 ? P.leaf : P.grass} />
        </mesh>
      );
    })}
    {lit > 0 ? (
      <>
        <pointLight position={[0, r * 0.5, 0]} color="#FFE2B0" intensity={lit * 30} distance={r * 2.2} decay={2} />
        <Halo position={[0, r * 0.45, 0]} size={r * 1.6} color="#FFE2B0" opacity={0.18 * lit} />
      </>
    ) : null}
  </group>
);

/** A white habitat module (a cylinder on its side) with a row of lit windows. Long axis along X. */
export const Habitat: React.FC<{ position: V3; length?: number; r?: number; yaw?: number }> = ({ position, length = 16, r = 3.2, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, r + 0.8, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
      <CylG args={[r, r, length, 12]} />
      <Flat color="#E8ECF2" />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[(s * length) / 2, r + 0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
        <CylG args={[r * 0.9, r * 0.9, 0.5, 12]} />
        <Flat color="#B8C2CE" />
      </mesh>
    ))}
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[-length / 2 + 2 + i * ((length - 4) / 4), r + 1.4, r * 0.97]}>
        <planeGeometry args={[1.1, 0.8]} />
        <Glow color={P.windowLit} />
      </mesh>
    ))}
    {[-length / 3, length / 3].map((x) => (
      <mesh key={x} position={[x, 0.4, 0]}>
        <BoxG args={[1, 0.8, r * 1.6]} />
        <Flat color="#7A8494" />
      </mesh>
    ))}
  </group>
);

/** A landed rocket on four legs (≈ 34 tall). */
export const Rocket: React.FC<{ position: V3; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 15, 0]} castShadow>
      <CylG args={[2.4, 2.6, 24, 12]} />
      <Flat color="#EEF1F6" />
    </mesh>
    <mesh position={[0, 30, 0]} castShadow>
      <ConeG args={[2.4, 6.5, 12]} />
      <Flat color="#EEF1F6" />
    </mesh>
    <mesh position={[0, 20, 0]}>
      <CylG args={[2.45, 2.45, 1.2, 12]} />
      <Flat color={P.jacket} />
    </mesh>
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return (
        <group key={i}>
          <Strut a={[Math.cos(a) * 2.2, 6, Math.sin(a) * 2.2]} b={[Math.cos(a) * 5.2, 0.2, Math.sin(a) * 5.2]} w={0.4} color="#7A8494" />
          <mesh position={[Math.cos(a) * 5.2, 0.15, Math.sin(a) * 5.2]}>
            <CylG args={[0.8, 0.9, 0.3, 8]} />
            <Flat color="#5A6270" />
          </mesh>
        </group>
      );
    })}
    <mesh position={[0, 2.6, 0]}>
      <ConeG args={[1.6, 2.4, 10, 1, true]} />
      <Flat color="#3A3E48" />
    </mesh>
  </group>
);

/** A six-wheeled rover. Faces +Z. */
export const Rover: React.FC<{ position: V3; yaw?: number; spin?: number }> = ({ position, yaw = 0, spin = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 1.7, 0]} castShadow>
      <BoxG args={[2.6, 1.0, 3.8]} />
      <Flat color="#E8ECF2" />
    </mesh>
    <mesh position={[0, 2.5, 0.6]} castShadow>
      <BoxG args={[2.0, 0.7, 1.8]} />
      <Flat color="#3A4258" />
    </mesh>
    {[-1, 0, 1].map((z) =>
      [-1, 1].map((s) => (
        <mesh key={`${z}${s}`} position={[s * 1.55, 0.6, z * 1.3]} rotation={[spin, 0, Math.PI / 2]} castShadow>
          <CylG args={[0.6, 0.6, 0.5, 8]} />
          <Flat color="#2A2E38" />
        </mesh>
      )),
    )}
    <mesh position={[0.8, 3.6, -1.2]}>
      <CylG args={[0.06, 0.06, 2, 4]} />
      <Flat color="#7A8494" />
    </mesh>
    <mesh position={[0.8, 4.7, -1.2]}>
      <BoxG args={[0.6, 0.4, 0.5]} />
      <Flat color="#E8ECF2" />
    </mesh>
  </group>
);

/** A tilted solar panel array. */
export const SolarArray: React.FC<{ position: V3; yaw?: number; n?: number }> = ({ position, yaw = 0, n = 4 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {Array.from({ length: n }, (_, i) => (
      <group key={i} position={[(i - (n - 1) / 2) * 4.4, 0, 0]}>
        <mesh position={[0, 1, 0]}>
          <CylG args={[0.12, 0.12, 2, 4]} />
          <Flat color="#7A8494" />
        </mesh>
        <mesh position={[0, 2.1, 0]} rotation={[-0.6, 0, 0]} castShadow>
          <BoxG args={[4, 0.12, 2.6]} />
          <Flat color="#24346A" />
        </mesh>
      </group>
    ))}
  </group>
);

/** Rusty ground, scattered rocks and shallow craters. */
export const MarsGround: React.FC<{ seed?: string }> = ({ seed = "mg" }) => (
  <group>
    <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[1400, 1400]} />
      <Flat color={P.marsGround} />
    </mesh>
    {Array.from({ length: 60 }, (_, i) => {
      const a = random(`${seed}a${i}`) * Math.PI * 2;
      const r = 14 + random(`${seed}r${i}`) * 150;
      const s = 0.5 + random(`${seed}s${i}`) ** 2 * 3.5;
      return (
        <mesh key={i} position={[Math.cos(a) * r, s * 0.25, Math.sin(a) * r]} rotation={[random(`${seed}x${i}`), a, 0]} castShadow receiveShadow>
          <IcoG args={[s, 0]} />
          <Flat color={i % 3 ? P.marsRock : "#8E4A2C"} />
        </mesh>
      );
    })}
    {Array.from({ length: 9 }, (_, i) => {
      const a = random(`${seed}ca${i}`) * Math.PI * 2;
      const r = 40 + random(`${seed}cr${i}`) * 180;
      const s = 6 + random(`${seed}cs${i}`) * 14;
      return (
        <mesh key={`c${i}`} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.35]}>
          <torusGeometry args={[s, s * 0.18, 4, 14]} />
          <Flat color="#B85E36" />
        </mesh>
      );
    })}
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const r = 320 + random(`${seed}h${i}`) * 80;
      const s = 40 + random(`${seed}hs${i}`) * 40;
      return (
        <mesh key={`h${i}`} position={[Math.cos(a) * r, -4, Math.sin(a) * r]} scale={[1.5, 0.35 + random(`${seed}hh${i}`) * 0.25, 1]}>
          <IcoG args={[s, 1]} />
          <Flat color="#9A4A2A" />
        </mesh>
      );
    })}
  </group>
);

/** The colony: a big central dome, smaller domes, habitats, solar arrays, the rocket and a rover. */
export const MarsColony: React.FC<{ t: number; lit?: number }> = ({ t, lit = 0.6 }) => (
  <group>
    <Dome position={[0, 0, -30]} r={18} lit={lit} />
    <Dome position={[-34, 0, -44]} r={10} lit={lit} />
    <Dome position={[30, 0, -52]} r={12} lit={lit} />
    <Habitat position={[-18, 0, -18]} yaw={0.4} />
    <Habitat position={[20, 0, -22]} yaw={-0.5} length={12} />
    <Strut a={[-12, 3.6, -21]} b={[-6, 3.6, -26]} w={2.2} color="#D8DCE4" />
    <Strut a={[14, 3.6, -25]} b={[8, 3.6, -28]} w={2.2} color="#D8DCE4" />
    <SolarArray position={[-30, 0, -10]} yaw={0.6} />
    <SolarArray position={[34, 0, -8]} yaw={-0.7} n={3} />
    <Rocket position={[52, 0, -86]} />
    <Rover position={[8 + Math.sin(t * 0.3) * 2, 0, -6]} yaw={-0.8} spin={t * 2} />
  </group>
);

/** A height chart for the dome wall: metres up to 3 m (1 unit ≈ 0.43 m, so Slavoski's 4.2 ≈ 1.8 m). */
export const UNIT_M = 0.43;
export const drawHeightChart = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#F4F6FA";
  ctx.fillRect(0, 0, W, H);
  const topM = 3.2;
  for (let m = 0; m <= topM + 0.001; m += 0.1) {
    const y = H - (m / topM) * H;
    const major = Math.abs(m * 2 - Math.round(m * 2)) < 0.01;
    ctx.fillStyle = major ? "#1D274B" : "#8E96A6";
    ctx.fillRect(0, y - (major ? 3 : 1.5), major ? W * 0.45 : W * 0.22, major ? 6 : 3);
    if (major && m > 0.01) {
      ctx.font = CANVAS_FONT(W * 0.2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(`${m.toFixed(1)} M`, W * 0.95, y);
    }
  }
};

// ================================================================ separation, species

/** The tree of life: a trunk splitting into branches with a figure at each tip. `grow` 0..1. */
export const TREE_TIPS: { at: V3; shape: keyof typeof SHAPES; look: (s: number) => HeroLook }[] = [
  { at: [-5.0, 15.5, 0], shape: "heat", look: heatLook },
  { at: [-1.4, 15.5, 0.4], shape: "altitude", look: altLook },
  { at: [1.4, 15.5, 0.4], shape: "mars", look: marsLook },
  { at: [5.0, 15.5, 0], shape: "brain", look: futureLook },
];
export const TreeOfLife: React.FC<{ grow: number; t: number; tips?: boolean }> = ({ grow, t, tips = true }) => {
  const seg = (a: V3, b: V3, from: number, to: number, w: number, color: string, key: string) => {
    const k = ease(clamp01((grow - from) / (to - from)));
    if (k <= 0) return null;
    const e: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    return (
      <group key={key}>
        <Strut a={a} b={e} w={w} color={color} glow />
        <mesh position={e}>
          <IcoG args={[w * 0.75, 1]} />
          <Glow color={color} />
        </mesh>
      </group>
    );
  };
  const L: V3 = [-3.2, 11, 0.2];
  const R: V3 = [3.2, 11, 0.2];
  const root: V3 = [0, 0.5, 0];
  const fork: V3 = [0, 6, 0];
  return (
    <group>
      {seg(root, fork, 0, 0.25, 0.7, P.amber, "trunk")}
      {seg(fork, L, 0.25, 0.5, 0.5, "#FFD08A", "l")}
      {seg(fork, R, 0.25, 0.5, 0.5, "#FFD08A", "r")}
      {seg(L, TREE_TIPS[0].at, 0.5, 0.75, 0.34, "#7FE8FF", "l0")}
      {seg(L, TREE_TIPS[1].at, 0.5, 0.75, 0.34, "#7FE8FF", "l1")}
      {seg(R, TREE_TIPS[2].at, 0.5, 0.75, 0.34, "#FF8A6A", "r0")}
      {seg(R, TREE_TIPS[3].at, 0.5, 0.75, 0.34, "#C9A8FF", "r1")}
      <Halo position={[0, 3, -0.5]} size={10} color={P.amber} opacity={0.25 * clamp01(grow * 4)} />
      {tips
        ? TREE_TIPS.map((tp, i) => {
            const s = ease(clamp01((grow - 0.72 - i * 0.04) / 0.14));
            if (s <= 0) return null;
            return (
              <group key={i} position={[tp.at[0], tp.at[1] + 0.2, tp.at[2]]} scale={0.42 * s}>
                <HeroLike shape={SHAPES[tp.shape]} look={tp.look(40 + i)} t={t} i={i} />
              </group>
            );
          })
        : null}
    </group>
  );
};

/** A small figure for diagrams (idle sway). */
const HeroLike: React.FC<{ shape: BodyShape; look: HeroLook; t: number; i: number }> = ({ shape, look, t, i }) => (
  <Hero pose={mergePose(REST, { headYaw: Math.sin(t * 1.3 + i) * 0.25, expression: "smile" })} shape={shape} look={look} yaw={Math.sin(i * 1.7) * 0.4} />
);

/** A glass partition (along X, at z) between two halves of a visiting room. Earth side x < 0, Mars side x > 0. */
export const VisitingRoom: React.FC = () => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <BoxG args={[40, 0.1, 30]} />
      <Flat color="#3A4258" />
    </mesh>
    <mesh position={[-10, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[20, 30]} />
      <Flat color="#2E5A6A" />
    </mesh>
    <mesh position={[10, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[20, 30]} />
      <Flat color="#6A3A30" />
    </mesh>
    {/* back wall with two windows: Earth sky on the left, Mars on the right */}
    <mesh position={[0, 7, -8]} receiveShadow>
      <BoxG args={[40, 14, 0.4]} />
      <Flat color="#566270" />
    </mesh>
    <CanvasPanel position={[-8, 7.4, -7.78]} w={12} h={7} px={300} draw={drawWindowView("earth")} />
    <CanvasPanel position={[8, 7.4, -7.78]} w={12} h={7} px={300} draw={drawWindowView("mars")} />
    {[-14, -2, 2, 14].map((x) => (
      <mesh key={x} position={[x, 7.4, -7.7]}>
        <BoxG args={[0.4, 7.4, 0.3]} />
        <Flat color="#2A2F4F" />
      </mesh>
    ))}
    {/* the glass: a translucent panel at x = 0 with a frame and a counter */}
    <mesh position={[0, 4.6, 0]}>
      <BoxG args={[0.12, 9.2, 22]} />
      <meshLambertMaterial color="#CFEAF5" transparent opacity={0.16} depthWrite={false} flatShading />
    </mesh>
    {[0.15, 9.3].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <BoxG args={[0.4, 0.3, 22]} />
        <Flat color="#C9D2DE" />
      </mesh>
    ))}
    {[-11, -5].map((z) => (
      <mesh key={z} position={[0, 4.6, z]}>
        <BoxG args={[0.3, 9.2, 0.3]} />
        <Flat color="#C9D2DE" />
      </mesh>
    ))}
  </group>
);
const drawWindowView = (kind: "earth" | "mars") => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (kind === "earth") {
    g.addColorStop(0, "#4A8FD6");
    g.addColorStop(1, "#C4E0F6");
  } else {
    g.addColorStop(0, "#9A5A3C");
    g.addColorStop(1, "#E8B98E");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = kind === "earth" ? "#2F7A5A" : "#A8522E";
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += W / 8) ctx.lineTo(x, H * (0.68 + Math.sin(x * 0.03 + (kind === "earth" ? 0 : 2)) * 0.06));
  ctx.lineTo(W, H);
  ctx.fill();
};

/** A tiny planet with something standing on it (radius r; top at y = r). Optional ring. */
export const TinyPlanet: React.FC<{ position: V3; r: number; base: string; dark: string; patch?: string; ring?: string; spin: number; seed: string; children?: React.ReactNode }> = ({
  position,
  r,
  base,
  dark,
  patch,
  ring,
  spin,
  seed,
  children,
}) => (
  <group position={position}>
    <FacetedPlanet radius={r} base={base} dark={dark} patch={patch} rotation={[0.3, spin, 0.1]} seed={seed} detail={2} />
    {ring ? (
      <mesh rotation={[Math.PI / 2 - 0.35, 0, 0.2]}>
        <torusGeometry args={[r * 1.6, r * 0.08, 3, 40]} />
        <Flat color={ring} />
      </mesh>
    ) : null}
    {children}
  </group>
);

/** A glowing brain hologram with geometric "thoughts" orbiting it. */
export const BrainHolo: React.FC<{ position: V3; t: number; scale?: number }> = ({ position, t, scale = 1 }) => (
  <group position={position} scale={scale}>
    <group rotation={[0.2, t * 0.6, 0]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.55, 0, 0]} scale={[0.9, 0.8, 1.2]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color="#FF9AD8" wireframe transparent opacity={0.85} toneMapped={false} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`f${s}`} position={[s * 0.55, 0, 0]} scale={[0.86, 0.76, 1.15]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color="#FF6AC0" transparent opacity={0.18} toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
    <Halo size={6} color="#FF8AD0" opacity={0.4} />
    {[0, 1, 2, 3, 4].map((i) => {
      const a = t * (0.9 + i * 0.13) + (i / 5) * Math.PI * 2;
      const r = 2.3 + (i % 2) * 0.5;
      const p: V3 = [Math.cos(a) * r, Math.sin(a * 1.3 + i) * 0.7, Math.sin(a) * r];
      const color = ["#7FE8FF", P.amber, "#C9A8FF", "#8AF0A8", "#FF8A6A"][i];
      return (
        <mesh key={i} position={p} rotation={[t * 1.2 + i, t * 0.8, 0]}>
          {i === 0 ? <boxGeometry args={[0.45, 0.45, 0.45]} /> : i === 1 ? <tetrahedronGeometry args={[0.38, 0]} /> : i === 2 ? <torusGeometry args={[0.26, 0.08, 4, 10]} /> : i === 3 ? <octahedronGeometry args={[0.34, 0]} /> : <coneGeometry args={[0.26, 0.5, 5]} />}
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);

// ================================================================ museums

/** A photo of Slavoski as a far-future exhibit: a faded colour snapshot, head and shoulders. */
export const drawPortrait = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#F2EEE4";
  ctx.fillRect(0, 0, W, H);
  const m = W * 0.06;
  const iw = W - m * 2;
  const ih = H - m * 2.6;
  const g = ctx.createLinearGradient(0, m, 0, m + ih);
  g.addColorStop(0, "#8FB0C8");
  g.addColorStop(1, "#C8D4D8");
  ctx.fillStyle = g;
  ctx.fillRect(m, m, iw, ih);
  const cx = W / 2;
  // shoulders (orange jacket) and zipper
  ctx.fillStyle = "#D8823A";
  ctx.beginPath();
  ctx.moveTo(m + iw * 0.08, m + ih);
  ctx.lineTo(m + iw * 0.2, m + ih * 0.72);
  ctx.lineTo(m + iw * 0.8, m + ih * 0.72);
  ctx.lineTo(m + iw * 0.92, m + ih);
  ctx.fill();
  ctx.fillStyle = "#F3E2B8";
  ctx.fillRect(cx - iw * 0.012, m + ih * 0.74, iw * 0.024, ih * 0.26);
  // neck and head
  ctx.fillStyle = "#B47A55";
  ctx.fillRect(cx - iw * 0.08, m + ih * 0.62, iw * 0.16, ih * 0.12);
  ctx.fillStyle = "#C58B62";
  ctx.beginPath();
  const hx = cx;
  const hy = m + ih * 0.42;
  const hr = iw * 0.24;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const x = hx + Math.cos(a) * hr;
    const y = hy + Math.sin(a) * hr * 1.08;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.fill();
  // hair block
  ctx.fillStyle = "#3A2418";
  ctx.fillRect(hx - hr * 1.02, hy - hr * 1.18, hr * 2.04, hr * 0.62);
  ctx.fillRect(hx - hr * 1.0, hy - hr * 0.7, hr * 0.2, hr * 0.5);
  ctx.fillRect(hx + hr * 0.8, hy - hr * 0.7, hr * 0.2, hr * 0.5);
  // eyes, nose, mouth
  ctx.fillStyle = "#F4F4F0";
  ctx.fillRect(hx - hr * 0.48, hy - hr * 0.12, hr * 0.32, hr * 0.38);
  ctx.fillRect(hx + hr * 0.16, hy - hr * 0.12, hr * 0.32, hr * 0.38);
  ctx.fillStyle = "#1A1A22";
  ctx.fillRect(hx - hr * 0.38, hy - hr * 0.02, hr * 0.14, hr * 0.18);
  ctx.fillRect(hx + hr * 0.26, hy - hr * 0.02, hr * 0.14, hr * 0.18);
  ctx.fillStyle = "#B47A55";
  ctx.fillRect(hx - hr * 0.1, hy + hr * 0.18, hr * 0.2, hr * 0.28);
  ctx.fillStyle = "#4A1E1A";
  ctx.fillRect(hx - hr * 0.26, hy + hr * 0.58, hr * 0.52, hr * 0.08);
  // fade (an old photo)
  ctx.fillStyle = "rgba(240,220,170,0.18)";
  ctx.fillRect(m, m, iw, ih);
  ctx.fillStyle = "#6A6458";
  ctx.font = CANVAS_FONT(W * 0.045, false);
  ctx.textAlign = "center";
  ctx.fillText("2026", W / 2, H - m * 0.9);
};

export const drawPlaque = (title: string, sub: string, dark = true) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = dark ? "#10141F" : "#F2ECDC";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = dark ? "#7FE8FF" : "#8A6446";
  ctx.lineWidth = H * 0.05;
  ctx.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
  fitText(ctx, title, W / 2, H * 0.4, W * 0.86, H * 0.3, dark ? "#FFFFFF" : "#2A1E18");
  fitText(ctx, sub, W / 2, H * 0.74, W * 0.86, H * 0.17, dark ? "#7FE8FF" : "#6A4A30", false);
};

/** The far-future museum: a tall dark hall with glowing floor lines, pillars and lit plinths. Faces +Z. */
export const FutureMuseum: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <BoxG args={[80, 0.1, 80]} />
      <Flat color="#1A1E2E" />
    </mesh>
    {[-12, -4, 4, 12].map((x) => (
      <mesh key={x} position={[x, 0.01, -5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.18, 60]} />
        <Glow color="#7FE8FF" opacity={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 15, -22]} receiveShadow>
      <BoxG args={[80, 30, 0.6]} />
      <Flat color="#232A40" />
    </mesh>
    {[-26, -14, 14, 26].map((x) =>
      [-18, -4, 10].map((z) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 14, 0]} castShadow receiveShadow>
            <BoxG args={[2.4, 28, 2.4]} />
            <Flat color="#2C3550" />
          </mesh>
          <mesh position={[x > 0 ? -1.22 : 1.22, 14, 0]}>
            <BoxG args={[0.06, 26, 0.3]} />
            <Glow color="#7FE8FF" opacity={0.8} />
          </mesh>
        </group>
      )),
    )}
    {/* a ring of light high in the hall */}
    <mesh position={[0, 26, -6]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[14, 0.25, 4, 48]} />
      <Glow color="#C9A8FF" />
    </mesh>
    <Halo position={[0, 26, -6]} size={40} color="#C9A8FF" opacity={0.15} />
    <pointLight position={[0, 18, 4]} color="#C9D8FF" intensity={60} distance={60} decay={1.6} />
    {/* hologram exhibits floating at the back (other "ancestors") */}
    {[-16, 16].map((x, i) => (
      <group key={x} position={[x, 0, -16]}>
        <mesh position={[0, 1, 0]}>
          <CylG args={[2.4, 2.8, 2, 10]} />
          <Flat color="#2C3550" />
        </mesh>
        <mesh position={[0, 2.05, 0]}>
          <CylG args={[2.2, 2.2, 0.1, 10]} />
          <Glow color="#7FE8FF" />
        </mesh>
        <group position={[0, 2.1, 0]} rotation={[0, t * 0.5 + i, 0]}>
          <Hero shape={i ? SHAPES.early : undefined} look={i ? EARLY : undefined} ghost={0.55} scale={0.9} />
        </group>
      </group>
    ))}
  </group>
);

/** A lit plinth with a glass case on top (inner floor at y = top). */
export const CASE = { top: 1.6, w: 7, d: 5, h: 6.4 };
export const GlassCase: React.FC<{ position: V3; w?: number; d?: number; h?: number; edge?: string }> = ({ position, w = CASE.w, d = CASE.d, h = CASE.h, edge = "#7FE8FF" }) => (
  <group position={position}>
    <mesh position={[0, CASE.top / 2, 0]} castShadow receiveShadow>
      <BoxG args={[w + 0.6, CASE.top, d + 0.6]} />
      <Flat color="#2C3550" />
    </mesh>
    <mesh position={[0, CASE.top + 0.03, 0]}>
      <BoxG args={[w, 0.06, d]} />
      <Flat color="#3A4258" />
    </mesh>
    <mesh position={[0, CASE.top + h / 2, 0]}>
      <BoxG args={[w, h, d]} />
      <meshLambertMaterial color="#CFEAF5" transparent opacity={0.1} depthWrite={false} flatShading />
    </mesh>
    {[-1, 1].map((sx) =>
      [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[(sx * w) / 2, CASE.top + h / 2, (sz * d) / 2]}>
          <BoxG args={[0.08, h, 0.08]} />
          <Glow color={edge} />
        </mesh>
      )),
    )}
    {[-1, 1].map((sz) => (
      <mesh key={`t${sz}`} position={[0, CASE.top + h, (sz * d) / 2]}>
        <BoxG args={[w, 0.08, 0.08]} />
        <Glow color={edge} />
      </mesh>
    ))}
  </group>
);

/** A small campfire (stones, logs, flickering flames). */
export const Campfire: React.FC<{ position: V3; t: number; scale?: number }> = ({ position, t, scale = 1 }) => (
  <group position={position} scale={scale}>
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.8, 0.12, Math.sin(a) * 0.8]}>
          <IcoG args={[0.24, 0]} />
          <Flat color="#7A7468" />
        </mesh>
      );
    })}
    {[0, 1, 2].map((i) => (
      <mesh key={`l${i}`} position={[0, 0.15, 0]} rotation={[0, (i / 3) * Math.PI, Math.PI / 2]}>
        <CylG args={[0.1, 0.12, 1.3, 5]} />
        <Flat color={P.bark} />
      </mesh>
    ))}
    {[0, 1, 2].map((i) => {
      const f = 0.85 + Math.sin(t * 13 + i * 2) * 0.15;
      return (
        <mesh key={`f${i}`} position={[(i - 1) * 0.18, 0.5 + i * 0.05, 0]} scale={[1, f, 1]}>
          <ConeG args={[0.3 - i * 0.05, 1.0 - i * 0.15, 5]} />
          <Glow color={[P.fire, P.fireCore, P.meteor][i]} />
        </mesh>
      );
    })}
    <pointLight position={[0, 1, 0.3]} color={P.fire} intensity={6} distance={7} decay={2} />
    <Halo position={[0, 0.7, 0]} size={3.4} color={P.fire} opacity={0.5} />
  </group>
);

/** Today's natural history museum: warm walls, wood floor and a diorama case at the back (glass at z = -4). */
export const DIORAMA = { glassZ: -4, floorY: 1.2, w: 16, d: 6 };
export const OldMuseum: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, -0.05, 4]} receiveShadow>
      <BoxG args={[40, 0.1, 30]} />
      <Flat color="#7A5A3E" />
    </mesh>
    <mesh position={[0, 8, -10.4]}>
      <BoxG args={[40, 16, 0.4]} />
      <Flat color="#C8B48A" />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 14, 8, 2]}>
        <BoxG args={[0.4, 16, 26]} />
        <Flat color="#B8A47A" />
      </mesh>
    ))}
    {/* the diorama box: base, painted backdrop, ground, rocks, the early human and his fire */}
    <mesh position={[0, DIORAMA.floorY / 2, -7]} receiveShadow>
      <BoxG args={[DIORAMA.w + 0.6, DIORAMA.floorY, DIORAMA.d + 0.4]} />
      <Flat color="#4A3A2E" />
    </mesh>
    <mesh position={[0, DIORAMA.floorY + 0.02, -7]} receiveShadow>
      <BoxG args={[DIORAMA.w, 0.08, DIORAMA.d]} />
      <Flat color="#9A7A4A" />
    </mesh>
    <CanvasPanel position={[0, DIORAMA.floorY + 3.6, -9.95]} w={DIORAMA.w} h={7.2} px={512} draw={drawSavanna} />
    {[-5.5, 4.8, 6.4].map((x, i) => (
      <mesh key={x} position={[x, DIORAMA.floorY + 0.5, -8.4 + i * 0.3]} castShadow>
        <IcoG args={[0.8 + i * 0.3, 0]} />
        <Flat color="#8A8070" />
      </mesh>
    ))}
    <Campfire position={[1.6, DIORAMA.floorY, -6.6]} t={t} scale={0.9} />
    {/* frame and glass */}
    <mesh position={[0, DIORAMA.floorY + 3.7, DIORAMA.glassZ]}>
      <planeGeometry args={[DIORAMA.w, 7.4]} />
      <meshLambertMaterial color="#CFEAF5" transparent opacity={0.08} depthWrite={false} />
    </mesh>
    {[
      [0, DIORAMA.floorY + 7.5, DIORAMA.w + 0.8, 0.4],
      [-DIORAMA.w / 2 - 0.2, DIORAMA.floorY + 3.7, 0.4, 7.8],
      [DIORAMA.w / 2 + 0.2, DIORAMA.floorY + 3.7, 0.4, 7.8],
    ].map(([x, y, w, h], i) => (
      <mesh key={`fr${i}`} position={[x, y, DIORAMA.glassZ - 0.1]}>
        <BoxG args={[w, h, 0.4]} />
        <Flat color="#3A2A1E" />
      </mesh>
    ))}
    <CanvasPanel position={[0, 0.75, DIORAMA.glassZ + 0.31]} rotation={[-0.4, 0, 0]} w={5} h={1.1} px={500} draw={drawPlaque("HOMO ERECTUS", "ABOUT 1,000,000 YEARS AGO", false)} />
    {/* warm spotlights from the ceiling */}
    {[-4, 4].map((x) => (
      <Halo key={x} position={[x, DIORAMA.floorY + 7.2, DIORAMA.glassZ + 0.2]} size={4} color="#FFE2B0" opacity={0.45} />
    ))}
    <pointLight position={[0, DIORAMA.floorY + 6, -5]} color="#FFE2B0" intensity={10} distance={14} decay={2} />
  </group>
);
const drawSavanna = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#E8A86A");
  g.addColorStop(0.6, "#F6D8A0");
  g.addColorStop(1, "#C8A060");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#FFF0C8";
  ctx.beginPath();
  ctx.arc(W * 0.72, H * 0.36, H * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#A8784A";
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += W / 10) ctx.lineTo(x, H * (0.66 + Math.sin(x * 0.02) * 0.04));
  ctx.lineTo(W, H);
  ctx.fill();
  // flat-topped trees
  [[0.18, 0.62], [0.4, 0.66], [0.86, 0.6]].forEach(([x, y]) => {
    ctx.fillStyle = "#5A4A30";
    ctx.fillRect(W * x - 3, H * y - H * 0.12, 6, H * 0.12);
    ctx.fillStyle = "#4F6A3A";
    ctx.beginPath();
    ctx.ellipse(W * x, H * y - H * 0.13, W * 0.05, H * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
  });
};

// ================================================================ the ending

/** A rocky cliff top (surface y = 0 near the origin, dropping away toward -Z) with grass. */
export const Cliff: React.FC = () => (
  <group>
    <mesh position={[0, -14, 2]} scale={[1.6, 1, 1]} receiveShadow castShadow>
      <IcoG args={[14, 1]} />
      <Flat color="#5A4A48" />
    </mesh>
    <mesh position={[0, -0.6, 4]} scale={[1, 0.12, 1]} receiveShadow>
      <IcoG args={[12, 1]} />
      <Flat color="#4F6A4A" />
    </mesh>
    {[-8, -3, 6, 9].map((x, i) => (
      <mesh key={x} position={[x, 0.2, 1 + (i % 2) * 3]} castShadow>
        <IcoG args={[0.8 + (i % 3) * 0.5, 0]} />
        <Flat color="#6A5A54" />
      </mesh>
    ))}
  </group>
);

/** The bob that puts a shaped figure's lowest sole on the floor (crouches, leans). */
export const shapedBob = (pose: Pose, shape?: BodyShape): number => {
  let minY = Infinity;
  for (const part of heroParts({ ...pose, bob: 0 }, undefined, shape)) {
    if (!part.name.endsWith("Shoe")) continue;
    for (const cx of [-0.5, 0.5]) for (const cz of [-0.5, 0.5]) minY = Math.min(minY, new THREE.Vector3(cx, -0.5, cz).applyMatrix4(part.matrix).y);
  }
  return -minY;
};
