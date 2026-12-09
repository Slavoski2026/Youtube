/**
 * Sets and props for "What If You Woke Up Age 10 With ALL Your Memories?" (ep. 8).
 * Everything rests on y = 0 (or on its support) with its real extents and follows the kit detail level.
 * Sets are at hero scale: Slavoski is 4.2 tall, kid Slavoski ≈ 3.2 (KID_SCALE).
 */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { BoxG, chamferBox, CircleG, ConeG, CylG, IcoG } from "../../slavoski/detail";
import { KID_SCALE } from "../../slavoski/hero";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { LeafyTree, Bush } from "../../slavoski/nature";
import { clamp01, ease, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { groundedBob, mergePose, REST, type Pose } from "../../slavoski/rig/Hero";
import { CanvasPanel, CANVAS_FONT, fitText } from "../../slavoski/screens";
import { Strut } from "../no-work-2036/props";

export { Strut };

const k01 = (t: number, a: number, b: number) => ease(clamp01((t - a) / (b - a)));

// ================================================================ poses

/**
 * Seated on a seat of height `seatTop` (world), for a hero drawn at `scale`: thighs forward, shins down.
 * Kids' feet dangle on adult chairs, which is fine.
 */
export const seatedPose = (seatTop: number, scale = 1, over: Partial<Pose> = {}): Pose =>
  mergePose(REST, {
    lHip: [1.5, 0.06],
    rHip: [1.5, 0.06],
    lKnee: 1.45,
    rKnee: 1.45,
    lShoulder: [0.35, 0.1],
    rShoulder: [0.35, 0.1],
    lElbow: 0.9,
    rElbow: 0.9,
    bob: seatTop / scale + 0.17 - 1.55,
    ...over,
  });

/** Crouched (both knees bent, leaning in), feet on the floor. */
export const crouchPose = (over: Partial<Pose> = {}): Pose => {
  const p = mergePose(REST, { lHip: [1.05, 0.12], rHip: [0.75, 0.08], lKnee: 1.75, rKnee: 1.5, lean: 0.45, ...over });
  return { ...p, bob: groundedBob(p) };
};

// ================================================================ the childhood bedroom

/** Kid's bed against the back wall (z = -5). Mattress top 0.95; the blanket covers z > BED.blanketFrom. */
export const BED = { x: 3.3, w: 2.6, headZ: -4.85, footZ: 0.2, mattressTop: 0.95, blanketTop: 1.42, blanketFrom: -3.25 };
/** Window in the left wall (x = -7). */
export const BWIN = { x: -7, z: -0.6, y: 3.7, w: 3.0, h: 2.6 };
export const NIGHTSTAND = { x: 1.15, z: -4.2, top: 1.05 };
/** Kid desk against the back wall with the chunky old PC. */
export const DESK = { x: -3.8, z: -3.9, w: 3.6, d: 1.6, top: 1.25 };
export const CHAIR = { x: -3.8, z: -2.45, top: 0.78 };
export const CRT = { c: [-4.1, DESK.top + 0.16 + 0.6, -4.25] as V3, w: 1.5, h: 1.2, d: 1.2, screenW: 1.12, screenH: 0.84 };
export const PIGGY_AT: V3 = [-2.2, DESK.top, -3.3];

const POSTERS: { x: number; y: number; w: number; h: number; kind: "rocket" | "dino" | "ball" }[] = [
  { x: -0.6, y: 4.4, w: 1.6, h: 2.1, kind: "rocket" },
  { x: 5.7, y: 4.6, w: 1.5, h: 1.9, kind: "dino" },
  { x: -5.4, y: 4.5, w: 1.3, h: 1.6, kind: "ball" },
];

const drawPoster = (kind: "rocket" | "dino" | "ball") => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  const bg = { rocket: "#1D274B", dino: "#2F7A5A", ball: "#C8372D" }[kind];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#F6EBC4";
  ctx.lineWidth = W * 0.03;
  ctx.strokeRect(W * 0.04, W * 0.04, W * 0.92, H - W * 0.08);
  ctx.fillStyle = "#F6EBC4";
  if (kind === "rocket") {
    for (let i = 0; i < 18; i++) ctx.fillRect(random(`ps${i}`) * W, random(`pt${i}`) * H * 0.7, W * 0.015, W * 0.015);
    ctx.fillStyle = "#E8E4DA";
    ctx.beginPath();
    ctx.moveTo(W * 0.5, H * 0.14);
    ctx.lineTo(W * 0.64, H * 0.36);
    ctx.lineTo(W * 0.64, H * 0.66);
    ctx.lineTo(W * 0.36, H * 0.66);
    ctx.lineTo(W * 0.36, H * 0.36);
    ctx.fill();
    ctx.fillStyle = "#C8372D";
    ctx.fillRect(W * 0.26, H * 0.58, W * 0.1, H * 0.1);
    ctx.fillRect(W * 0.64, H * 0.58, W * 0.1, H * 0.1);
    ctx.fillStyle = "#8FB3D9";
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FAA628";
    ctx.beginPath();
    ctx.moveTo(W * 0.4, H * 0.66);
    ctx.lineTo(W * 0.5, H * 0.82);
    ctx.lineTo(W * 0.6, H * 0.66);
    ctx.fill();
    fitText(ctx, "SPACE", W / 2, H * 0.9, W * 0.8, H * 0.08, "#FFBA58");
  } else if (kind === "dino") {
    ctx.fillStyle = "#B39A62";
    ctx.fillRect(W * 0.25, H * 0.42, W * 0.45, H * 0.22);
    ctx.fillRect(W * 0.6, H * 0.24, W * 0.12, H * 0.22);
    ctx.fillRect(W * 0.6, H * 0.2, W * 0.24, H * 0.09);
    ctx.fillRect(W * 0.12, H * 0.48, W * 0.15, H * 0.06);
    ctx.fillRect(W * 0.3, H * 0.64, W * 0.08, H * 0.14);
    ctx.fillRect(W * 0.55, H * 0.64, W * 0.08, H * 0.14);
    fitText(ctx, "DINOSAURS", W / 2, H * 0.89, W * 0.82, H * 0.08, "#F6EBC4");
  } else {
    ctx.fillStyle = "#F4F4F0";
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1A1A22";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(W * 0.5 + Math.cos(a) * W * 0.17, H * 0.42 + Math.sin(a) * W * 0.17, W * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.07, 0, Math.PI * 2);
    ctx.fill();
    fitText(ctx, "GOAL!", W / 2, H * 0.86, W * 0.8, H * 0.12, "#F6EBC4");
  }
};

/** The view out of the bedroom window: a quiet street of houses and trees. */
const WindowView: React.FC<{ night?: boolean }> = ({ night }) => (
  <group>
    <mesh position={[-16, -0.2, 0]} receiveShadow>
      <BoxG args={[18, 0.2, 60]} />
      <Flat color={night ? "#1E2638" : "#4F8F4A"} />
    </mesh>
    {[-10, -2, 6].map((z, i) => (
      <group key={z}>
        <mesh position={[-19, 3, z]} castShadow>
          <BoxG args={[5, 6, 5]} />
          <Flat color={["#C9B79A", "#B0846A", "#9AA6B8"][i]} />
        </mesh>
        <mesh position={[-19, 7, z]} rotation={[0, Math.PI / 4, 0]}>
          <ConeG args={[4.2, 2.4, 4]} />
          <Flat color="#7A3A34" />
        </mesh>
        <mesh position={[-16.45, 3.4, z]}>
          <planeGeometry args={[0.1, 0.1]} />
          <Flat color="#000" />
        </mesh>
        <mesh position={[-16.48, 3.4, z]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.4, 1.2]} />
          {night ? <Glow color={P.windowLit} /> : <Flat color={P.windowUnlit} />}
        </mesh>
      </group>
    ))}
    {[-14, -6, 2, 10].map((z, i) => (
      <LeafyTree key={z} position={[-12.5, 0, z]} scale={1.6} seed={`wv${i}`} />
    ))}
  </group>
);

export const KidBedroom: React.FC<{ night?: boolean; lampOn?: boolean }> = ({ night = false, lampOn = false }) => {
  const back = night ? "#3E4E72" : "#7FA4CC";
  const side = night ? "#364566" : "#6E93BE";
  const z0 = BWIN.z - BWIN.w / 2;
  const z1 = BWIN.z + BWIN.w / 2;
  const y0 = BWIN.y - BWIN.h / 2;
  const y1 = BWIN.y + BWIN.h / 2;
  const H = 7.5;
  return (
    <group>
      {/* floor, rug, skirting */}
      <mesh position={[0, -0.05, 1]} receiveShadow>
        <BoxG args={[14.2, 0.1, 12.2]} />
        <Flat color="#8A5E3E" />
      </mesh>
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={i} position={[-6.5 + i * 1.08, 0.004, 1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.03, 12]} />
          <Flat color="#6E4A30" />
        </mesh>
      ))}
      <mesh position={[0.2, 0.012, -1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <CircleG args={[2.3, 14]} />
        <Flat color="#E8C24A" />
      </mesh>
      <mesh position={[0.2, 0.016, -1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <CircleG args={[1.6, 14]} />
        <Flat color="#24748F" />
      </mesh>
      {/* back wall + left wall with the window opening */}
      <mesh position={[0, H / 2, -5.1]} receiveShadow>
        <BoxG args={[14.2, H, 0.2]} />
        <Flat color={back} />
      </mesh>
      <mesh position={[BWIN.x, H / 2, (-5.2 + z0) / 2]} receiveShadow>
        <BoxG args={[0.2, H, z0 + 5.2]} />
        <Flat color={side} />
      </mesh>
      <mesh position={[BWIN.x, H / 2, (7.2 + z1) / 2]} receiveShadow>
        <BoxG args={[0.2, H, 7.2 - z1]} />
        <Flat color={side} />
      </mesh>
      <mesh position={[BWIN.x, y0 / 2, BWIN.z]} receiveShadow>
        <BoxG args={[0.2, y0, BWIN.w]} />
        <Flat color={side} />
      </mesh>
      <mesh position={[BWIN.x, (H + y1) / 2, BWIN.z]} receiveShadow>
        <BoxG args={[0.2, H - y1, BWIN.w]} />
        <Flat color={side} />
      </mesh>
      {/* skirting */}
      <mesh position={[0, 0.15, -4.97]}>
        <BoxG args={[14, 0.3, 0.06]} />
        <Flat color="#F2EEE6" />
      </mesh>
      {/* window frame + cross */}
      {[
        [y1 + 0.06, BWIN.z, 0.14, BWIN.w + 0.24],
        [y0 - 0.06, BWIN.z, 0.14, BWIN.w + 0.24],
        [BWIN.y, z0 - 0.06, BWIN.h + 0.24, 0.14],
        [BWIN.y, z1 + 0.06, BWIN.h + 0.24, 0.14],
        [BWIN.y, BWIN.z, BWIN.h, 0.08],
        [BWIN.y, BWIN.z, 0.08, BWIN.w],
      ].map(([y, z, h, d], i) => (
        <mesh key={i} position={[BWIN.x + 0.06, y, z]}>
          <BoxG args={[0.16, h, d]} />
          <Flat color="#F2EEE6" />
        </mesh>
      ))}
      <mesh position={[BWIN.x + 0.25, y0 - 0.1, BWIN.z]} castShadow receiveShadow>
        <BoxG args={[0.5, 0.12, BWIN.w + 0.5]} />
        <Flat color="#F2EEE6" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[BWIN.x + 0.22, BWIN.y + 0.4, BWIN.z + s * (BWIN.w / 2 + 0.45)]} castShadow>
          <BoxG args={[0.14, BWIN.h + 1.4, 0.8]} />
          <Flat color="#E8C24A" />
        </mesh>
      ))}
      <WindowView night={night} />
      {/* posters */}
      {POSTERS.map((p) => (
        <CanvasPanel key={p.kind} position={[p.x, p.y, -4.99]} w={p.w} h={p.h} px={320} draw={drawPoster(p.kind)} />
      ))}
      {/* shelf with toys */}
      <group position={[3.3, 0, -4.8]}>
        <mesh position={[0, 5.9, 0.1]} castShadow>
          <BoxG args={[2.6, 0.12, 0.5]} />
          <Flat color="#F2EEE6" />
        </mesh>
        <mesh position={[-0.8, 6.3, 0.1]} castShadow>
          <ConeG args={[0.16, 0.7, 6]} />
          <Flat color="#E8E4DA" />
        </mesh>
        <mesh position={[0.1, 6.25, 0.1]} castShadow>
          <IcoG args={[0.24, 1]} />
          <Flat color={P.carTeal} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0.7 + i * 0.18, 6.28, 0.1]} castShadow>
            <BoxG args={[0.14, 0.62 - i * 0.06, 0.42]} />
            <Flat color={["#C8372D", "#24748F", "#E8C24A"][i]} />
          </mesh>
        ))}
      </group>
      {/* kid bed */}
      <group position={[BED.x, 0, 0]}>
        <mesh position={[0, 0.4, (BED.headZ + BED.footZ) / 2]} castShadow receiveShadow>
          <BoxG args={[BED.w, 0.5, BED.footZ - BED.headZ]} />
          <Flat color="#24748F" />
        </mesh>
        <mesh position={[0, (BED.mattressTop + 0.62) / 2, (BED.headZ + BED.footZ) / 2]} castShadow receiveShadow>
          <BoxG args={[BED.w - 0.12, BED.mattressTop - 0.62, BED.footZ - BED.headZ - 0.12]} />
          <Flat color="#F2EEE6" />
        </mesh>
        <mesh position={[0, 1.2, BED.headZ - 0.05]} castShadow>
          <BoxG args={[BED.w + 0.1, 2.4, 0.2]} />
          <Flat color="#24748F" />
        </mesh>
        <mesh position={[0, 0.8, BED.footZ + 0.05]} castShadow>
          <BoxG args={[BED.w + 0.1, 1.6, 0.2]} />
          <Flat color="#24748F" />
        </mesh>
        <mesh position={[0, BED.mattressTop + 0.17, BED.headZ + 0.5]} rotation={[0.45, 0, 0]} castShadow>
          <BoxG args={[1.6, 0.32, 0.72]} />
          <Flat color="#F6EBC4" />
        </mesh>
        <mesh position={[0, (BED.blanketTop + BED.mattressTop - 0.06) / 2, (BED.blanketFrom + BED.footZ - 0.04) / 2]} castShadow receiveShadow>
          <BoxG args={[BED.w + 0.06, BED.blanketTop - BED.mattressTop + 0.06, BED.footZ - 0.04 - BED.blanketFrom]} />
          <Flat color="#C8372D" />
        </mesh>
        {/* a few stars on the duvet */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[-0.7 + (i % 2) * 1.2, BED.blanketTop + 0.005, -2.6 + i * 0.7]} rotation={[-Math.PI / 2, 0, i]}>
            <CircleG args={[0.18, 5]} />
            <Flat color="#E8C24A" />
          </mesh>
        ))}
      </group>
      {/* nightstand */}
      <mesh position={[NIGHTSTAND.x, NIGHTSTAND.top / 2, NIGHTSTAND.z]} castShadow receiveShadow>
        <BoxG args={[1.2, NIGHTSTAND.top, 1.0]} />
        <Flat color="#F2EEE6" />
      </mesh>
      {/* desk, chair, PC */}
      <mesh position={[DESK.x, DESK.top - 0.07, DESK.z]} castShadow receiveShadow>
        <BoxG args={[DESK.w, 0.14, DESK.d]} />
        <Flat color="#C9A46A" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[DESK.x + s * (DESK.w / 2 - 0.3), (DESK.top - 0.14) / 2, DESK.z]} castShadow>
          <BoxG args={[0.5, DESK.top - 0.14, DESK.d - 0.1]} />
          <Flat color="#B48E58" />
        </mesh>
      ))}
      <Chair position={[CHAIR.x, 0, CHAIR.z]} top={CHAIR.top} />
      <OldPC />
      {/* lamp on the desk */}
      <group position={[DESK.x + 1.45, DESK.top, DESK.z - 0.4]}>
        <mesh position={[0, 0.05, 0]}>
          <CylG args={[0.2, 0.24, 0.1, 8]} />
          <Flat color={P.pole} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <CylG args={[0.04, 0.04, 0.9, 5]} />
          <Flat color={P.pole} />
        </mesh>
        <mesh position={[0, 0.98, 0.05]} rotation={[0.3, 0, 0]}>
          <ConeG args={[0.3, 0.38, 8, 1, true]} />
          {lampOn ? <Glow color={P.lampGlow} /> : <Flat color="#C8372D" />}
        </mesh>
      </group>
      {lampOn ? <pointLight position={[DESK.x + 1.3, DESK.top + 1.6, DESK.z + 0.6]} color="#FFC890" intensity={14} distance={10} decay={2} /> : null}
      {lampOn ? <Halo position={[DESK.x + 1.45, DESK.top + 0.85, DESK.z - 0.2]} size={2.6} color="#FFC890" opacity={0.45} /> : null}
    </group>
  );
};

/** A sunbeam from the left window falling across the floor (additive, no depth write). */
export const Sunbeam: React.FC<{ opacity?: number }> = ({ opacity = 0.16 }) => {
  const geom = useMemo(() => {
    const z0 = BWIN.z - BWIN.w / 2;
    const z1 = BWIN.z + BWIN.w / 2;
    const y0 = BWIN.y - BWIN.h / 2;
    const y1 = BWIN.y + BWIN.h / 2;
    // window quad → floor quad (sun from the left, high)
    const dx = 1.25;
    const top: V3[] = [
      [BWIN.x + 0.1, y1, z0],
      [BWIN.x + 0.1, y1, z1],
      [BWIN.x + 0.1, y0, z1],
      [BWIN.x + 0.1, y0, z0],
    ];
    const bot = top.map(([x, y, z]): V3 => [x + y * dx, 0.03, z + y * 0.25]);
    const pos: number[] = [];
    const quad = (a: V3, b: V3, c: V3, d: V3) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    quad(top[0], top[1], bot[1], bot[0]);
    quad(top[3], top[2], bot[2], bot[3]);
    quad(top[0], top[3], bot[3], bot[0]);
    quad(top[1], top[2], bot[2], bot[1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return { g, bot };
  }, []);
  const floor = geom.bot;
  return (
    <group>
      <mesh geometry={geom.g}>
        <meshBasicMaterial color="#FFE2A8" transparent opacity={opacity * 0.45} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh position={[(floor[0][0] + floor[2][0]) / 2, 0.02, (floor[0][2] + floor[2][2]) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[Math.abs(floor[0][0] - floor[2][0]) + 0.1, Math.abs(floor[1][2] - floor[0][2])]} />
        <meshBasicMaterial color="#FFE2A8" transparent opacity={opacity * 1.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
};

export const Chair: React.FC<{ position: V3; top?: number; yaw?: number; color?: string }> = ({ position, top = 0.78, yaw = 0, color = "#E8C24A" }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, top - 0.06, 0]} castShadow receiveShadow>
      <BoxG args={[1.1, 0.12, 1.0]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, top + 0.7, 0.46]} castShadow>
      <BoxG args={[1.1, 1.1, 0.1]} />
      <Flat color={color} />
    </mesh>
    {[
      [-0.45, -0.4],
      [0.45, -0.4],
      [-0.45, 0.4],
      [0.45, 0.4],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, (top - 0.12) / 2, z]} castShadow>
        <BoxG args={[0.1, top - 0.12, 0.1]} />
        <Flat color={P.pole} />
      </mesh>
    ))}
  </group>
);

/** A chunky beige CRT computer (screen faces +Z), keyboard and tower. The screen is drawn by the shot. */
export const OldPC: React.FC = () => {
  const [cx, cy, cz] = CRT.c;
  return (
    <group>
      <mesh position={[cx, DESK.top + 0.08, cz + 0.05]} castShadow>
        <BoxG args={[0.8, 0.16, 0.7]} />
        <Flat color="#CFC6B0" />
      </mesh>
      <mesh position={[cx, cy, cz]} castShadow receiveShadow>
        <BoxG args={[CRT.w, CRT.h, CRT.d]} />
        <Flat color="#D9D0BA" />
      </mesh>
      <mesh position={[cx, cy + 0.02, cz - CRT.d / 2 - 0.25]} castShadow>
        <BoxG args={[CRT.w * 0.7, CRT.h * 0.75, 0.5]} />
        <Flat color="#CFC6B0" />
      </mesh>
      <mesh position={[cx, cy + 0.02, cz + CRT.d / 2 + 0.005]}>
        <planeGeometry args={[CRT.screenW + 0.08, CRT.screenH + 0.08]} />
        <Flat color="#5A584E" />
      </mesh>
      {/* keyboard */}
      <mesh position={[cx + 0.15, DESK.top + 0.05, DESK.z + 0.45]} rotation={[0.08, 0, 0]} castShadow>
        <BoxG args={[1.5, 0.1, 0.5]} />
        <Flat color="#D9D0BA" />
      </mesh>
      {Array.from({ length: 24 }, (_, i) => (
        <mesh key={i} position={[cx + 0.15 - 0.6 + (i % 8) * 0.17, DESK.top + 0.105, DESK.z + 0.32 + Math.floor(i / 8) * 0.13]}>
          <BoxG args={[0.12, 0.03, 0.09]} />
          <Flat color="#EFE8D6" />
        </mesh>
      ))}
      {/* tower under the desk */}
      <mesh position={[DESK.x - 1.1, 0.8, DESK.z]} castShadow>
        <BoxG args={[0.7, 1.6, 1.3]} />
        <Flat color="#D9D0BA" />
      </mesh>
      <mesh position={[DESK.x - 1.1, 1.3, DESK.z + 0.66]}>
        <planeGeometry args={[0.1, 0.1]} />
        <Glow color="#7FD6A0" />
      </mesh>
    </group>
  );
};

/** Where the CRT screen is (for CanvasPanel), a hair in front of the bezel. */
export const CRT_SCREEN: V3 = [CRT.c[0], CRT.c[1] + 0.02, CRT.c[2] + CRT.d / 2 + 0.012];

// ================================================================ the alarm clock (hook)

/** Twin-bell alarm clock, face toward +Z. ~1.0 tall. `ring` 0..1 shakes the hammer between the bells. */
export const CLOCK = { r: 0.36, d: 0.26, legs: 0.1, bellR: 0.17 };
export const clockTop = () => CLOCK.legs + CLOCK.r * 2 + CLOCK.bellR * 0.95;
export const BellClock: React.FC<{ position: V3; yaw?: number; ring?: number; t: number; scale?: number }> = ({ position, yaw = 0, ring = 0, t, scale = 1 }) => {
  const cy = CLOCK.legs + CLOCK.r;
  const jig = ring * Math.sin(t * 52) * 0.035;
  const hammer = ring * Math.sin(t * 70) * 0.55;
  const hourA = -0.9;
  const minA = 2.2;
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <group rotation={[0, 0, jig]}>
        <mesh position={[0, cy, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <CylG args={[CLOCK.r, CLOCK.r, CLOCK.d, 18]} />
          <Flat color="#C8372D" />
        </mesh>
        <mesh position={[0, cy, CLOCK.d / 2 + 0.005]}>
          <CircleG args={[CLOCK.r * 0.84, 18]} />
          <Flat color="#F6EBC4" />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * CLOCK.r * 0.7, cy + Math.cos(a) * CLOCK.r * 0.7, CLOCK.d / 2 + 0.01]}>
              <planeGeometry args={[0.03, i % 3 ? 0.04 : 0.07]} />
              <Flat color="#1A1A22" />
            </mesh>
          );
        })}
        {[
          [hourA, 0.16, 0.035],
          [minA, 0.24, 0.025],
        ].map(([a, len, w], i) => (
          <mesh key={i} position={[Math.sin(a) * len * 0.5, cy + Math.cos(a) * len * 0.5, CLOCK.d / 2 + 0.015 + i * 0.004]} rotation={[0, 0, -a]}>
            <planeGeometry args={[w, len]} />
            <Flat color="#1A1A22" />
          </mesh>
        ))}
        {/* bells */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.24, cy + CLOCK.r * 0.86, 0]} rotation={[0, 0, -s * 0.45]}>
            <mesh position={[0, 0.02, 0]} scale={[1, 0.75, 1]} castShadow>
              <IcoG args={[CLOCK.bellR, 2]} />
              <Flat color="#D8C27A" />
            </mesh>
          </group>
        ))}
        {/* hammer */}
        <group position={[0, cy + CLOCK.r * 0.92, 0]} rotation={[0, 0, hammer]}>
          <mesh position={[0, 0.09, 0]}>
            <BoxG args={[0.03, 0.18, 0.03]} />
            <Flat color={P.pole} />
          </mesh>
          <mesh position={[0, 0.19, 0]}>
            <BoxG args={[0.07, 0.07, 0.07]} />
            <Flat color="#D8C27A" />
          </mesh>
        </group>
        {/* legs */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.2, CLOCK.legs / 2, 0]} castShadow>
            <CylG args={[0.05, 0.06, CLOCK.legs, 6]} />
            <Flat color={P.pole} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** A forearm in a sleeve ending in a fist (for close-ups where the full rig would be out of frame). */
export const ArmIn: React.FC<{ from: V3; fist: V3; sleeve?: string; skin?: string; r?: number }> = ({ from, fist, sleeve = P.jacket, skin = P.skin, r = 0.15 }) => {
  const d = new THREE.Vector3(...fist).sub(new THREE.Vector3(...from)).normalize();
  const wrist: V3 = [fist[0] - d.x * r * 0.8, fist[1] - d.y * r * 0.8, fist[2] - d.z * r * 0.8];
  return (
    <group>
      <Strut a={from} b={wrist} w={r * 1.7} color={sleeve} />
      <mesh position={fist} castShadow>
        <IcoG args={[r, 3]} />
        <Flat color={skin} />
      </mesh>
    </group>
  );
};

// ================================================================ piggy bank, coins, mallet

/** Pink piggy bank standing on a surface, facing +X. `broken` > 0 replaces it with shards flying out. */
export const PIGGY = { r: 0.42, legs: 0.14 };
export const PiggyBank: React.FC<{ position: V3; yaw?: number; broken?: number; seed?: string }> = ({ position, yaw = 0, broken = 0, seed = "pig" }) => {
  const pink = "#E89AAE";
  const body = PIGGY.legs + PIGGY.r * 0.85;
  if (broken > 0) {
    return (
      <group position={position}>
        {Array.from({ length: 16 }, (_, i) => {
          const a = random(`${seed}a${i}`) * Math.PI * 2;
          const v = 1.2 + random(`${seed}v${i}`) * 1.6;
          const up = 2.2 + random(`${seed}u${i}`) * 2;
          const tt = Math.min(broken, 0.9);
          const g = 9;
          const tLand = (up + Math.sqrt(up * up + 2 * g * body)) / g;
          const tc = Math.min(tt, tLand);
          const x = Math.cos(a) * v * tc;
          const z = Math.sin(a) * v * tc * 0.6;
          const y = Math.max(0.04, body + up * tc - 0.5 * g * tc * tc);
          const s = 0.08 + random(`${seed}s${i}`) * 0.1;
          return (
            <mesh key={i} position={[x, y, z]} rotation={[a + tc * 9, a * 2, tc * 7]} castShadow>
              <IcoG args={[s, 0]} />
              <Flat color={i % 3 ? pink : "#D0849A"} />
            </mesh>
          );
        })}
      </group>
    );
  }
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, body, 0]} scale={[1.25, 0.9, 0.9]} castShadow>
        <IcoG args={[PIGGY.r, 2]} />
        <Flat color={pink} />
      </mesh>
      <mesh position={[PIGGY.r * 1.25, body, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <CylG args={[0.14, 0.15, 0.14, 8]} />
        <Flat color="#D0849A" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[PIGGY.r * 0.75, body + PIGGY.r * 0.72, s * 0.17]} castShadow>
          <ConeG args={[0.08, 0.16, 4]} />
          <Flat color="#D0849A" />
        </mesh>
      ))}
      {[-1, 1].map((s) =>
        [-1, 1].map((u) => (
          <mesh key={`${s}${u}`} position={[s * 0.28, PIGGY.legs / 2, u * 0.18]} castShadow>
            <CylG args={[0.07, 0.07, PIGGY.legs, 6]} />
            <Flat color="#D0849A" />
          </mesh>
        )),
      )}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[PIGGY.r * 0.95, body + 0.1, s * 0.16]}>
          <BoxG args={[0.06, 0.06, 0.04]} />
          <Flat color="#1A1A22" />
        </mesh>
      ))}
      <mesh position={[0, body + PIGGY.r * 0.8, 0]}>
        <BoxG args={[0.24, 0.03, 0.05]} />
        <Flat color="#1A1A22" />
      </mesh>
    </group>
  );
};

/** Coins bursting out of a point and coming to rest flat on a surface at `floorY` (world). */
export const CoinBurst: React.FC<{ origin: V3; t: number; floorY: number; count?: number; seed?: string; spread?: number }> = ({ origin, t, floorY, count = 36, seed = "coins", spread = 1 }) => {
  if (t <= 0) return null;
  const r = 0.09;
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const a = random(`${seed}a${i}`) * Math.PI * 2;
        const v = (0.8 + random(`${seed}v${i}`) * 1.6) * spread;
        const up = 2.6 + random(`${seed}u${i}`) * 2.6;
        const g = 11;
        const h = origin[1] - floorY;
        const tLand = (up + Math.sqrt(up * up + 2 * g * h)) / g;
        const tc = Math.min(t, tLand);
        const landed = t >= tLand;
        const slide = landed ? Math.min(0.12, (t - tLand) * 0.6) : 0;
        const x = origin[0] + Math.cos(a) * (v * tc + slide);
        const z = origin[2] + Math.sin(a) * (v * tc + slide) * 0.55;
        const y = landed ? floorY + 0.015 : origin[1] + up * tc - 0.5 * g * tc * tc;
        return (
          <mesh key={i} position={[x, y, z]} rotation={landed ? [0, a, 0] : [tc * 14 + a, a, tc * 9]} castShadow>
            <CylG args={[r, r, 0.03, 10]} />
            <Flat color={i % 4 ? "#E8B84A" : "#C9C9C9"} />
          </mesh>
        );
      })}
    </group>
  );
};

/** A wooden toy mallet: `pivot` is the grip; it swings down by `angle` (0 = raised up, 1.45 = head down). */
export const Mallet: React.FC<{ pivot: V3; angle: number; yaw?: number }> = ({ pivot, angle, yaw = 0 }) => (
  <group position={pivot} rotation={[0, yaw, 0]}>
    <group rotation={[0, 0, -angle]}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <CylG args={[0.05, 0.05, 1.2, 6]} />
        <Flat color="#C9A46A" />
      </mesh>
      <mesh position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <CylG args={[0.17, 0.17, 0.5, 10]} />
        <Flat color="#C8372D" />
      </mesh>
    </group>
  </group>
);

// ================================================================ canvas drawings

/** The orange coin (generic: a "B" with two strokes, no logo). */
export const drawCoin = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  ctx.fillStyle = "#F7931A";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFB54A";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = CANVAS_FONT(r * 1.2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("B", cx, cy + r * 0.04);
  ctx.fillRect(cx - r * 0.18, cy - r * 0.62, r * 0.1, r * 0.2);
  ctx.fillRect(cx + 0.02 * r, cy - r * 0.62, r * 0.1, r * 0.2);
  ctx.fillRect(cx - r * 0.18, cy + r * 0.44, r * 0.1, r * 0.2);
  ctx.fillRect(cx + 0.02 * r, cy + r * 0.44, r * 0.1, r * 0.2);
};

/** The old PC's screen: a retro "BUY" page, then the price chart rocketing up (k 0..1). */
export const drawCrypto = (mode: "buy" | "chart", k: number, t: number) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#0E1A2A";
  ctx.fillRect(0, 0, W, H);
  // scanlines
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  if (mode === "buy") {
    drawCoin(ctx, W * 0.5, H * 0.3, H * 0.16);
    fitText(ctx, "BUY", W * 0.5, H * 0.58, W * 0.5, H * 0.13, "#7FD6A0");
    ctx.strokeStyle = "#7FD6A0";
    ctx.lineWidth = H * 0.012;
    ctx.strokeRect(W * 0.2, H * 0.7, W * 0.6, H * 0.08);
    ctx.fillStyle = "#7FD6A0";
    ctx.fillRect(W * 0.21, H * 0.712, W * 0.58 * clamp01(k), H * 0.056);
    fitText(ctx, k >= 1 ? "DONE" : "ALL MY BIRTHDAY MONEY", W * 0.5, H * 0.88, W * 0.84, H * 0.06, "#F6EBC4", false);
    return;
  }
  // chart
  const x0 = W * 0.1;
  const x1 = W * 0.92;
  const y0 = H * 0.86;
  const y1 = H * 0.12;
  ctx.strokeStyle = "rgba(143,179,217,0.25)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = y0 - ((y0 - y1) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }
  const n = 60;
  const upto = Math.max(2, Math.floor(n * clamp01(k)));
  ctx.strokeStyle = "#F7931A";
  ctx.lineWidth = H * 0.025;
  ctx.lineJoin = "round";
  ctx.beginPath();
  let lx = x0;
  let ly = y0;
  for (let i = 0; i < upto; i++) {
    const u = i / (n - 1);
    const v = Math.pow(u, 3.2) + 0.03 * Math.sin(i * 1.7) * u;
    lx = x0 + (x1 - x0) * u;
    ly = y0 - (y0 - y1) * Math.min(1.08, v);
    if (i === 0) ctx.moveTo(lx, ly);
    else ctx.lineTo(lx, ly);
  }
  ctx.stroke();
  ctx.fillStyle = "#F7931A";
  ctx.beginPath();
  ctx.arc(lx, ly, H * 0.03, 0, Math.PI * 2);
  ctx.fill();
  drawCoin(ctx, W * 0.17, H * 0.2, H * 0.09);
  const price = Math.round(0.3 + Math.pow(clamp01(k), 3.2) * 99000);
  fitText(ctx, `$${price.toLocaleString("en-US")}`, W * 0.52, H * 0.2, W * 0.5, H * 0.11, "#7FD6A0");
  void t;
};

/** A chalk blackboard with answers being written one after another (n lines visible, last one `k` drawn). */
export const drawBoard = (lines: string[], shown: number) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#24443A";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  for (let i = 0; i < 40; i++) ctx.fillRect(random(`ch${i}`) * W, random(`cj${i}`) * H, W * 0.12, H * 0.012);
  lines.forEach((l, i) => {
    const k = clamp01(shown - i);
    if (k <= 0) return;
    const y = H * (0.2 + i * 0.27);
    ctx.font = CANVAS_FONT(H * 0.17, false);
    const tw = ctx.measureText(l).width;
    // centred a little left of the board's middle, the tick right after the answer
    const x0 = W * 0.47 - tw / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0 - 4, y - H * 0.15, (tw + 8) * k, H * 0.3);
    ctx.clip();
    ctx.fillStyle = "#F2F0E6";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(l, x0, y);
    ctx.restore();
    if (k >= 1) {
      const tx = x0 + tw + H * 0.1;
      ctx.strokeStyle = "#E8C24A";
      ctx.lineWidth = H * 0.025;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tx, y);
      ctx.lineTo(tx + H * 0.05, y + H * 0.06);
      ctx.lineTo(tx + H * 0.15, y - H * 0.08);
      ctx.stroke();
    }
  });
};

export const drawSchoolSign = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#1D274B";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#F6EBC4";
  ctx.lineWidth = H * 0.06;
  ctx.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H * 0.88);
  fitText(ctx, "PRIMARY SCHOOL", W / 2, H * 0.53, W * 0.86, H * 0.52, "#F6EBC4");
};

/** A test paper with a big red A+ and a gold star. */
export const drawTest = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#F4F1E6";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#8FB3D9";
  for (let i = 0; i < 9; i++) ctx.fillRect(W * 0.08, H * (0.3 + i * 0.075), W * (0.4 + random(`tl${i}`) * 0.4), H * 0.012);
  fitText(ctx, "A+", W * 0.36, H * 0.15, W * 0.5, H * 0.2, "#C8372D");
  ctx.fillStyle = "#E8B84A";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? W * 0.07 : W * 0.15;
    ctx.lineTo(W * 0.78 + Math.cos(a) * r, H * 0.15 + Math.sin(a) * r);
  }
  ctx.fill();
};

/** A memory card: a coloured photo with a simple glyph and one word. */
export type MemoryKind = "exam" | "score" | "chart" | "face" | "year" | "car";
export const drawMemory = (kind: MemoryKind, label: string) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#F6EBC4";
  ctx.fillRect(0, 0, W, H);
  const bg = { exam: "#24748F", score: "#2F7A5A", chart: "#1D274B", face: "#5A4A78", year: "#C8372D", car: "#566270" }[kind];
  ctx.fillStyle = bg;
  ctx.fillRect(W * 0.07, W * 0.07, W * 0.86, H * 0.64);
  ctx.fillStyle = "#F6EBC4";
  ctx.strokeStyle = "#F6EBC4";
  ctx.lineWidth = W * 0.05;
  const cx = W / 2;
  const cy = W * 0.07 + H * 0.32;
  if (kind === "exam") {
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.2, cy);
    ctx.lineTo(cx - W * 0.05, cy + W * 0.14);
    ctx.lineTo(cx + W * 0.24, cy - W * 0.16);
    ctx.stroke();
  } else if (kind === "score") {
    ctx.beginPath();
    ctx.arc(cx, cy, W * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1A1A22";
    ctx.beginPath();
    ctx.arc(cx, cy, W * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "chart") {
    ctx.strokeStyle = "#F7931A";
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.3, cy + W * 0.18);
    ctx.lineTo(cx - W * 0.1, cy + W * 0.1);
    ctx.lineTo(cx + W * 0.05, cy + W * 0.12);
    ctx.lineTo(cx + W * 0.3, cy - W * 0.22);
    ctx.stroke();
  } else if (kind === "face") {
    ctx.beginPath();
    ctx.arc(cx, cy - W * 0.03, W * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - W * 0.22, cy + W * 0.13, W * 0.44, W * 0.16);
  } else if (kind === "car") {
    ctx.fillRect(cx - W * 0.3, cy, W * 0.6, W * 0.12);
    ctx.fillRect(cx - W * 0.16, cy - W * 0.1, W * 0.32, W * 0.12);
    ctx.fillStyle = "#1A1A22";
    ctx.beginPath();
    ctx.arc(cx - W * 0.17, cy + W * 0.13, W * 0.06, 0, Math.PI * 2);
    ctx.arc(cx + W * 0.17, cy + W * 0.13, W * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  if (kind === "year") fitText(ctx, label, cx, cy, W * 0.76, H * 0.3, "#F6EBC4");
  else fitText(ctx, label, cx, H * 0.86, W * 0.86, H * 0.12, "#1A1A22");
};

// ================================================================ school

const BRICK = "#A85A44";
const BRICK_DARK = "#8E4A38";

/** A two-storey brick primary school, front at z = 0 facing +Z, centred on x = 0. Door 4.6 tall. */
export const SCHOOL = { w: 40, d: 12, h: 12, doorW: 3.4, doorH: 4.6 };
export const SchoolFront: React.FC<{ position?: V3; lit?: boolean }> = ({ position = [0, 0, 0], lit = false }) => {
  const { w, d, h } = SCHOOL;
  return (
    <group position={position}>
      <mesh position={[0, h / 2, -d / 2]} castShadow receiveShadow>
        <BoxG args={[w, h, d]} />
        <Flat color={BRICK} />
      </mesh>
      <mesh position={[0, h + 0.3, -d / 2]} castShadow>
        <BoxG args={[w + 0.8, 0.6, d + 0.8]} />
        <Flat color="#E6E0D4" />
      </mesh>
      {/* brick courses */}
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[0, 0.6 + i * 1.2, 0.006]}>
          <planeGeometry args={[w, 0.05]} />
          <Flat color={BRICK_DARK} />
        </mesh>
      ))}
      {/* windows: two floors */}
      {[2.6, 8.2].map((y) =>
        Array.from({ length: 8 }, (_, i) => {
          const x = -w / 2 + 2.5 + i * ((w - 5) / 7);
          // keep the bay above the entrance clear for the sign and the clock
          if (Math.abs(x) < 3.5) return null;
          return (
            <group key={`${y}:${i}`} position={[x, y, 0]}>
              <mesh position={[0, 0, 0.02]}>
                <planeGeometry args={[3.0, 2.6]} />
                <Flat color="#E6E0D4" />
              </mesh>
              <mesh position={[0, 0, 0.03]}>
                <planeGeometry args={[2.7, 2.3]} />
                {lit ? <Glow color={P.windowLit} /> : <Flat color={random(`sw${y}${i}`) > 0.6 ? "#B9D3EC" : P.windowUnlit} />}
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <planeGeometry args={[0.08, 2.3]} />
                <Flat color="#E6E0D4" />
              </mesh>
              <mesh position={[0, -1.4, 0.15]}>
                <BoxG args={[3.1, 0.16, 0.3]} />
                <Flat color="#E6E0D4" />
              </mesh>
            </group>
          );
        }),
      )}
      {/* entrance: doors, canopy, steps, sign */}
      <mesh position={[0, SCHOOL.doorH / 2 + 0.5, 0.02]}>
        <planeGeometry args={[SCHOOL.doorW + 0.4, SCHOOL.doorH + 0.2]} />
        <Flat color="#E6E0D4" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * SCHOOL.doorW * 0.25, SCHOOL.doorH / 2 + 0.5, 0.04]}>
          <planeGeometry args={[SCHOOL.doorW / 2 - 0.12, SCHOOL.doorH - 0.1]} />
          <Flat color="#24748F" />
        </mesh>
      ))}
      <mesh position={[0, SCHOOL.doorH + 0.9, 1.3]} castShadow>
        <BoxG args={[SCHOOL.doorW + 2.4, 0.3, 2.6]} />
        <Flat color="#E6E0D4" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (SCHOOL.doorW / 2 + 1.0), (SCHOOL.doorH + 0.75) / 2, 2.4]} castShadow>
          <BoxG args={[0.22, SCHOOL.doorH + 0.75, 0.22]} />
          <Flat color="#E6E0D4" />
        </mesh>
      ))}
      {[0, 1].map((i) => (
        <mesh key={i} position={[0, 0.125 + i * 0.25, 1.6 - i * 0.5]} castShadow receiveShadow>
          <BoxG args={[SCHOOL.doorW + 2.4, 0.25 + i * 0.25, 3.2 - i]} />
          <Flat color="#C9C2B2" />
        </mesh>
      ))}
      <CanvasPanel position={[0, SCHOOL.doorH + 1.9, 0.05]} w={9} h={1.4} px={900} draw={drawSchoolSign} />
      {/* school clock above the sign */}
      <group position={[0, 9.4, 0.06]}>
        <mesh>
          <CircleG args={[1.0, 20]} />
          <Flat color="#E6E0D4" />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <CircleG args={[0.82, 20]} />
          <Flat color="#F6F2E6" />
        </mesh>
        <mesh position={[0, 0.25, 0.02]}>
          <planeGeometry args={[0.07, 0.5]} />
          <Flat color="#1D274B" />
        </mesh>
        <mesh position={[0.2, 0, 0.02]} rotation={[0, 0, -Math.PI / 2]}>
          <planeGeometry args={[0.07, 0.4]} />
          <Flat color="#1D274B" />
        </mesh>
      </group>
    </group>
  );
};

/** A low railing fence along x at z. */
export const Railing: React.FC<{ x0: number; x1: number; z: number; h?: number; color?: string; gap?: [number, number] }> = ({ x0, x1, z, h = 1.6, color = "#2E5A6A", gap }) => {
  const n = Math.round((x1 - x0) / 0.9);
  return (
    <group>
      {Array.from({ length: n + 1 }, (_, i) => {
        const x = x0 + (i * (x1 - x0)) / n;
        if (gap && x > gap[0] && x < gap[1]) return null;
        return (
          <mesh key={i} position={[x, h / 2, z]} castShadow>
            <BoxG args={[0.08, h, 0.08]} />
            <Flat color={color} />
          </mesh>
        );
      })}
      {[0.25, h - 0.15].map((y) =>
        (gap ? [[x0, gap[0]], [gap[1], x1]] : [[x0, x1]]).map(([a, b], j) => (
          <mesh key={`${y}:${j}`} position={[(a + b) / 2, y, z]} castShadow>
            <BoxG args={[b - a, 0.1, 0.1]} />
            <Flat color={color} />
          </mesh>
        )),
      )}
    </group>
  );
};

/** A backpack strapped to a hero drawn at `scale` (place at the hero's root; follows `lean` only). */
export const Backpack: React.FC<{ position: V3; yaw?: number; scale?: number; lean?: number; color?: string }> = ({ position, yaw = 0, scale = KID_SCALE, lean = 0, color = "#24748F" }) => (
  <group position={position} rotation={[0, yaw, 0]} scale={scale}>
    <group position={[0, 1.55, 0]} rotation={[lean, 0, 0]}>
      <mesh position={[0, 0.78, -0.62]} castShadow>
        <BoxG args={[1.1, 1.05, 0.5]} />
        <Flat color={color} />
      </mesh>
      <mesh position={[0, 0.55, -0.9]} castShadow>
        <BoxG args={[0.8, 0.45, 0.14]} />
        <Flat color="#1F5A70" />
      </mesh>
    </group>
  </group>
);

// ================================================================ classroom

/** Classroom: blackboard on the front wall (z = -7), windows in the left wall, kids' desks in rows. */
export const BOARD = { c: [0, 4.4, -6.88] as V3, w: 9.2, h: 3.4 };
export const KDESK = { top: 1.34, w: 1.7, d: 1.15 };
export const KCHAIR_TOP = 0.86;
/** Desk centres (kids sit at z + 1.05, facing -Z). Slavoski has the middle one. */
export const DESKS: V3[] = [-4.4, 0, 4.4].flatMap((x) => [-1.6, 1.8, 5.2].map((z): V3 => [x, 0, z]));
export const MY_DESK: V3 = [0, 0, 1.8];

/** The classroom's back wall decorations (the wall itself is drawn by Classroom). */
const ClassBackWall: React.FC = () => {
  const z = 9.98;
  const kids = ["#C8372D", "#24748F", "#E8C24A", "#2F7A5A", "#5A4A78", "#E8862A"];
  return (
    <group>
      {/* pinboard with children's drawings */}
      <mesh position={[-4.2, 4.9, z - 0.04]} rotation={[0, Math.PI, 0]}>
        <BoxG args={[7.4, 3.2, 0.08]} />
        <Flat color="#7A5A3E" />
      </mesh>
      <mesh position={[-4.2, 4.9, z - 0.09]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[7.0, 2.8]} />
        <Flat color="#B8875A" />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const cx = -6.9 + (i % 4) * 1.8 + (random(`pd${i}`) - 0.5) * 0.2;
        const cy = 5.6 - Math.floor(i / 4) * 1.35;
        return (
          <group key={i} position={[cx, cy, z - 0.1]} rotation={[0, Math.PI, (random(`pr${i}`) - 0.5) * 0.2]}>
            <mesh>
              <planeGeometry args={[1.3, 1.0]} />
              <Flat color="#F6F2E6" />
            </mesh>
            <mesh position={[0, -0.05, 0.005]}>
              <CircleG args={[0.28, 6]} />
              <Flat color={kids[i % kids.length]} />
            </mesh>
            <mesh position={[0, 0.38, 0.005]}>
              <CircleG args={[0.05, 6]} />
              <Flat color="#C8372D" />
            </mesh>
          </group>
        );
      })}
      {/* coat pegs and bags */}
      <mesh position={[4.6, 4.1, z - 0.06]}>
        <BoxG args={[7.6, 0.18, 0.12]} />
        <Flat color="#7A5A3E" />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position={[1.4 + i * 1.3, 0, z - 0.3]}>
          <mesh position={[0, 4.0, 0.12]}>
            <CylG args={[0.05, 0.05, 0.3, 6]} />
            <Flat color="#4A4A52" />
          </mesh>
          {i % 3 !== 2 ? (
            <mesh position={[0, 3.35, 0.02]} rotation={[0.06, 0, (random(`bg${i}`) - 0.5) * 0.12]}>
              <BoxG args={[0.85, 1.1, 0.45]} />
              <Flat color={kids[(i + 2) % kids.length]} />
            </mesh>
          ) : null}
        </group>
      ))}
      {/* low cubbies with coloured trays */}
      <mesh position={[4.6, 0.8, z - 0.45]} castShadow receiveShadow>
        <BoxG args={[7.6, 1.6, 0.8]} />
        <Flat color="#D9C9A0" />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[1.4 + (i % 5) * 1.6, 0.42 + Math.floor(i / 5) * 0.72, z - 0.86]}>
          <BoxG args={[1.3, 0.5, 0.06]} />
          <Flat color={kids[i % kids.length]} />
        </mesh>
      ))}
      {/* bunting along the top */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-9.75 + i * 1.5, 7.5, z - 0.03]} rotation={[0, Math.PI, Math.PI]}>
          <CircleG args={[0.4, 3]} />
          <Flat color={kids[i % kids.length]} />
        </mesh>
      ))}
    </group>
  );
};

export const Classroom: React.FC<{ board?: (ctx: CanvasRenderingContext2D, W: number, H: number) => void }> = ({ board }) => (
  <group>
    <mesh position={[0, -0.05, 1]} receiveShadow>
      <BoxG args={[22, 0.1, 18]} />
      <Flat color="#9A8A70" />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={i} position={[0, 0.004, -7 + i * 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 0.03]} />
        <Flat color="#857760" />
      </mesh>
    ))}
    {/* walls */}
    <mesh position={[0, 4.5, -7.1]} receiveShadow>
      <BoxG args={[22, 9, 0.2]} />
      <Flat color="#E8DCB8" />
    </mesh>
    <mesh position={[-11, 4.5, 1]} receiveShadow>
      <BoxG args={[0.2, 9, 18]} />
      <Flat color="#DCCFA8" />
    </mesh>
    <mesh position={[11, 4.5, 1]} receiveShadow>
      <BoxG args={[0.2, 9, 18]} />
      <Flat color="#DCCFA8" />
    </mesh>
    <mesh position={[0, 4.5, 10.1]} receiveShadow>
      <BoxG args={[22, 9, 0.2]} />
      <Flat color="#E8DCB8" />
    </mesh>
    <mesh position={[0, 9.1, 1.5]}>
      <BoxG args={[22.4, 0.2, 17.6]} />
      <Flat color="#F2EEE6" />
    </mesh>
    {[-4, 4].map((x) =>
      [-3, 2.5, 8].map((z) => (
        <mesh key={`${x}:${z}`} position={[x, 8.98, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 1.0]} />
          <Glow color="#FFF8E6" />
        </mesh>
      )),
    )}
    {/* back wall: pinboard of drawings, coat pegs with bags, cubbies */}
    <ClassBackWall />
    {/* right wall: the door and a poster */}
    <mesh position={[10.86, 2.6, 6.5]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[2.4, 5.2]} />
      <Flat color="#7A5A3E" />
    </mesh>
    <mesh position={[10.84, 2.6, 7.4]} rotation={[0, -Math.PI / 2, 0]}>
      <CircleG args={[0.12, 8]} />
      <Flat color="#E8C24A" />
    </mesh>
    <mesh position={[10.86, 4.8, 1.0]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[3.4, 2.4]} />
      <Flat color="#F6F2E6" />
    </mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[10.84, 5.4 - i * 0.6, 1.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.6, 0.22]} />
        <Flat color={["#C8372D", "#24748F", "#2F7A5A"][i]} />
      </mesh>
    ))}
    {/* left-wall windows (bright day) */}
    {[-4, 1, 6].map((z) => (
      <group key={z}>
        <mesh position={[-10.88, 4.6, z]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[3.4, 3.6]} />
          <Glow color="#CFE6F8" />
        </mesh>
        <mesh position={[-10.86, 4.6, z]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.1, 3.6]} />
          <Flat color="#F2EEE6" />
        </mesh>
      </group>
    ))}
    {/* blackboard with frame and chalk tray */}
    <mesh position={[BOARD.c[0], BOARD.c[1], -6.98]}>
      <BoxG args={[BOARD.w + 0.4, BOARD.h + 0.4, 0.1]} />
      <Flat color="#7A5A3E" />
    </mesh>
    <CanvasPanel position={BOARD.c} w={BOARD.w} h={BOARD.h} px={1100} draw={board ?? drawBoard([], 0)} />
    <mesh position={[BOARD.c[0], BOARD.c[1] - BOARD.h / 2 - 0.25, -6.8]}>
      <BoxG args={[BOARD.w, 0.1, 0.3]} />
      <Flat color="#7A5A3E" />
    </mesh>
    {/* alphabet strip and a clock */}
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} position={[-8.8 + i * 0.5, 7.4, -6.99]}>
        <planeGeometry args={[0.4, 0.5]} />
        <Flat color={["#C8372D", "#24748F", "#E8C24A", "#2F7A5A"][i % 4]} />
      </mesh>
    ))}
    <mesh position={[7.5, 7.2, -6.98]}>
      <CircleG args={[0.6, 16]} />
      <Flat color="#F6EBC4" />
    </mesh>
    {/* teacher's desk */}
    <mesh position={[6.5, 1.1, -4.6]} castShadow receiveShadow>
      <BoxG args={[3.6, 2.2, 1.8]} />
      <Flat color="#7A5A3E" />
    </mesh>
    <mesh position={[6.0, 2.3, -4.6]} castShadow>
      <BoxG args={[0.9, 0.2, 0.7]} />
      <Flat color="#C8372D" />
    </mesh>
    <mesh position={[7.4, 2.45, -4.7]} castShadow>
      <IcoG args={[0.26, 1]} />
      <Flat color="#C8372D" />
    </mesh>
    {/* kids' desks and chairs */}
    {DESKS.map((d, i) => (
      <group key={i} position={d}>
        <mesh position={[0, KDESK.top - 0.06, 0]} castShadow receiveShadow>
          <BoxG args={[KDESK.w, 0.12, KDESK.d]} />
          <Flat color="#C9A46A" />
        </mesh>
        {[-1, 1].map((s) =>
          [-1, 1].map((u) => (
            <mesh key={`${s}${u}`} position={[s * (KDESK.w / 2 - 0.12), (KDESK.top - 0.12) / 2, u * (KDESK.d / 2 - 0.12)]} castShadow>
              <BoxG args={[0.08, KDESK.top - 0.12, 0.08]} />
              <Flat color={P.pole} />
            </mesh>
          )),
        )}
        <Chair position={[0, 0, 1.15]} top={KCHAIR_TOP} color={["#24748F", "#C8372D", "#E8C24A", "#2F7A5A"][i % 4]} />
      </group>
    ))}
  </group>
);

/** Round glasses for a hero head (centre `head`, facing yaw). */
export const Glasses: React.FC<{ head: V3; yaw?: number; scale?: number; dark?: boolean }> = ({ head, yaw = 0, scale = 1, dark = false }) => (
  <group position={head} rotation={[0, yaw, 0]} scale={scale}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.22, 0.1, 0.69]}>
        <BoxG args={[0.32, 0.26, 0.04]} />
        {dark ? <Flat color="#15161C" /> : <meshBasicMaterial color="#CFE6F8" transparent opacity={0.25} />}
      </mesh>
    ))}
    {[-1, 1].map((s) => (
      <mesh key={`f${s}`} position={[s * 0.22, 0.24, 0.7]}>
        <BoxG args={[0.36, 0.05, 0.05]} />
        <Flat color="#15161C" />
      </mesh>
    ))}
    <mesh position={[0, 0.15, 0.71]}>
      <BoxG args={[0.14, 0.04, 0.04]} />
      <Flat color="#15161C" />
    </mesh>
  </group>
);

// ================================================================ the mansion

const WHITE = "#ECE8E0";
const WOOD = "#9A6A44";
const DARK = "#2A2F3A";

/** A modern villa, front facing +Z at z = 0, centred on x = 0. Floors are 6 tall (hero scale). */
export const Mansion: React.FC<{ glow?: number; lit?: string }> = ({ glow = 1, lit = "#F7C67A" }) => {
  const win = (x: number, y: number, w: number, h: number, z = 0.03) => (
    <group key={`${x}:${y}`}>
      <mesh position={[x, y, z]}>
        <planeGeometry args={[w + 0.3, h + 0.3]} />
        <Flat color={DARK} />
      </mesh>
      <mesh position={[x, y, z + 0.01]}>
        <planeGeometry args={[w, h]} />
        {glow > 0 ? <Glow color={new THREE.Color("#3A4A66").lerp(new THREE.Color(lit), glow).getStyle()} /> : <Flat color="#3A4A66" />}
      </mesh>
      {Array.from({ length: Math.max(1, Math.round(w / 2.4)) - 1 }, (_, i) => (
        <mesh key={i} position={[x - w / 2 + ((i + 1) * w) / Math.round(w / 2.4), y, z + 0.02]}>
          <planeGeometry args={[0.12, h]} />
          <Flat color={DARK} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group>
      {/* ground floor */}
      <mesh position={[0, 3, -7]} castShadow receiveShadow>
        <BoxG args={[34, 6, 14]} />
        <Flat color={WHITE} />
      </mesh>
      {/* upper floor, cantilevered */}
      <mesh position={[-4, 9.2, -6]} castShadow receiveShadow>
        <BoxG args={[26, 6.4, 13]} />
        <Flat color={WHITE} />
      </mesh>
      <mesh position={[-4, 12.6, -6]} castShadow>
        <BoxG args={[27, 0.5, 14]} />
        <Flat color={DARK} />
      </mesh>
      <mesh position={[0, 6.1, -6.5]} castShadow>
        <BoxG args={[35, 0.3, 15]} />
        <Flat color={DARK} />
      </mesh>
      {/* wood cladding block + tower */}
      <mesh position={[13, 6.5, -5]} castShadow receiveShadow>
        <BoxG args={[8, 13, 10]} />
        <Flat color={WOOD} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[9.4 + i * 0.9, 6.5, 0.01]}>
          <planeGeometry args={[0.05, 13]} />
          <Flat color="#7A5236" />
        </mesh>
      ))}
      {/* glass */}
      {win(-6, 3, 18, 4.6)}
      {win(-4, 9.3, 20, 4.4, 0.53)}
      {win(13, 9.5, 5, 3.6)}
      <mesh position={[9, 2.6, 0.04]}>
        <planeGeometry args={[2.8, 5.0]} />
        <Flat color={DARK} />
      </mesh>
      {/* balcony rail */}
      <mesh position={[-4, 7.4, 0.6]}>
        <BoxG args={[26, 2.2, 0.06]} />
        <meshBasicMaterial color="#BFE3FF" transparent opacity={0.25} />
      </mesh>
      {/* front terrace */}
      <mesh position={[0, 0.1, 4]} receiveShadow>
        <BoxG args={[40, 0.2, 8]} />
        <Flat color="#D8D0C0" />
      </mesh>
    </group>
  );
};

/** Pool: water plane with a stone rim, top at y = 0.2 (terrace level). x0..x1, z0..z1. */
export const POOL = { x0: -12, x1: 2, z0: 9, z1: 16 };
export const Pool: React.FC<{ t: number }> = ({ t }) => {
  const { x0, x1, z0, z1 } = POOL;
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, 0.08, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
        <Glow color="#3FB4E0" />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[x0 + 1.5 + ((i * 2.3 + t * 0.4) % (x1 - x0 - 3)), 0.09, z0 + 1 + ((i * 1.7) % (z1 - z0 - 2))]} rotation={[-Math.PI / 2, 0, i]}>
          <planeGeometry args={[1.4, 0.08]} />
          <Glow color="#BFEAFF" opacity={0.7} />
        </mesh>
      ))}
      {[
        [(x0 + x1) / 2, z0 - 0.4, x1 - x0 + 1.6, 0.8],
        [(x0 + x1) / 2, z1 + 0.4, x1 - x0 + 1.6, 0.8],
        [x0 - 0.4, (z0 + z1) / 2, 0.8, z1 - z0],
        [x1 + 0.4, (z0 + z1) / 2, 0.8, z1 - z0],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.12, z]} receiveShadow castShadow>
          <BoxG args={[w, 0.24, d]} />
          <Flat color="#E8E0CC" />
        </mesh>
      ))}
    </group>
  );
};

/** Garden around the mansion: lawn, hedges, palms, hills and a distant skyline. */
export const MansionGrounds: React.FC<{ seed?: string; palms?: React.ReactNode }> = ({ seed = "mg", palms }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <Flat color="#4F8F4A" />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, 0.005, 14]} receiveShadow>
      <planeGeometry args={[10, 30]} />
      <Flat color="#C9C2B2" />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => (
      <Bush key={i} position={[-26 + i * 3.4, 0, -1 + (i % 2) * 0.6]} size={1.6} seed={`${seed}b${i}`} />
    ))}
    {palms}
    {Array.from({ length: 10 }, (_, i) => (
      <LeafyTree key={`t${i}`} position={[-60 + i * 13 + random(`${seed}tx${i}`) * 5, 0, -40 - random(`${seed}tz${i}`) * 20]} scale={3.2} seed={`${seed}t${i}`} />
    ))}
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={`h${i}`} position={[-160 + i * 55, -6, -150 - (i % 3) * 20]} scale={[1.6, 0.5, 1]}>
        <IcoG args={[40, 1]} />
        <Flat color={i % 2 ? "#3E6B4A" : "#4A7A52"} />
      </mesh>
    ))}
  </group>
);

/** Banknotes raining down and settling flat on the ground (seeded, frame-driven). */
const tmpO = new THREE.Object3D();
export const MoneyRain: React.FC<{ t: number; center: V3; area?: [number, number]; top?: number; count?: number; rate?: number; seed?: string; floorY?: number }> = ({
  t,
  center,
  area = [26, 26],
  top = 22,
  count = 180,
  rate = 45,
  seed = "money",
  floorY = 0,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const notes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (random(`${seed}x${i}`) - 0.5) * area[0],
        z: (random(`${seed}z${i}`) - 0.5) * area[1],
        start: i / rate - 1.2 - random(`${seed}s${i}`) * 0.4,
        v: 3.2 + random(`${seed}v${i}`) * 1.6,
        ph: random(`${seed}p${i}`) * 6.28,
        yaw: random(`${seed}y${i}`) * 6.28,
      })),
    [count, seed, area, rate],
  );
  const geom = useMemo(() => chamferBox(0.66, 0.02, 0.32), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    notes.forEach((n, i) => {
      const age = t - n.start;
      if (age < 0) {
        tmpO.position.set(0, -50, 0);
        tmpO.scale.setScalar(0.001);
      } else {
        const fall = age * n.v;
        const y = top - fall;
        const sway = Math.sin(age * 3 + n.ph);
        if (y <= floorY + 0.02) {
          const ageAt = (top - floorY) / n.v;
          tmpO.position.set(center[0] + n.x + Math.sin(ageAt * 3 + n.ph) * 0.9, floorY + 0.02 + (i % 5) * 0.004, center[2] + n.z + Math.cos(ageAt * 2.2 + n.ph) * 0.6);
          tmpO.rotation.set(0, n.yaw + ageAt, 0);
        } else {
          tmpO.position.set(center[0] + n.x + sway * 0.9, y, center[2] + n.z + Math.cos(age * 2.2 + n.ph) * 0.6);
          tmpO.rotation.set(sway * 0.7, n.yaw + age, Math.cos(age * 2.6 + n.ph) * 0.6);
        }
        tmpO.scale.setScalar(1);
      }
      tmpO.updateMatrix();
      m.setMatrixAt(i, tmpO.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geom, undefined, notes.length]} key={notes.length} castShadow>
      <meshLambertMaterial color="#7DBA6A" flatShading />
    </instancedMesh>
  );
};

/** A banana peel lying on the ground (≈ 0.9 across at hero scale). */
export const BananaPeel: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.1, 0]} scale={[1, 0.55, 0.8]} castShadow>
      <IcoG args={[0.2, 1]} />
      <Flat color="#F2D04A" />
    </mesh>
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.32, 0.05, Math.sin(a) * 0.32]} rotation={[0, -a, 0.12]} castShadow>
          <BoxG args={[0.5, 0.06, 0.2]} />
          <Flat color={i % 2 ? "#E8C23A" : "#F2D04A"} />
        </mesh>
      );
    })}
    <mesh position={[0, 0.26, 0]}>
      <BoxG args={[0.06, 0.12, 0.06]} />
      <Flat color="#5A4A2A" />
    </mesh>
  </group>
);

// ================================================================ dominoes

export const DOMINO = { w: 0.62, h: 1.15, th: 0.16, gap: 0.56, rest: 1.12 };
/** Positions and headings of a winding domino line starting at `start` heading toward -Z. */
export const dominoPath = (n: number, start: V3 = [0, 0, 0]) => {
  const out: { p: V3; heading: number }[] = [];
  let x = start[0];
  let z = start[2];
  for (let i = 0; i < n; i++) {
    const heading = Math.sin(i * 0.16) * 0.9; // radians, 0 = toward -Z
    out.push({ p: [x, start[1], z], heading });
    x -= Math.sin(heading) * DOMINO.gap;
    z -= Math.cos(heading) * DOMINO.gap;
  }
  return out;
};
/** Fall angles for a chain started at `t0`, one domino every `dt` s; neighbours never pass through each other. */
export const dominoAngles = (n: number, t: number, t0: number, dt: number) => {
  const raw = Array.from({ length: n }, (_, i) => {
    const u = clamp01((t - t0 - i * dt) / 0.22);
    const final = i === n - 1 ? Math.PI / 2 : DOMINO.rest;
    return final * u * u;
  });
  const touch = Math.asin((DOMINO.gap - DOMINO.th) / DOMINO.h);
  for (let i = n - 2; i >= 0; i--) raw[i] = Math.min(raw[i], raw[i + 1] + touch);
  return raw;
};
export const Dominoes: React.FC<{ n: number; t: number; t0: number; dt?: number; start?: V3 }> = ({ n, t, t0, dt = 0.06, start }) => {
  const path = useMemo(() => dominoPath(n, start), [n, start]);
  const ang = dominoAngles(n, t, t0, dt);
  return (
    <group>
      {path.map(({ p, heading }, i) => (
        <group key={i} position={p} rotation={[0, heading, 0]}>
          {/* pivot on the front-bottom edge (toward -Z) */}
          <group position={[0, 0, -DOMINO.th / 2]} rotation={[-ang[i], 0, 0]}>
            <mesh position={[0, DOMINO.h / 2, DOMINO.th / 2]} castShadow receiveShadow>
              <BoxG args={[DOMINO.w, DOMINO.h, DOMINO.th]} />
              <Flat color={i === 0 ? P.amber : "#F2EEE6"} />
            </mesh>
            {[0.3, -0.3].map((y) => (
              <mesh key={y} position={[0, DOMINO.h / 2 + y * DOMINO.h * 0.6, DOMINO.th + 0.002]}>
                <CircleG args={[0.06, 8]} />
                <Flat color="#1A1A22" />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
};

// ================================================================ playground

export const Playground: React.FC<{ seed?: string }> = ({ seed = "pg" }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[300, 300]} />
      <Flat color="#4F7A4A" />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, -2]} receiveShadow>
      <planeGeometry args={[60, 34]} />
      <Flat color="#4E5464" />
    </mesh>
    {/* hopscotch and court lines */}
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[-9, 0.01, 6 - i * 1.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.8, 4, 1, Math.PI / 4]} />
        <Glow color={i % 2 ? "#E8C24A" : "#F2EEE6"} />
      </mesh>
    ))}
    <mesh position={[8, 0.01, -4]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[4.6, 4.75, 28]} />
      <Glow color="#F2EEE6" />
    </mesh>
    {/* climbing frame */}
    <group position={[14, 0, -10]}>
      {[
        [-2, -1.5],
        [2, -1.5],
        [-2, 1.5],
        [2, 1.5],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 3, z]} castShadow>
          <CylG args={[0.12, 0.12, 6, 6]} />
          <Flat color="#C8372D" />
        </mesh>
      ))}
      {[2, 4, 6].map((y) => (
        <group key={y}>
          {[-1.5, 1.5].map((z) => (
            <mesh key={z} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <CylG args={[0.08, 0.08, 4, 6]} />
              <Flat color="#24748F" />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 6.05, 0]} castShadow>
        <BoxG args={[4.4, 0.2, 3.4]} />
        <Flat color="#E8C24A" />
      </mesh>
    </group>
    <Railing x0={-30} x1={30} z={-19} h={2.4} />
    {Array.from({ length: 7 }, (_, i) => (
      <LeafyTree key={i} position={[-28 + i * 9.5, 0, -24 - (i % 2) * 4]} scale={2.6} seed={`${seed}${i}`} />
    ))}
  </group>
);

/** A wooden bench (seat top `BENCH_TOP`), long along x, facing +Z. */
export const BENCH_TOP = 1.0;
export const Bench: React.FC<{ position: V3; yaw?: number; w?: number }> = ({ position, yaw = 0, w = 5 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, BENCH_TOP - 0.05, -0.35 + i * 0.35]} castShadow receiveShadow>
        <BoxG args={[w, 0.1, 0.3]} />
        <Flat color="#9A6A44" />
      </mesh>
    ))}
    {[0, 1].map((i) => (
      <mesh key={`b${i}`} position={[0, BENCH_TOP + 0.45 + i * 0.4, -0.6]} castShadow>
        <BoxG args={[w, 0.25, 0.1]} />
        <Flat color="#9A6A44" />
      </mesh>
    ))}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * (w / 2 - 0.3), (BENCH_TOP - 0.1) / 2, -0.1]} castShadow>
        <BoxG args={[0.14, BENCH_TOP - 0.1, 1.1]} />
        <Flat color={P.pole} />
      </mesh>
    ))}
  </group>
);

// ================================================================ umbrellas (rainy street)

/** An open umbrella held at `hand` (pole bottom); the canopy is `lift` above the hand. */
export const Umbrella: React.FC<{ hand: V3; color?: string; lift?: number; r?: number; tilt?: number; roll?: number }> = ({ hand, color = "#2A2A30", lift = 2.1, r = 1.35, tilt = 0, roll = 0 }) => (
  <group position={hand} rotation={[tilt, 0, roll]}>
    <mesh position={[0, lift / 2, 0]} castShadow>
      <CylG args={[0.04, 0.04, lift, 5]} />
      <Flat color={P.pole} />
    </mesh>
    <mesh position={[0, lift + 0.25, 0]} castShadow>
      <ConeG args={[r, 0.6, 8]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, lift - 0.06, 0]}>
      <ConeG args={[r * 0.98, 0.02, 8, 1, true]} />
      <Flat color={color} />
    </mesh>
  </group>
);

// ================================================================ the empty mansion hall (night)

export const HALL = { w: 64, d: 56, h: 24, backZ: -26 };
export const COUCH = { c: [0, 0, 0] as V3, w: 8.4, seatTop: 1.15, d: 2.6 };
export const EmptyHall: React.FC<{ moon?: number }> = ({ moon = 1 }) => {
  const { w, h, backZ } = HALL;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[w, HALL.d]} />
        <Flat color="#2A2C3C" />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={`x${i}`} position={[-w / 2 + i * 4, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.05, HALL.d]} />
          <Flat color="#3E4256" />
        </mesh>
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={`z${i}`} position={[0, 0.005, backZ + i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, 0.05]} />
          <Flat color="#3E4256" />
        </mesh>
      ))}
      {/* walls */}
      <mesh position={[0, h / 2, backZ - 0.2]} receiveShadow>
        <BoxG args={[w, h, 0.4]} />
        <Flat color="#262A3E" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2), h / 2, 0]} receiveShadow>
          <BoxG args={[0.4, h, HALL.d]} />
          <Flat color="#22263A" />
        </mesh>
      ))}
      {/* tall moonlit windows */}
      {[-21, -10.5, 0, 10.5, 21].map((x) => (
        <group key={x}>
          <mesh position={[x, 10, backZ + 0.02]}>
            <planeGeometry args={[5.4, 15.4]} />
            <Flat color="#1A1D2C" />
          </mesh>
          <mesh position={[x, 10, backZ + 0.04]}>
            <planeGeometry args={[4.8, 14.8]} />
            <Glow color={new THREE.Color("#1C2440").lerp(new THREE.Color("#8FB3D9"), 0.55 * moon).getStyle()} />
          </mesh>
          <mesh position={[x, 17.4, backZ + 0.05]}>
            <CircleG args={[2.4, 16]} />
            <Glow color={new THREE.Color("#1C2440").lerp(new THREE.Color("#A9C6E8"), 0.6 * moon).getStyle()} />
          </mesh>
          {[0.06, 0.07].map((zz, j) =>
            j === 0 ? (
              <mesh key={j} position={[x, 10, backZ + zz]}>
                <planeGeometry args={[0.12, 14.8]} />
                <Flat color="#1A1D2C" />
              </mesh>
            ) : (
              <mesh key={j} position={[x, 9, backZ + zz]}>
                <planeGeometry args={[4.8, 0.12]} />
                <Flat color="#1A1D2C" />
              </mesh>
            ),
          )}
        </group>
      ))}
      {/* moonlight pools on the floor */}
      {[-21, -10.5, 0, 10.5, 21].map((x) => (
        <mesh key={`m${x}`} position={[x, 0.01, backZ + 10]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.4, 16]} />
          <meshBasicMaterial color="#8FB3D9" transparent opacity={0.08 * moon} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      {/* columns */}
      {[-26, 26].map((x) =>
        [-18, -6, 6].map((z) => (
          <mesh key={`${x}${z}`} position={[x, h / 2, z]} castShadow>
            <BoxG args={[1.6, h, 1.6]} />
            <Flat color="#30344A" />
          </mesh>
        )),
      )}
      {/* chandelier (dark) */}
      <group position={[0, h - 6, -6]}>
        <mesh position={[0, 3, 0]}>
          <CylG args={[0.05, 0.05, 6, 4]} />
          <Flat color="#4A4A52" />
        </mesh>
        <mesh>
          <IcoG args={[1.4, 1]} />
          <Flat color="#6A6A78" />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 2.2, -0.6, Math.sin(a) * 2.2]}>
              <IcoG args={[0.3, 0]} />
              <Flat color="#8A8A98" />
            </mesh>
          );
        })}
      </group>
      {/* grand staircase on the right */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={`s${i}`} position={[20, 0.45 + i * 0.9, -4 - i * 1.3]} castShadow receiveShadow>
          <BoxG args={[8, 0.9, 1.3]} />
          <Flat color="#30344A" />
        </mesh>
      ))}
      {/* big rug, couch, coffee table, trophies */}
      <mesh position={[0, 0.02, 1.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 9]} />
        <Flat color="#4A2E3A" />
      </mesh>
      <Couch />
      <mesh position={[0, 0.5, 4.6]} castShadow receiveShadow>
        <BoxG args={[4, 1.0, 1.8]} />
        <Flat color="#1A1C26" />
      </mesh>
      {[-12, 12].map((x) => (
        <group key={x} position={[x, 0, -10]}>
          <mesh position={[0, 1.2, 0]} castShadow>
            <BoxG args={[1.6, 2.4, 1.6]} />
            <Flat color="#30344A" />
          </mesh>
          <mesh position={[0, 3.2, 0]} castShadow>
            <CylG args={[0.7, 0.25, 1.6, 8]} />
            <Flat color="#C9A04A" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Long white couch facing +Z at COUCH.c (seat top COUCH.seatTop). */
export const Couch: React.FC = () => {
  const { c, w, seatTop, d } = COUCH;
  return (
    <group position={c}>
      <mesh position={[0, (seatTop - 0.2) / 2 + 0.1, 0]} castShadow receiveShadow>
        <BoxG args={[w, seatTop - 0.2, d]} />
        <Flat color="#D9D4CA" />
      </mesh>
      <mesh position={[0, seatTop - 0.1, 0.1]} castShadow receiveShadow>
        <BoxG args={[w - 0.6, 0.2, d - 0.3]} />
        <Flat color="#E8E4DA" />
      </mesh>
      <mesh position={[0, seatTop + 0.8, -d / 2 + 0.3]} castShadow>
        <BoxG args={[w, 1.8, 0.6]} />
        <Flat color="#D9D4CA" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.3), seatTop + 0.2, 0]} castShadow>
          <BoxG args={[0.6, 0.9, d]} />
          <Flat color="#D9D4CA" />
        </mesh>
      ))}
    </group>
  );
};

// ================================================================ the two doors

/** A freestanding wall with a door, facing +Z; behind it a lit room only seen through the doorway. */
export const DOORWAY = { wallW: 4.6, wallH: 8, doorW: 2.2, doorH: 5.4, depth: 0.5, room: 9 };
export const drawDoorSign = (text: string, color: string) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = "#14161F";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = color;
  ctx.lineWidth = H * 0.07;
  ctx.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84);
  fitText(ctx, text, W / 2, H * 0.54, W * 0.82, H * 0.56, color);
};
export const Doorway: React.FC<{ position: V3; yaw?: number; label: string; color: string; open: number; inside?: React.ReactNode; roomColor: string }> = ({
  position,
  yaw = 0,
  label,
  color,
  open,
  inside,
  roomColor,
}) => {
  const { wallW, wallH, doorW, doorH, depth, room } = DOORWAY;
  const side = (wallW - doorW) / 2;
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* wall around the door */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (doorW / 2 + side / 2), wallH / 2, 0]} castShadow receiveShadow>
          <BoxG args={[side, wallH, depth]} />
          <Flat color="#C9C4D6" />
        </mesh>
      ))}
      <mesh position={[0, (wallH + doorH) / 2, 0]} castShadow receiveShadow>
        <BoxG args={[doorW, wallH - doorH, depth]} />
        <Flat color="#C9C4D6" />
      </mesh>
      {/* frame */}
      {[
        [-(doorW / 2 + 0.1), doorH / 2, 0.2, doorH + 0.2],
        [doorW / 2 + 0.1, doorH / 2, 0.2, doorH + 0.2],
        [0, doorH + 0.1, doorW + 0.4, 0.2],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, depth / 2 + 0.05]} castShadow>
          <BoxG args={[w, h, 0.12]} />
          <Flat color="#F2EEE6" />
        </mesh>
      ))}
      <CanvasPanel position={[0, doorH + 1.15, depth / 2 + 0.02]} w={doorW + 1.4} h={1.0} px={600} draw={drawDoorSign(label, color)} />
      {/* door leaf, hinged on the left edge, swings inward (−Z) */}
      <group position={[-doorW / 2, 0, -depth / 2 + 0.06]} rotation={[0, open * 1.35, 0]}>
        <mesh position={[doorW / 2, doorH / 2, 0]} castShadow>
          <BoxG args={[doorW - 0.04, doorH - 0.04, 0.12]} />
          <Flat color={new THREE.Color(color).lerp(new THREE.Color("#2A2E40"), 0.55).getStyle()} />
        </mesh>
        <mesh position={[doorW - 0.35, doorH * 0.48, 0.09]}>
          <IcoG args={[0.1, 1]} />
          <Flat color="#E8C24A" />
        </mesh>
      </group>
      {/* the room behind (only visible through the doorway) */}
      <group position={[0, 0, -depth / 2 - room / 2]}>
        <mesh position={[0, wallH / 2, -room / 2]}>
          <BoxG args={[wallW, wallH, 0.2]} />
          <Glow color={roomColor} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (wallW / 2), wallH / 2, 0]}>
            <BoxG args={[0.2, wallH, room]} />
            <Flat color={roomColor} />
          </mesh>
        ))}
        <mesh position={[0, wallH, 0]}>
          <BoxG args={[wallW, 0.2, room]} />
          <Flat color={roomColor} />
        </mesh>
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[wallW, room]} />
          <Flat color={new THREE.Color(roomColor).lerp(new THREE.Color("#FFFFFF"), 0.2).getStyle()} />
        </mesh>
        <pointLight position={[0, wallH * 0.7, 0]} color={roomColor} intensity={40} distance={16} decay={2} />
        {inside}
      </group>
      {/* light spilling out of the doorway */}
      <mesh position={[0, 0.02, depth / 2 + 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[doorW * (0.4 + 0.8 * open), 4.4]} />
        <meshBasicMaterial color={color} transparent opacity={0.22 * open} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <Halo position={[0, doorH * 0.55, depth / 2 + 0.3]} size={6 + 3 * open} color={color} opacity={0.18 + 0.3 * open} />
    </group>
  );
};

/** Mist puffs low over the ground for the dreamlike twilight plain. */
export const Mist: React.FC<{ t: number; seed?: string; count?: number; radius?: number; color?: string }> = ({ t, seed = "mist", count = 24, radius = 30, color = "#9AA6C8" }) => (
  <group>
    {Array.from({ length: count }, (_, i) => {
      const a = random(`${seed}a${i}`) * Math.PI * 2;
      const r = 6 + random(`${seed}r${i}`) * radius;
      return (
        <Halo key={i} position={[Math.cos(a) * r + Math.sin(t * 0.2 + i) * 0.8, 0.6 + random(`${seed}y${i}`) * 1.2, -Math.abs(Math.sin(a)) * r - 4]} size={10 + random(`${seed}s${i}`) * 8} color={color} opacity={0.12} />
      );
    })}
  </group>
);

export { k01 };
