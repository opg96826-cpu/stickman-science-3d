// NUCLEAR BOY SCOUT — David Hahn, 1994. 9:16 720x1280 30fps, Hinglish VO.
// 8 scenes cut on sentence boundaries (CUTS). Restrained: no bodies, no gore —
// the danger reads as glowing powder, a slamming Geiger needle, a hazmat cleanup.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, Lights, Sign, seg, lerp, clamp, V3, Grade } from "../style/kit";
import { Floor, WallDoor, SideWall, Glow, Shelf } from "../style/props";
import { Cam, Key, FaceGroup, HangLamp } from "../style/extra";
import CAPTIONS from "../../public/nuclear-boy-scout-captions.json";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip";

/* cut list (seconds, from aligned sentence boundaries) */
const CUTS = [0, 15.32, 22.37, 30.76, 42.8, 53.68, 62.72, 75.7, 90.28];
export const DURATION = 2717;

/* ---------- continuity looks ---------- */
const david: Look = { skin: "#f0cdad", body: "#cfc8b8", outfit: "shirt", hair: "swept", hairColor: "#2a1a12", badge: "#c8a23a", shoe: "#1b1b2a" };
const mom: Look = { skin: "#ecc6a2", body: "#b9bcc4", outfit: "shirt", hair: "bob", hairColor: "#3a2a1e", shoe: "#1b1b2a" };
const officer: Look = { skin: "#e8c3a0", body: "#2f3a48", outfit: "suit", tie: "#6a2a1e", hair: "short", hairColor: "#241612", hat: "#1b2436", shoe: "#0b0d1a" };
const hazmat: Look = { skin: "#e8e0d0", body: "#eef0e6", outfit: "hoodie", hair: "none", hat: "#f2f4ea", shoe: "#1b1b2a" };

/* ---------- scene wrapper ---------- */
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

// wooden workbench
const Bench: React.FC<{ p: V3; w?: number; d?: number; top?: string; leg?: string }> = ({ p, w = 3.4, d = 1.6, top = "#6b4f34", leg = "#4a3624" }) => (
  <group position={p}>
    <Box p={[0, 1.0, 0]} s={[w, 0.18, d]} color={top} line={3} />
    <Box p={[-w / 2 + 0.16, 0.5, 0]} s={[0.2, 1.0, d - 0.1]} color={leg} line={2} />
    <Box p={[w / 2 - 0.16, 0.5, 0]} s={[0.2, 1.0, d - 0.1]} color={leg} line={2} />
    <Box p={[0, 0.5, -d / 2 + 0.12]} s={[w - 0.3, 0.9, 0.12]} color={leg} line={2} />
  </group>
);

// glass jar with glowing powder (contents tinted; halo in front so it is not occluded)
const Jar: React.FC<{ p: V3; s?: number; tint?: string; k?: number }> = ({ p, s = 1, tint = "#9fe6b8", k = 0.7 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.07, 0]} rt={0.29} rb={0.26} h={0.14} color="#43524a" line={2} />
    <Cyl p={[0, 0.5, 0]} rt={0.3} rb={0.28} h={0.72} color={tint} line={2} />
    <Cyl p={[0, 0.9, 0]} rt={0.32} h={0.14} color="#dcebe2" line={2} />
    <Cyl p={[0, 1.0, 0]} rt={0.22} h={0.09} color="#9aa79c" line={2} />
    <Cyl p={[0, 1.07, 0]} rt={0.29} h={0.08} color="#7f8a80" line={2} />
    <Glow p={[0, 0.52, 0.32]} r={1.0} color={tint} o={0.5 * k} />
  </group>
);

// shed reactor: glowing green core in a jar with a wire cage
const Reactor: React.FC<{ p: V3; heat: number }> = ({ p, heat }) => (
  <group position={p}>
    <Cyl p={[0, 0.07, 0]} rt={0.52} rb={0.48} h={0.16} color="#3b4c44" line={3} />
    <Cyl p={[0, 0.62, 0]} rt={0.5} rb={0.48} h={0.94} color="#57c98a" line={3} />
    <Cyl p={[0, 1.16, 0]} rt={0.53} rb={0.5} h={0.16} color="#dff0e6" line={2} />
    <Cyl p={[0, 1.3, 0]} rt={0.27} h={0.12} color="#9aa79c" line={2} />
    <Cyl p={[0, 1.4, 0]} rt={0.34} h={0.09} color="#7f8a80" line={2} />
    <Glow p={[0, 0.68, 0.64]} r={2.5} color="rgba(140,255,190,1)" o={0.28 + 0.22 * heat} />
    <Glow p={[0, 0.82, 0.72]} r={3.5} color="rgba(80,230,150,1)" o={0.12 + 0.16 * heat} />
    <Ball p={[0, 0.6, 0.52]} r={0.23} color="#bff0d4" ink={0.02} />
    {[0, 1, 2, 3].map((i) => {
      const a = (i * Math.PI) / 2;
      return <Box key={i} p={[Math.cos(a) * 0.5, 0.62, Math.sin(a) * 0.5]} s={[0.07, 1.0, 0.05]} color="#cfd6de" line={1} rot={[0, a, 0]} />;
    })}
    <Cyl p={[0.55, 0.95, 0.1]} rt={0.022} h={1.5} color="#b83a26" line={1} rot={[0.25, 0, 0.55]} />
    <Cyl p={[-0.5, 0.85, -0.1]} rt={0.022} h={1.2} color="#3a6fd8" line={1} rot={[-0.2, 0, -0.55]} />
  </group>
);

// bench gauge; `level` 0..1 drives the needle
const GeigerDial: React.FC<{ p: V3; level: number; s?: number; rot?: V3 }> = ({ p, level, s = 1, rot = [0, 0, 0] }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0.3, 0]} s={[0.9, 0.6, 0.4]} color="#cfc3a0" line={3} />
    <Box p={[0, 0.62, 0]} s={[0.94, 0.08, 0.44]} color="#b8ac8c" line={2} />
    <CanvasPlane p={[0, 0.32, 0.21]} s={[0.72, 0.46]} px={[320, 210]} frame="#3a2a1a" draw={(c, W, H) => {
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
    <Cyl p={[0.5, 0.3, 0.18]} rt={0.03} h={0.46} color="#8f98a3" line={1} rot={[0, 0, Math.PI / 2]} />
  </group>
);

// smoke detector (americium source)
const SmokeDetector: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.08, 0]} rt={0.5} rb={0.5} h={0.16} color="#e6e2d4" line={3} />
    <Cyl p={[0, 0.18, 0]} rt={0.42} h={0.06} color="#cfc9b8" line={2} />
    <Cyl p={[0, 0.24, 0]} rt={0.1} h={0.05} color="#b83a26" line={1} />
    <Glow p={[0, 0.2, 0]} r={0.8} color="rgba(150,240,190,1)" o={0.18} />
  </group>
);

// antique clock with radium dial
const Clock: React.FC<{ p: V3; s?: number; glow?: number }> = ({ p, s = 1, glow = 0.5 }) => (
  <group position={p} scale={s}>
    <Box p={[0, 0.42, 0]} s={[0.7, 0.84, 0.34]} color="#6b4f34" line={3} />
    <CanvasPlane p={[0, 0.46, 0.18]} s={[0.56, 0.56]} px={[256, 256]} draw={(c, W, H) => {
      const cx = W / 2, cy = H / 2, R = W * 0.46;
      c.fillStyle = "#1c1a16"; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      c.fillStyle = "#e8e0cc"; c.beginPath(); c.arc(cx, cy, R * 0.84, 0, 7); c.fill();
      c.strokeStyle = "#3a2a1a"; c.lineWidth = 6; c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.strokeStyle = "#3a2a1a"; c.lineWidth = 4; c.beginPath();
        c.moveTo(cx + Math.cos(a) * R * 0.66, cy + Math.sin(a) * R * 0.66);
        c.lineTo(cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); c.stroke();
      }
      c.strokeStyle = `rgba(150,240,190,${0.5 + glow})`; c.lineWidth = 8;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + R * 0.12, cy - R * 0.52); c.stroke();
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + R * 0.6, cy + R * 0.1); c.stroke();
      c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill();
    }} />
    <Glow p={[0, 0.46, 0.28]} r={0.9} color="rgba(150,240,190,1)" o={0.22 * glow} />
  </group>
);

// lantern mantle (thorium)
const Mantle: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.02, 0]} rt={0.16} h={0.05} color="#8a7a52" line={2} />
    <Ball p={[0, 0.22, 0]} r={0.17} color="#efe9d8" s={[1, 1.25, 1]} ink={0.03} />
    <Glow p={[0, 0.24, 0]} r={0.7} color="rgba(240,250,220,1)" o={0.16} />
  </group>
);

// battery (lithium)
const Battery: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.24, 0]} rt={0.14} h={0.48} color="#c8a23a" line={2} />
    <Cyl p={[0, 0.3, 0]} rt={0.145} h={0.16} color="#2a2a2a" line={1} />
    <Cyl p={[0, 0.5, 0]} rt={0.05} h={0.06} color="#cfd6de" line={1} />
  </group>
);

// scout sash on a board
const SashBoard: React.FC<{ p: V3; s?: [number, number] }> = ({ p, s = [1.5, 2.1] }) => (
  <CanvasPlane p={p} s={s} px={[420, 600]} frame="#2a2018" draw={(c, W, H) => {
    c.fillStyle = "#1a1d24"; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(-0.26);
    c.fillStyle = "#2f5a3a"; c.fillRect(-72, -H * 0.46, 144, H * 0.92);
    c.strokeStyle = "#0f1a12"; c.lineWidth = 8; c.strokeRect(-72, -H * 0.46, 144, H * 0.92);
    const cols = ["#c8a23a", "#d8d2c0", "#b83a26", "#3a6fd8", "#e5b43a", "#2f9e6a"];
    for (let i = 0; i < 6; i++) {
      c.fillStyle = cols[i % cols.length]; c.beginPath(); c.arc(0, -H * 0.31 + i * 64, 28, 0, 7); c.fill();
      c.strokeStyle = "#141414"; c.lineWidth = 4; c.stroke();
    }
    c.fillStyle = "#d8c27a"; c.beginPath(); c.arc(0, H * 0.3, 44, 0, 7); c.fill();
    c.strokeStyle = "#5a4a20"; c.lineWidth = 6; c.stroke();
    c.restore();
    c.fillStyle = "#e8e0c8"; c.font = "900 34px Inter, Arial"; c.textAlign = "center";
    c.fillText("EAGLE SCOUT", W / 2, H - 26);
  }} />
);

// atomic-energy merit badge (circle + orbits)
const AtomBadge: React.FC<{ p: V3; s?: number; faded?: number }> = ({ p, s = 1, faded = 0 }) => (
  <CanvasPlane p={p} s={[s, s]} px={[420, 420]} face draw={(c, W, H) => {
    c.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = W * 0.4;
    c.globalAlpha = 1 - 0.45 * faded;
    c.fillStyle = "#243a2a"; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    c.strokeStyle = "#c8a23a"; c.lineWidth = 12; c.stroke();
    for (let i = 0; i < 3; i++) {
      c.save(); c.translate(cx, cy); c.rotate((i * Math.PI) / 3);
      c.strokeStyle = "#9fe6b8"; c.lineWidth = 6;
      c.beginPath(); c.ellipse(0, 0, R * 0.7, R * 0.27, 0, 0, 7); c.stroke(); c.restore();
    }
    c.fillStyle = "#e8f8ee"; c.beginPath(); c.arc(cx, cy, 15, 0, 7); c.fill();
  }} />
);

// in-world info card
const Card: React.FC<{ p: V3; s: [number, number]; a: number; title?: string; value?: string; fg?: string; border?: string }> = ({ p, s, a, title, value, fg = "#cfe6ff", border = "#8fc7ff" }) => (
  <CanvasPlane p={p} s={s} px={[Math.round(s[0] * 220), Math.round(s[1] * 220)]} face draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.globalAlpha = a;
    c.fillStyle = "rgba(10,12,18,0.86)"; c.fillRect(0, 0, W, H);
    c.strokeStyle = border; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
    c.textAlign = "center"; c.fillStyle = fg;
    if (title) { c.font = "700 26px Inter, Arial"; c.fillText(title, W / 2, H * 0.36); }
    if (value) { c.font = "900 54px Inter, Arial"; c.fillText(value, W / 2, H * 0.78); }
  }} />
);

// cleanup truck
const Truck: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Box p={[0, 1.0, 0]} s={[3.2, 0.5, 1.7]} color="#3a4048" line={3} />
    <Box p={[2.05, 1.05, 0]} s={[1.4, 1.0, 1.55]} color="#4a5560" line={3} />
    <Box p={[2.75, 1.3, 0]} s={[0.06, 0.5, 1.2]} color="#9fc7e8" line={2} />
    <Cyl p={[-1.0, 0.32, 0.85]} rt={0.3} h={0.2} color="#0b0d12" line={2} rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[1.2, 0.32, 0.85]} rt={0.3} h={0.2} color="#0b0d12" line={2} rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[-1.0, 0.32, -0.85]} rt={0.3} h={0.2} color="#0b0d12" line={2} rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[1.2, 0.32, -0.85]} rt={0.3} h={0.2} color="#0b0d12" line={2} rot={[Math.PI / 2, 0, 0]} />
  </group>
);

/* ================= S1 — the shed, 0 – 15.32 ================= */
const K1 = K(CUTS[0], [
  { t: 0.0, pos: [0.0, 2.4, 9.6], look: [0.8, 1.8, -2.4], fov: 54 },
  { t: 4.2, pos: [0.3, 2.3, 7.6], look: [0.8, 1.75, -2.2], fov: 52 },
  { t: 8.6, pos: [1.2, 2.2, 6.0], look: [0.8, 1.7, -2.0], fov: 48 },
  { t: 12.6, pos: [2.2, 2.1, 5.0], look: [1.2, 1.6, -1.9], fov: 44 },
  { t: 15.32, pos: [2.9, 2.0, 4.3], look: [1.4, 1.55, -1.9], fov: 40 },
]);
const S1 = ({ t, f }: Ctx) => {
  const u = t - CUTS[0];
  const walk = seg(u, 0.4, 6.2, Easing.inOut(Easing.cubic));
  const title = seg(u, 6.4, 8.2, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K1} />
    <Lights warm="#b9c8de" />
    <Floor kind="plank" a="#3a2e22" b="#2e2418" unit={2.4} w={30} d={30} />
    <WallDoor z={-4.4} W={30} kind="wood" a="#33291f" b="#2a2118" base="#0a0d12" />
    <SideWall x={-7.5} kind="wood" a="#2e251c" b="#261e17" d={30} />
    <Shelf p={[-3.4, 0.3, -4.0]} w={2.8} rows={4} seed={4} wood="#5a422c" />
    {[-3.9, -3.3, -2.7].map((x, i) => <Jar key={i} p={[x, 1.62 + i * 0.02, -3.55]} s={0.7} tint={i % 2 ? "#9fe6b8" : "#9fc7e8"} k={0.7} />)}
    <Bench p={[0.2, 0, -2.2]} w={3.0} />
    <Jar p={[-0.4, 1.1, -2.2]} s={1.15} tint="#9fe6b8" k={1} />
    <Jar p={[0.5, 1.1, -2.2]} s={0.95} tint="#9fc7e8" k={0.9} />
    <Person p={[lerp(3.4, 1.9, walk), 0, -1.45]} h={2.9} look={david} f={f} pose={{ mood: "deadpan", walk: u * 7, speed: walk < 0.98 ? 0.7 : 0, hunch: 0.1, lookX: -0.4 }} />
    <HangLamp p={[0.6, 5.2, -2.4]} color="#ffd9a0" />
    <CanvasPlane p={[0, 3.5, -4.28]} s={[2.9, 0.8]} px={[640, 180]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.globalAlpha = title;
      c.fillStyle = "#10141c"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#8fc7ff"; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
      c.fillStyle = "#bfe0ff"; c.font = "900 52px Inter, Arial"; c.textAlign = "center";
      c.fillText("NUCLEAR BOY SCOUT", W / 2, H * 0.62);
    }} />
    <CanvasPlane p={[0, 2.62, -4.27]} s={[2.2, 0.42]} px={[440, 90]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.globalAlpha = title;
      c.fillStyle = "#9fc7e8"; c.font = "700 34px Inter, Arial"; c.textAlign = "center";
      c.fillText("1994 · MICHIGAN", W / 2, H * 0.68);
    }} />
  </>);
};

/* ================= S2 — the boy, 15.32 – 22.37 ================= */
const K2 = K(CUTS[1], [
  { t: 0.0, pos: [-0.4, 2.5, 5.2], look: [-1.1, 2.3, -3.9], fov: 50 },
  { t: 2.6, pos: [0.2, 2.4, 4.6], look: [-0.6, 2.25, -3.9], fov: 46 },
  { t: 5.4, pos: [1.3, 2.3, 3.8], look: [0.6, 2.0, -3.5], fov: 44 },
  { t: 7.05, pos: [1.7, 2.2, 3.2], look: [0.9, 1.9, -3.2], fov: 40 },
]);
const S2 = ({ t, f }: Ctx) => {
  const u = t - CUTS[1];
  const go = seg(u, 3.2, 6.6, Easing.inOut(Easing.cubic));
  return (<>
    <Cam t={t} keys={K2} />
    <Lights warm="#e0d0b4" />
    <Floor kind="plank" a="#3a2e22" b="#2e2418" unit={2.4} w={26} d={26} />
    <WallDoor z={-4.0} W={26} kind="wood" a="#33291f" b="#2a2118" base="#0c0f14" door={{ x: 0.8, w: 1.5, h: 3.2 }} />
    <SideWall x={-6.5} kind="wood" a="#2e251c" b="#261e17" d={26} />
    <SashBoard p={[-1.2, 2.3, -3.92]} />
    <Sign p={[-1.2, 3.62, -3.9]} s={[1.9, 0.42]} text="EAGLE SCOUT" bg="#141820" fg="#e8d8a0" size={46} />
    <group position={[1.9, 0, 0.3]}>
      {[0, 1, 2, 3].map((i) => <Box key={i} p={[0, 0.12 + i * 0.22, 0]} s={[0.9 - 0.05 * i, 0.2, 0.62]} color={["#3a6fd8", "#b83a26", "#2f9e6a", "#c8a23a"][i]} line={2} />)}
      <Box p={[0, 1.0, 0]} s={[1.0, 0.08, 0.7]} color="#5a4a36" line={2} />
    </group>
    <Person p={[lerp(1.9, 0.85, go), 0, lerp(-1.0, -3.1, go)]} h={2.9} look={david} f={f} pose={{ mood: "deadpan", walk: u * 6, speed: go > 0.02 && go < 0.98 ? 0.6 : 0, hunch: 0.08, lookX: 0.2 }} />
    <HangLamp p={[0.4, 5.0, -2.6]} color="#ffdca6" />
  </>);
};

/* ================= S3 — the badge, 22.37 – 30.76 ================= */
const K3 = K(CUTS[2], [
  { t: 0.0, pos: [0.7, 2.6, 4.8], look: [0, 2.25, -2.2], fov: 50 },
  { t: 4.0, pos: [0.3, 2.45, 4.0], look: [0, 2.25, -2.2], fov: 44 },
  { t: 8.39, pos: [0.12, 2.35, 3.2], look: [0, 2.25, -2.2], fov: 38 },
]);
const S3 = ({ t, f }: Ctx) => {
  const u = t - CUTS[2];
  const stamp = seg(u, 2.2, 3.2, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#d8c8a8" />
    <Floor kind="tile" a="#24201a" b="#1c1914" unit={2.4} w={26} d={26} />
    <WallDoor z={-3.4} W={26} kind="plain" a="#24201a" b="#1c1914" base="#12100c" />
    <group position={[0, 2.3, -2.2]}>
      <AtomBadge p={[0, 0, 0]} s={1.05} faded={0.3} />
      <Sign p={[0, 1.25, 0.01]} s={[2.0, 0.42]} text="ATOMIC ENERGY" bg="#141820" fg="#cfe8d8" size={44} />
      <CanvasPlane p={[0, -0.16, 0.06]} s={[1.7, 0.44]} rot={[0, 0, -0.1]} px={[420, 110]} draw={(c, W, H) => {
        c.clearRect(0, 0, W, H); c.globalAlpha = stamp;
        c.strokeStyle = "#d84a3a"; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20);
        c.fillStyle = "#d84a3a"; c.font = "900 48px Inter, Arial"; c.textAlign = "center";
        c.fillText("BAND · 1965", W / 2, H * 0.68);
      }} />
    </group>
    <Bench p={[1.9, 0, -1.4]} w={1.5} d={1.0} />
    <Box p={[1.9, 1.14, -1.4]} s={[1.1, 0.12, 0.8]} color="#7a2a1e" line={3} />
    <Box p={[1.9, 1.2, -1.4]} s={[1.0, 0.04, 0.72]} color="#e8e0cc" line={1} />
    <Sign p={[1.9, 2.55, -3.3]} s={[1.7, 0.4]} text="SCOUT HANDBOOK" bg="#1a1d24" fg="#d8c8a0" size={38} />
    <HangLamp p={[0.4, 4.8, -2.0]} color="#ffdca6" />
  </>);
};

/* ================= S4 — ingredients, 30.76 – 42.8 ================= */
const K4 = K(CUTS[3], [
  { t: 0.0, pos: [-3.8, 2.4, 4.8], look: [-2.5, 1.5, -1.6], fov: 50 },
  { t: 4.0, pos: [-1.8, 2.35, 4.8], look: [-0.85, 1.45, -1.6], fov: 50 },
  { t: 8.0, pos: [0.0, 2.35, 4.8], look: [0.85, 1.45, -1.6], fov: 50 },
  { t: 12.04, pos: [1.8, 2.35, 4.8], look: [2.5, 1.45, -1.6], fov: 50 },
]);
const S4 = ({ t, f }: Ctx) => {
  const u = t - CUTS[3];
  const lit = (i: number) => seg(u, 0.4 + i * 1.5, 1.2 + i * 1.5, Easing.out(Easing.cubic));
  const stations: [number, string, string][] = [
    [-2.5, "AMERICIUM", "rgba(150,240,190,1)"],
    [-0.85, "RADIUM", "rgba(150,240,190,1)"],
    [0.85, "THORIUM", "rgba(240,250,220,1)"],
    [2.5, "LITHIUM", "rgba(255,220,150,1)"],
  ];
  return (<>
    <Cam t={t} keys={K4} />
    <Lights warm="#d8d2c0" />
    <Floor kind="tile" a="#1c2026" b="#15181d" unit={2.4} w={30} d={26} />
    <WallDoor z={-3.6} W={30} kind="plain" a="#1c2026" b="#15181d" base="#0d1116" />
    <Bench p={[0, 0, -1.6]} w={7.4} d={1.8} />
    <group position={[-2.5, 1.1, -1.6]}>
      <SmokeDetector p={[0, 0, 0]} />
      <Sign p={[0, 0.86, 0.25]} s={[1.3, 0.34]} text="AMERICIUM" bg="#141820" fg="#9fe6b8" size={36} />
      <Glow p={[0, 0.2, 0.2]} r={1.2} color={stations[0][2]} o={0.28 * lit(0)} />
    </group>
    <group position={[-0.85, 1.1, -1.6]}>
      <Clock p={[0, 0, 0]} glow={0.4 + lit(1)} />
      <Sign p={[0, 1.02, 0.25]} s={[1.3, 0.34]} text="RADIUM" bg="#141820" fg="#9fe6b8" size={36} />
    </group>
    <group position={[0.85, 1.1, -1.6]}>
      <Mantle p={[0, 0, 0]} s={1.15} />
      <Sign p={[0, 0.86, 0.25]} s={[1.3, 0.34]} text="THORIUM" bg="#141820" fg="#e8f0d8" size={36} />
      <Glow p={[0, 0.24, 0.2]} r={1.0} color={stations[2][2]} o={0.24 * lit(2)} />
    </group>
    <group position={[2.5, 1.1, -1.6]}>
      <Battery p={[0, 0, 0]} s={1.15} />
      <Sign p={[0, 0.9, 0.25]} s={[1.3, 0.34]} text="LITHIUM" bg="#141820" fg="#ffe0a0" size={36} />
      <Glow p={[0, 0.24, 0.2]} r={1.0} color={stations[3][2]} o={0.22 * lit(3)} />
    </group>
    <Sign p={[0, 3.2, -3.4]} s={[2.6, 0.5]} text="INGREDIENTS" bg="#10141c" fg="#cfe6ff" size={46} />
    <HangLamp p={[0, 5.2, -2.4]} color="#ffdda8" />
  </>);
};

/* ================= S5 — the build, 42.8 – 53.68 ================= */
const K5 = K(CUTS[4], [
  { t: 0.0, pos: [1.8, 2.4, 5.6], look: [0.1, 1.7, -1.8], fov: 50 },
  { t: 4.5, pos: [0.8, 2.2, 4.8], look: [0.0, 1.6, -1.8], fov: 46 },
  { t: 10.88, pos: [0.4, 2.0, 4.0], look: [0.05, 1.5, -1.8], fov: 40 },
]);
const S5 = ({ t, f }: Ctx) => {
  const u = t - CUTS[4];
  const heat = 0.4 + 0.5 * seg(u, 1.0, 6.5, Easing.inOut(Easing.cubic));
  const needle = seg(u, 2.0, 8.6, Easing.inOut(Easing.cubic));
  return (<>
    <Cam t={t} keys={K5} />
    <Lights warm="#cfd8e6" />
    <Floor kind="plank" a="#342a20" b="#282017" unit={2.4} w={30} d={26} />
    <WallDoor z={-3.8} W={30} kind="wood" a="#33291f" b="#2a2118" base="#0e1218" door={{ x: -2.6, w: 1.4, h: 3.0 }} />
    <Bench p={[0.15, 0, -1.8]} w={3.4} d={1.8} />
    <Reactor p={[0.15, 1.09, -1.8]} heat={heat} />
    <Sign p={[0, 3.25, -3.7]} s={[2.3, 0.5]} text="BREEDER REACTOR" bg="#10141c" fg="#9fe6b8" size={42} />
    <Sign p={[0, 2.58, -3.68]} s={[1.9, 0.34]} text="SCIENCE PROJECT" bg="#141820" fg="#e8d8a0" size={32} />
    <Person p={[-0.85, 0, -1.9]} h={2.8} look={mom} f={f} pose={{ mood: "worry", hunch: 0.12, arms: "chest", lookX: 0.6, nerv: 0.3 }} />
    <GeigerDial p={[1.35, 1.12, -1.35]} level={0.08 + needle * 0.8} s={0.85} rot={[0, -0.45, 0]} />
    <Jar p={[-0.75, 1.1, -2.45]} s={0.7} tint="#9fc7e8" k={0.8} />
    <HangLamp p={[0.6, 5.0, -2.2]} color="#ffd9a0" />
  </>);
};

/* ================= S6 — the discovery, 53.68 – 62.72 ================= */
const K6a = K(CUTS[5], [
  { t: 0.0, pos: [3.0, 2.6, 5.6], look: [0, 1.7, -3.0], fov: 50 },
  { t: 4.2, pos: [2.6, 2.4, 3.8], look: [1.4, 1.5, -2.2], fov: 46 },
]);
const K6b = K(CUTS[5] + 4.4, [
  { t: 0.0, pos: [1.3, 1.95, 2.4], look: [0.1, 1.45, -1.4], fov: 40 },
  { t: 4.64, pos: [0.4, 1.8, 1.3], look: [0.05, 1.4, -1.35], fov: 32 },
]);
const S6 = ({ t, f }: Ctx) => {
  const u = t - CUTS[5];
  const close = u > 4.3;
  const needle = seg(u, 4.5, 5.5, Easing.out(Easing.cubic)) * (0.9 + 0.1 * Math.sin(u * 26));
  return (<>
    {close ? <Cam t={t} keys={K6b} /> : <Cam t={t} keys={K6a} />}
    <Lights warm={close ? "#cfd8ea" : "#8fa4c4"} />
    <Floor kind="plank" a="#2e2418" b="#241c12" unit={2.4} w={32} d={32} />
    <WallDoor z={-5.2} W={32} kind="wood" a="#2a2117" b="#221a12" base="#070a10" />
    <SideWall x={-8} kind="plain" a="#141820" b="#0e1218" d={32} />
    <group position={[0, 0, -3.2]}>
      <Box p={[0, 1.4, 0]} s={[3.4, 2.8, 2.6]} color="#4a3a28" line={3} />
      <Box p={[0, 2.85, 0]} s={[3.7, 0.2, 2.9]} color="#3a2e20" line={3} />
      <Box p={[0, 1.4, 1.32]} s={[3.0, 2.4, 0.06]} color="#241b12" line={2} />
      <Box p={[0, 1.3, 1.36]} s={[0.9, 1.9, 0.06]} color="#120e0a" line={2} />
      <Box p={[0.9, 1.72, 1.37]} s={[0.5, 0.4, 0.04]} color="#9fc7e8" line={1} />
    </group>
    <Box p={[3.6, 0.7, 0.2]} s={[2.4, 0.8, 1.3]} color="#1c2634" line={3} />
    <Box p={[3.6, 1.35, 0.2]} s={[1.2, 0.4, 1.1]} color="#243244" line={2} />
    <Glow p={[3.6, 1.62, 0.2]} r={2.6} color="rgba(255,70,70,1)" o={0.35 + 0.3 * Math.sin(u * 12)} />
    <Person p={[2.0, 0, -1.6]} h={2.9} look={officer} f={f} pose={{ mood: "deadpan", arms: "point", armR: [0.7, 0.6], lookX: -0.6 }} />
    <Bench p={[0, 0, -1.2]} w={1.4} d={1.0} />
    <GeigerDial p={[0, 1.09, -1.2]} level={0.05 + needle} s={1.15} rot={[0, -0.3, 0]} />
    <Sign p={[-1.9, 2.5, -5.0]} s={[1.9, 0.5]} text="RADIATION" bg="#180f10" fg="#ff8f6a" size={46} />
    <HangLamp p={[0.2, 5.2, -2.4]} color="#9fb4d8" />
  </>);
};

/* ================= S7 — the cleanup, 62.72 – 75.7 ================= */
const K7 = K(CUTS[6], [
  { t: 0.0, pos: [1.4, 2.7, 7.4], look: [-0.5, 1.6, -3.8], fov: 50 },
  { t: 5.0, pos: [0.9, 2.35, 6.6], look: [-0.4, 1.45, -3.6], fov: 46 },
  { t: 12.98, pos: [0.4, 2.1, 5.8], look: [-0.3, 1.35, -3.4], fov: 42 },
]);
const S7 = ({ t, f }: Ctx) => {
  const u = t - CUTS[6];
  const roll = seg(u, 0.6, 6.5, Easing.inOut(Easing.cubic));
  const card = seg(u, 5.0, 6.6, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K7} />
    <Lights warm="#a8b4c6" />
    <Floor kind="tile" a="#1a1e24" b="#12161b" unit={3} w={34} d={40} />
    <WallDoor z={-8} W={34} kind="plain" a="#1a1e24" b="#12161b" base="#0b0f14" />
    <SideWall x={-9} kind="plain" a="#161a20" b="#10141a" d={34} />
    <group position={[lerp(-3.6, -0.9, roll), 0, -6.2]} rotation={[0, 0.55, 0]}>
      <Truck p={[0, 0, 0]} s={1.0} />
      <Box p={[0.4, 1.55, 0]} s={[2.0, 0.9, 1.4]} color="#4a3a28" line={3} rot={[0, 0, 0.12]} />
      <Box p={[1.2, 1.95, 0]} s={[0.9, 0.5, 1.1]} color="#3a2e20" line={2} rot={[0, 0, -0.3]} />
      <Box p={[-0.5, 2.0, 0]} s={[1.0, 0.4, 1.0]} color="#5a4a34" line={2} rot={[0, 0, 0.2]} />
    </group>
    <Person p={[-1.35, 0, -2.8]} h={2.9} look={hazmat} f={f} pose={{ mood: "deadpan", arms: "point", armR: [0.6, 0.5], lookX: 0.5 }} />
    <Person p={[-0.25, 0, -2.15]} h={2.8} look={hazmat} f={f} pose={{ mood: "deadpan", arms: "hold", lookX: 0.3 }} />
    <Sign p={[0.8, 3.1, -4.8]} s={[1.7, 0.5]} text="SUPERFUND SITE" bg="#180f10" fg="#ffb08a" size={40} />
    <Sign p={[0.8, 2.4, -4.78]} s={[1.4, 0.36]} text="EPA · NRC" bg="#10141c" fg="#9fc7e8" size={34} />
    <Card p={[0.95, 1.9, -3.2]} s={[1.35, 0.75]} a={card} title="SAFAI KHARCHA" value="$60,000" />
    <HangLamp p={[0, 6.2, -3.2]} color="#cfd8ea" />
  </>);
};

/* ================= S8 — legacy, 75.7 – 90.28 ================= */
const K8 = K(CUTS[7], [
  { t: 0.0, pos: [2.6, 2.2, 4.4], look: [0, 1.0, -2.0], fov: 48 },
  { t: 5.0, pos: [1.2, 1.6, 2.4], look: [0, 0.7, -1.6], fov: 42 },
  { t: 10.0, pos: [0.5, 1.1, 1.2], look: [0, 0.55, -1.4], fov: 36 },
  { t: 14.58, pos: [0.3, 0.95, 1.0], look: [0, 0.6, -1.4], fov: 34 },
]);
const S8 = ({ t, f }: Ctx) => {
  const u = t - CUTS[7];
  const badgeIn = seg(u, 4.5, 6.2, Easing.out(Easing.cubic));
  const card = seg(u, 8.5, 10.0, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#c8b8a0" />
    <Floor kind="plank" a="#4a3a28" b="#3a2e20" unit={3} w={40} d={40} />
    {[[-6, -9, 4.6], [-4.2, -10, 5.6], [5.0, -9.5, 5.0], [6.4, -11, 4.2], [-7.4, -12, 6.0]].map(([x, z, h], i) => (
      <Box key={i} p={[x, h / 2, z]} s={[1.2, h, 1.2]} color="#22261e" line={2} />
    ))}
    {/* faint footprint of the lost shed */}
    <Box p={[0, 0.03, -2.2]} s={[3.6, 0.06, 2.8]} color="#3a2e20" line={1} />
    <Box p={[0, 0.2, -1.4]} s={[0.55, 0.4, 0.35]} color="#4a3c2c" line={2} />
    <AtomBadge p={[0, 0.6, -1.15]} s={0.42} faded={0.45} />
    <Glow p={[0, 0.62, -1.05]} r={1.1} color="rgba(200,230,255,1)" o={0.15 + 0.2 * badgeIn} />
    <Sign p={[-2.4, 2.2, -3.2]} s={[1.6, 0.4]} text="2016 · 39" bg="#10141c" fg="#cfe6ff" size={36} />
    <Card p={[0, 2.3, -3.4]} s={[2.0, 0.62]} a={card} title="SIRF EK BADGE" value="" />
    <HangLamp p={[0, 5.6, -2.8]} color="#ffd9a8" />
  </>);
};

/* ================= captions ================= */
const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const idx = CAPTIONS.findIndex((c, i) => t >= c.a - 0.02 && t < (CAPTIONS[i + 1]?.a ?? 999) - 0.02);
  const g = CAPTIONS[Math.max(0, idx)];
  const sc = interpolateLocal(t - g.a);
  return <div style={{ position: "absolute", left: 28, right: 28, top: 880, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 78, lineHeight: 1.06, color: "#fff", WebkitTextStroke: "11px #000", paintOrder: "stroke fill", transform: `scale(${sc})`, textShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{g.text}</div>;
};
function interpolateLocal(d: number) {
  const k = clamp(d / 0.12);
  const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  return 0.75 + 0.25 * (d <= 0 ? 0 : back);
}

/* ================= overlays ================= */
const Strobe: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  if (t < CUTS[5] || t > CUTS[5] + 4.4) return null;
  const p = Math.sin((t - CUTS[5]) * 9);
  const k = Math.max(0, p);
  return <AbsoluteFill style={{ background: p > 0 ? "#ff2d2d" : "#2d6bff", opacity: 0.15 * k, mixBlendMode: "screen", pointerEvents: "none" }} />;
};
const FadeOut: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  return <AbsoluteFill style={{ background: "#05060c", opacity: clamp((t - 88.7) / 1.5), pointerEvents: "none" }} />;
};

/* ================= MAIN ================= */
export const NuclearBoyScout: React.FC = () => (
  <>
    <Audio src={staticFile("nuclear-boy-scout-voice.wav")} />
    <Scene start={CUTS[0]} end={CUTS[1]} first bg="#0a0d12">{c => <S1 {...c} />}</Scene>
    <Scene start={CUTS[1]} end={CUTS[2]} bg="#101319">{c => <S2 {...c} />}</Scene>
    <Scene start={CUTS[2]} end={CUTS[3]} bg="#12100c">{c => <S3 {...c} />}</Scene>
    <Scene start={CUTS[3]} end={CUTS[4]} bg="#0d1116">{c => <S4 {...c} />}</Scene>
    <Scene start={CUTS[4]} end={CUTS[5]} bg="#0e1218">{c => <S5 {...c} />}</Scene>
    <Scene start={CUTS[5]} end={CUTS[6]} bg="#070a10">{c => <S6 {...c} />}</Scene>
    <Scene start={CUTS[6]} end={CUTS[7]} bg="#0b0f14">{c => <S7 {...c} />}</Scene>
    <Scene start={CUTS[7]} end={CUTS[8]} bg="#0a0d12">{c => <S8 {...c} />}</Scene>
    <Grade t={0} shaft={false} tint="rgba(120,180,255,.05)" />
    <Strobe />
    <FadeOut />
    <Captions />
  </>
);