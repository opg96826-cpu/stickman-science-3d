// THE ELEPHANT'S FOOT — Chernobyl 1986. 9:16 720x1280 30fps, Hinglish VO.
// 8 scenes cut on sentence boundaries (CUTS). Restrained: no bodies, no gore —
// the danger reads as a glowing corium mass, a pegged dosimeter, a remote photo.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane } from "../style/toon";
import { Look } from "../style/puppet";
import { Person, Lights, Sign, seg, lerp, clamp, V3, Grade, Clock } from "../style/kit";
import { Floor, WallDoor, SideWall, Glow, Dust, Shaft } from "../style/props";
import { Cam, Key, HangLamp, Stars } from "../style/extra";
import CAPTIONS from "../../public/chernobyl-captions.json";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip";

/* cut list (seconds, from aligned sentence boundaries) */
const CUTS = [0, 10.4, 24.71, 36.18, 47.4, 56.46, 65.1, 75.48, 82.68];
export const DURATION = 2481;

/* ---------- continuity looks ---------- */
const worker: Look = { skin: "#e6d3ba", body: "#5a6472", outfit: "hoodie", hair: "short", hairColor: "#2a1a12", hat: "#e8c73a", shoe: "#1b1b2a" };
const worker2: Look = { skin: "#e2c9ac", body: "#6b5a48", outfit: "hoodie", hair: "short", hairColor: "#1f150f", hat: "#e8c73a", shoe: "#1b1b2a" };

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
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#fff3e0", opacity: 1 - clamp(f / 7) }} /> : null}
    </AbsoluteFill>
  );
};

const K = (t0: number, ks: Key[]): Key[] => ks.map((k) => ({ ...k, t: k.t + t0 }));

/* ================= shared props ================= */

// radiation trefoil on a warning board
const Trefoil: React.FC<{ p: V3; s?: number; glow?: number }> = ({ p, s = 1, glow = 0.5 }) => (
  <group position={p} scale={s}>
    <Box p={[0, 0, -0.04]} s={[1.5, 1.5, 0.12]} color="#14140c" line={3} />
    <CanvasPlane p={[0, 0, 0.03]} s={[1.3, 1.3]} px={[256, 256]} draw={(c, W, H) => {
      const cx = W / 2, cy = H / 2, R = W * 0.42;
      c.clearRect(0, 0, W, H);
      c.fillStyle = "#e8c73a"; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      c.fillStyle = "#141414";
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
        c.beginPath(); c.arc(cx, cy, R * 0.44, a - Math.PI / 6, a + Math.PI / 6); c.arc(cx, cy, R * 0.13, a + Math.PI / 6, a - Math.PI / 6, true); c.closePath(); c.fill();
      }
      c.beginPath(); c.arc(cx, cy, R * 0.13, 0, 7); c.fill();
    }} />
    <Glow p={[0, 0, 0.35]} r={1.5} color="rgba(255,220,90,1)" o={0.2 * glow} />
  </group>
);

// the Elephant's Foot: leaning, warty corium mass (base at y=0)
const Foot: React.FC<{ p: V3; heat?: number; s?: number }> = ({ p, heat = 1, s = 1 }) => (
  <group position={p} scale={s}>
    <Ball p={[0, 0.62, 0]} r={0.95} color="#2b2622" s={[1.14, 0.98, 1.02]} ink={0.05} />
    <Ball p={[-0.55, 0.5, 0.25]} r={0.4} color="#332c26" ink={0.04} />
    <Ball p={[0.62, 0.72, -0.12]} r={0.44} color="#312a24" ink={0.04} />
    <Ball p={[0.12, 0.34, 0.62]} r={0.4} color="#332c26" ink={0.04} />
    <Cyl p={[0.15, 1.28, 0.16]} rt={0.42} rb={0.64} h={1.15} color="#2b2622" line={2} rot={[-0.55, 0, 0.1]} />
    <Ball p={[0.35, 1.98, 0.62]} r={0.54} color="#332c26" s={[1.0, 0.96, 1.06]} ink={0.05} />
    <Ball p={[0.52, 2.2, 0.98]} r={0.28} color="#2b2622" ink={0.04} />
    {/* hot cracks */}
    <Box p={[0.0, 0.72, 0.94]} s={[0.5, 0.06, 0.05]} color="#ff7a2e" line={0} />
    <Box p={[0.5, 1.35, 0.72]} s={[0.32, 0.05, 0.05]} color="#ffa24a" line={0} rot={[0, 0, -0.5]} />
    <Box p={[-0.4, 0.95, 0.55]} s={[0.26, 0.05, 0.05]} color="#ff7a2e" line={0} rot={[0, 0, 0.7]} />
    <Glow p={[0.25, 1.3, 0.6]} r={2.4} color="rgba(255,110,40,1)" o={0.16 + 0.22 * heat} />
    <Glow p={[0.3, 1.75, 0.9]} r={3.4} color="rgba(255,80,30,1)" o={0.07 + 0.12 * heat} />
    <Glow p={[0.1, 0.5, 0.95]} r={1.5} color="rgba(140,255,190,1)" o={0.07 * heat} />
  </group>
);

// a pouring chute in the wall (lava source)
const Chute: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot }) => (
  <group position={p} rotation={rot}>
    <Cyl p={[0, 0, 0]} rt={0.5} rb={0.44} h={2.4} color="#3a4048" line={3} />
    <Cyl p={[0, -1.1, 0]} rt={0.44} rb={0.4} h={0.4} color="#2a3038" line={2} />
    <Glow p={[0, -1.0, 0]} r={1.4} color="rgba(255,140,60,1)" o={0.5} />
  </group>
);

// molten cataract from the core into the basement
const LavaStream: React.FC<{ p: V3; prog: number; u: number }> = ({ p, prog, u }) => {
  const n = 12, parts: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    if (k > prog) continue;
    parts.push(<Ball key={i} p={[0, lerp(4.4, 0.5, k), lerp(-0.2, 0.7, k)]} r={0.16 + 0.1 * Math.sin(k * 9 + u * 6)} color="#ff8a3a" ink={0.02} />);
  }
  return <group position={p}>{parts}<Glow p={[0, 2.4, 0.35]} r={2.8} color="rgba(255,120,40,1)" o={0.26 * prog} /></group>;
};

// reactor core mid-melt (S3)
const Core: React.FC<{ u: number }> = ({ u }) => {
  const heat = seg(u, 0.6, 5.5, Easing.inOut(Easing.cubic));
  const rods = [-1.6, -0.8, 0, 0.8, 1.6];
  return (<>
    <Box p={[0, 3.2, -3.0]} s={[8.6, 6.6, 0.5]} color="#1d222a" line={3} />
    <Box p={[-4.4, 3.0, -1.0]} s={[0.5, 6.0, 4.2]} color="#191e25" line={2} />
    <Box p={[4.4, 3.0, -1.0]} s={[0.5, 6.0, 4.2]} color="#191e25" line={2} />
    <Box p={[0, 5.7, -0.6]} s={[8.7, 0.6, 4.8]} color="#252b34" line={3} />
    {rods.map((x, i) => {
      const hot = i === 1 || i === 2 ? heat : heat * 0.4;
      const bend = (i === 1 ? 1 : i === 2 ? 0.7 : 0) * heat;
      const col = hot > 0.55 ? "#ffcf8a" : "#8a97a6";
      return (<group key={i} position={[x, 0, 0.1]}>
        <Cyl p={[0, 2.7, 0]} rt={0.22} rb={0.24} h={5.4} color={col} line={2} />
        <Glow p={[0, 3.4, 0.35]} r={1.7} color="rgba(255,180,90,1)" o={0.32 * hot} />
        <Ball p={[0.12 * bend, 5.4 - 1.3 * bend, 0.15]} r={0.26} color={col} ink={0.03} />
      </group>);
    })}
    {[0, 1, 2].map((i) => <Ball key={"d" + i} p={[0.8 - i * 0.8, lerp(5.0, 0.7, (u * 0.5 + i * 0.33) % 1), 0.45]} r={0.11} color="#ffb15a" ink={0.02} />)}
    <Box p={[0, 0.3, 0.5]} s={[6.6, 0.6, 3.8]} color="#3a1f14" line={2} />
    <Ball p={[0, 0.5, 0.5]} r={1.5} color="#ff7a2e" s={[2.4, 0.5, 1.7]} ink={0.02} />
    <Glow p={[0, 0.6, 0.7]} r={4.2} color="rgba(255,120,40,1)" o={0.3 + 0.2 * heat} />
  </>);
};

// bench gauge; `level` 0..1 drives the needle
const Gauge: React.FC<{ p: V3; level: number; s?: number; rot?: V3; big?: boolean }> = ({ p, level, s = 1, rot = [0, 0, 0], big }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0.32, 0]} s={[0.94, 0.64, 0.42]} color="#cfc3a0" line={3} />
    <Box p={[0, 0.66, 0]} s={[0.98, 0.08, 0.46]} color="#b8ac8c" line={2} />
    <CanvasPlane p={[0, 0.34, 0.22]} s={[0.76, 0.5]} px={[340, 224]} frame="#3a2a1a" draw={(c, W, H) => {
      c.fillStyle = "#efe6cf"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#2f4a2a"; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, H - 12);
      const cx = W / 2, cy = H * 0.78, R = H * 0.58;
      c.strokeStyle = "#7a2a1e"; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, R, Math.PI, 2 * Math.PI); c.stroke();
      // RED zone on the right = high
      c.strokeStyle = "#c0281c"; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, R - 6, Math.PI * 1.5, 2 * Math.PI); c.stroke();
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI, r1 = R - 8, r2 = R + (i % 4 === 0 ? 9 : 0);
        c.strokeStyle = "#1c2a1c"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
      }
      const ang = Math.PI + clamp(level) * Math.PI;
      c.strokeStyle = "#1c2a1c"; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ang) * R * 0.9, cy + Math.sin(ang) * R * 0.9); c.stroke();
      c.fillStyle = "#8f2a1e"; c.beginPath(); c.arc(cx, cy, 8, 0, 7); c.fill();
      c.fillStyle = "#2f4a2a"; c.font = "700 20px Georgia, serif"; c.textAlign = "center"; c.fillText("R / h", cx, H - 10);
      if (big) { c.fillStyle = "#c0281c"; c.font = "900 26px Inter, Arial"; c.fillText("MAX", cx, H * 0.24); }
    }} />
    <Cyl p={[0.52, 0.32, 0.2]} rt={0.03} h={0.48} color="#8f98a3" line={1} rot={[0, 0, Math.PI / 2]} />
  </group>
);

// in-world info card
const Card: React.FC<{ p: V3; s: [number, number]; a: number; title?: string; value?: string; fg?: string; border?: string; rot?: V3 }> = ({ p, s, a, title, value, fg = "#ffd9a0", border = "#ff9a4a", rot }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 220), Math.round(s[1] * 220)]} face draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.globalAlpha = a;
    c.fillStyle = "rgba(12,8,6,0.9)"; c.fillRect(0, 0, W, H);
    c.strokeStyle = border; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
    c.textAlign = "center"; c.fillStyle = fg;
    if (title) { c.font = "700 26px Inter, Arial"; c.fillText(title, W / 2, H * 0.36); }
    if (value) { c.font = "900 58px Inter, Arial"; c.fillText(value, W / 2, H * 0.8); }
  }} />
);

// big digital countdown clock (basement stand)
const Timer: React.FC<{ p: V3; a: number; secs: number }> = ({ p, a, secs }) => {
  const mm = Math.floor(secs / 60), ss = Math.floor(secs % 60);
  return (
    <CanvasPlane p={p} s={[1.2, 0.5]} px={[400, 160]} face frame="#3a2a1a" draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.globalAlpha = a;
      c.fillStyle = "#0c0e12"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#7a2a1e"; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
      c.fillStyle = "#ff5a3a"; c.font = "900 96px Inter, monospace"; c.textAlign = "center";
      c.fillText(`${mm}:${ss.toString().padStart(2, "0")}`, W / 2, H * 0.72);
    }} />
  );
};

// remote camera trolley (S6)
const Trolley: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Box p={[0, 0.5, 0]} s={[1.7, 0.24, 1.0]} color="#2b3440" line={3} />
    <Box p={[-0.7, 0.66, 0]} s={[0.12, 0.5, 0.94]} color="#39424e" line={2} />
    <Box p={[0.7, 0.66, 0]} s={[0.12, 0.5, 0.94]} color="#39424e" line={2} />
    {[[-0.62, 0.62], [0.62, 0.62], [-0.62, -0.62], [0.62, -0.62]].map(([x, z], i) => (
      <Cyl key={i} p={[x, 0.34, z]} rt={0.26} h={0.16} color="#0b0d12" line={2} rot={[Math.PI / 2, 0, 0]} />
    ))}
    <Box p={[0, 0.62, 0.06]} s={[0.52, 0.36, 0.4]} color="#1b1b2a" line={2} />
    <Cyl p={[0, 0.64, 0.32]} rt={0.15} h={0.34} color="#2b3350" line={2} rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[0, 0.64, 0.5]} rt={0.09} h={0.12} color="#cfd6de" line={1} rot={[Math.PI / 2, 0, 0]} />
    <Box p={[-0.18, 0.86, 0]} s={[0.2, 0.14, 0.16]} color="#d8d8e0" line={1} />
  </group>
);

// exterior reactor hall with stacks
const Plant: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Box p={[0, 3.4, 0]} s={[11, 6.8, 4.2]} color="#2a323c" line={4} />
    <Box p={[0, 7.1, 0]} s={[11.4, 0.8, 4.6]} color="#222932" line={3} />
    {[-4.6, -2.3, 0, 2.3, 4.6].map((x) => <Box key={x} p={[x, 3.4, 2.15]} s={[0.5, 6.4, 0.16]} color="#39424e" line={2} />)}
    {[[-2.6, 1.4], [0.4, 0.6], [3.0, 2.1]].map(([x, y], i) => <Box key={i} p={[x, y + 2.4, 2.2]} s={[0.9, 0.7, 0.05]} color="#ffcf6a" line={1} opacity={0.85} />)}
    {[-4.2, 0, 4.2].map((x, i) => (
      <group key={i} position={[x, 0, -0.8]}>
        <Cyl p={[0, 5.2, 0]} rt={0.55} rb={0.75} h={10.4} color="#39424e" line={3} />
        <Ball p={[0, 10.5, 0]} r={0.34} color="#c0281c" ink={0.03} />
        <Glow p={[0, 10.6, 0]} r={1.3} color="rgba(255,60,40,1)" o={0.35} />
      </group>
    ))}
    <Sign p={[0, 4.4, 2.24]} s={[2.6, 0.55]} text="REACTOR 4" bg="#180f10" fg="#ffb08a" size={44} />
  </group>
);

// New Safe Confinement arch (half-tube sliding over the hall)
const Arch: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0, 0]} rt={6.3} rb={6.3} h={13} color="#5c6a7a" line={3} rot={[Math.PI / 2, 0, 0]} />
    {[-5.4, -3.0, -0.6, 1.8, 4.2].map((z) => <Cyl key={z} p={[0, 0, z]} rt={6.36} rb={6.36} h={0.34} color="#48545f" line={2} rot={[Math.PI / 2, 0, 0]} />)}
    <Glow p={[0, 0.4, 6.6]} r={3.2} color="rgba(150,200,255,1)" o={0.12} />
  </group>
);

// symbolic atom
const Atom: React.FC<{ p: V3; s?: number; k?: number }> = ({ p, s = 1, k = 1 }) => (
  <CanvasPlane p={p} s={[s, s]} px={[512, 512]} additive face draw={(c, W, H) => {
    c.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R = W * 0.4;
    c.globalAlpha = clamp(k);
    c.strokeStyle = "#7fd6ff"; c.lineWidth = 9;
    for (let i = 0; i < 3; i++) { c.save(); c.translate(cx, cy); c.rotate((i * Math.PI) / 3); c.beginPath(); c.ellipse(0, 0, R * 0.86, R * 0.32, 0, 0, 7); c.stroke(); c.restore(); }
    c.fillStyle = "#bff0d4"; c.beginPath(); c.arc(cx, cy, W * 0.055, 0, 7); c.fill();
    c.fillStyle = "rgba(160,230,255,0.9)"; c.beginPath(); c.arc(cx, cy, W * 0.14, 0, 7); c.fill();
  }} />
);

/* ================= S1 — the object, 0 – 10.4 ================= */
const K1 = K(CUTS[0], [
  { t: 0.0, pos: [0.15, 2.7, 7.2], look: [0, 1.35, -3.4], fov: 56 },
  { t: 4.2, pos: [0.1, 2.4, 5.8], look: [0, 1.32, -3.4], fov: 52 },
  { t: 8.0, pos: [0.05, 2.05, 5.0], look: [0, 1.3, -3.42], fov: 48 },
  { t: 10.4, pos: [0.0, 1.95, 4.6], look: [0, 1.3, -3.44], fov: 45 },
]);
const S1 = ({ t, f }: Ctx) => {
  const u = t - CUTS[0];
  const title = seg(u, 4.4, 6.4, Easing.out(Easing.cubic));
  const heat = 0.55 + 0.35 * Math.sin(u * 2.4);
  return (<>
    <Cam t={t} keys={K1} />
    <Lights warm="#9fb0c8" />
    <Floor kind="tile" a="#181c22" b="#101319" unit={3} w={34} d={34} />
    <WallDoor z={-6} W={34} kind="plain" a="#1d222a" b="#15191f" base="#06080c" />
    <SideWall x={-8} kind="plain" a="#1a1f26" b="#12161b" d={34} />
    <Box p={[0, 0.1, -3.4]} s={[3.4, 0.22, 2.8]} color="#232830" line={2} />
    <Foot p={[0, 0.2, -3.4]} heat={heat} />
    <Trefoil p={[-1.7, 2.55, -5.9]} s={0.9} glow={0.6} />
    <Shaft p={[-1.6, 1.6, -2.4]} s={[1.6, 5.4]} rot={[0.1, 0, 0.16]} color="150,190,245" o={0.14} />
    <Dust t={t * 0.6} n={16} area={[8, 5, 8]} color="rgba(180,200,230,.5)" />
    <HangLamp p={[1.4, 5.4, -2.6]} color="#a8c0e0" o={0.7} />
    <CanvasPlane p={[0, 3.74, -5.92]} s={[3.2, 0.8]} px={[640, 170]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.globalAlpha = title;
      c.fillStyle = "#0c0e14"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#7fd6ff"; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
      c.fillStyle = "#cfeaff"; c.font = "900 48px Inter, Arial"; c.textAlign = "center";
      c.fillText("THE ELEPHANT'S FOOT", W / 2, H * 0.62);
    }} />
    <CanvasPlane p={[0, 3.22, -5.91]} s={[3.0, 0.42]} px={[720, 90]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.globalAlpha = title;
      c.fillStyle = "#ffb08a"; c.font = "700 34px Inter, Arial"; c.textAlign = "center";
      c.fillText("1986 · CHERNOBYL", W / 2, H * 0.68);
    }} />
  </>);
};

/* ================= S2 — the accident, 10.4 – 24.71 ================= */
const K2 = K(CUTS[1], [
  { t: 0.0, pos: [0.5, 4.2, 16.5], look: [0, 4.4, -6.6], fov: 50 },
  { t: 4.2, pos: [0.3, 4.0, 14.5], look: [0, 4.7, -6.6], fov: 48 },
  { t: 8.2, pos: [0.2, 3.7, 12.8], look: [0, 5.0, -6.5], fov: 46 },
  { t: 14.31, pos: [0.0, 3.4, 11.4], look: [0, 5.4, -6.4], fov: 44 },
]);
const S2 = ({ t }: Ctx) => {
  const u = t - CUTS[1];
  const boom = seg(u, 8.8, 9.6, Easing.out(Easing.cubic));
  const rise = seg(u, 9.0, 14.0, Easing.out(Easing.quad));
  return (<>
    <Cam t={t} keys={K2} impacts={[[8.9, 0.3]]} fovKick={[8.9]} />
    <Lights warm="#b8c4d8" />
    <Stars p={[0, 4.2, -10]} s={[46, 18]} t={t} top="#03040a" bottom="#10182a" n={150} />
    <Floor kind="tile" a="#1a1e18" b="#12160f" unit={3.2} w={60} d={60} />
    <Plant p={[0, 0, -6.5]} />
    {/* steam / fire plume */}
    {/* smoke column */}
    {[0, 1, 2, 3].map((i) => {
      const yy = 7.4 + rise * (2.6 + i * 0.9);
      const rr = (0.7 + 0.45 * i) * (0.35 + 0.65 * boom);
      return <Ball key={"s" + i} p={[Math.sin(i * 1.9) * 0.35, yy, -0.6]} r={rr} color={i < 2 ? "#4a4f57" : "#3a3f47"} ink={0.02} />;
    })}
    {/* fireball */}
    <Ball p={[0, 7.5 + 0.7 * rise, 0]} r={0.6 + 0.8 * boom} color="#ff9a3a" ink={0.02} />
    <Ball p={[0.2, 7.65 + 0.7 * rise, 0.25]} r={0.35 + 0.45 * boom} color="#ffd08a" ink={0.02} />
    <Glow p={[0, 7.8 + 0.7 * rise, 0.3]} r={4.4} color="rgba(255,140,60,1)" o={0.55 * boom} />
    {/* flung debris */}
    {[0, 1, 2, 3].map((i) => (
      <Box key={i} p={[Math.sin(i * 1.7) * (1.4 + 2.6 * rise), 6.6 + rise * 3.4 - rise * rise * 4.0, -0.6 + Math.cos(i * 2.3) * 1.1]} s={[0.35, 0.22, 0.28]} color="#2a323c" line={2} rot={[rise * 6 * i, rise * 5, rise * 4]} />
    ))}
    <Sign p={[0, 2.6, -4.05]} s={[3.2, 0.62]} text="26 APRIL 1986" bg="#10141c" fg="#cfe6ff" size={46} />
  </>);
};

/* ================= S3 — the fuel melts, 24.71 – 36.18 ================= */
const K3 = K(CUTS[2], [
  { t: 0.0, pos: [0.6, 4.6, 6.4], look: [0, 3.4, -0.6], fov: 52 },
  { t: 4.5, pos: [0.4, 3.4, 5.4], look: [0, 2.6, -0.4], fov: 48 },
  { t: 8.0, pos: [0.1, 2.2, 5.0], look: [0, 1.5, -0.3], fov: 45 },
  { t: 11.47, pos: [0.0, 1.8, 4.6], look: [0, 1.2, -0.3], fov: 43 },
]);
const S3 = ({ t, f }: Ctx) => {
  const u = t - CUTS[2];
  const label = seg(u, 7.2, 9.0, Easing.out(Easing.cubic));
  const flow = seg(u, 3.0, 8.0, Easing.inOut(Easing.cubic));
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#ffd0a0" />
    <Floor kind="tile" a="#20242c" b="#171b21" unit={3} w={30} d={30} />
    <Core u={u} />
    <LavaStream p={[0, 0, 0.8]} prog={flow} u={u} />
    <Card p={[2.7, 3.4, -2.6]} s={[1.5, 0.7]} a={label} title="MELTED FUEL" value="" fg="#ffd9a0" border="#ff9a4a" />
    <Sign p={[2.7, 2.6, -2.58]} s={[1.5, 0.4]} text="CORIUM" bg="#180f10" fg="#ffb08a" size={42} />
    <Dust t={t * 0.8} n={14} area={[7, 5, 6]} color="rgba(255,190,120,.6)" />
  </>);
};

/* ================= S4 — the Foot forms, 36.18 – 47.4 ================= */
const K4 = K(CUTS[3], [
  { t: 0.0, pos: [0.5, 2.6, 7.6], look: [0.2, 1.5, -3.6], fov: 54 },
  { t: 4.2, pos: [0.7, 2.3, 6.0], look: [0.2, 1.45, -3.6], fov: 50 },
  { t: 7.2, pos: [0.6, 2.05, 5.2], look: [0.1, 1.45, -3.5], fov: 47 },
  { t: 11.22, pos: [0.4, 1.95, 4.6], look: [0.05, 1.45, -3.4], fov: 45 },
]);
const S4 = ({ t, f }: Ctx) => {
  const u = t - CUTS[3];
  const pour = seg(u, 0.4, 3.2, Easing.out(Easing.cubic));
  const grow = 0.45 + 0.55 * seg(u, 0.8, 5.2, Easing.inOut(Easing.cubic));
  const walk = seg(u, 3.4, 5.2, Easing.inOut(Easing.cubic));
  const seen = seg(u, 5.2, 5.8, Easing.out(Easing.cubic));  // recoil trigger
  const heat = 0.5 + 0.4 * Math.max(0, 1 - pour);
  return (<>
    <Cam t={t} keys={K4} />
    <Lights warm="#c8b8a0" />
    <Floor kind="tile" a="#181c22" b="#101319" unit={3} w={34} d={34} />
    <WallDoor z={-6} W={34} kind="plain" a="#1d222a" b="#15191f" base="#06080c" />
    <SideWall x={-8} kind="plain" a="#1a1f26" b="#12161b" d={34} />
    <Chute p={[1.3, 4.8, -5.6]} rot={[0.55, 0, 0]} />
    {u < 4.4 ? <LavaStream p={[1.2, 0.0, -4.9]} prog={pour} u={u} /> : null}
    <Box p={[0, 0.1, -3.4]} s={[3.4, 0.22, 2.8]} color="#232830" line={2} />
    <group scale={grow}><Foot p={[0, 0.18, -3.4]} heat={heat} /></group>
    <Person p={[lerp(-2.6, -0.9, walk), 0, -1.5]} h={2.85} look={worker} f={f} pose={{ mood: seen > 0.5 ? "shock" : "deadpan", walk: u * 6, speed: walk > 0.02 && walk < 0.98 ? 0.6 : 0, arms: seen > 0.5 ? "head" : "down", lookX: 0.5, hunch: 0.08 + 0.1 * seen }} />
    <Person p={[lerp(-3.4, -1.9, walk), 0, -0.7]} h={2.7} look={worker2} f={f} pose={{ mood: "deadpan", walk: u * 6 + 1.2, speed: walk > 0.02 && walk < 0.98 ? 0.55 : 0, arms: seen > 0.5 ? "up" : "down", lookX: 0.4 }} />
    <Trefoil p={[-1.9, 2.95, -5.9]} s={0.8} glow={0.5} />
    <Sign p={[0.1, 4.2, -5.9]} s={[2.4, 0.5]} text="ELEPHANT'S FOOT" bg="#10141c" fg="#ffd9a0" size={40} />
    <HangLamp p={[-2.9, 5.4, -2.6]} color="#a8c0e0" o={0.7} />
  </>);
};

/* ================= S5 — radiation, 47.4 – 56.46 ================= */
const K5 = K(CUTS[4], [
  { t: 0.0, pos: [0.5, 2.3, 6.8], look: [0.1, 1.5, -3.2], fov: 52 },
  { t: 4.2, pos: [0.3, 2.2, 6.0], look: [0.1, 1.45, -3.2], fov: 48 },
  { t: 9.06, pos: [0.1, 2.15, 5.4], look: [0.1, 1.45, -3.2], fov: 45 },
]);
const S5 = ({ t }: Ctx) => {
  const u = t - CUTS[4];
  const needle = seg(u, 1.0, 2.6, Easing.inOut(Easing.cubic));
  const big = seg(u, 1.4, 2.4, Easing.out(Easing.cubic));
  const timerK = seg(u, 3.6, 4.6, Easing.out(Easing.cubic));
  const lethal = seg(u, 6.2, 7.4, Easing.out(Easing.cubic));
  const heat = 0.7 + 0.3 * Math.sin(u * 3);
  const secs = Math.max(0, 300 - Math.floor(u * 12));
  return (<>
    <Cam t={t} keys={K5} />
    <Lights warm="#d8c0a0" />
    <Floor kind="tile" a="#161a20" b="#0f1318" unit={3} w={30} d={30} />
    <WallDoor z={-6} W={30} kind="plain" a="#1b2027" b="#13171d" base="#06080c" />
    <Box p={[0, 0.1, -3.15]} s={[3.4, 0.22, 2.8]} color="#232830" line={2} />
    <Foot p={[0, 0.18, -3.15]} heat={heat} />
    <Card p={[0, 3.35, -3.9]} s={[2.6, 0.72]} a={big} title="RADIATION" value="8,000–10,000 R/h" fg="#ffca9a" border="#ff7a3a" />
    <Cyl p={[1.55, 0.75, -3.62]} rt={0.05} h={1.5} color="#3a424c" line={2} />
    <Gauge p={[1.55, 1.55, -3.6]} level={0.05 + needle * 0.95} s={1.0} rot={[0, -0.35, 0]} big />
    {timerK > 0.02 ? <>
      <Cyl p={[-1.55, 0.72, -3.62]} rt={0.05} h={1.44} color="#3a424c" line={2} />
      <Timer p={[-1.55, 1.5, -3.6]} a={timerK} secs={secs} />
    </> : null}
    <Card p={[-1.55, 2.45, -3.88]} s={[1.4, 0.42]} a={lethal} title="LETHAL DOSE" value="" fg="#ff6a5a" border="#ff5a4a" />
    <Glow p={[0, 1.2, -2.4]} r={3.0} color="rgba(255,110,50,1)" o={0.18 * lethal} />
    <Dust t={t * 0.7} n={12} area={[7, 5, 6]} color="rgba(255,190,120,.5)" />
  </>);
};

/* ================= S6 — the only photo, 56.46 – 65.1 ================= */
const K6a = K(CUTS[5], [
  { t: 0.0, pos: [-3.8, 1.7, 5.4], look: [0.2, 1.05, -3.0], fov: 54 },
  { t: 4.6, pos: [-1.8, 1.55, 4.2], look: [0.2, 1.0, -3.0], fov: 48 },
],);
const K6b = K(CUTS[5] + 5.4, [
  { t: 0.0, pos: [0.4, 1.7, 3.4], look: [0.2, 1.2, -3.0], fov: 46 },
  { t: 3.24, pos: [0.2, 1.6, 2.6], look: [0.2, 1.25, -3.0], fov: 40 },
]);
const S6 = ({ t }: Ctx) => {
  const u = t - CUTS[5];
  const roll = seg(u, 1.6, 4.6, Easing.inOut(Easing.cubic));
  const flash = Math.max(0, 1 - Math.abs(u - 4.9) * 4);
  const photo = seg(u, 5.6, 7.0, Easing.out(Easing.cubic));
  const heat = 0.6 + 0.3 * Math.sin(u * 2.6);
  return (<>
    {u > 5.3 ? <Cam t={t} keys={K6b} /> : <Cam t={t} keys={K6a} />}
    <Lights warm="#c4d0e4" />
    <Floor kind="tile" a="#151920" b="#0e1218" unit={3} w={30} d={30} />
    <WallDoor z={-6} W={30} kind="plain" a="#1a1f26" b="#12161b" base="#06080c" />
    <SideWall x={-9} kind="plain" a="#171c22" b="#101419" d={30} />
    <Box p={[0, 0.1, -3.0]} s={[3.2, 0.22, 2.6]} color="#232830" line={2} />
    <Foot p={[0, 0.18, -3.05]} heat={heat} />
    <Trolley p={[lerp(-4.8, -1.0, roll), 0, -1.6]} s={1.35} />
    <Sign p={[-2.3, 2.75, -5.9]} s={[2.4, 0.5]} text="REMOTE CAMERA" bg="#10141c" fg="#9fc7e8" size={38} />
    {/* the photo */}
    {photo > 0.02 ? <CanvasPlane p={[0, 1.5, -1.0]} s={[1.25, 1.25]} px={[420, 420]} face draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.globalAlpha = photo;
      c.fillStyle = "#efe9dc"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#0e0f12"; c.fillRect(26, 26, W - 52, H - 104);
      // rough silhouette of the Foot in the photo
      c.fillStyle = "#2b2622"; c.beginPath(); c.ellipse(W / 2, H * 0.56, W * 0.2, H * 0.24, 0, 0, 7); c.fill();
      c.beginPath(); c.ellipse(W * 0.56, H * 0.42, W * 0.11, H * 0.14, 0.4, 0, 7); c.fill();
      c.strokeStyle = "rgba(255,140,60,0.9)"; c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.44, H * 0.66); c.lineTo(W * 0.58, H * 0.44); c.stroke();
      c.fillStyle = "#3a2a1a"; c.font = "700 24px Inter, Arial"; c.textAlign = "center"; c.fillText("THE ONLY PHOTO", W / 2, H - 26);
    }} /> : null}
    <Shaft p={[-0.9, 2.0, -1.2]} s={[1.5, 4.2]} rot={[0.08, 0, 0.18]} color="170,200,255" o={0.15} />
    <Glow p={[0, 1.0, -1.7]} r={2.6} color="rgba(255,120,50,1)" o={0.24} />
    <Dust t={t * 0.7} n={12} area={[7, 5, 6]} color="rgba(180,200,230,.5)" />
    <Glow p={[0, 1.5, -0.6]} r={1.6} color="rgba(200,220,255,1)" o={0.12 * photo} />
  </>);
};

/* ================= S7 — the confinement, 65.1 – 75.48 ================= */
const K7a = K(CUTS[6], [
  { t: 0.0, pos: [6.0, 4.2, 13.0], look: [0, 3.4, -5.0], fov: 50 },
  { t: 5.2, pos: [1.5, 4.0, 11.6], look: [0, 3.6, -5.0], fov: 47 },
]);
const K7b = K(CUTS[6] + 5.2, [
  { t: 0.0, pos: [0.6, 2.5, 6.0], look: [0.1, 1.6, -3.0], fov: 50 },
  { t: 5.18, pos: [0.3, 2.3, 5.0], look: [0.1, 1.55, -3.0], fov: 46 },
]);
const S7 = ({ t }: Ctx) => {
  const u = t - CUTS[6];
  const partB = u > 5.2;
  const slide = seg(u, 0.6, 5.0, Easing.inOut(Easing.cubic));
  const card = seg(u, 1.6, 3.0, Easing.out(Easing.cubic));
  const heat = 0.45 + 0.25 * Math.sin(u * 2.2);
  return (<>
    {partB ? <Cam t={t} keys={K7b} /> : <Cam t={t} keys={K7a} />}
    <Lights warm={partB ? "#8f98b0" : "#b8c4d8"} />
    {partB ? <>
      <Floor kind="tile" a="#12161c" b="#0c0f14" unit={3} w={30} d={30} />
      <WallDoor z={-6} W={30} kind="plain" a="#161b21" b="#0f1318" base="#05070a" />
      <Box p={[0, 0.1, -3.0]} s={[3.2, 0.22, 2.6]} color="#20262e" line={2} />
      <Foot p={[0, 0.18, -3.05]} heat={heat} />
      <Clock p={[1.15, 1.95, -3.85]} r={0.46} t={t} speed={60} />
      <Sign p={[-0.95, 2.55, -3.9]} s={[1.4, 0.42]} text="SADION TAK" bg="#10141c" fg="#cfe6ff" size={36} />
      <Trefoil p={[0, 3.4, -3.95]} s={0.9} glow={0.6} />
      <Dust t={t * 0.6} n={12} area={[7, 5, 6]} color="rgba(150,190,230,.5)" />
    </> : <>
      <Floor kind="tile" a="#1a1e18" b="#12160f" unit={3.2} w={60} d={60} />
      <Stars p={[0, 4.2, -10]} s={[46, 18]} t={t} top="#070a14" bottom="#1c2638" n={120} />
      <Plant p={[0, 0, -5.5]} />
      <Arch p={[lerp(-13, 0.4, slide), 0, -5.5]} />
      <Box p={[0, 0.35, 8]} s={[40, 0.4, 0.5]} color="#39424e" line={2} />
      <Box p={[0, 0.35, -19]} s={[40, 0.4, 0.5]} color="#39424e" line={2} />
      <Card p={[0, 5.6, -4.9]} s={[2.7, 0.8]} a={card} title="NEW SAFE CONFINEMENT" value="2016" fg="#cfe6ff" border="#8fc7ff" />
    </>}
  </>);
};

/* ================= S8 — closing, 75.48 – 82.68 ================= */
const K8 = K(CUTS[7], [
  { t: 0.0, pos: [0.2, 2.4, 5.4], look: [0, 1.6, -3.0], fov: 50 },
  { t: 7.2, pos: [0.1, 2.0, 3.6], look: [0, 1.4, -3.0], fov: 43 },
]);
const S8 = ({ t }: Ctx) => {
  const u = t - CUTS[7];
  const atomK = Math.max(0, 1 - u / 3.2) * (0.6 + 0.4 * Math.sin(u * 4));
  const atomSc = 1.4 - 0.5 * seg(u, 0, 3.0);
  const footIn = seg(u, 2.6, 4.4, Easing.inOut(Easing.cubic));
  const card = seg(u, 5.0, 6.2, Easing.out(Easing.cubic));
  const heat = 0.5 + 0.4 * footIn * (0.7 + 0.3 * Math.sin(u * 2.4));
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#a8b8d0" />
    <Floor kind="tile" a="#141821" b="#0d1016" unit={3.2} w={40} d={40} />
    <WallDoor z={-6} W={40} kind="plain" a="#161b22" b="#0f1319" base="#05070a" />
    <Atom p={[0, 2.05, -3.0]} s={atomSc} k={atomK} />
    <group scale={lerp(0.62, 1, footIn)}><Foot p={[0, 0.18, -3.0]} heat={heat} /></group>
    <Glow p={[0, 1.5, -2.6]} r={4.0} color="rgba(255,140,60,1)" o={0.28 * footIn} />
    <Trefoil p={[0, 3.15, -3.9]} s={1.05} glow={0.6} />
    <Card p={[0, 2.35, -3.85]} s={[2.2, 0.62]} a={card} title="AAJ BHI WAHI" value="" fg="#ffd9a0" border="#ff9a4a" />
    <Dust t={t * 0.5} n={12} area={[8, 5, 6]} color="rgba(150,180,220,.5)" />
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
const Blast: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const k = t - (CUTS[1] + 8.9);
  if (k < -0.05 || k > 0.7) return null;
  const o = k < 0 ? 0 : Math.max(0, 1 - k / 0.6);
  return <AbsoluteFill style={{ background: "#fff0d2", opacity: 0.85 * o, mixBlendMode: "screen", pointerEvents: "none" }} />;
};
const FadeOut: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  return <AbsoluteFill style={{ background: "#05060c", opacity: clamp((t - 81.2) / 1.4), pointerEvents: "none" }} />;
};

/* ================= MAIN ================= */
export const ChernobylElephantsFoot: React.FC = () => (
  <>
    <Audio src={staticFile("chernobyl-voice.wav")} />
    <Scene start={CUTS[0]} end={CUTS[1]} first bg="#0a0d12">{c => <S1 {...c} />}</Scene>
    <Scene start={CUTS[1]} end={CUTS[2]} bg="#05070f">{c => <S2 {...c} />}</Scene>
    <Scene start={CUTS[2]} end={CUTS[3]} bg="#0d0a08">{c => <S3 {...c} />}</Scene>
    <Scene start={CUTS[3]} end={CUTS[4]} bg="#0a0d12">{c => <S4 {...c} />}</Scene>
    <Scene start={CUTS[4]} end={CUTS[5]} bg="#0c0a08">{c => <S5 {...c} />}</Scene>
    <Scene start={CUTS[5]} end={CUTS[6]} bg="#0a0c11">{c => <S6 {...c} />}</Scene>
    <Scene start={CUTS[6]} end={CUTS[7]} bg="#080a10">{c => <S7 {...c} />}</Scene>
    <Scene start={CUTS[7]} end={CUTS[8]} bg="#0a0d12">{c => <S8 {...c} />}</Scene>
    <Grade t={0} shaft={false} tint="rgba(255,150,80,.05)" />
    <Blast />
    <FadeOut />
    <Captions />
  </>
);
