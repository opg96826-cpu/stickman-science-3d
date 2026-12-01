// DEMON CORE — "Ek screwdriver ki deadly mistake" — 9:16 720x1280 30fps, Hinglish VO.
// 8 scenes cut on sentence boundaries (CUTS). Recreation is honest but restrained:
// no bodies, no gore — the accident reads as light, a slamming gauge needle, a stopped watch.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane, INK } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, Lights, Desk, Sign, Calendar, seg, lerp, clamp, V3, Grade } from "../style/kit";
import { Floor, WallDoor, SideWall, Glow, Shelf } from "../style/props";
import { Cam, Key, FaceGroup, HangLamp } from "../style/extra";
import CAPTIONS from "../../public/demon-core-captions.json";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip";

/* ---------- cut list (seconds, from aligned sentence boundaries) ---------- */
const CUTS = [0, 11.86, 20.84, 30.82, 39.06, 48.96, 54.72, 61.2, 73.48];
export const DURATION = 2205;

/* ---------- continuity looks ---------- */
const slotin: Look = { skin: "#f0cdad", body: "#cfc8b8", outfit: "shirt", hair: "swept", hairColor: "#2a1a12", shoe: "#1b1b2a" };
const daghlian: Look = { skin: "#ecc6a2", body: "#b9bcc4", outfit: "shirt", hair: "short", hairColor: "#241612", shoe: "#1b1b2a" };
const officer: Look = { skin: "#e8c3a0", body: "#2f3a48", outfit: "suit", tie: "#6a2a1e", hair: "grey", shoe: "#0b0d1a" };
const operator: Look = { skin: "#dcb892", body: "#3d4a5a", outfit: "shirt", hair: "short", hairColor: "#1b1b2a", hat: "#2b3350", shoe: "#1b1b2a" };

/* ---------- scene wrapper (opacity / zoom / flash / whip) ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.32, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 620 : 0, blur = !first && trans === "whip" ? (1 - ke) * 12 : 0;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "flash" || trans === "whip" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, background: bg, filter: `saturate(1.10) contrast(1.06) brightness(1.0)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 200 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#dceaff", opacity: 1 - clamp(f / 7) }} /> : null}
    </AbsoluteFill>
  );
};

const K = (t0: number, ks: Key[]): Key[] => ks.map((k) => ({ ...k, t: k.t + t0 }));

/* ================= shared props ================= */

// dull plutonium core on its stand; `heat` adds the cold blue burn
const Core: React.FC<{ p: V3; r?: number; heat?: number }> = ({ p, r = 0.5, heat = 0 }) => (
  <group position={p}>
    <Ball p={[0, 0, 0]} r={r} color="#8d949c" s={[1, 0.97, 1]} ink={0.02} />
    <Cyl p={[0, r + 0.07, 0]} rt={0.03} h={0.14} color="#6f767d" line={1} />
    {heat > 0.01 ? <Glow p={[0, 0, 0]} r={r * 5.5} color="rgba(130,195,255,1)" o={0.55 * heat} /> : null}
  </group>
);

// beryllium half-shell (tamper). Local origin at its flat rim; lift moves it up.
const Shell: React.FC<{ p: V3; lift?: number; s?: number; tint?: string }> = ({ p, lift = 0, s = 1, tint = "#d9d3c3" }) => (
  <group position={[p[0], p[1] + lift, p[2]]} scale={s}>
    <Cyl p={[0, 0.02, 0]} rt={0.74} h={0.05} color="#b9b2a1" line={2} />
    <Cyl p={[0, 0.2, 0]} rt={0.36} rb={0.74} h={0.32} color={tint} line={3} />
    <Cyl p={[0, 0.44, 0]} rt={0.1} rb={0.36} h={0.24} color="#e4dfd1" line={3} />
    <Ball p={[0, 0.58, 0]} r={0.06} color="#c9c3b3" ink={0.012} />
  </group>
);

// the whole plot in one object
const Screwdriver: React.FC<{ p: V3; rot?: V3; s?: number; glint?: number }> = ({ p, rot = [0, 0, 0], s = 1, glint = 0 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Cyl p={[-0.3, 0, 0]} rt={0.062} h={0.46} color="#b83a26" line={2} rot={[0, 0, Math.PI / 2]} />
    <Cyl p={[-0.07, 0, 0]} rt={0.038} h={0.1} color="#c9ced6" line={2} rot={[0, 0, Math.PI / 2]} />
    <Cyl p={[0.28, 0, 0]} rt={0.022} h={0.6} color="#cfd6de" line={1} rot={[0, 0, Math.PI / 2]} />
    <Cyl p={[0.6, 0, 0]} rt={0.03} h={0.07} color="#8f98a3" line={1} rot={[0, 0, Math.PI / 2]} />
    {glint > 0.01 ? <Glow p={[0.28, 0, 0]} r={0.5 + 0.5 * glint} color="rgba(255,240,180,1)" o={0.4 * glint} /> : null}
  </group>
);

// bench gauge; `level` 0..1 drives the needle
const Geiger: React.FC<{ p: V3; level: number; rot?: V3; s?: number }> = ({ p, level, rot = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0.34, 0]} s={[0.94, 0.66, 0.42]} color="#cfc3a0" line={3} />
    <Box p={[0, 0.7, 0]} s={[0.98, 0.08, 0.46]} color="#b8ac8c" line={2} />
    <CanvasPlane p={[0, 0.36, 0.22]} s={[0.74, 0.48]} px={[320, 210]} frame="#3a2a1a" draw={(c, W, H) => {
      c.fillStyle = "#efe6cf"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#2f4a2a"; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, H - 12);
      const cx = W / 2, cy = H * 0.76, R = H * 0.56;
      c.strokeStyle = "#7a2a1e"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, Math.PI, 2 * Math.PI); c.stroke();
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI, r1 = R - 8, r2 = R + (i % 4 === 0 ? 8 : 0);
        c.strokeStyle = "#1c2a1c"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
      }
      const ang = Math.PI + clamp(level) * Math.PI;
      c.strokeStyle = "#1c2a1c"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ang) * R * 0.9, cy + Math.sin(ang) * R * 0.9); c.stroke();
      c.fillStyle = "#8f2a1e"; c.beginPath(); c.arc(cx, cy, 7, 0, 7); c.fill();
      c.fillStyle = "#2f4a2a"; c.font = "700 20px Georgia, serif"; c.textAlign = "center"; c.fillText("mR / h", cx, H - 10);
    }} />
    <Cyl p={[0.5, 0.34, 0.2]} rt={0.035} h={0.5} color="#8f98a3" line={1} rot={[0, 0, Math.PI / 2]} />
    <Cyl p={[0.78, 0.34, 0.2]} rt={0.02} h={0.5} color="#cfd6de" line={1} rot={[0, 0, Math.PI / 2]} />
  </group>
);

// wristwatch: second hand races, then freezes at `stopAt`
const Watch: React.FC<{ p: V3; t: number; stopAt: number; s?: number }> = ({ p, t, stopAt, s = 1 }) => {
  const frozen = Math.min(t, stopAt);
  return (
    <group position={p} scale={s}>
      <CanvasPlane p={[0, 0, 0]} s={[0.44, 0.44]} px={[256, 256]} face draw={(c, W, H) => {
        const cx = W / 2, cy = H / 2, R = W * 0.46;
        c.fillStyle = "#8a7a52"; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
        c.fillStyle = "#f4ecd6"; c.beginPath(); c.arc(cx, cy, R * 0.86, 0, 7); c.fill();
        c.strokeStyle = "#3a2a1a"; c.lineWidth = 6; c.stroke();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          c.strokeStyle = "#3a2a1a"; c.lineWidth = 4; c.beginPath();
          c.moveTo(cx + Math.cos(a) * R * 0.68, cy + Math.sin(a) * R * 0.68);
          c.lineTo(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); c.stroke();
        }
        const spin = frozen * 0.45;
        c.strokeStyle = "#8f2a1e"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(spin - Math.PI / 2) * R * 0.6, cy + Math.sin(spin - Math.PI / 2) * R * 0.6); c.stroke();
        c.strokeStyle = "#1c2a1c"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(spin * 0.12 - Math.PI / 2) * R * 0.44, cy + Math.sin(spin * 0.12 - Math.PI / 2) * R * 0.44); c.stroke();
        c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill();
      }} />
      <Cyl p={[0, -0.4, 0]} rt={0.16} h={0.18} color="#2a2018" line={2} />
      <Cyl p={[0, 0.4, 0]} rt={0.16} h={0.18} color="#2a2018" line={2} />
    </group>
  );
};

// blue-white burst, attached to the core and always facing the camera
const Burst: React.FC<{ p: V3; k: number }> = ({ p, k }) => (
  <FaceGroup p={p}>
    <mesh scale={[1 + k * 9, 1 + k * 13, 1]}>
      <planeGeometry args={[1.6, 1.6]} />
      <meshBasicMaterial color="#cfe6ff" transparent opacity={Math.max(0, 0.9 - k * 0.95)} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  </FaceGroup>
);

// the experiment stand used by S1–S6
const RigBase: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Box p={[0, 0.5, 0]} s={[2.4, 1.0, 1.6]} color="#59492f" line={3} />
    <Box p={[0, 1.02, 0]} s={[2.6, 0.12, 1.8]} color="#6b5a3c" line={2} />
    <Cyl p={[0, 1.22, 0]} rt={0.34} rb={0.42} h={0.36} color="#423a30" line={3} />
  </group>
);

/* ================= S1 — the object, 0 – 11.86 ================= */
const K1 = K(CUTS[0], [
  { t: 0.0, pos: [0.9, 2.1, 4.4], look: [0, 1.35, -0.6], fov: 52 },
  { t: 4.0, pos: [0.55, 1.9, 3.2], look: [0, 1.35, -0.6], fov: 46 },
  { t: 9.0, pos: [0.35, 1.75, 2.3], look: [0, 1.32, -0.6], fov: 40 },
  { t: 11.86, pos: [0.25, 1.7, 1.9], look: [0, 1.3, -0.6], fov: 38 },
]);
const S1 = ({ t, f }: Ctx) => {
  const u = t - CUTS[0];
  const slide = seg(u, 3.4, 4.6, Easing.inOut(Easing.cubic));
  const nameIn = seg(u, 5.4, 6.6, Easing.out(Easing.cubic));
  return (
    <>
      <Cam t={t} keys={K1} />
      <Lights warm="#e6d6bc" />
      <Floor kind="tile" a="#20222c" b="#171922" unit={2.6} w={26} d={26} />
      <WallDoor z={-6} W={26} kind="plain" a="#20222c" b="#171922" base="#0b0c13" />
      <SideWall x={-8} kind="plain" a="#1a1c24" b="#14161e" />
      <RigBase p={[0, 0, -0.6]} />
      <Core p={[0, 1.42, -0.6]} r={0.5} />
      <Screwdriver p={[0.8 - slide * 0.5, 1.1, -0.35]} rot={[0, 0, 0.12 + slide * 0.16]} s={1.15} />
      <CanvasPlane p={[-1.7, 1.14, -0.2]} rot={[-Math.PI / 2, 0, 0.12]} s={[1.7, 0.8]} px={[380, 180]} draw={(c, W, H) => {
        c.clearRect(0, 0, W, H);
        c.fillStyle = `rgba(20,22,30,${0.85 * nameIn})`; c.fillRect(0, 0, W, H);
        c.strokeStyle = `rgba(120,190,255,${nameIn})`; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = `rgba(190,225,255,${nameIn})`; c.font = "900 54px Georgia, serif"; c.textAlign = "center";
        c.fillText("DEMON CORE", W / 2, H * 0.62);
      }} />
      <Sign p={[2.0, 2.6, -4.2]} s={[1.7, 0.6]} text="LOS ALAMOS" bg="#141820" fg="#8fb8d8" size={50} frame="#0b0d1a" />
      <HangLamp p={[0.2, 5.4, -0.8]} color="#ffe0b0" />
    </>
  );
};

/* ================= S2 — 21 May 1946, 11.86 – 20.84 ================= */
const K2 = K(CUTS[1], [
  { t: 0.0, pos: [-2.3, 3.2, 1.4], look: [-2.7, 3.2, -4.4], fov: 44 },
  { t: 3.2, pos: [-1.4, 3.0, 0.9], look: [-1.2, 2.7, -3.8], fov: 48 },
  { t: 6.6, pos: [0.5, 2.3, 1.7], look: [0.4, 1.9, -1.2], fov: 48 },
  { t: 8.98, pos: [0.7, 2.0, 1.35], look: [0.45, 1.85, -1.2], fov: 44 },
]);
const S2 = ({ t, f }: Ctx) => {
  const u = t - CUTS[1];
  const arrive = seg(u, 4.2, 6.4, Easing.inOut(Easing.cubic));
  return (
    <>
      <Cam t={t} keys={K2} />
      <Lights warm="#e2d2b8" />
      <Floor kind="tile" a="#1d2029" b="#151821" unit={2.6} w={26} d={26} />
      <WallDoor z={-4.6} W={26} kind="plain" a="#1d2029" b="#151821" base="#0d0e16" />
      <SideWall x={-8} kind="plain" a="#181a22" b="#13151c" />
      <Calendar p={[-2.7, 3.2, -4.42]} month="MAY" day="21" s={1.9} mark="1946" markK={0.4 + 0.6 * seg(u, 0.6, 2.2)} />
      <RigBase p={[0.4, 0, -1.2]} />
      <Core p={[0.4, 1.42, -1.2]} r={0.5} />
      <Shell p={[0.4, 1.98, -1.2]} lift={0.9} s={1.05} />
      <group position={[1.5 - arrive * 0.25, 0, -2.6]}>
        <Person p={[0, 0, 0]} h={3.3} look={slotin} f={f} pose={{
          mood: u > 6.4 ? "deadpan" : "worry", hunch: 0.14, tilt: -0.03,
          arms: u > 6.4 ? "hold" : "chest", armR: u > 6.4 ? [-0.06, 0.62] : undefined, armRK: 0.8,
          lookX: lerp(-0.7, 0.35, arrive), nerv: u > 6.4 ? 0.15 : 0.35,
        }} />
      </group>
      <group position={[-2.0, 0, -3.2]}>
        <Person p={[0, 0, 0]} h={3.1} look={daghlian} f={f} pose={{ mood: "deadpan", hunch: 0.1, arms: "hold", lookX: 0.2 }} />
      </group>
      <HangLamp p={[0.6, 5.2, -1.6]} color="#ffddab" />
    </>
  );
};

/* ================= S3 — how it works, 20.84 – 30.82 ================= */
const K3 = K(CUTS[2], [
  { t: 0.0, pos: [2.6, 2.3, 3.0], look: [0, 1.72, -0.6], fov: 46 },
  { t: 4.0, pos: [1.6, 2.15, 2.4], look: [0, 1.72, -0.6], fov: 44 },
  { t: 9.98, pos: [0.65, 1.98, 1.7], look: [0, 1.72, -0.6], fov: 40 },
]);
const S3 = ({ t, f }: Ctx) => {
  const u = t - CUTS[2];
  const close = seg(u, 1.0, 8.4, Easing.inOut(Easing.cubic));
  const gap = lerp(1.7, 0.16, close);
  const heat = 0.15 + 0.6 * close;
  return (
    <>
      <Cam t={t} keys={K3} />
      <Lights warm="#d8ddf0" />
      <Floor kind="tile" a="#1a1d26" b="#131620" unit={2.6} w={26} d={26} />
      <WallDoor z={-5} W={26} kind="plain" a="#1a1d26" b="#131620" base="#0a0b12" />
      <RigBase p={[0, 0, -0.6]} />
      <Core p={[0, 1.42, -0.6]} r={0.5} heat={heat} />
      <Shell p={[0, 1.92 + gap, -0.6]} s={1.05} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + u * (0.6 + close * 1.6);
        const r = 0.62 + 0.16 * Math.sin(u * 2 + i);
        return <Ball key={i} p={[Math.cos(a) * r, 1.42 + Math.sin(a) * r * 0.8, -0.6 + Math.sin(a * 1.3) * 0.3]} r={0.05} color="#8fd6ff" ink={0.008} />;
      })}
      <Sign p={[1.9, 3.5, -4.2]} s={[1.9, 0.6]} text="NEUTRONS" bg="#10141c" fg="#8fd6ff" size={52} frame="#0b0d1a" />
      <HangLamp p={[0, 5.4, -0.8]} color="#ffdda8" />
    </>
  );
};

/* ================= S4 — the mistake, 30.82 – 39.06 ================= */
const K4 = K(CUTS[3], [
  { t: 0.0, pos: [0.3, 2.05, 2.5], look: [0, 1.8, -0.8], fov: 42 },
  { t: 3.2, pos: [0.95, 1.8, 1.55], look: [0.35, 1.78, -0.8], fov: 36 },
  { t: 8.24, pos: [1.1, 1.62, 1.05], look: [0.45, 1.7, -0.8], fov: 32 },
]);
const S4 = ({ t, f }: Ctx) => {
  const u = t - CUTS[3];
  const glint = seg(u, 3.4, 4.5, Easing.out(Easing.cubic));
  const hand = seg(u, 0.6, 2.4, Easing.inOut(Easing.cubic));
  return (
    <>
      <Cam t={t} keys={K4} />
      <Lights warm="#e0d4c0" />
      <Floor kind="tile" a="#1c1f28" b="#141720" unit={2.6} w={26} d={26} />
      <WallDoor z={-5} W={26} kind="plain" a="#1c1f28" b="#141720" base="#0b0c13" />
      <RigBase p={[0, 0, -0.8]} />
      <Core p={[0, 1.42, -0.8]} r={0.5} heat={0.1 + 0.25 * glint} />
      <Shell p={[0, 1.94, -0.8]} lift={0.62} s={1.05} />
      <Screwdriver p={[0.42, 1.66, -0.55]} rot={[0, 0.15, 0.22]} s={1.25} glint={glint} />
      {/* spacer tray with empty slots */}
      <group position={[1.75, 1.06, 0.35]}>
        <Box p={[0, 0.06, 0]} s={[1.5, 0.12, 0.7]} color="#4a4234" line={2} />
        {Array.from({ length: 5 }, (_, i) => (
          <Cyl key={i} p={[-0.56 + i * 0.28, 0.12, 0]} rt={0.085} h={0.08} color="#2a2620" line={2} />
        ))}
      </group>
      <CanvasPlane p={[1.75, 1.62, -0.2]} s={[1.3, 0.42]} px={[340, 110]} frame="#3a2a1a" draw={(c, W, H) => {
        c.fillStyle = "#efe6cf"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#7a2a1e"; c.font = "900 40px Georgia, serif"; c.textAlign = "center";
        c.fillText("SPACERS — EMPTY", W / 2, H * 0.66);
      }} />
      <group position={[2.0, 0, -2.2]}>
        <Person p={[0, 0, 0]} h={3.3} look={slotin} f={f} pose={{
          mood: "worry", hunch: 0.2, tilt: -0.05, nerv: 0.5,
          arms: "hold", armR: [-0.32, 0.56], armRK: 0.75 + 0.25 * hand, lookX: -0.5,
        }} />
      </group>
      <HangLamp p={[0.4, 5.2, -1.4]} color="#ffddab" />
    </>
  );
};

/* ================= S5 — the slip and the burst, 39.06 – 48.96 ================= */
const K5a = K(CUTS[4], [
  { t: 0.0, pos: [0.4, 2.0, 2.6], look: [0, 1.8, -0.8], fov: 42 },
  { t: 2.2, pos: [1.0, 1.8, 1.65], look: [0.2, 1.75, -0.8], fov: 36 },
]);
const K5b = K(CUTS[4] + 5.3, [
  { t: 0.0, pos: [1.0, 1.95, 2.3], look: [-0.7, 1.5, 0.2], fov: 44 },
  { t: 4.36, pos: [0.1, 1.62, 1.35], look: [-0.95, 1.45, 0.2], fov: 36 },
]);
const S5 = ({ t, f }: Ctx) => {
  const u = t - CUTS[4];
  const slip = seg(u, 0.5, 1.0, Easing.in(Easing.cubic));
  const kick = seg(u, 0.5, 1.25, Easing.out(Easing.cubic));
  const gap = lerp(0.34, 0.03, slip);
  const burst = seg(u, 0.85, 2.5, Easing.out(Easing.cubic));
  const heat = Math.max(0, 1 - seg(u, 0.95, 2.8, Easing.out(Easing.cubic)));
  const geiger = u > 5.3;
  const level = seg(u, 5.45, 6.05, Easing.out(Easing.cubic)) * (0.86 + 0.14 * Math.sin(u * 22));
  return (
    <>
      {geiger ? <Cam t={t} keys={K5b} /> : <Cam t={t} keys={K5a} />}
      <Lights warm={geiger ? "#cfd8ea" : "#e6d6ba"} />
      <Floor kind="tile" a="#191c25" b="#12151e" unit={2.6} w={26} d={26} />
      <WallDoor z={-5} W={26} kind="plain" a="#191c25" b="#12151e" base="#080910" />
      <RigBase p={[0, 0, -0.8]} />
      <Core p={[0, 1.42, -0.8]} r={0.5} heat={heat} />
      <Shell p={[0, 1.9 + gap, -0.8]} s={1.05} />
      <Screwdriver p={[0.42 + kick * 1.7, 1.66 - kick * 1.1, -0.55 + kick * 0.4]} rot={[0.2 * kick, 0.15, 0.22 - kick * 1.9]} s={1.25} glint={1 - kick} />
      {burst > 0.001 && burst < 0.999 ? <Burst p={[0, 1.5, -0.8]} k={burst} /> : null}
      {/* gauge bench on the right */}
      <Box p={[-1.6, 0.55, 0.2]} s={[2.2, 1.1, 1.3]} color="#3f3a30" line={3} />
      <Geiger p={[-1.6, 1.1, 0.2]} level={geiger ? level : 0.02} rot={[0, -0.45, 0]} s={1.15} />
      <Sign p={[-2.6, 3.4, -4.2]} s={[1.6, 0.55]} text="RADIATION" bg="#180f10" fg="#ff8f6a" size={48} frame="#0b0d1a" />
      <HangLamp p={[0.2, 5.4, -1.2]} color={burst > 0.2 ? "#cfe4ff" : "#ffdda8"} />
    </>
  );
};

/* ================= S6 — he saves them, 48.96 – 54.72 ================= */
const K6 = K(CUTS[5], [
  { t: 0.0, pos: [1.5, 2.05, 2.3], look: [0.1, 1.85, -0.8], fov: 44 },
  { t: 3.0, pos: [0.9, 1.9, 1.45], look: [0.05, 1.88, -0.8], fov: 38 },
  { t: 5.76, pos: [0.5, 1.9, 1.02], look: [0.0, 1.92, -0.8], fov: 34 },
]);
const S6 = ({ t, f }: Ctx) => {
  const u = t - CUTS[5];
  const pull = seg(u, 0.4, 1.2, Easing.out(Easing.cubic));
  const away = seg(u, 0.4, 2.6, Easing.inOut(Easing.cubic));
  const heat = Math.max(0, 1 - seg(u, 0.2, 2.4, Easing.out(Easing.cubic)));
  return (
    <>
      <Cam t={t} keys={K6} />
      <Lights warm="#dfd2ba" />
      <Floor kind="tile" a="#1a1d26" b="#131620" unit={2.6} w={26} d={26} />
      <WallDoor z={-5} W={26} kind="plain" a="#1a1d26" b="#131620" base="#0a0b12" />
      <RigBase p={[0, 0, -0.8]} />
      <Core p={[0, 1.42, -0.8]} r={0.5} heat={heat} />
      <Shell p={[0, 1.94, -0.8]} lift={0.1 + 2.6 * pull} s={1.05} />
      <group position={[1.35, 0, -2.5]}>
        <Person p={[0, 0, 0]} h={3.3} look={slotin} f={f} pose={{
          mood: u < 1.6 ? "shock" : "deadpan", hunch: 0.1, tilt: -0.04, nerv: u < 1.6 ? 0.6 : 0.2,
          arms: "up", armR: [-0.1, 0.78], armRK: 0.7 + 0.3 * pull, armL: [0.14, 0.72], armLK: 0.8, lookX: -0.35,
        }} />
      </group>
      <group position={[-2.3 - away * 0.6, 0, -2.7]}>
        <Person p={[0, 0, 0]} h={3.1} look={daghlian} f={f} pose={{ mood: "shock", hunch: 0.2, arms: "chest", lookX: 0.4, nerv: 0.5 }} />
      </group>
      <group position={[2.8 + away * 0.5, 0, -2.9]}>
        <Person p={[0, 0, 0]} h={3.05} look={officer} f={f} pose={{ mood: "shock", hunch: 0.15, arms: "chest", lookX: -0.4, nerv: 0.45 }} />
      </group>
      <HangLamp p={[0, 5.4, -1.2]} color="#ffdda8" />
    </>
  );
};

/* ================= S7 — nine days, 54.72 – 61.20 ================= */
const K7 = K(CUTS[6], [
  { t: 0.0, pos: [2.5, 2.4, 3.6], look: [0, 1.2, -1.6], fov: 46 },
  { t: 3.0, pos: [1.6, 2.0, 2.6], look: [0.4, 1.0, -1.2], fov: 42 },
  { t: 6.48, pos: [0.85, 1.72, 1.85], look: [0.95, 0.95, -0.55], fov: 38 },
]);
const S7 = ({ t, f }: Ctx) => {
  const u = t - CUTS[6];
  const dim = 1 - seg(u, 2.6, 6.2, Easing.in(Easing.cubic));
  const card = seg(u, 4.2, 5.4, Easing.out(Easing.cubic));
  return (
    <>
      <Cam t={t} keys={K7} />
      <Lights warm="#b8a88c" />
      <Floor kind="plank" a="#3a2f22" b="#2e251b" unit={2.4} w={26} d={26} />
      <WallDoor z={-4.6} W={26} kind="plain" a="#2a2620" b="#221e19" base="#07080f" />
      {/* bed, blanket pulled flat — stillness, not a body */}
      <group position={[0, 0, -1.7]}>
        <Box p={[0, 0.42, 0]} s={[3.0, 0.36, 1.8]} color="#5a4a36" line={3} />
        <Box p={[0, 0.66, 0]} s={[2.9, 0.16, 1.7]} color="#c8c2b2" line={2} />
        <Box p={[-1.15, 0.8, -0.55]} s={[0.66, 0.16, 0.5]} color="#e6e0d0" line={2} />
        <Box p={[0, 0.24, 0.9]} s={[3.0, 0.5, 0.12]} color="#4a3c2c" line={2} />
        <Box p={[-1.45, 0.5, -0.85]} s={[0.14, 1.0, 0.14]} color="#4a3c2c" line={3} />
        <Box p={[1.45, 0.5, -0.85]} s={[0.14, 1.0, 0.14]} color="#4a3c2c" line={3} />
      </group>
      {/* side table: lamp + watch */}
      <group position={[1.45, 0, -0.55]}>
        <Box p={[0, 0.5, 0]} s={[0.9, 1.0, 0.9]} color="#4a3c2c" line={3} />
        <Box p={[0, 1.03, 0]} s={[1.0, 0.08, 1.0]} color="#5f4c34" line={2} />
      </group>
      <group position={[1.2, 1.07, -0.55]}>
        <Cyl p={[0, 0.2, 0]} rt={0.05} h={0.4} color="#8a7a52" line={2} />
        <Cyl p={[0, 0.48, 0]} rt={0.2} rb={0.28} h={0.24} color="#e6d8a8" line={2} />
        <Glow p={[0, 0.42, 0]} r={1.5} color="rgba(255,214,138,1)" o={0.18 + 0.4 * dim} />
      </group>
      <Watch p={[1.62, 1.16, -0.42]} t={u} stopAt={2.4} s={1.1} />
      <CanvasPlane p={[0.2, 2.05, -1.2]} s={[1.9, 0.7]} px={[420, 160]} face draw={(c, W, H) => {
        c.clearRect(0, 0, W, H);
        c.fillStyle = `rgba(10,10,16,${0.8 * card})`; c.fillRect(0, 0, W, H);
        c.fillStyle = `rgba(230,224,208,${card})`; c.font = "900 62px Georgia, serif"; c.textAlign = "center";
        c.fillText("9 DAYS", W / 2, H * 0.68);
      }} />
      <HangLamp p={[1.4, 5.0, -1.0]} color="#ffd9a8" />
    </>
  );
};

/* ================= S8 — legacy, 61.20 – 73.48 ================= */
const K8 = K(CUTS[7], [
  { t: 0.0, pos: [3.0, 2.6, 4.0], look: [0.2, 1.4, -4.0], fov: 50 },
  { t: 5.0, pos: [2.0, 2.15, 1.8], look: [0.2, 1.45, -3.0], fov: 44 },
  { t: 9.0, pos: [0.9, 1.8, 0.2], look: [0.1, 1.5, -2.2], fov: 38 },
  { t: 12.28, pos: [0.32, 1.55, -0.5], look: [0.1, 1.5, -2.0], fov: 30 },
]);
const S8 = ({ t, f }: Ctx) => {
  const u = t - CUTS[7];
  const roll = seg(u, 0.5, 7.0, Easing.inOut(Easing.cubic));
  const close = seg(u, 1.0, 8.0, Easing.inOut(Easing.cubic));
  const gap = lerp(2.3, 0.18, close);
  const cartZ = lerp(-6.0, -2.2, roll);
  const sliver = seg(u, 9.8, 12.28, Easing.out(Easing.cubic));
  return (
    <>
      <Cam t={t} keys={K8} />
      <Lights warm="#b9c6da" />
      <Floor kind="tile" a="#141821" b="#0e1219" unit={3} w={30} d={60} />
      <WallDoor z={-12} W={30} kind="plain" a="#141821" b="#0e1219" base="#080910" />
      <SideWall x={-9} kind="plain" a="#11151d" b="#0c0f15" />
      {/* rail + remote cart */}
      <Box p={[0, 0.22, -4]} s={[0.7, 0.28, 16]} color="#1c2028" line={2} />
      <group position={[0, 0, cartZ]}>
        <Box p={[0, 0.7, 0]} s={[1.6, 0.4, 1.8]} color="#3a4048" line={3} />
        <Cyl p={[0, 1.08, 0]} rt={0.34} rb={0.42} h={0.3} color="#2c3138" line={3} />
        <Core p={[0, 1.24, 0]} r={0.46} heat={0.12} />
        <Shell p={[0, 1.72 + gap, 0]} s={0.98} />
        {sliver > 0.01 ? <Glow p={[0, 1.28, 0]} r={0.7 + 0.8 * sliver} color="rgba(140,200,255,1)" o={0.2 + 0.55 * sliver} /> : null}
      </group>
      {/* remote arm lowering the shell */}
      <Cyl p={[0, 4.2, cartZ]} rt={0.09} h={4.4} color="#5a6472" line={2} />
      <Box p={[0, 1.95 + gap, cartZ]} s={[0.9, 0.14, 0.9]} color="#6a7482" line={2} />
      <CanvasPlane p={[0, 1.3, cartZ + 1.15]} s={[1.5, 0.5]} px={[360, 130]} face draw={(c, W, H) => {
        c.fillStyle = `rgba(10,12,18,${0.84 * sliver})`; c.fillRect(0, 0, W, H);
        c.strokeStyle = `rgba(140,200,255,${sliver})`; c.lineWidth = 4; c.strokeRect(5, 5, W - 10, H - 10);
        c.fillStyle = `rgba(200,230,255,${sliver})`; c.font = "900 38px Georgia, serif"; c.textAlign = "center";
        c.fillText("SIRF EK SCREWDRIVER KA GAP", W / 2, H * 0.66);
      }} />
      {/* operator, far back behind a control line */}
      <Box p={[2.6, 0.5, 3.2]} s={[2.2, 1.0, 1.0]} color="#2f3844" line={3} />
      <CanvasPlane p={[2.6, 1.08, 3.22]} rot={[-Math.PI / 2, 0, 0]} s={[1.8, 0.5]} px={[360, 110]} draw={(c, W, H) => {
        c.fillStyle = "#1a2028"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#7fd0a0"; c.font = "700 26px Georgia, serif"; c.textAlign = "center"; c.fillText("REMOTE CONTROL", W / 2, H * 0.62);
      }} />
      <group position={[2.4, 0, 4.6]}>
        <Person p={[0, 0, 0]} h={3.1} look={operator} f={f} pose={{ mood: "deadpan", hunch: 0.12, arms: "hold", lookX: -0.5 }} />
      </group>
      <Box p={[0, 0.06, 1.0]} s={[12, 0.12, 0.14]} color="#c8a23a" line={2} />
      <Sign p={[-2.4, 3.2, -4.4]} s={[1.8, 0.55]} text="PAJARITO SITE" bg="#10141c" fg="#8fb8d8" size={48} frame="#0b0d1a" />
      <HangLamp p={[0, 5.6, -3.0]} color="#cfd8ea" />
    </>
  );
};

/* ================= captions ================= */
const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const idx = CAPTIONS.findIndex((c, i) => t >= c.a - 0.02 && t < (CAPTIONS[i + 1]?.a ?? 999) - 0.02);
  const g = CAPTIONS[Math.max(0, idx)];
  const sc = interpolate(t - g.a, [0, 0.12], [0.75, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(2.6)) });
  return <div style={{ position: "absolute", left: 30, right: 30, top: 880, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 88, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill", transform: `scale(${sc})`, textShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{g.text}</div>;
};

/* ================= MAIN COMPOSITION ================= */
export const DemonCore: React.FC = () => (
  <>
    <Audio src={staticFile("demon-core-voice.wav")} />
    <Scene start={CUTS[0]} end={CUTS[1]} first bg="#0b0c13">{c => <S1 {...c} />}</Scene>
    <Scene start={CUTS[1]} end={CUTS[2]} bg="#0d0e16">{c => <S2 {...c} />}</Scene>
    <Scene start={CUTS[2]} end={CUTS[3]} bg="#0a0b12">{c => <S3 {...c} />}</Scene>
    <Scene start={CUTS[3]} end={CUTS[4]} bg="#0b0c13">{c => <S4 {...c} />}</Scene>
    <Scene start={CUTS[4]} end={CUTS[5]} bg="#080910">{c => <S5 {...c} />}</Scene>
    <Scene start={CUTS[5]} end={CUTS[6]} bg="#0a0b12">{c => <S6 {...c} />}</Scene>
    <Scene start={CUTS[6]} end={CUTS[7]} bg="#07080f">{c => <S7 {...c} />}</Scene>
    <Scene start={CUTS[7]} end={CUTS[8]} bg="#080910">{c => <S8 {...c} />}</Scene>
    <Grade t={0} shaft={false} tint="rgba(120,180,255,.06)" />
    <AbsoluteFill style={{ background: "#05060c", opacity: 0.5 * seg(0, 71.6, 73.3), pointerEvents: "none" }} />
    <Captions />
  </>
);
