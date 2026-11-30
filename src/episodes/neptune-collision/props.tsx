/**
 * Props for "What If Neptune Hit Earth?" (ep. 8): a faceted Neptune (bands, the dark storm spot, faint
 * dusty rings, a glowing wound), a cutaway Neptune, a molten Earth that cracks open, the entry plasma
 * (bow shock + tail), the beach café of the hook (a glass whose water tilts toward the sky), boats on a
 * drained seabed, a tidal wave, crumbling buildings, monuments, and an alien world with our own aliens.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { BoxG, CylG, IcoG } from "../../slavoski/detail";
import { ToonEyes } from "../../slavoski/critters";
import { Flat, Glow, Halo } from "../../slavoski/materials";
import { clamp01, ease, fbm3, type V3 } from "../../slavoski/noise";
import { P } from "../../slavoski/palette";
import { RimMaterial } from "../../slavoski/space";

const C = (h: string) => new THREE.Color(h);
const angDiff = (a: number, b: number) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const q24 = (x: number) => Math.round(clamp01(x) * 24) / 24;

/** Paint every triangle of a non-indexed geometry one colour (flat facets). */
const paintFaces = (geom: THREE.BufferGeometry, colorOf: (n: THREE.Vector3, f: number) => THREE.Color) => {
  const pos = geom.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let f = 0; f < pos.count / 3; f++) {
    a.fromBufferAttribute(pos, f * 3);
    b.fromBufferAttribute(pos, f * 3 + 1);
    c.fromBufferAttribute(pos, f * 3 + 2);
    const col = colorOf(a.clone().add(b).add(c).normalize(), f);
    for (let k = 0; k < 3; k++) colors.set([col.r, col.g, col.b], (f * 3 + k) * 3);
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geom;
};

// ================================================================ Neptune

/** Neptune's facet colour for a surface direction: latitude bands, the dark spot, white streaks. */
export const neptuneColor = (n: THREE.Vector3, f: number, seed: string): THREE.Color => {
  const warp = fbm3(seed, n.x * 2.2, n.y * 2.2, n.z * 2.2, 3) - 0.5;
  const lat = n.y + warp * 0.2;
  const band = Math.sin(lat * 10.5 + 0.6);
  let c = band > 0.6 ? C(P.neptuneLight) : band > -0.2 ? C(P.neptune) : C(P.neptuneDeep);
  if (Math.abs(n.y) > 0.86) c = C(P.neptuneDeep).lerp(C(P.neptune), 0.35);
  const lon = Math.atan2(n.z, n.x);
  const ds = ((n.y + 0.33) / 0.12) ** 2 + (angDiff(lon, 1.25) / 0.32) ** 2;
  if (ds < 1) c = C(P.neptuneSpot);
  else if (ds < 1.7) c = C(P.neptuneDeep);
  const comp = ((n.y + 0.49) / 0.04) ** 2 + (angDiff(lon, 1.18) / 0.24) ** 2;
  if (comp < 1) c = C(P.neptuneHaze);
  const streak = fbm3(`${seed}w`, n.x * 4, n.y * 16, n.z * 4, 2);
  if (streak > 0.66 && Math.abs(n.y) < 0.75 && ds > 2.2) c = C(P.neptuneHaze);
  return c.multiplyScalar(1 + (random(`${seed}j${f}`) - 0.5) * 0.1);
};

const NeptuneRings: React.FC<{ radius: number; opacity?: number }> = ({ radius, opacity = 1 }) => (
  <group>
    {[
      [1.66, 1.71, 0.22],
      [2.1, 2.15, 0.32],
      [2.48, 2.54, 0.38],
    ].map(([a, b, o], i) => (
      <mesh key={i}>
        <ringGeometry args={[radius * a, radius * b, 96, 1]} />
        <meshBasicMaterial color={P.neptuneRing} transparent opacity={o * opacity} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    ))}
    {/* the brighter arcs of the outer ring */}
    {[
      [0.4, 0.25],
      [0.75, 0.18],
      [1.0, 0.12],
    ].map(([s, l], i) => (
      <mesh key={`arc${i}`}>
        <ringGeometry args={[radius * 2.47, radius * 2.56, 24, 1, s, l]} />
        <meshBasicMaterial color={P.neptuneHaze} transparent opacity={0.7 * opacity} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    ))}
  </group>
);

export type NeptuneProps = {
  radius?: number;
  position?: V3;
  /** Spin of the globe (y) and tilt (x, z). */
  rotation?: V3;
  detail?: number;
  seed?: string;
  rings?: boolean;
  /** Ring plane tilt from edge-on (radians); 0.45 ≈ seen from slightly above. */
  ringTilt?: number;
  /** 0..1 the glowing wound where Earth went in (faces around `woundDir` turn molten). */
  heat?: number;
  woundDir?: V3;
  /** <1: pale and see-through, like a daytime Moon. */
  opacity?: number;
  /** Atmosphere rim glow strength. */
  rim?: number;
  /** Night-side fill so the dark side still reads blue. */
  emissive?: string;
};

export const FacetedNeptune: React.FC<NeptuneProps> = ({
  radius = 10,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  detail = 4,
  seed = "neptune",
  rings = true,
  ringTilt = 0.42,
  heat = 0,
  woundDir = [0, 0, 1],
  opacity = 1,
  rim = 0.9,
  emissive = "#0C1A44",
}) => {
  const geom = useMemo(() => paintFaces(new THREE.IcosahedronGeometry(radius, detail), (n, f) => neptuneColor(n, f, seed)), [radius, detail, seed]);
  const hq = q24(heat);
  const hot = useMemo(() => {
    if (hq <= 0) return null;
    const src = new THREE.IcosahedronGeometry(radius * 1.004, detail);
    const pos = src.getAttribute("position");
    const w = new THREE.Vector3(...woundDir).normalize();
    const keep: number[] = [];
    const cols: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let f = 0; f < pos.count / 3; f++) {
      a.fromBufferAttribute(pos, f * 3);
      b.fromBufferAttribute(pos, f * 3 + 1);
      c.fromBufferAttribute(pos, f * 3 + 2);
      const n = a.clone().add(b).add(c).normalize();
      const d = n.dot(w);
      const jag = fbm3(`${seed}hot`, n.x * 5, n.y * 5, n.z * 5, 2) * 0.22;
      const edge = 1 - 0.5 * hq;
      if (d + jag - 0.11 < edge) continue;
      const k = clamp01((d + jag - 0.11 - edge) / (0.5 * hq + 0.001));
      const col = C(P.lava).lerp(C(P.fireCore), k);
      for (const v of [a, b, c]) {
        keep.push(v.x, v.y, v.z);
        cols.push(col.r, col.g, col.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(keep, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    return g;
  }, [radius, detail, seed, hq, woundDir]);
  const w = new THREE.Vector3(...woundDir).normalize().multiplyScalar(radius * 1.05);
  return (
    <group position={position}>
      <group rotation={[rotation[0], 0, rotation[2]]}>
        <group rotation={[0, rotation[1], 0]}>
          <mesh geometry={geom}>
            <meshLambertMaterial color="#ffffff" vertexColors flatShading fog={false} emissive={emissive} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
          </mesh>
          {hot ? (
            <mesh geometry={hot}>
              <meshBasicMaterial vertexColors toneMapped={false} fog={false} transparent={opacity < 1} opacity={opacity} />
            </mesh>
          ) : null}
          {hq > 0 ? <Halo position={w.toArray() as V3} size={radius * (0.6 + hq * 1.6)} color={P.fire} opacity={0.55 * hq * opacity} /> : null}
        </group>
        {rings ? (
          <group rotation={[-Math.PI / 2 + ringTilt, 0, 0]}>
            <NeptuneRings radius={radius} opacity={opacity} />
          </group>
        ) : null}
      </group>
      {rim > 0 ? (
        <mesh scale={1.045}>
          <IcoG args={[radius, 4]} />
          <RimMaterial color={heat > 0.5 ? "#9FD0FF" : "#6FC4FF"} power={3.0} intensity={rim * opacity} />
        </mesh>
      ) : null}
    </group>
  );
};

/**
 * Neptune with a quarter cut away, the opening facing +Z: a thick blue atmosphere (hydrogen, helium,
 * methane) over an icy mantle and a rocky core. `heat` turns the inside orange-hot; `remains` (0..1) sinks
 * Earth's leftover core toward the centre. Exported layer radii (fractions) pin the labels.
 */
export const CUT = { atmo: 0.8, mantle: 0.34 };
export const NeptuneCutaway: React.FC<{ radius?: number; position?: V3; rotation?: V3; heat?: number; remains?: number; seed?: string; t?: number }> = ({
  radius = 10,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  heat = 0,
  remains = -1,
  seed = "neptune",
  t = 0,
}) => {
  const shell = useMemo(() => paintFaces(new THREE.SphereGeometry(radius, 44, 26, 0, Math.PI * 1.5).toNonIndexed(), (n, f) => neptuneColor(n, f, seed)), [radius, seed]);
  const h = clamp01(heat);
  const layers: { r0: number; r1: number; color: string }[] = [
    { r0: radius * 0.93, r1: radius, color: new THREE.Color(P.neptuneHaze).getStyle() },
    { r0: radius * CUT.atmo, r1: radius * 0.93, color: new THREE.Color(P.neptuneLight).lerp(C(P.fire), h * 0.25).getStyle() },
    { r0: radius * CUT.mantle, r1: radius * CUT.atmo, color: new THREE.Color(P.neptuneMantle).lerp(C(P.fire), h * 0.85).getStyle() },
    { r0: 0.001, r1: radius * CUT.mantle, color: new THREE.Color(P.rockCore).lerp(C(P.fireCore), h).getStyle() },
  ];
  const sink = clamp01(remains);
  const rd = radius * (0.95 - 0.95 * ease(sink));
  return (
    <group position={position} rotation={rotation}>
      <group rotation={[0, (Math.PI * 3) / 4, 0]}>
        <mesh geometry={shell}>
          <meshLambertMaterial color="#ffffff" vertexColors flatShading fog={false} emissive="#0C1A44" side={THREE.DoubleSide} />
        </mesh>
        {/* the two cut faces: z = 0 (x < 0) and x = 0 (z < 0) */}
        {layers.map((l, i) => (
          <React.Fragment key={i}>
            <mesh>
              <ringGeometry args={[l.r0, l.r1, 48, 1, Math.PI / 2, Math.PI]} />
              <meshBasicMaterial color={l.color} side={THREE.DoubleSide} toneMapped={false} fog={false} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <ringGeometry args={[l.r0, l.r1, 48, 1, -Math.PI / 2, Math.PI]} />
              <meshBasicMaterial color={l.color} side={THREE.DoubleSide} toneMapped={false} fog={false} />
            </mesh>
          </React.Fragment>
        ))}
        {remains >= 0 && sink < 1 ? (
          <mesh position={[-rd * 0.62, rd * 0.35 + Math.sin(t * 2) * 0.05, -rd * 0.62]} rotation={[t * 0.4, t * 0.3, 0]}>
            <IcoG args={[radius * 0.13, 1]} />
            <Flat color="#5A4038" />
          </mesh>
        ) : null}
      </group>
      {h > 0 ? <Halo position={[0, 0, radius * 0.2]} size={radius * (1 + h * 1.6)} color={P.fire} opacity={0.45 * h} /> : null}
    </group>
  );
};

// ================================================================ Earth, molten

/**
 * Earth that heats up: `oceans` < 1 boils the seas away (grey-brown seabed), `heat` cracks the crust
 * along glowing lava rivers and chars it, a glowing core shows through the cracks. `atmo` is the blue
 * rim (stripped → 0). `squash` (pressure) flattens it along `squashDir`.
 */
export const MoltenEarth: React.FC<{
  radius?: number;
  position?: V3;
  rotation?: V3;
  heat?: number;
  oceans?: number;
  atmo?: number;
  squash?: number;
  squashDir?: V3;
  seed?: string;
  detail?: number;
}> = ({ radius = 3, position = [0, 0, 0], rotation = [0, 0, 0], heat = 0, oceans = 1, atmo = 1, squash = 0, squashDir = [0, 1, 0], seed = "earth", detail = 4 }) => {
  const hq = q24(heat);
  const oq = q24(oceans);
  const geom = useMemo(() => {
    const src = new THREE.IcosahedronGeometry(radius, detail);
    const pos = src.getAttribute("position");
    const keep: number[] = [];
    const cols: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ocean = C(P.ocean), green = C(P.landGreen), tan = C(P.landTan), ice = C(P.ice), bed = C(P.sediment), char = C("#2E2422");
    for (let f = 0; f < pos.count / 3; f++) {
      a.fromBufferAttribute(pos, f * 3);
      b.fromBufferAttribute(pos, f * 3 + 1);
      c.fromBufferAttribute(pos, f * 3 + 2);
      const n = a.clone().add(b).add(c).normalize();
      const crack = fbm3(`${seed}crack`, n.x * 2.6, n.y * 2.6, n.z * 2.6, 3);
      if (Math.abs(crack - 0.5) < 0.05 * hq + (hq > 0.8 ? (hq - 0.8) * 0.4 : 0)) continue;
      const land = fbm3(seed, n.x * 1.5 + 10, n.y * 1.5, n.z * 1.5, 4);
      const dry = fbm3(`${seed}dry`, n.x * 2.4, n.y * 2.4 + 5, n.z * 2.4, 3);
      const j = 1 + (random(`${seed}j${f}`) - 0.5) * 0.12;
      let col: THREE.Color;
      if (Math.abs(n.y) > 0.93) col = ice.clone().lerp(bed, 1 - oq);
      else if (land > 0.53) col = (dry > 0.5 && Math.abs(n.y) < 0.55 ? tan : green).clone();
      else col = ocean.clone().lerp(bed, 1 - oq);
      col.lerp(char, hq * 0.85).multiplyScalar(j);
      for (const v of [a, b, c]) {
        keep.push(v.x, v.y, v.z);
        cols.push(col.r, col.g, col.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(keep, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [radius, detail, seed, hq, oq]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...squashDir).normalize()), [squashDir]);
  const sy = 1 - squash * 0.32;
  const sxz = 1 + squash * 0.22;
  return (
    <group position={position}>
      <group quaternion={quat}>
        <group scale={[sxz, sy, sxz]}>
          <group quaternion={quat.clone().invert()}>
            <group rotation={rotation}>
              <mesh geometry={geom}>
                <meshLambertMaterial color="#ffffff" vertexColors flatShading fog={false} />
              </mesh>
              {hq > 0 ? (
                <mesh scale={0.975}>
                  <IcoG args={[radius, 2]} />
                  <Glow color={hq > 0.6 ? P.fire : P.lava} fog={false} />
                </mesh>
              ) : null}
            </group>
            {atmo > 0.01 ? (
              <mesh scale={1.045}>
                <IcoG args={[radius, 4]} />
                <RimMaterial color={heat > 0.35 ? "#FF7A2A" : P.atmosphere} power={3.0} intensity={0.85 * atmo} />
              </mesh>
            ) : null}
          </group>
        </group>
      </group>
      {hq > 0.25 ? <Halo size={radius * 4} color={P.fire} opacity={0.35 * hq} /> : null}
    </group>
  );
};

/** Earth's crust torn into faceted chunks drifting apart (toward `pull`), a glowing core shrinking inside. */
export const TornEarth: React.FC<{ radius?: number; position?: V3; k: number; t: number; pull?: V3; seed?: string }> = ({ radius = 3, position = [0, 0, 0], k, t, pull = [0, 1, 0], seed = "earth" }) => {
  const chunks = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(radius, 2);
    const pos = g.getAttribute("position");
    const out: { geom: THREE.BufferGeometry; c: THREE.Vector3; color: string; i: number }[] = [];
    for (let f = 0; f < pos.count / 3; f++) {
      const a = new THREE.Vector3().fromBufferAttribute(pos, f * 3);
      const b = new THREE.Vector3().fromBufferAttribute(pos, f * 3 + 1);
      const c = new THREE.Vector3().fromBufferAttribute(pos, f * 3 + 2);
      const cen = a.clone().add(b).add(c).divideScalar(3);
      const apex = cen.clone().multiplyScalar(0.6);
      const verts = [a, c, b, a, b, apex, b, c, apex, c, a, apex].map((v) => v.clone().sub(cen));
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.Float32BufferAttribute(verts.flatMap((v) => [v.x, v.y, v.z]), 3));
      geom.computeVertexNormals();
      out.push({ geom, c: cen, color: random(`${seed}c${f}`) > 0.6 ? "#3A2C28" : "#2A2020", i: f });
    }
    return out;
  }, [radius, seed]);
  const pv = new THREE.Vector3(...pull).normalize();
  return (
    <group position={position}>
      <mesh scale={Math.max(0.01, 1 - ease((k - 0.35) / 0.65) * 0.8) * radius * 0.86}>
        <icosahedronGeometry args={[1, 2]} />
        <Glow color={P.fire} fog={false} />
      </mesh>
      <Halo size={radius * 4.5} color={P.fire} opacity={0.45 * (1 - k * 0.5)} />
      {chunks.map((ch) => {
        const n = ch.c.clone().normalize();
        const delay = random(`${seed}d${ch.i}`) * 0.35 + (1 - (n.dot(pv) + 1) / 2) * 0.25;
        const p = clamp01((k - delay) / (1 - delay));
        const out = n.clone().multiplyScalar(radius * (p * 2.4 + p * p * 2)).addScaledVector(pv, radius * p * p * 3);
        const pos = ch.c.clone().add(out);
        return (
          <mesh key={ch.i} geometry={ch.geom} position={pos.toArray() as V3} rotation={[p * 3 + ch.i * 0.1, p * 2.2, t * 0.3 * p]} scale={1 - p * 0.35}>
            <Flat color={ch.color} />
          </mesh>
        );
      })}
      {/* glowing undersides: small lava chips flung out with the plates */}
      {chunks
        .filter((ch) => ch.i % 4 === 0)
        .map((ch) => {
          const n = ch.c.clone().normalize();
          const p = clamp01((k - 0.15 - random(`${seed}e${ch.i}`) * 0.3) / 0.7);
          if (p <= 0 || p >= 1) return null;
          const pos = n.clone().multiplyScalar(radius * (0.9 + p * 3.2)).addScaledVector(pv, radius * p * 2);
          return (
            <mesh key={`e${ch.i}`} position={pos.toArray() as V3}>
              <IcoG args={[radius * 0.06 * (1 - p * 0.6), 0]} />
              <Glow color={P.lava} fog={false} />
            </mesh>
          );
        })}
    </group>
  );
};

// ================================================================ entry plasma

/** A tapered open cone with an alpha gradient (opaque at the base, clear at the tip). */
const taper = (r: number, len: number, color: string, alpha: number) => {
  const g = new THREE.ConeGeometry(r, len, 16, 8, true);
  const pos = g.getAttribute("position");
  const cols = new Float32Array(pos.count * 4);
  const c = C(color);
  for (let i = 0; i < pos.count; i++) {
    const k = (pos.getY(i) + len / 2) / len;
    cols.set([c.r, c.g, c.b, Math.pow(1 - k, 1.5) * alpha], i * 4);
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 4));
  return g;
};

/** A paraboloid shock shell around the nose (+Y), bright at the tip. */
const shockShell = (R: number, color: string, alpha: number) => {
  const pts: THREE.Vector2[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const r = R * 2.1 * (i / N);
    pts.push(new THREE.Vector2(Math.max(0.001, r), R * 1.32 - (r * r) / (R * 1.5)));
  }
  const g = new THREE.LatheGeometry(pts, 20);
  const pos = g.getAttribute("position");
  const cols = new Float32Array(pos.count * 4);
  const c = C(color);
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i)) / (R * 2.1);
    cols.set([c.r, c.g, c.b, Math.pow(1 - r, 1.3) * alpha], i * 4);
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 4));
  return g;
};

const AddMat: React.FC = () => <meshBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} fog={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />;

/**
 * Earth ploughing into Neptune's air: a glowing bow shock ahead (toward `dir`) and a plasma tail behind.
 * `k` 0..1 builds it up; `color` "fire" (heat) or "atmo" (the blue air being stripped off).
 */
export const EntryPlasma: React.FC<{ position: V3; radius: number; dir: V3; k: number; t: number; kind?: "fire" | "atmo" }> = ({ position, radius: R, dir, k, t, kind = "fire" }) => {
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()), [dir]);
  const shell = useMemo(() => shockShell(R, kind === "fire" ? P.fire : "#8FD0FF", 0.42), [R, kind]);
  const inner = useMemo(() => shockShell(R * 0.9, kind === "fire" ? P.fireCore : "#DDF2FF", 0.22), [R, kind]);
  const len = R * (2 + 9 * k);
  const tail = useMemo(() => taper(R * 1.3, 1, kind === "fire" ? P.meteor : "#5FA8F0", 0.38), [R, kind]);
  const tail2 = useMemo(() => taper(R * 0.75, 1, kind === "fire" ? P.fireCore : "#BFE3FF", 0.22), [R, kind]);
  if (k <= 0) return null;
  const flick = 1 + Math.sin(t * 31) * 0.03 + Math.sin(t * 17) * 0.02;
  return (
    <group position={position} quaternion={quat}>
      {kind === "fire" ? (
        <group scale={[flick * (0.6 + 0.4 * k), 0.6 + 0.4 * k, flick * (0.6 + 0.4 * k)]}>
          <mesh geometry={shell}>
            <AddMat />
          </mesh>
          <mesh geometry={inner}>
            <AddMat />
          </mesh>
        </group>
      ) : null}
      {/* tails point back (−Y): the cone's apex is +Y, so flip it */}
      <mesh geometry={tail} position={[0, -R * 0.2 - len / 2, 0]} rotation={[Math.PI, 0, 0]} scale={[flick, len, flick]}>
        <AddMat />
      </mesh>
      <mesh geometry={tail2} position={[0, -R * 0.2 - len * 0.35, 0]} rotation={[Math.PI, 0, 0]} scale={[1, len * 0.7, 1]}>
        <AddMat />
      </mesh>
    </group>
  );
};

/** A flat expanding shock ring around a point, facing `normal`. */
export const ShockRing: React.FC<{ position: V3; normal: V3; progress: number; radius: number; color?: string }> = ({ position, normal, progress, radius, color = P.cream }) => {
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...normal).normalize()), [normal]);
  if (progress <= 0 || progress >= 1) return null;
  const r = radius * ease(progress);
  return (
    <mesh position={position} quaternion={quat}>
      <ringGeometry args={[Math.max(0.01, r * 0.86), r, 64]} />
      <meshBasicMaterial color={color} transparent opacity={(1 - progress) * 0.8} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} fog={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
};

// ================================================================ beach café (the hook)

export const BAR = { top: 2.55, w: 3.6, d: 1.5 };
/** A beach-bar counter (top at y = BAR.top), front toward +Z. */
export const BarCounter: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, BAR.top - 0.08, 0]} castShadow receiveShadow>
      <BoxG args={[BAR.w, 0.16, BAR.d]} />
      <Flat color="#E8DCC4" />
    </mesh>
    <mesh position={[0, (BAR.top - 0.16) / 2, 0]} castShadow receiveShadow>
      <BoxG args={[BAR.w - 0.3, BAR.top - 0.16, BAR.d - 0.3]} />
      <Flat color="#2E7FA0" />
    </mesh>
    {[-1.2, -0.4, 0.4, 1.2].map((x) => (
      <mesh key={x} position={[x, (BAR.top - 0.16) / 2, BAR.d / 2 - 0.14]}>
        <BoxG args={[0.6, BAR.top - 0.5, 0.04]} />
        <Flat color="#F2EEE6" />
      </mesh>
    ))}
  </group>
);

/** A drinking glass (base at `position`) whose water surface tilts by `tilt` radians toward +X. */
export const GLASS = { r: 0.2, h: 0.6 };
export const WaterGlass: React.FC<{ position: V3; tilt?: number; level?: number; t?: number }> = ({ position, tilt = 0, level = 0.4, t = 0 }) => {
  const slope = Math.tan(Math.max(-1.1, Math.min(1.1, tilt)));
  const sq = Math.round(slope * 60) / 60;
  const water = useMemo(() => {
    const r = GLASS.r * 0.9;
    const n = 18;
    const top = (x: number) => Math.min(GLASS.h - 0.02, Math.max(0.02, level + sq * x));
    const v: number[] = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const x0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r, x1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
      v.push(x0, 0.02, z0, x1, top(x1), z1, x1, 0.02, z1);
      v.push(x0, 0.02, z0, x0, top(x0), z0, x1, top(x1), z1);
      v.push(0, top(0), 0, x1, top(x1), z1, x0, top(x0), z0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  }, [sq, level]);
  const iceX = [0.07, -0.05, 0.02];
  return (
    <group position={position}>
      <mesh geometry={water}>
        <meshLambertMaterial color="#62AEE6" flatShading transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
      {iceX.map((x0, i) => {
        const x = x0 + slope * 0.06;
        const y = Math.min(GLASS.h - 0.06, Math.max(0.06, level + sq * x)) - 0.02;
        return (
          <mesh key={i} position={[x, y, (i - 1) * 0.07]} rotation={[0.3 + i + t * 0.2, i * 0.7, Math.atan(slope) * 0.8]}>
            <boxGeometry args={[0.09, 0.08, 0.09]} />
            <meshLambertMaterial color="#E8F6FF" flatShading transparent opacity={0.9} />
          </mesh>
        );
      })}
      <mesh position={[0, GLASS.h / 2, 0]}>
        <cylinderGeometry args={[GLASS.r, GLASS.r * 0.88, GLASS.h, 18, 1, true]} />
        <meshLambertMaterial color="#DDF0FF" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.015, 0]}>
        <cylinderGeometry args={[GLASS.r * 0.88, GLASS.r * 0.88, 0.03, 18]} />
        <meshLambertMaterial color="#DDF0FF" transparent opacity={0.5} />
      </mesh>
      {/* a straw, leaning to the high side */}
      <mesh position={[-0.05 + slope * 0.02, GLASS.h * 0.7, 0.04]} rotation={[0.12, 0, -0.22 - slope * 0.1]}>
        <cylinderGeometry args={[0.018, 0.018, GLASS.h * 1.1, 6]} />
        <Flat color={P.carRed} />
      </mesh>
    </group>
  );
};

/** A spoon lying flat (centre at `position`), handle toward −X. */
export const Spoon: React.FC<{ position: V3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0.12, 0.012, 0]} scale={[1.4, 0.3, 1]}>
      <IcoG args={[0.06, 1]} />
      <Flat color="#C9D2DE" />
    </mesh>
    <mesh position={[-0.08, 0.012, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.012, 0.012, 0.3, 6]} />
      <Flat color="#C9D2DE" />
    </mesh>
  </group>
);

/** A striped beach parasol (base at `position`). */
export const Parasol: React.FC<{ position: V3; colors?: [string, string]; h?: number; r?: number; tilt?: number }> = ({ position, colors = [P.amber, "#F2EEE6"], h = 5, r = 2.6, tilt = 0 }) => (
  <group position={position} rotation={[0, 0, tilt]}>
    <mesh position={[0, h / 2, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, h, 6]} />
      <Flat color="#8A6A4A" />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => (
      <mesh key={i} position={[0, h - 0.2, 0]} castShadow>
        <coneGeometry args={[r, 0.9, 2, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4]} />
        <meshLambertMaterial color={colors[i % 2]} flatShading side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

/** A wooden beach hut (base at `position`), door toward +Z. */
export const BeachHut: React.FC<{ position: V3; yaw?: number; color?: string }> = ({ position, yaw = 0, color = "#5FB0C8" }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
      <BoxG args={[3, 3.6, 3]} />
      <Flat color={color} />
    </mesh>
    <mesh position={[0, 4.0, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[2.4, 1.2, 4]} />
      <Flat color="#F2EEE6" />
    </mesh>
    <mesh position={[0, 1.3, 1.52]}>
      <BoxG args={[1.1, 2.4, 0.06]} />
      <Flat color="#F2EEE6" />
    </mesh>
  </group>
);

/** A small boat (keel at y = 0), bow toward +Z. */
export const Boat: React.FC<{ position: V3; yaw?: number; tilt?: [number, number]; color?: string; scale?: number }> = ({ position, yaw = 0, tilt = [0, 0], color = P.carRed, scale = 1 }) => (
  <group position={position} rotation={[0, yaw, 0]} scale={scale}>
    <group rotation={[tilt[0], 0, tilt[1]]}>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
        <BoxG args={[2.4, 1.2, 5]} />
        <Flat color="#F2EEE6" />
      </mesh>
      <mesh position={[0, 0.6, 2.5 + 0.69]} castShadow>
        <cylinderGeometry args={[1.38, 1.1, 1.2, 3]} />
        <Flat color="#F2EEE6" />
      </mesh>
      <mesh position={[0, 0.25, 0.2]}>
        <BoxG args={[2.45, 0.3, 5.3]} />
        <Flat color={color} />
      </mesh>
      <mesh position={[0, 1.65, -0.6]} castShadow>
        <BoxG args={[1.6, 0.9, 1.8]} />
        <Flat color={P.carTeal} />
      </mesh>
      <mesh position={[0, 3.2, 0.6]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 4, 6]} />
        <Flat color="#5A4A3E" />
      </mesh>
    </group>
  </group>
);

/**
 * The beach of the hook: sand at y = 0 for z > −20, a seabed sloping to y = −3 at z = −120, and the
 * sea at `seaY` (0 = normal; lower values pull the shoreline out). Palms, huts and a headland behind.
 */
export const shoreZ = (seaY: number) => (seaY >= 0 ? -20 : -20 - (-seaY / 3) * 100);
export const SunnyBeach: React.FC<{ t: number; seaY?: number; huts?: boolean; seaColor?: string }> = ({ t, seaY = 0, huts = true, seaColor = "#1E6FA8" }) => {
  const shore = shoreZ(seaY);
  return (
    <group>
      <mesh position={[0, -0.25, 40]} receiveShadow>
        <BoxG args={[500, 0.5, 120]} />
        <Flat color="#E6CF98" />
      </mesh>
      {/* seabed: a long gentle slope out to sea */}
      <mesh position={[0, -1.5, -70]} rotation={[-Math.atan2(3, 100), 0, 0]} receiveShadow>
        <BoxG args={[500, 0.3, 100.5]} />
        <Flat color="#B8A47A" />
      </mesh>
      <mesh position={[0, -3.2, -400]} receiveShadow>
        <BoxG args={[900, 0.3, 560]} />
        <Flat color="#8C7A5A" />
      </mesh>
      <mesh position={[0, seaY - 0.06, shore - 300]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[900, 600]} />
        <meshLambertMaterial color={seaColor} flatShading transparent opacity={0.94} />
      </mesh>
      {[0, -3.5, -9].map((dz, i) => (
        <mesh key={dz} position={[0, seaY - 0.02 + (shore < -20 ? -dz * 0.03 : 0), shore + dz - 0.3 + Math.sin(t * 1.3 + i) * 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[500, 0.7 - i * 0.18]} />
          <Glow color={P.waterFoam} opacity={0.85 - i * 0.22} />
        </mesh>
      ))}
      {/* rocks left high and dry when the sea pulls back */}
      {Array.from({ length: 14 }, (_, i) => {
        const z = -30 - random(`rk${i}`) * 80;
        const y = -3 * ((-20 - z) / 100);
        return (
          <mesh key={i} position={[(random(`rx${i}`) - 0.5) * 140, y + 0.2, z]} scale={[1.4, 0.7, 1]}>
            <IcoG args={[0.8 + random(`rs${i}`) * 1.4, 0]} />
            <Flat color={i % 3 ? "#6E6458" : "#4E6A4A"} />
          </mesh>
        );
      })}
      {/* headland and hills on the horizon */}
      {[
        [-210, -360, 70],
        [-120, -420, 46],
        [180, -380, 60],
        [260, -300, 44],
      ].map(([x, z, s], i) => (
        <mesh key={i} position={[x, -6, z]} scale={[1.6, 0.55, 1]}>
          <IcoG args={[s, 1]} />
          <Flat color={i % 2 ? "#3E6B4A" : "#4F7A52"} />
        </mesh>
      ))}
      {huts
        ? [
            [-26, 30, "#5FB0C8"],
            [-19, 31, "#F2C84E"],
            [22, 30, "#E8867A"],
            [29, 31, "#7FC49A"],
          ].map(([x, z, c], i) => <BeachHut key={i} position={[x as number, 0, z as number]} yaw={Math.PI + (i - 1.5) * 0.12} color={c as string} />)
        : null}
    </group>
  );
};

// ================================================================ the tidal wave

/** A faceted wall of water travelling toward +Z (front face at z ≈ 0.4H), with a foam lip. */
export const TideWave: React.FC<{ position: V3; H: number; W: number; t: number }> = ({ position, H, W, t }) => {
  const geom = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-3.2 * H, 0);
    s.lineTo(-1.6 * H, 0.42 * H);
    s.lineTo(-0.7 * H, 0.8 * H);
    s.lineTo(-0.1 * H, 1.0 * H);
    s.lineTo(0.35 * H, 0.98 * H);
    s.lineTo(0.62 * H, 0.82 * H);
    s.lineTo(0.5 * H, 0.66 * H);
    s.lineTo(0.3 * H, 0.6 * H);
    s.lineTo(0.28 * H, 0.3 * H);
    s.lineTo(0.42 * H, 0);
    s.lineTo(-3.2 * H, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, steps: 18 });
    g.translate(0, 0, -W / 2);
    // ripple the crest along its length so it isn't a ruler-straight wall
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      const y = pos.getY(i);
      pos.setY(i, y * (1 + Math.sin(z * 0.09) * 0.06 + Math.sin(z * 0.023 + 1) * 0.08));
      pos.setX(i, pos.getX(i) + Math.sin(z * 0.05) * H * 0.1);
    }
    g.computeVertexNormals();
    return g.toNonIndexed();
  }, [H, W]);
  return (
    <group position={position}>
      <mesh geometry={geom} rotation={[0, -Math.PI / 2, 0]} castShadow>
        <meshLambertMaterial color="#2A78B8" flatShading />
      </mesh>
      {Array.from({ length: Math.round(W / (H * 0.35)) }, (_, i) => {
        const x = -W / 2 + (i + 0.5) * H * 0.35;
        const z = Math.sin(-x * 0.05) * H * 0.1;
        const yk = 1 + Math.sin(-x * 0.09) * 0.06 + Math.sin(-x * 0.023 + 1) * 0.08;
        return (
          <mesh key={i} position={[x, 0.95 * H * yk + Math.sin(t * 6 + i) * H * 0.02, z + 0.45 * H]} rotation={[i, i * 2, 0]} scale={[1.3, 0.7, 1]}>
            <IcoG args={[H * (0.16 + random(`foam${i}`) * 0.08), 0]} />
            <Flat color={P.waterFoam} />
          </mesh>
        );
      })}
    </group>
  );
};

// ================================================================ steam, crumbling, monuments

/** A column of steam puffs rising and fading (loops with t). */
export const Steam: React.FC<{ position: V3; t: number; k?: number; scale?: number; seed?: string; color?: string }> = ({ position, t, k = 1, scale = 1, seed = "steam", color = "#E8EAF0" }) => {
  if (k <= 0) return null;
  return (
    <group position={position} scale={scale}>
      {Array.from({ length: 9 }, (_, i) => {
        const life = 2.4;
        const p = ((t + random(`${seed}o${i}`) * life) % life) / life;
        const s = (0.8 + p * 2.2) * (0.7 + random(`${seed}s${i}`) * 0.6) * k;
        return (
          <mesh key={i} position={[(random(`${seed}x${i}`) - 0.5) * 2 + p * 1.2, p * 12, (random(`${seed}z${i}`) - 0.5) * 2]} rotation={[i, i * 1.7, p]}>
            <IcoG args={[s, 1]} />
            <meshLambertMaterial color={color} flatShading transparent opacity={(1 - p) * 0.85} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * A building coming apart from the top: its body shrinks while blocks peel off and drift up toward
 * `pull` (spinning). k = 0 is whole.
 */
export const CrumbleTower: React.FC<{ position: V3; w: number; d: number; h: number; k: number; color: string; seed?: string; pull?: V3; lit?: string }> = ({
  position,
  w,
  d,
  h,
  k,
  color,
  seed = "crumble",
  pull = [0, 1, 0],
  lit = P.windowLit,
}) => {
  const rows = Math.max(3, Math.round(h / 3));
  const cols = 3;
  const bw = w / cols, bd = d / cols, bh = h / rows;
  const peel = clamp01(k) * rows;
  const body = Math.max(0, h - peel * bh);
  const pv = new THREE.Vector3(...pull).normalize();
  const blocks: React.ReactNode[] = [];
  for (let r = rows - 1; r >= 0; r--) {
    const start = rows - 1 - r; // top rows go first
    const p = clamp01((peel - start) / 2.2);
    if (p <= 0 || p >= 1) continue;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < cols; j++) {
        const id = `${r}${i}${j}`;
        const jit = random(`${seed}${id}`);
        const pp = clamp01(p * (0.8 + jit * 0.4));
        const home = new THREE.Vector3(-w / 2 + bw * (i + 0.5), bh * (r + 0.5), -d / 2 + bd * (j + 0.5));
        const out = new THREE.Vector3(home.x, 0, home.z).normalize().multiplyScalar(pp * 6 * jit).addScaledVector(pv, pp * pp * 40 * (0.6 + jit));
        const pos = home.add(out);
        blocks.push(
          <mesh key={id} position={pos.toArray() as V3} rotation={[pp * 4 * jit, pp * 3, pp * 2 * (jit - 0.5)]} scale={1 - pp * 0.5}>
            <BoxG args={[bw * 0.92, bh * 0.92, bd * 0.92]} />
            <Flat color={jit > 0.7 ? lit : color} />
          </mesh>,
        );
      }
  }
  return (
    <group position={position}>
      {body > 0.05 ? (
        <mesh position={[0, body / 2, 0]} castShadow>
          <BoxG args={[w, body, d]} />
          <Flat color={color} />
        </mesh>
      ) : null}
      {body > 0.05
        ? Array.from({ length: Math.floor(body / 2.2) }, (_, r) => (
            <mesh key={`w${r}`} position={[0, 1.4 + r * 2.2, d / 2 + 0.02]}>
              <planeGeometry args={[w * 0.75, 0.7]} />
              <Glow color={random(`${seed}win${r}`) > 0.4 ? lit : P.windowUnlit} />
            </mesh>
          ))
        : null}
      {blocks}
    </group>
  );
};

/** A stepped pyramid (base at `position`). */
export const Pyramid: React.FC<{ position: V3; s: number; color?: string }> = ({ position, s, color = "#C8A56A" }) => (
  <group position={position}>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[0, s * (0.12 + i * 0.22), 0]} castShadow receiveShadow>
        <BoxG args={[s * (1.6 - i * 0.38), s * 0.24, s * (1.6 - i * 0.38)]} />
        <Flat color={i % 2 ? color : "#B8955A"} />
      </mesh>
    ))}
    <mesh position={[0, s * 0.98, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[s * 0.32, s * 0.3, 4]} />
      <Flat color="#E8C98A" />
    </mesh>
  </group>
);

/** A columned temple (base at `position`), front toward +Z. */
export const Temple: React.FC<{ position: V3; s?: number; yaw?: number }> = ({ position, s = 1, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw, 0]} scale={s}>
    <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
      <BoxG args={[12, 0.8, 7]} />
      <Flat color="#E8E2D2" />
    </mesh>
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[-5 + i * 2, 3.6, 2.8]} castShadow>
        <CylG args={[0.38, 0.42, 5.6, 8]} />
        <Flat color="#F2EEE6" />
      </mesh>
    ))}
    <mesh position={[0, 3.6, -1]} castShadow>
      <BoxG args={[10, 5.6, 4.5]} />
      <Flat color="#D8D0BC" />
    </mesh>
    <mesh position={[0, 6.8, 0]} castShadow>
      <BoxG args={[12.4, 0.8, 7.2]} />
      <Flat color="#E8E2D2" />
    </mesh>
    <mesh position={[0, 7.9, 0]} rotation={[0, 0, 0]} scale={[1, 0.28, 0.6]} castShadow>
      <cylinderGeometry args={[0.01, 6.2, 5, 4, 1, false, Math.PI / 4]} />
      <Flat color="#E8E2D2" />
    </mesh>
  </group>
);

// ================================================================ Neptune's cloud tops

/** A sea of flattened blue-white puffs at y ≈ 0 (Neptune's cloud deck), drifting with t. */
export const CloudDeck: React.FC<{ t: number; size?: number; count?: number; seed?: string; y?: number; color?: string; dark?: string; floor?: boolean; puff?: number }> = ({
  t,
  size = 160,
  count = 140,
  seed = "deck",
  y = 0,
  color = P.neptuneLight,
  dark = P.neptune,
  floor = true,
  puff = 1,
}) => (
  <group position={[0, y, 0]}>
    {floor ? (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
        <planeGeometry args={[size * 4, size * 4]} />
        <Flat color={P.neptuneDeep} />
      </mesh>
    ) : null}
    {Array.from({ length: count }, (_, i) => {
      const x = (random(`${seed}x${i}`) - 0.5) * size * 2 + t * 1.5;
      const z = (random(`${seed}z${i}`) - 0.5) * size * 2;
      const s = (3 + random(`${seed}s${i}`) * 7) * puff;
      const wrap = ((x + size) % (size * 2) + size * 2) % (size * 2) - size;
      return (
        <mesh key={i} position={[wrap, random(`${seed}y${i}`) * 1.5, z]} scale={[1.6, 0.42, 1.1]} rotation={[0, random(`${seed}r${i}`) * 3, 0]}>
          <IcoG args={[s, 1]} />
          <Flat color={random(`${seed}c${i}`) > 0.35 ? color : i % 5 === 0 ? P.neptuneHaze : dark} />
        </mesh>
      );
    })}
  </group>
);

// ================================================================ the alien world

/** A gradient sky dome (violet zenith, teal horizon) with its own stars, for the alien world. */
export const AlienSky: React.FC<{ radius?: number }> = ({ radius = 700 }) => {
  const geom = useMemo(() => {
    const g = new THREE.SphereGeometry(radius, 32, 16);
    const pos = g.getAttribute("position");
    const cols = new Float32Array(pos.count * 3);
    const top = C(P.alienSky), mid = C("#40205E"), low = C(P.alienGlow);
    for (let i = 0; i < pos.count; i++) {
      const k = pos.getY(i) / radius;
      const c = k < 0 ? low.clone() : k < 0.18 ? low.clone().lerp(mid, k / 0.18) : mid.clone().lerp(top, clamp01((k - 0.18) / 0.5));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    return g;
  }, [radius]);
  const stars = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p: number[] = [];
    for (let i = 0; i < 700; i++) {
      const u = random(`ast${i}`) * 0.95 + 0.05;
      const th = random(`asa${i}`) * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      p.push(r * Math.cos(th) * radius * 0.95, u * radius * 0.95, r * Math.sin(th) * radius * 0.95);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, [radius]);
  return (
    <group>
      <mesh geometry={geom}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} depthWrite={false} />
      </mesh>
      <points geometry={stars}>
        <pointsMaterial color={P.star} size={2.2} sizeAttenuation={false} transparent opacity={0.8} fog={false} />
      </points>
    </group>
  );
};

/**
 * Our own alien: lavender egg head with Slavoski-style square eyes, two glowing antennae, a teal robe and
 * thin arms. Height ≈ 4 (base at `position`). `point` 0..1 raises the right arm toward the sky.
 */
export const ALIEN = { headY: 3.05, headR: 0.72 };
export const Alien: React.FC<{
  position: V3;
  yaw?: number;
  scale?: number;
  headPitch?: number;
  headYaw?: number;
  point?: number;
  eyeOpen?: number;
  blink?: number;
  look?: [number, number];
  mouth?: number;
  skin?: string;
  robe?: string;
  t?: number;
}> = ({ position, yaw = 0, scale = 1, headPitch = 0, headYaw = 0, point = 0, eyeOpen = 1, blink = 0, look = [0, 0], mouth = 0.2, skin = P.alienSkin, robe = P.alienRobe, t = 0 }) => {
  const sway = Math.sin(t * 2.2) * 0.04;
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, 1.15, 0]} castShadow>
        <coneGeometry args={[0.95, 2.3, 7]} />
        <Flat color={robe} />
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.98, 1.0, 0.24, 7]} />
        <Flat color="#236A6A" />
      </mesh>
      <mesh position={[0, 2.22, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.5, 6]} />
        <Flat color={skin} />
      </mesh>
      {/* arms: left hangs, right raises to point */}
      <group position={[-0.42, 1.95, 0]} rotation={[0, 0, -0.35 + sway]}>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.09, 0.08, 1.2, 6]} />
          <Flat color={skin} />
        </mesh>
        <mesh position={[0, -1.22, 0]}>
          <IcoG args={[0.14, 0]} />
          <Flat color={skin} />
        </mesh>
      </group>
      <group position={[0.42, 1.95, 0]} rotation={[-point * 1.2, 0, 0.35 + point * 2.0]}>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.09, 0.08, 1.2, 6]} />
          <Flat color={skin} />
        </mesh>
        <mesh position={[0, -1.22, 0]}>
          <IcoG args={[0.14, 0]} />
          <Flat color={skin} />
        </mesh>
      </group>
      <group position={[0, ALIEN.headY, 0]} rotation={[-headPitch, headYaw, 0]}>
        <mesh scale={[1, 1.22, 0.95]} castShadow>
          <IcoG args={[ALIEN.headR, 2]} />
          <Flat color={skin} />
        </mesh>
        <group position={[0, 0.08, ALIEN.headR * 0.9]}>
          <ToonEyes face={{ look, eyeOpen, blink }} size={0.3} spacing={0.22} />
        </group>
        <mesh position={[0, -0.38, ALIEN.headR * 0.84]}>
          <boxGeometry args={[0.2, 0.05 + mouth * 0.12, 0.05]} />
          <Flat color="#3A1E3A" />
        </mesh>
        {[-1, 1].map((sx) => (
          <group key={sx} position={[sx * 0.3, 0.75, 0]} rotation={[0, 0, -sx * 0.35 + Math.sin(t * 3 + sx) * 0.06]}>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.7, 5]} />
              <Flat color={skin} />
            </mesh>
            <mesh position={[0, 0.74, 0]}>
              <IcoG args={[0.1, 1]} />
              <Glow color={P.crystal} />
            </mesh>
            <Halo position={[0, 0.74, 0]} size={0.7} color={P.crystal} opacity={0.5} />
          </group>
        ))}
      </group>
    </group>
  );
};

/** An alien dome house (base at `position`) with a ring of glowing windows. */
export const AlienDome: React.FC<{ position: V3; r?: number; color?: string; glow?: string }> = ({ position, r = 4, color = "#5A4A8E", glow = P.crystal }) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <sphereGeometry args={[r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <Flat color={color} />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.sin(a) * r * 0.86, r * 0.42, Math.cos(a) * r * 0.86]} rotation={[0, a, 0]}>
          <planeGeometry args={[r * 0.28, r * 0.18]} />
          <Glow color={i % 3 ? glow : "#F6D88A"} />
        </mesh>
      );
    })}
    <mesh position={[0, r * 1.02, 0]}>
      <cylinderGeometry args={[0.08, 0.08, r * 0.5, 5]} />
      <Flat color="#2A2244" />
    </mesh>
    <mesh position={[0, r * 1.3, 0]}>
      <IcoG args={[0.22, 0]} />
      <Glow color="#FF7AD0" />
    </mesh>
  </group>
);

/** A cluster of glowing crystal spires (base at `position`). */
export const Crystals: React.FC<{ position: V3; s?: number; seed?: string }> = ({ position, s = 1, seed = "cry" }) => (
  <group position={position} scale={s}>
    {Array.from({ length: 5 }, (_, i) => {
      const h = 2 + random(`${seed}h${i}`) * 4;
      return (
        <mesh key={i} position={[(random(`${seed}x${i}`) - 0.5) * 2.4, h / 2, (random(`${seed}z${i}`) - 0.5) * 2.4]} rotation={[(random(`${seed}a${i}`) - 0.5) * 0.5, i, (random(`${seed}b${i}`) - 0.5) * 0.5]}>
          <coneGeometry args={[0.35 + random(`${seed}r${i}`) * 0.3, h, 5]} />
          <meshLambertMaterial color={P.crystal} flatShading emissive="#1E6A64" />
        </mesh>
      );
    })}
    <Halo position={[0, 2, 0]} size={7} color={P.crystal} opacity={0.35} />
  </group>
);

/** A long telescope on a tripod (base at `position`), pointing up toward `pitch`. */
export const Telescope: React.FC<{ position: V3; yaw?: number; pitch?: number }> = ({ position, yaw = 0, pitch = 0.9 }) => (
  <group position={position} rotation={[0, yaw, 0]}>
    {[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.sin(a) * 0.45, 1.1, Math.cos(a) * 0.45]} rotation={[Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4]}>
          <cylinderGeometry args={[0.05, 0.05, 2.3, 5]} />
          <Flat color="#2A2244" />
        </mesh>
      );
    })}
    <group position={[0, 2.25, 0]} rotation={[pitch, 0, 0]}>
      <mesh position={[0, 0, 0.6]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.22, 2.6, 8]} />
        <Flat color="#C9D2DE" />
      </mesh>
      <mesh position={[0, 0, 1.92]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.1, 8]} />
        <Flat color="#5A4A8E" />
      </mesh>
    </group>
  </group>
);

/** 17 little Earths in a loose ball (the mass of one Neptune), popping in one by one with `k` 0..1. */
export const EarthBall: React.FC<{ position: V3; r: number; k: number }> = ({ position, r, k }) => {
  const spots = useMemo(() => {
    const out: V3[] = [];
    // golden-spiral shell of 12 plus an inner 5: reads as a pile, not a grid
    for (let i = 0; i < 12; i++) {
      const y = 1 - ((i + 0.5) / 12) * 2;
      const rr = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      out.push([Math.cos(a) * rr * r * 2.05, y * r * 2.05, Math.sin(a) * rr * r * 2.05]);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      out.push([Math.cos(a) * r * 0.9, (i % 2 ? 0.5 : -0.5) * r, Math.sin(a) * r * 0.9 + r * 0.6]);
    }
    return out;
  }, [r]);
  return (
    <group position={position}>
      {spots.map((p, i) => {
        const s = ease((k * 17 - i) / 1.2);
        if (s <= 0) return null;
        return <EarthMini key={i} position={p} r={r * (0.6 + 0.4 * s) * s} seed={`mini${i % 5}`} />;
      })}
    </group>
  );
};
const EarthMini: React.FC<{ position: V3; r: number; seed: string }> = ({ position, r, seed }) => {
  const geom = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    return paintFaces(g, (n, f) => {
      const land = fbm3(seed, n.x * 1.5 + 10, n.y * 1.5, n.z * 1.5, 3);
      const j = 1 + (random(`${seed}j${f}`) - 0.5) * 0.12;
      if (Math.abs(n.y) > 0.9) return C(P.ice).multiplyScalar(j);
      return (land > 0.52 ? C(P.landGreen) : C(P.ocean)).multiplyScalar(j);
    });
  }, [seed]);
  return (
    <mesh geometry={geom} position={position} scale={Math.max(0.001, r)}>
      <meshLambertMaterial color="#ffffff" vertexColors flatShading fog={false} emissive="#0A1020" />
    </mesh>
  );
};
