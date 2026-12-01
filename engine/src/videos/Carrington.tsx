// CARRINGTON EVENT — 1 September 1859. 9:16 720x1280 30fps, Hinglish VO.
// 8 scenes cut on sentence boundaries. The storm is light, not gore: aurora,
// compass needles, sparking telegraphs, a city going dark.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane, INK } from "../style/toon";
import { Lights, Sign, seg, lerp, clamp, V3, Grade } from "../style/kit";
import { Glow, Dust } from "../style/props";
import { Cam, Key, Stars, Globe, Extrude, SpotCone } from "../style/extra";
import CAPTIONS from "../../public/carrington-captions.json";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip";

/* cut list (seconds, from aligned sentence boundaries) */
const CUTS = [0, 12.5, 23.94, 36.2, 44.98, 57.22, 67.06, 78.12, 90.2];
export const DURATION = 2706;

/* ---------- scene wrapper ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.3, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 620 : 0, blur = !first && trans === "whip" ? (1 - ke) * 12 : 0;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "flash" || trans === "whip" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, background: bg, filter: `saturate(1.08) contrast(1.05) brightness(1.0)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 240 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#eaf6ff", opacity: 1 - clamp(f / 7) }} /> : null}
    </AbsoluteFill>
  );
};

const K = (t0: number, ks: Key[]): Key[] => ks.map((k) => ({ ...k, t: k.t + t0 }));

/* ================= shared props ================= */

// animated aurora curtains on an additive plane
const Aurora: React.FC<{ p: V3; s: [number, number]; t: number; bloom?: number; red?: number; seed?: number }> = ({ p, s, t, bloom = 1, red = 0, seed = 1 }) => (
  <CanvasPlane p={p} s={s} px={[1024, 512]} additive draw={(c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    const wash = c.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, "rgba(90,40,170,0.06)");
    wash.addColorStop(0.42, "rgba(40,220,150,0.11)");
    wash.addColorStop(0.66, "rgba(20,170,140,0.05)");
    wash.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = wash; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) {
      const bx = W * (0.05 + 0.102 * i) + Math.sin(t * 0.17 + i * 1.7 + seed) * W * 0.03;
      const bw = W * (0.028 + 0.012 * Math.sin(i * 2.1 + seed));
      const top = H * 0.01, bot = H * (0.58 + 0.09 * Math.sin(i * 1.3));
      const g = c.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, "rgba(140,90,255,0)");
      g.addColorStop(0.14, `rgba(175,90,255,${0.20 * bloom})`);
      g.addColorStop(0.4, `rgba(60,255,170,${0.38 * bloom})`);
      g.addColorStop(0.7, `rgba(80,225,255,${0.24 * bloom})`);
      g.addColorStop(0.9, `rgba(255,${red > 0.2 ? 95 : 170},120,${0.11 * bloom})`);
      g.addColorStop(1, "rgba(70,255,180,0)");
      c.fillStyle = g;
      c.shadowBlur = 34; c.shadowColor = `rgba(70,255,190,${0.5 * bloom})`;
      c.beginPath();
      for (let y = top; y <= bot; y += 7) {
        const u = (y - top) / (bot - top);
        const wob = Math.sin(y * 0.011 + t * 0.9 + i * 2.2) * bw * 0.55 + Math.sin(y * 0.047 + t * 1.8 + i) * bw * 0.22 + Math.sin(u * 4.0 + t * 0.4) * bw * 0.3;
        const x = bx + wob - bw * (0.55 + 0.18 * Math.sin(y * 0.009 + i));
        y === top ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      for (let y = bot; y >= top; y -= 7) {
        const u = (y - top) / (bot - top);
        const wob = Math.sin(y * 0.011 + t * 0.9 + i * 2.2) * bw * 0.55 + Math.sin(y * 0.047 + t * 1.8 + i) * bw * 0.22 + Math.sin(u * 4.0 + t * 0.4) * bw * 0.3;
        const x = bx + wob + bw * (0.55 + 0.18 * Math.cos(y * 0.015 + i));
        c.lineTo(x, y);
      }
      c.closePath(); c.fill();
      // thin bright fold inside each curtain
      c.strokeStyle = `rgba(190,255,235,${0.26 * bloom})`; c.lineWidth = 2;
      c.beginPath();
      for (let y = top; y <= bot; y += 9) {
        const u = (y - top) / (bot - top);
        const x = bx + Math.sin(y * 0.011 + t * 0.9 + i * 2.2) * bw * 0.55 + Math.sin(u * 4.0 + t * 0.4) * bw * 0.3;
        y === top ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.stroke();
    }
    c.shadowBlur = 0;
    const hg = c.createLinearGradient(0, H * 0.52, 0, H * 0.8);
    hg.addColorStop(0, "rgba(70,255,170,0)");
    hg.addColorStop(0.45, `rgba(80,255,180,${0.24 * bloom})`);
    hg.addColorStop(0.55, `rgba(255,${red > 0.2 ? 110 : 180},120,${0.14 * bloom})`);
    hg.addColorStop(1, "rgba(70,200,255,0)");
    c.fillStyle = hg;
    c.beginPath(); c.ellipse(W * 0.5, H * 0.67, W * 0.5, H * 0.13, 0, 0, 7); c.fill();
    c.globalCompositeOperation = "source-over";
  }} />
);

// textured sun: granulation, faculae and sunspots on a real sphere
const SunSphere: React.FC<{ r: number; t: number }> = ({ r, t }) => {
  const tex = React.useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!;
    g.fillStyle = "#ff9c1c"; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 420; i++) {
      const x = ((i * 7919) % 1000) / 1000 * 1024, y = ((i * 104729) % 1000) / 1000 * 512;
      const rr = 6 + (i % 7) * 3.2;
      g.fillStyle = i % 3 ? "rgba(255,190,60,0.10)" : "rgba(190,66,2,0.10)";
      g.beginPath(); g.ellipse(x, y, rr * 2.4, rr, i * 0.7, 0, 7); g.fill();
    }
    for (let i = 0; i < 3200; i++) {
      const x = ((i * 15485863) % 1000) / 1000 * 1024, y = ((i * 32452843) % 1000) / 1000 * 512;
      const rr = 1.4 + (i % 5) * 0.9;
      g.fillStyle = i % 2 ? "rgba(255,225,130,0.14)" : "rgba(170,52,0,0.12)";
      g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    }
    for (let i = 0; i < 46; i++) {
      const x = ((i * 3571) % 1000) / 1000 * 1024, y = ((i * 2377) % 1000) / 1000 * 512;
      g.fillStyle = "rgba(255,246,205,0.12)"; g.beginPath(); g.ellipse(x, y, 10 + (i % 5) * 6, 3 + (i % 4) * 2, i * 0.4, 0, 7); g.fill();
    }
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 165, y = 70 + ((i * 97) % 380), rr = 4 + (i % 3) * 2.2;
      g.fillStyle = "rgba(120,40,2,0.30)"; g.beginPath(); g.ellipse(x, y, rr * 2.4, rr * 1.6, 0.2, 0, 7); g.fill();
      g.fillStyle = "rgba(74,22,0,0.74)"; g.beginPath(); g.ellipse(x, y, rr * 1.1, rr * 0.8, 0.2, 0, 7); g.fill();
      g.fillStyle = "rgba(28,7,0,0.82)"; g.beginPath(); g.ellipse(x, y, rr * 0.5, rr * 0.36, 0.2, 0, 7); g.fill();
    }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
  }, []);
  return (
    <group rotation={[0.08, t * 0.035, 0.04]}>
      <mesh><sphereGeometry args={[r, 64, 40]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh><sphereGeometry args={[r + 0.035, 48, 32]} /><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    </group>
  );
};

// sun with corona, rays and a hot rim
const Sun: React.FC<{ p: V3; r: number; t: number; flare?: number }> = ({ p, r, t, flare = 0 }) => (
  <group position={p}>
    <CanvasPlane p={[0, 0, -r * 0.2]} s={[r * 9, r * 9]} face additive px={[512, 512]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(W / 2, H / 2, W * 0.12, W / 2, H / 2, W * 0.5);
      g.addColorStop(0, "rgba(255,220,120,0)");
      g.addColorStop(0.2, `rgba(255,190,70,${0.30 + 0.14 * flare})`);
      g.addColorStop(0.34, "rgba(255,120,30,0.16)");
      g.addColorStop(0.55, "rgba(255,80,10,0.05)");
      g.addColorStop(1, "rgba(255,60,0,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2 + Math.sin(t * 0.12 + i) * 0.035;
        const r0 = W * (0.155 + 0.01 * Math.sin(t * 0.8 + i)), r1 = W * (0.24 + 0.16 * (((i * 37) % 100) / 100));
        c.strokeStyle = `rgba(255,${160 + (i % 4) * 18},70,${0.12 + 0.1 * flare})`;
        c.lineWidth = 2 + (i % 3);
        c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); c.stroke();
      }
      c.globalCompositeOperation = "source-over";
    }} />
    <SunSphere r={r} t={t} />
    <CanvasPlane p={[0, 0, r * 0.9]} s={[r * 2.55, r * 2.55]} face additive px={[512, 512]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      const g = c.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, W * 0.5);
      g.addColorStop(0, "rgba(255,210,100,0)");
      g.addColorStop(0.84, "rgba(255,220,130,0)");
      g.addColorStop(0.93, `rgba(255,240,195,${0.22 + 0.12 * flare})`);
      g.addColorStop(1, "rgba(255,130,20,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }} />
    <CanvasPlane p={[0, 0, r * 1.02]} s={[r * 9.0, r * 1.3]} face additive px={[1024, 128]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      c.save(); c.translate(W / 2, H / 2); c.scale(1, 0.22);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, W * 0.5);
      g.addColorStop(0, "rgba(255,255,245,0.50)");
      g.addColorStop(0.12, "rgba(255,238,190,0.30)");
      g.addColorStop(0.3, "rgba(255,200,100,0.12)");
      g.addColorStop(0.62, "rgba(255,160,50,0.03)");
      g.addColorStop(1, "rgba(255,140,30,0)");
      c.fillStyle = g; c.fillRect(-W, -H * 8, W * 2, H * 16);
      c.restore();
    }} />
    <Glow p={[0, 0, -r * 0.08]} r={r * 5.2} color="rgba(255,170,60,1)" o={0.30 + 0.08 * Math.sin(t * 1.4)} />
    {flare > 0.02 ? <Glow p={[r * 0.9, r * 0.3, r * 0.2]} r={r * 2.0} color="rgba(255,225,130,1)" o={0.32 * flare} /> : null}
  </group>
);

// blue planet with atmosphere halo
const Earth: React.FC<{ p: V3; r: number; t: number; spin?: number }> = ({ p, r, t, spin = 1 }) => (
  <group position={p}>
    <CanvasPlane p={[0, 0, -r * 0.35]} s={[r * 4.6, r * 4.6]} face additive px={[512, 512]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      const g = c.createRadialGradient(W / 2, H / 2, W * 0.16, W / 2, H / 2, W * 0.5);
      g.addColorStop(0, "rgba(80,170,255,0)");
      g.addColorStop(0.28, "rgba(80,170,255,0)");
      g.addColorStop(0.34, "rgba(100,200,255,0.35)");
      g.addColorStop(0.42, "rgba(80,150,255,0.08)");
      g.addColorStop(1, "rgba(80,150,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }} />
    <Globe p={[0, 0, 0]} r={r} rotY={t * 0.18 * spin} tilt={0.24} />
    <Glow p={[0, 0, -r * 0.15]} r={r * 2.6} color="rgba(80,170,255,1)" o={0.22} />
  </group>
);

// dipole field lines behind a planet
const Field: React.FC<{ p: V3; s: number; t: number; a?: number; flare?: number; rgb?: string }> = ({ p, s, t, a = 1, flare = 0, rgb = "80,210,255" }) => (
  <CanvasPlane p={p} s={[s, s]} face additive px={[512, 512]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    c.translate(W / 2, H / 2);
    for (let i = 0; i < 5; i++) {
      const rx = W * (0.16 + i * 0.058), ry = H * (0.28 + i * 0.048);
      c.strokeStyle = `rgba(${rgb},${(0.16 + 0.09 * Math.sin(t * 1.5 + i)) * a})`;
      c.lineWidth = 2.2 + flare * 2.4;
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke();
    }
    c.strokeStyle = `rgba(${rgb},${0.28 * a})`; c.lineWidth = 3 + flare * 3;
    c.beginPath(); c.arc(0, 0, W * 0.47, Math.PI * 0.64, Math.PI * 1.36); c.stroke();
    if (flare > 0.02) {
      c.strokeStyle = `rgba(255,120,80,${0.3 * flare})`; c.lineWidth = 5;
      c.beginPath(); c.arc(0, 0, W * 0.45, Math.PI * 0.68, Math.PI * 1.32); c.stroke();
    }
    c.globalCompositeOperation = "source-over";
  }} />
);

const q3 = (a: V3, b: V3, c: V3, u: number): V3 => [
  (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0],
  (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1],
  (1 - u) * (1 - u) * a[2] + 2 * (1 - u) * u * b[2] + u * u * c[2],
];

// charged particles on a curved sun-to-earth path
const Beam: React.FC<{ p0: V3; p1: V3; ctrl: V3; t: number; n?: number; k?: number }> = ({ p0, p1, ctrl, t, n = 78, k = 1 }) => (
  <>{Array.from({ length: n }, (_, i) => {
    const u = (t * 0.19 + i / n) % 1;
    const q = q3(p0, ctrl, p1, u);
    const j = (1 - u) * 0.24;
    return <Ball key={i} p={[q[0] + Math.sin(i * 12.9 + t * 1.3) * j, q[1] + Math.cos(i * 7.7 + t * 1.1) * j, q[2] + Math.sin(i * 5.3) * j * 0.6]} r={(0.022 + 0.045 * (1 - u)) * k} color={i % 3 === 0 ? "#fff1c0" : i % 3 === 1 ? "#bfe8ff" : "#8fd8ff"} ink={0} />;
  })}</>
);

// expanding impact rings
const ImpactRing: React.FC<{ p: V3; k: number }> = ({ p, k }) => (
  <CanvasPlane p={p} s={[16, 16]} face additive px={[512, 512]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 2; i++) {
      const rr = W * (0.04 + 0.42 * clamp(k - i * 0.1));
      const a = Math.max(0, 1 - clamp(k - i * 0.1)) * (i ? 0.35 : 0.7);
      c.strokeStyle = `rgba(190,240,255,${a})`; c.lineWidth = 3 + 9 * (1 - k);
      c.beginPath(); c.arc(W / 2, H / 2, rr, 0, 7); c.stroke();
    }
    const g = c.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, W * (0.1 + 0.32 * k));
    g.addColorStop(0, `rgba(220,250,255,${0.5 * (1 - k)})`); g.addColorStop(1, "rgba(120,200,255,0)");
    c.fillStyle = g; c.beginPath(); c.arc(W / 2, H / 2, W * (0.1 + 0.32 * k), 0, 7); c.fill();
    c.globalCompositeOperation = "source-over";
  }} />
);

// simple period silhouette (back / side views, no face needed)
const Figure: React.FC<{ p: V3; s?: number; coat?: string; hat?: boolean; arms?: "down" | "up" | "hold"; flip?: boolean }> = ({ p, s = 1, coat = "#141a24", hat = true, arms = "down", flip }) => (
  <group position={p} scale={s} rotation={[0, flip ? Math.PI : 0, 0]}>
    <Cyl p={[-0.16, 0.38, 0]} rt={0.08} h={0.76} color="#0b0e15" line={2} />
    <Cyl p={[0.16, 0.38, 0]} rt={0.08} h={0.76} color="#0b0e15" line={2} />
    <Box p={[-0.16, 0.06, 0.08]} s={[0.22, 0.1, 0.42]} color="#07090e" line={2} />
    <Box p={[0.16, 0.06, 0.08]} s={[0.22, 0.1, 0.42]} color="#07090e" line={2} />
    <Cyl p={[0, 1.12, 0]} rt={0.28} rb={0.36} h={0.85} color={coat} line={3} />
    <Ball p={[0, 1.72, 0]} r={0.24} color="#171a24" ink={0.02} />
    {hat ? <><Cyl p={[0, 1.92, 0]} rt={0.26} rb={0.3} h={0.07} color="#0b0d12" line={2} /><Cyl p={[0, 2.03, 0]} rt={0.2} h={0.17} color="#0b0d12" line={2} /></> : null}
    {arms === "down" ? <>
      <Cyl p={[-0.36, 1.2, 0]} rt={0.065} h={0.68} color={coat} line={2} rot={[0, 0, -0.12]} />
      <Cyl p={[0.36, 1.2, 0]} rt={0.065} h={0.68} color={coat} line={2} rot={[0, 0, 0.12]} />
    </> : arms === "up" ? <>
      <Cyl p={[-0.42, 1.52, 0]} rt={0.065} h={0.68} color={coat} line={2} rot={[0, 0, -2.25]} />
      <Cyl p={[0.42, 1.52, 0]} rt={0.065} h={0.68} color={coat} line={2} rot={[0, 0, 2.25]} />
    </> : <>
      <Cyl p={[-0.32, 1.32, 0.2]} rt={0.06} h={0.64} color={coat} line={2} rot={[0.65, 0, -0.35]} />
      <Cyl p={[0.32, 1.32, 0.2]} rt={0.06} h={0.64} color={coat} line={2} rot={[0.65, 0, 0.35]} />
    </>}
  </group>
);

// compass on a small stand, face tilted toward the camera
const Compass: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <Cyl p={[0, 0.04, 0]} rt={0.52} rb={0.62} h={0.08} color="#3a2a1c" line={3} />
    <Cyl p={[0, 0.3, 0]} rt={0.09} rb={0.15} h={0.5} color="#6a4a2a" line={2} />
    <group position={[0, 0.62, 0.02]} rotation={[-0.92, 0, 0]}>
      <Cyl p={[0, 0, 0]} rt={0.76} rb={0.78} h={0.12} color="#4a3320" line={3} rot={[Math.PI / 2, 0, 0]} />
      <CanvasPlane p={[0, 0, 0.08]} s={[1.46, 1.46]} px={[420, 420]} draw={(c, W, H) => {
        c.fillStyle = "#efe5cb"; c.beginPath(); c.arc(W / 2, H / 2, W * 0.465, 0, 7); c.fill();
        c.strokeStyle = "#2a1a10"; c.lineWidth = 8; c.stroke();
        c.strokeStyle = "rgba(60,40,20,0.35)"; c.lineWidth = 2;
        for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; const r0 = W * (i % 9 ? 0.4 : 0.35), r1 = W * 0.44; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); c.stroke(); }
        c.fillStyle = "#2a1a10"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle";
        [["N", 0], ["E", 90], ["S", 180], ["W", 270]].forEach(([l, a]) => {
          const rr = (Number(a) / 180) * Math.PI;
          c.fillText(String(l), W / 2 + Math.sin(rr) * W * 0.36, H / 2 - Math.cos(rr) * H * 0.36);
        });
        const a = t * 5.2 + Math.sin(t * 11) * 0.55;
        const dx = Math.sin(a) * W * 0.31, dy = -Math.cos(a) * H * 0.31;
        c.strokeStyle = "#d23a2a"; c.lineWidth = 16; c.lineCap = "round"; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + dx, H / 2 + dy); c.stroke();
        c.strokeStyle = "#f2f0e8"; c.lineWidth = 15; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 - dx, H / 2 - dy); c.stroke();
        c.strokeStyle = "#2a1a10"; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2 - dx, H / 2 - dy); c.lineTo(W / 2 + dx, H / 2 + dy); c.stroke();
        c.fillStyle = "#2a1a10"; c.beginPath(); c.arc(W / 2, H / 2, 13, 0, 7); c.fill();
        c.fillStyle = "rgba(255,255,255,0.22)"; c.beginPath(); c.arc(W * 0.36, H * 0.3, W * 0.16, 0, 7); c.fill();
      }} />
    </group>
    <Ball p={[0, 0.72, 0.17]} r={0.07} color="#d8c090" ink={0.01} />
  </group>
);

const Sparks: React.FC<{ p: V3; t: number; n?: number; k?: number }> = ({ p, t, n = 16, k = 1 }) => (
  <>{Array.from({ length: n }, (_, i) => {
    const ph = (t * 0.95 + i * 0.137) % 1, a = i * 2.4;
    return <Ball key={i} p={[p[0] + Math.cos(a) * 0.5 * ph, p[1] + ph * 1.1, p[2] + Math.sin(a) * 0.3 * ph]} r={(0.018 + 0.022 * (1 - ph)) * k} color={i % 2 ? "#ffd27a" : "#ff9a3a"} ink={0} />;
  })}</>
);

const TelegraphKey: React.FC<{ p: V3; t: number }> = ({ p, t }) => {
  const spark = 0.5 + 0.5 * Math.sin(t * 18);
  return (
    <group position={p}>
      <Box p={[0, 0.04, 0]} s={[1.5, 0.08, 0.9]} color="#3a2414" line={3} />
      <Box p={[0, 0.16, 0.05]} s={[0.9, 0.06, 0.14]} color="#c8a050" line={2} rot={[0, 0, -0.08]} />
      <Ball p={[0.48, 0.22, 0.05]} r={0.08} color="#20140c" ink={0.02} />
      <Box p={[-0.55, 0.12, 0.05]} s={[0.12, 0.08, 0.2]} color="#8a6a3a" line={2} />
      <Glow p={[0.1, 0.18, 0.12]} r={0.55} color="rgba(255,180,80,1)" o={0.12 + 0.32 * spark} />
      <Sparks p={[0.1, 0.22, 0.1]} t={t} n={14} />
    </group>
  );
};

const BurningPaper: React.FC<{ p: V3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <CanvasPlane p={[0, 0.02, 0]} s={[1.55, 1.0]} rot={[-Math.PI / 2, 0, 0]} px={[320, 220]} draw={(c, W, H) => {
      c.fillStyle = "#d8c9a2"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#2a1a10"; c.lineWidth = 4; c.strokeRect(4, 4, W - 8, H - 8);
      c.fillStyle = "rgba(25,18,12,0.85)"; c.beginPath(); c.ellipse(W * 0.63, H * 0.46, W * 0.2, H * 0.25, 0.4, 0, 7); c.fill();
      c.strokeStyle = "#ff7a2a"; c.lineWidth = 7; c.beginPath(); c.ellipse(W * 0.63, H * 0.46, W * 0.21, H * 0.26, 0.4, 0, 7); c.stroke();
      c.fillStyle = "rgba(40,28,18,0.55)"; c.font = "800 15px Inter, Arial";
      for (let i = 0; i < 6; i++) c.fillRect(24, 30 + i * 25, W * 0.42, 5);
    }} />
    {[[0.2, 0.1, 0.1], [0.05, 0.18, 0.07], [-0.08, 0.12, 0.06]].map(([x, y, r], i) => (
      <Ball key={i} p={[x, y + 0.05 * Math.sin(t * 8 + i), 0.1]} r={r} color={i ? "#ff6a20" : "#ffb030"} ink={0} />
    ))}
    <Glow p={[0.1, 0.16, 0.15]} r={1.1} color="rgba(255,120,40,1)" o={0.42 + 0.1 * Math.sin(t * 9)} />
  </group>
);

// period farmhouse, also reused for the 1859 beat in S7
const Farmhouse: React.FC<{ p: V3; lit?: number; s?: number }> = ({ p, lit = 1, s = 1 }) => (
  <group position={p} scale={s}>
    <Box p={[0, 1.2, 0]} s={[4.4, 2.4, 3.4]} color="#272838" line={3} />
    <Box p={[0, 2.95, -0.85]} s={[4.9, 0.16, 2.2]} color="#3a2822" line={3} rot={[0.62, 0, 0]} />
    <Box p={[0, 2.95, 0.85]} s={[4.9, 0.16, 2.2]} color="#3a2822" line={3} rot={[-0.62, 0, 0]} />
    <Box p={[1.2, 3.55, -0.5]} s={[0.45, 0.9, 0.45]} color="#3a2c28" line={2} />
    {[-1.25, 0, 1.25].map((x, i) => (
      <group key={i}>
        <Box p={[x, 1.5, 1.72]} s={[0.55, 0.72, 0.05]} color={lit > 0.05 ? "#ffcf7a" : "#241a12"} line={2} />
        {lit > 0.05 ? <Glow p={[x, 1.5, 1.8]} r={0.75} color="rgba(255,190,100,1)" o={0.5 * lit} /> : null}
      </group>
    ))}
    <Box p={[0, 0.95, 1.72]} s={[0.72, 1.5, 0.06]} color="#2a1a12" line={2} />
    <Box p={[-2.3, 0.05, 1.8]} s={[4.8, 0.16, 1.1]} color="#2a2018" line={2} />
  </group>
);

const Fence: React.FC<{ z?: number }> = ({ z = -3 }) => (
  <group position={[0, 0, z]}>
    {Array.from({ length: 9 }, (_, i) => {
      const x = -5.6 + i * 1.4;
      return <Box key={i} p={[x, 0.5, 0]} s={[0.12, 1.0, 0.12]} color="#2a2018" line={2} />;
    })}
    {[0.38, 0.72].map((y) => <Box key={y} p={[0, y, 0]} s={[11.2, 0.07, 0.08]} color="#2a2018" line={1} />)}
  </group>
);

const Tree: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 1.1, 0]} rt={0.14} rb={0.22} h={2.2} color="#201610" line={2} />
    <Ball p={[0, 2.7, 0]} r={1.05} color="#0c1712" ink={0.01} />
    <Ball p={[-0.6, 2.35, 0.1]} r={0.7} color="#0a140f" ink={0.01} />
    <Ball p={[0.65, 2.4, -0.1]} r={0.75} color="#0b1610" ink={0.01} />
  </group>
);

// newspaper reader: paper hides the face, lit by the sky
const Reader: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Figure p={[0, 0, 0]} s={1} coat="#242c3a" hat arms="hold" />
    <CanvasPlane p={[0, 1.5, 0.46]} s={[1.28, 0.94]} px={[360, 260]} draw={(c, W, H) => {
      c.fillStyle = "#e9dfc4"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#241a10"; c.lineWidth = 4; c.strokeRect(3, 3, W - 6, H - 6);
      c.fillStyle = "#17110c"; c.font = "900 36px Inter, Arial"; c.textAlign = "center"; c.fillText("THE SUN", W / 2, 42);
      c.strokeStyle = "#241a10"; c.lineWidth = 3; c.beginPath(); c.moveTo(18, 54); c.lineTo(W - 18, 54); c.stroke();
      c.font = "900 25px Inter, Arial"; c.fillText("SKY ON FIRE?", W / 2, 84);
      c.fillStyle = "rgba(40,28,18,0.72)"; c.font = "700 11px Inter, Arial";
      for (let i = 0; i < 10; i++) { c.fillRect(18, 104 + i * 14, W * 0.42, 5); c.fillRect(W * 0.54, 104 + i * 14, W * 0.4, 5); }
      c.fillStyle = "rgba(255,240,200,0.15)"; c.fillRect(0, 0, W, H);
    }} />
    <Glow p={[0, 1.5, 0.58]} r={1.5} color="rgba(200,230,255,1)" o={0.2} />
  </group>
);

// low-poly observatory interior: slit, telescope, easel, Carrington
const Observatory: React.FC<{ t: number; spot: number }> = ({ t, spot }) => (
  <group>
    <Box p={[0, 4, -6.2]} s={[13, 8, 0.35]} color="#1c2534" line={3} />
    <Box p={[0, -0.1, 0]} s={[13, 0.2, 11]} color="#2a2018" line={2} />
    <Box p={[-6.4, 4, -1]} s={[0.35, 8, 11]} color="#19202c" line={3} />
    <Box p={[6.4, 4, -1]} s={[0.35, 8, 11]} color="#19202c" line={3} />
    {/* timber ceiling beams and wall panels */}
    {[0.35, 1.0].map((y) => <Box key={y} p={[0, y * 7.4, -6.0]} s={[13, 0.16, 0.2]} color="#38291d" line={2} />)}
    {[-4.6, -2.3, 0, 2.3, 4.6].map((x) => <Box key={x} p={[x, 2.2, -5.98]} s={[0.12, 4.4, 0.12]} color="#2a2018" line={1} />)}
    <CanvasPlane p={[0.95, 4.35, -5.9]} s={[2.5, 5.9]} px={[256, 560]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      c.save();
      c.beginPath(); c.moveTo(W * 0.1, H); c.lineTo(W * 0.1, H * 0.28); c.quadraticCurveTo(W * 0.5, -H * 0.02, W * 0.9, H * 0.28); c.lineTo(W * 0.9, H); c.closePath(); c.clip();
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#04091a"); g.addColorStop(0.55, "#082030"); g.addColorStop(1, "#0d3a34"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const ag = c.createLinearGradient(0, H * 0.3, 0, H);
      ag.addColorStop(0, "rgba(60,255,190,0)"); ag.addColorStop(0.6, "rgba(60,255,190,0.18)"); ag.addColorStop(1, "rgba(80,255,200,0)");
      c.fillStyle = ag; c.fillRect(0, H * 0.3, W, H * 0.7);
      for (let i = 0; i < 55; i++) { c.fillStyle = `rgba(210,235,255,${0.25 + 0.6 * ((i * 37) % 10) / 10})`; c.beginPath(); c.arc(((i * 7919) % 1000) / 1000 * W, ((i * 104729) % 1000) / 1000 * H * 0.8, 1 + (i % 3), 0, 7); c.fill(); }
      c.strokeStyle = "#0b0d1a"; c.lineWidth = 14; c.stroke();
      c.restore();
    }} />
    <Glow p={[0.95, 3.4, -5.7]} r={2.4} color="rgba(70,255,190,1)" o={0.14} />
    {/* the sun sketch on its easel */}
    <CanvasPlane p={[-1.0, 2.35, -3.9]} s={[2.45, 2.45]} px={[512, 512]} frame="#3a2414" draw={(c, W, H) => {
      c.fillStyle = "#efe3c6"; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(90,60,30,0.16)"; for (let i = 0; i < 20; i++) c.fillRect(0, (i * 71) % H, W, 2);
      const cx = W * 0.5, cy = H * 0.45, R = W * 0.27;
      const g = c.createRadialGradient(cx - R * 0.3, cy - R * 0.3, 2, cx, cy, R);
      g.addColorStop(0, "#ffe58a"); g.addColorStop(0.65, "#f2922c"); g.addColorStop(1, "#b04f12");
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      c.strokeStyle = "rgba(80,40,20,0.5)"; c.lineWidth = 3; c.stroke();
      c.fillStyle = "rgba(120,60,20,0.35)"; for (let i = 0; i < 7; i++) { const a = i * 1.7, rr = R * (0.3 + 0.55 * ((i * 37) % 10) / 10); c.beginPath(); c.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, R * 0.08, 0, 7); c.fill(); }
      const sp = [[0.62, 0.37], [0.42, 0.57]];
      sp.forEach(([x, y], i) => {
        const rr = R * (0.055 + 0.07 * spot);
        const sx = cx + (x - 0.5) * R, sy = cy + (y - 0.5) * R;
        const gg = c.createRadialGradient(sx, sy, 1, sx, sy, rr * 2.8);
        gg.addColorStop(0, "rgba(255,230,150,0.55)"); gg.addColorStop(0.5, "rgba(255,190,90,0.22)"); gg.addColorStop(1, "rgba(255,180,80,0)");
        c.fillStyle = gg; c.beginPath(); c.arc(sx, sy, rr * 2.8, 0, 7); c.fill();
        c.fillStyle = "rgba(120,45,8,0.9)"; c.beginPath(); c.arc(sx, sy, rr * 1.25, 0, 7); c.fill();
        c.fillStyle = "#4a1a04"; c.beginPath(); c.arc(sx, sy, rr * 0.72, 0, 7); c.fill();
      });
      c.fillStyle = "#3a2414"; c.font = "800 22px Inter, Arial"; c.textAlign = "center"; c.fillText("SUN · 1 SEPT 1859", W / 2, H * 0.9);
    }} />
    {/* easel frame and ledge */}
    <Box p={[-1.0, 1.07, -3.76]} s={[2.6, 0.12, 0.3]} color="#6a4a2a" line={2} />
    <Cyl p={[-1.82, 1.5, -4.18]} rt={0.055} h={3.0} color="#4a3320" line={2} rot={[0, 0, 0.2]} />
    <Cyl p={[-0.18, 1.5, -4.18]} rt={0.055} h={3.0} color="#4a3320" line={2} rot={[0, 0, -0.2]} />
    <Box p={[-1.0, 0.48, -4.18]} s={[2.0, 0.08, 0.08]} color="#4a3320" line={1} />
    <Cyl p={[-1.0, 1.25, -4.32]} rt={0.05} h={2.5} color="#4a3320" line={2} rot={[-0.18, 0, 0]} />
    <Box p={[-1.0, 3.55, -3.72]} s={[0.22, 0.09, 0.12]} color="#8a6a3a" line={1} />
    {/* telescope on its tripod, kept clear of the sketch */}
    <group position={[2.3, 0, -2.95]}>
      {[[-0.55, 0.12, 0.22], [0.55, 0.12, -0.22], [0, -0.5, 0]].map(([x, z, rz], i) => (
        <Cyl key={i} p={[x * 0.7, 0.78, z]} rt={0.055} h={1.55} color="#4a3320" line={2} rot={[z * 0.25, 0, rz]} />
      ))}
      <Ball p={[0, 1.55, 0]} r={0.19} color="#a07840" ink={0.02} />
      <Cyl p={[0.06, 2.45, 0]} rt={0.16} rb={0.21} h={2.1} color="#d8b06a" line={3} rot={[0.08, 0, 0.16]} />
      <Cyl p={[0.32, 2.45, 0.02]} rt={0.055} h={1.05} color="#8a6a3a" line={1} rot={[0.08, 0, 0.16]} />
      <Cyl p={[0.38, 1.52, 0.1]} rt={0.07} h={0.34} color="#2a2018" line={2} rot={[1.15, 0, 0.2]} />
      <Cyl p={[0.04, 3.46, 0]} rt={0.19} h={0.12} color="#2a2018" line={2} rot={[0.08, 0, 0.16]} />
      <Glow p={[0.05, 2.45, 0.15]} r={0.9} color="rgba(255,220,150,1)" o={0.10} />
    </group>
    <group position={[-2.45, 0, -2.6]}>
      <Figure p={[0, 0, 0]} s={1} coat="#3a2e20" hat={false} arms="hold" />
      <Cyl p={[0.45, 1.42, 0.3]} rt={0.035} h={0.8} color="#d8b070" line={1} rot={[0.9, 0, 0.3]} />
      <Glow p={[0.35, 1.45, 0.3]} r={0.35} color="rgba(255,220,150,1)" o={0.18} />
      <Glow p={[0, 1.3, -0.2]} r={1.1} color="rgba(255,190,110,1)" o={0.16} />
    </group>
    <group position={[-3.85, 3.45, -4.1]}>
      <Cyl p={[0, 0, 0]} rt={0.02} h={1.2} color="#0b0d12" line={1} />
      <Cyl p={[0, -0.45, 0]} rt={0.32} rb={0.52} h={0.55} color="#ffe0a0" line={2} />
      <Glow p={[0, -0.55, 0]} r={2.0} color="rgba(255,210,130,1)" o={0.62} />
      <Glow p={[0, -0.2, 0.3]} r={0.7} color="rgba(255,240,190,1)" o={0.35} />
    </group>
    <group position={[4.9, 3.0, -5.7]}>
      <Cyl p={[0, 0, 0]} rt={0.03} h={0.7} color="#0b0d12" line={1} />
      <Cyl p={[0, -0.3, 0]} rt={0.18} rb={0.28} h={0.32} color="#ffcf80" line={2} />
      <Glow p={[0, -0.35, 0.2]} r={1.3} color="rgba(255,200,120,1)" o={0.4} />
    </group>
    <Glow p={[-2.4, 0.3, -2.2]} r={2.6} color="rgba(255,180,90,1)" o={0.13} />
    <Dust t={t * 0.4} n={14} area={[5, 4, 4]} color="rgba(255,225,170,.6)" />
  </group>
);

const Tower: React.FC<{ p: V3; w: number; h: number; d: number; seed: number; on: number }> = ({ p, w, h, d, seed, on }) => (
  <group position={p}>
    <Box p={[0, h / 2, 0]} s={[w, h, d]} color="#0b1220" line={3} />
    <CanvasPlane p={[0, h / 2, d / 2 + 0.03]} s={[w * 0.9, h * 0.94]} px={[Math.round(w * 34), Math.round(h * 34)]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      c.fillStyle = "#0a111e"; c.fillRect(0, 0, W, H);
      let n = seed * 17;
      for (let y = 14; y < H - 18; y += 26) for (let x = 10; x < W - 12; x += 20) {
        n = (n * 9301 + 49297) % 233280;
        const r = n / 233280;
        if (r < 0.58 * on) { c.fillStyle = r < 0.1 * on ? "#bfe6ff" : "#ffd27a"; c.fillRect(x, y, 10, 15); }
        else { c.fillStyle = "rgba(20,30,48,0.8)"; c.fillRect(x, y, 10, 15); }
      }
      if (on < 0.2) { c.fillStyle = "rgba(255,60,40,0.9)"; c.fillRect(W * 0.46, 8, 5, 5); }
    }} />
    <Box p={[0, h + 0.12, 0]} s={[w * 0.78, 0.24, d * 0.78]} color="#070b12" line={2} />
    <Box p={[0, h + 0.55, 0]} s={[0.06, 0.9, 0.06]} color="#111a28" line={1} />
    {on > 0.5 ? <Glow p={[0, h + 1.02, 0]} r={0.4} color="rgba(255,60,40,1)" o={0.45} /> : null}
  </group>
);

const Pylon: React.FC<{ p: V3; h?: number }> = ({ p, h = 5.5 }) => (
  <group position={p}>
    <Cyl p={[-0.45, h / 2, 0]} rt={0.05} rb={0.13} h={h} color="#080d16" line={2} rot={[0, 0, -0.1]} />
    <Cyl p={[0.45, h / 2, 0]} rt={0.05} rb={0.13} h={h} color="#080d16" line={2} rot={[0, 0, 0.1]} />
    {[0.32, 0.56, 0.8].map((k) => <Box key={k} p={[0, h * k, 0]} s={[1.4 - k * 0.5, 0.06, 0.06]} color="#080d16" line={1} />)}
    <Box p={[0, h * 0.86, 0]} s={[2.3, 0.07, 0.07]} color="#080d16" line={1} />
    {[-0.85, 0, 0.85].map((x) => <Cyl key={x} p={[x, h * 0.86 + 0.12, 0]} rt={0.04} h={0.2} color="#33445a" line={1} />)}
  </group>
);

const City: React.FC<{ t: number; out: number }> = ({ t, out }) => {
  const towers = [
    { x: -5.6, w: 2.3, h: 5.2, d: 2.2, seed: 3 }, { x: -3.1, w: 2.5, h: 7.4, d: 2.5, seed: 8 },
    { x: -0.5, w: 2.2, h: 4.2, d: 2.1, seed: 5 }, { x: 1.9, w: 2.8, h: 8.4, d: 2.6, seed: 11 },
    { x: 4.7, w: 2.4, h: 6.0, d: 2.3, seed: 7 }, { x: -7.5, w: 2.0, h: 3.6, d: 2.0, seed: 2 },
    { x: 7.0, w: 2.2, h: 4.8, d: 2.1, seed: 13 }, { x: -4.4, w: 2.1, h: 6.8, d: 2.0, seed: 17 },
    { x: 3.4, w: 2.0, h: 5.0, d: 2.0, seed: 19 },
  ];
  return (
    <group>
      <CanvasPlane p={[0, 0.02, 2]} s={[80, 60]} rot={[-Math.PI / 2, 0, 0]} px={[512, 512]} draw={(c, W, H) => {
        c.fillStyle = "#070b10"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "rgba(80,110,140,0.12)"; c.lineWidth = 2;
        for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, H * i / 12); c.lineTo(W, H * i / 12); c.stroke(); c.beginPath(); c.moveTo(W * i / 12, 0); c.lineTo(W * i / 12, H); c.stroke(); }
        c.fillStyle = "rgba(180,160,100,0.25)"; for (let i = 0; i < 90; i++) c.fillRect(((i * 7919) % 1000) / 1000 * W, ((i * 104729) % 1000) / 1000 * H, 2, 2);
      }} />
      {towers.map((b, i) => {
        const threshold = 0.12 + (i / towers.length) * 0.72;
        const on = clamp(1 - (out - threshold) * 7);
        return <Tower key={i} p={[b.x, 0, -8 - (i % 3) * 1.6]} w={b.w} h={b.h} d={b.d} seed={b.seed} on={on} />;
      })}
      <Pylon p={[5.0, 0, -2.2]} h={5.4} />
      <Pylon p={[-5.6, 0, -6.5]} h={5.0} />
      <CanvasPlane p={[0, 5.1, -6.7]} s={[20, 8]} px={[640, 256]} additive draw={(c, W, H) => {
        c.clearRect(0, 0, W, H);
        c.strokeStyle = "rgba(90,120,150,0.25)"; c.lineWidth = 2;
        for (let j = 0; j < 3; j++) { c.beginPath(); for (let x = 0; x <= W; x += 12) { const y = H * (0.3 + j * 0.13) + Math.sin(x * 0.018 + j) * 8; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      }} />
      {[[-4.2, 8.6, -9, 0.0], [0.4, 9.3, -11, 1.8], [4.4, 8.9, -10, 3.4]].map(([x, y, z, ph], i) => (
        <group key={i} position={[x + Math.sin(t * 0.18 + ph) * 0.7, y, z]} rotation={[0.1, 0, 0.2]}>
          <Box p={[0, 0, 0]} s={[0.5, 0.28, 0.3]} color="#c8d4e8" line={2} />
          <Box p={[-0.66, 0, 0]} s={[0.75, 0.03, 0.42]} color="#2a5a9a" line={1} />
          <Box p={[0.66, 0, 0]} s={[0.75, 0.03, 0.42]} color="#2a5a9a" line={1} />
          <Ball p={[0, 0.18, 0]} r={0.035} color="#ff4040" ink={0} />
          <Glow p={[0, 0.18, 0.08]} r={0.55} color="rgba(255,80,60,1)" o={0.25 + 0.2 * Math.sin(t * 4 + i)} />
        </group>
      ))}
      <CanvasPlane p={[0, 4.5, -6.5]} s={[2.2, 18]} additive px={[64, 512]} draw={(c, W, H) => {
        const x = lerp(-12, 12, out);
        c.clearRect(0, 0, W, H);
        const g = c.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, "rgba(80,220,255,0)"); g.addColorStop(0.45, "rgba(120,255,210,0.2)"); g.addColorStop(0.55, "rgba(255,120,90,0.18)"); g.addColorStop(1, "rgba(80,220,255,0)");
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.fillStyle = "rgba(180,255,230,0.16)"; c.fillRect(W * 0.48 + x * 0.01, 0, W * 0.04, H);
      }} />
    </group>
  );
};

/* ================= S1 — the sky that caught fire, 0 – 12.5 ================= */
const K1 = K(CUTS[0], [
  { t: 0.0, pos: [0, 2.0, 10.0], look: [0, 3.0, -7], fov: 55 },
  { t: 6.0, pos: [0, 2.2, 8.8], look: [0, 3.3, -7], fov: 52 },
  { t: 12.5, pos: [0, 2.4, 7.6], look: [0, 3.5, -7], fov: 49 },
]);
const S1 = ({ t }: Ctx) => {
  const u = t - CUTS[0];
  const bloom = seg(u, 0.8, 3.4, Easing.out(Easing.cubic));
  const title = seg(u, 2.3, 3.5, Easing.out(Easing.cubic)) * (1 - seg(u, 5.0, 6.1));
  return (<>
    <Cam t={t} keys={K1} />
    <Lights warm="#a8c4e0" />
    <directionalLight position={[2, 7, -12]} intensity={1.4} color="#5affc8" />
    <Stars p={[0, 8, -28]} s={[70, 34]} t={t} top="#02040c" bottom="#0a2634" n={180} />
    <CanvasPlane p={[0, 4.5, -27]} s={[80, 30]} px={[512, 384]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(20,30,70,0)");
      g.addColorStop(0.5, "rgba(20,100,100,0.10)");
      g.addColorStop(0.72, "rgba(30,190,150,0.22)");
      g.addColorStop(0.84, "rgba(20,80,90,0.10)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }} />
    <Aurora p={[0, 8, -26]} s={[70, 30]} t={t} bloom={0.55 + 0.45 * bloom} seed={1} />
    <Aurora p={[0, 7.5, -24]} s={[70, 26]} t={t} bloom={0.28 * bloom} seed={5} red={0.4} />
    <Glow p={[0, 2.6, -13]} r={12} color="rgba(50,255,180,1)" o={0.10 + 0.10 * bloom} />
    <CanvasPlane p={[0, 0.0, 0]} s={[60, 50]} rot={[-Math.PI / 2, 0, 0]} px={[512, 512]} draw={(c, W, H) => {
      c.fillStyle = "#0c2016"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 700; i++) { const x = ((i * 7919) % 1000) / 1000 * W, y = ((i * 104729) % 1000) / 1000 * H; c.fillStyle = i % 3 ? "rgba(34,78,52,0.28)" : "rgba(12,34,22,0.5)"; c.fillRect(x, y, 2, 2); }
      c.strokeStyle = "rgba(180,210,190,0.10)"; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.2, H); c.lineTo(W * 0.45, 0); c.stroke();
    }} />
    <Farmhouse p={[0, 0, -7]} lit={1} />
    <Glow p={[0, 3.2, -10.5]} r={8.5} color="rgba(60,255,190,1)" o={0.16} />
    <Box p={[-5.8, 1.1, -8.6]} s={[3.4, 2.2, 3.0]} color="#22242e" line={3} />
    <Box p={[-5.8, 2.6, -8.6]} s={[3.9, 0.14, 2.4]} color="#3a2822" line={3} rot={[0.62, 0, 0]} />
    <Fence z={-3} />
    <Tree p={[4.9, 0, -4.2]} s={1.15} />
    <Tree p={[-4.7, 0, -2.6]} s={0.8} />
    <Title p={[0, 5.4, -9.5]} s={[5.2, 1.45]} a={title} text="1 SEPTEMBER 1859" sub="1:00 AM · AMERICA" fg="#eaf7ff" border="#77e6c4" />
    <Glow p={[0, 0.4, -2.5]} r={2.6} color="rgba(80,255,180,1)" o={0.05 + 0.05 * bloom} />
    <Dust t={t * 0.4} n={12} area={[9, 4, 8]} color="rgba(180,225,230,.55)" />
  </>);
};

/* ================= S2 — Carrington sees the spots, 12.5 – 23.94 ================= */
const K2 = K(CUTS[1], [
  { t: 0.0, pos: [0, 2.8, 7.9], look: [0, 2.65, -3.7], fov: 50 },
  { t: 5.5, pos: [0, 2.7, 6.9], look: [0, 2.6, -3.7], fov: 47 },
  { t: 11.44, pos: [0, 2.6, 6.0], look: [0, 2.5, -3.7], fov: 44 },
]);
const S2 = ({ t }: Ctx) => {
  const u = t - CUTS[1];
  const spot = seg(u, 4.4, 5.6, Easing.out(Easing.cubic));
  const title = seg(u, 0.5, 1.5) * (1 - seg(u, 3.4, 4.4));
  return (<>
    <Cam t={t} keys={K2} />
    <Lights warm="#ffd9a0" />
    <Observatory t={t} spot={spot} />
    <Title p={[0, 5.7, -4.3]} s={[4.8, 1.2]} a={title} text="RICHARD CARRINGTON" sub="ENGLAND · 1 SEPT 1859" fg="#fff0cf" border="#e8b86a" />
    <Glow p={[0, 2.4, -3.4]} r={2.4} color="rgba(255,210,130,1)" o={0.10 + 0.18 * spot} />
  </>);
};

/* ================= S3 — the storm leaves the sun, 23.94 – 36.2 ================= */
const K3 = K(CUTS[2], [
  { t: 0.0, pos: [1.0, 4.8, 6.0], look: [-3.8, 5.0, -16], fov: 48 },
  { t: 6.0, pos: [0.5, 4.4, 8.5], look: [-1.5, 4.2, -12], fov: 54 },
  { t: 12.26, pos: [0.4, 4.2, 9.5], look: [0, 3.6, -10], fov: 56 },
]);
const S3 = ({ t }: Ctx) => {
  const u = t - CUTS[2];
  const flare = seg(u, 1.0, 2.0) * (1 - seg(u, 7.0, 8.0));
  const title = seg(u, 2.6, 3.8) * (1 - seg(u, 7.4, 8.6));
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#b8d8ff" />
    <Stars p={[0, 9, -30]} s={[80, 38]} t={t} top="#010207" bottom="#07101e" n={190} />
    <Sun p={[-4.2, 5.0, -20]} r={2.8} t={t} flare={flare} />
    <Field p={[-4.2, 5.0, -20.4]} s={15} t={t} a={0.35} flare={flare} rgb="255,170,60" />
    <Earth p={[3.15, 1.45, -9.4]} r={1.25} t={t} spin={1.4} />
    <Field p={[3.15, 1.45, -10.1]} s={7.4} t={t} a={0.9} flare={flare * 0.4} />
    <Beam p0={[-4.0, 4.8, -18.2]} p1={[2.85, 1.55, -10.2]} ctrl={[-0.4, 7.6, -14.0]} t={t} n={82} k={seg(u, 1.4, 2.6)} />
    <Title p={[0, 8.0, -11]} s={[5.0, 1.15]} a={title} text="SOLAR STORM" sub="EARTH KI TARAF" fg="#dff4ff" border="#68c8ff" />
    <Glow p={[-4.2, 5.0, -19.5]} r={7.5} color="rgba(255,150,50,1)" o={0.12} />
    <Dust t={t * 0.25} n={10} area={[10, 6, 8]} color="rgba(190,230,255,.4)" />
  </>);
};

/* ================= S4 — impact / compass and telegraph, 36.2 – 44.98 ================= */
const K4a = K(CUTS[3], [
  { t: 0.0, pos: [0, 2.7, 7.0], look: [0, 2.6, -6], fov: 50 },
  { t: 4.2, pos: [0, 2.8, 6.2], look: [0, 2.6, -6], fov: 47 },
]);
const K4b = K(CUTS[3] + 4.2, [
  { t: 0.0, pos: [0, 3.05, 6.6], look: [0, 1.55, -2.5], fov: 50 },
  { t: 4.58, pos: [0, 2.85, 5.5], look: [0, 1.5, -2.5], fov: 46 },
]);
const S4 = ({ t }: Ctx) => {
  const u = t - CUTS[3];
  const partB = u > 4.2;
  const impact = seg(u, 0.9, 1.7, Easing.out(Easing.cubic));
  const title = seg(u, 0.2, 1.0) * (1 - seg(u, 2.8, 3.8));
  return (<>
    {partB ? <Cam t={t} keys={K4b} /> : <Cam t={t} keys={K4a} impacts={[[CUTS[3] + 1.0, 0.22]]} fovKick={[CUTS[3] + 1.0]} />}
    <Lights warm={partB ? "#ffcf9a" : "#b8d8ff"} />
    {partB ? <>
      <Box p={[0, 4.0, -5.4]} s={[14, 8, 0.3]} color="#252a34" line={3} />
      <Box p={[0, 1.0, -2.5]} s={[7.2, 0.2, 3.4]} color="#5a3a22" line={3} />
      <Box p={[0, 0.5, -2.5]} s={[6.8, 1.0, 3.0]} color="#33210f" line={2} />
      <Compass p={[-1.25, 1.1, -2.5]} t={t} />
      <TelegraphKey p={[1.2, 1.1, -2.45]} t={t} />
      <CanvasPlane p={[2.0, 3.2, -5.2]} s={[1.9, 2.35]} px={[256, 320]} draw={(c, W, H) => {
        c.clearRect(0, 0, W, H);
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#061624"); g.addColorStop(1, "#0c3330"); c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.strokeStyle = "rgba(100,255,190,0.6)"; c.lineWidth = 5;
        for (let i = 0; i < 3; i++) { c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = H * (0.25 + i * 0.2) + Math.sin(x * 0.03 + t * 2 + i) * 16; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        c.strokeStyle = "#0b0d1a"; c.lineWidth = 10; c.strokeRect(2, 2, W - 4, H - 4);
      }} />
      <CanvasPlane p={[0, 2.55, -5.15]} s={[6.2, 3.2]} px={[640, 320]} additive draw={(c, W, H) => {
        c.clearRect(0, 0, W, H);
        c.strokeStyle = "rgba(255,160,80,0.3)"; c.lineWidth = 3;
        for (let i = 0; i < 3; i++) { c.beginPath(); for (let x = 0; x <= W; x += 10) { const y = H * (0.25 + i * 0.22) + Math.sin(x * 0.02 + t + i) * 10; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      }} />
      <Label p={[-1.25, 2.25, -2.5]} text="COMPASS" color="#ffd9a0" />
      <Label p={[1.2, 2.25, -2.45]} text="TELEGRAPH" color="#ffd9a0" />
      <group position={[0, 4.35, -5.35]}>
        <Cyl p={[0, 2.0, 0]} rt={0.025} h={4.0} color="#0b0d12" line={1} />
        <Cyl p={[0, 0.05, 0]} rt={0.26} rb={0.52} h={0.32} color="#ffd88a" line={2} />
        <Glow p={[0, -0.08, 0.25]} r={2.6} color="rgba(255,200,120,1)" o={0.5} />
      </group>
      <Glow p={[-1.25, 1.9, -2.3]} r={2.2} color="rgba(255,190,100,1)" o={0.25} />
      <Dust t={t * 0.4} n={10} area={[6, 3, 5]} color="rgba(255,210,150,.55)" />
    </> : <>
      <Stars p={[0, 8, -26]} s={[70, 34]} t={t} top="#010207" bottom="#07101e" n={150} />
      <Earth p={[0, 2.6, -6]} r={2.6} t={t} spin={0.6} />
      <Field p={[0, 2.6, -6.8]} s={12} t={t} a={0.8 + impact * 0.4} flare={impact} />
      <Beam p0={[-8.5, 7.5, -9]} p1={[-1.6, 3.6, -5.2]} ctrl={[-5.2, 5.6, -8]} t={t} n={44} k={seg(u, 0.2, 0.9)} />
      {impact > 0.01 ? <ImpactRing p={[0, 2.6, -3.35]} k={impact} /> : null}
      <Title p={[0, 6.9, -9]} s={[4.6, 1.15]} a={title} text="17 GHANTE BAAD" sub="MAGNETIC FIELD" fg="#eaf7ff" border="#77c8ff" />
      <Glow p={[0, 2.6, -3.2]} r={4.5} color="rgba(180,230,255,1)" o={0.25 * impact} />
    </>}
  </>);
};

/* ================= S5 — aurora worldwide / newspaper, 44.98 – 57.22 ================= */
const K5a = K(CUTS[4], [
  { t: 0.0, pos: [0, 3.0, 8.0], look: [0, 3.0, -7], fov: 50 },
  { t: 5.0, pos: [0, 3.0, 7.2], look: [0, 3.0, -7], fov: 47 },
]);
const K5b = K(CUTS[4] + 5.0, [
  { t: 0.0, pos: [0, 1.9, 7.0], look: [0, 1.9, -2.0], fov: 48 },
  { t: 7.24, pos: [0, 1.8, 5.2], look: [0, 1.75, -2.0], fov: 42 },
]);
const S5 = ({ t }: Ctx) => {
  const u = t - CUTS[4];
  const partB = u > 5.0;
  const label1 = seg(u, 1.1, 1.7), label2 = seg(u, 2.0, 2.6), label3 = seg(u, 2.9, 3.5);
  const title = seg(u, 0.8, 1.8) * (1 - seg(u, 4.0, 4.9));
  return (<>
    {partB ? <Cam t={t} keys={K5b} /> : <Cam t={t} keys={K5a} />}
    <Lights warm={partB ? "#a8c8e8" : "#b8d8ff"} />
    {partB ? <>
      <directionalLight position={[-3, 7, -12]} intensity={1.5} color="#66ffd0" />
      <Stars p={[0, 8, -24]} s={[70, 34]} t={t} top="#02040c" bottom="#0b2634" n={160} />
      <Aurora p={[0, 8, -21]} s={[70, 28]} t={t} bloom={0.9} seed={8} red={0.25} />
      <Aurora p={[0, 6.2, -12]} s={[34, 12]} t={t} bloom={0.8} seed={10} />
      <Glow p={[0, 4.8, -10]} r={9} color="rgba(60,255,190,1)" o={0.13} />
      <CanvasPlane p={[0, 0.0, -1]} s={[60, 50]} rot={[-Math.PI / 2, 0, 0]} px={[512, 512]} draw={(c, W, H) => {
        c.fillStyle = "#10161a"; c.fillRect(0, 0, W, H);
        c.strokeStyle = "rgba(160,190,200,0.14)"; c.lineWidth = 3;
        for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, H * i / 8); c.lineTo(W, H * i / 8); c.stroke(); }
        c.fillStyle = "rgba(80,255,200,0.05)"; c.fillRect(0, 0, W, H);
      }} />
      {[-4.4, -2.4, 2.4, 4.4].map((x, i) => (
        <group key={i} position={[x, 0, -8 - (i % 2) * 1.5]}>
          <Box p={[0, 2.0 + (i % 3) * 0.7, 0]} s={[2.2, 4.0 + (i % 3) * 1.4, 2.4]} color="#1a2230" line={3} />
          <CanvasPlane p={[0, 2.0 + (i % 3) * 0.7, 1.22]} s={[1.9, 3.7 + (i % 3) * 1.3]} px={[160, 320]} draw={(c, W, H) => {
            c.clearRect(0, 0, W, H); let n = 13 + i * 7;
            for (let y = 12; y < H - 14; y += 28) for (let x = 10; x < W - 12; x += 22) { n = (n * 9301 + 49297) % 233280; if (n / 233280 < 0.34) { c.fillStyle = "#ffd27a"; c.fillRect(x, y, 9, 14); } }
          }} />
        </group>
      ))}
      <Reader p={[0, 0, -1.2]} s={1.02} />
      <Figure p={[2.5, 0, -4.4]} s={0.92} coat="#242c3a" hat arms="down" />
      <group position={[-2.7, 0, -3.4]}>
        <Cyl p={[0, 1.7, 0]} rt={0.05} h={3.4} color="#0a0e14" line={2} />
        <Box p={[0.35, 3.4, 0]} s={[0.7, 0.08, 0.08]} color="#0a0e14" line={1} />
        <Cyl p={[0.7, 3.3, 0]} rt={0.12} rb={0.26} h={0.28} color="#ffe0a0" line={2} />
        <Glow p={[0.7, 3.05, 0]} r={1.5} color="rgba(255,220,150,1)" o={0.62} />
      </group>
      <Glow p={[0, 1.6, -1.1]} r={2.8} color="rgba(190,235,255,1)" o={0.28} />
      <Glow p={[0, 2.6, -6]} r={4.5} color="rgba(80,255,200,1)" o={0.16} />
      <Dust t={t * 0.35} n={12} area={[8, 4, 7]} color="rgba(190,230,255,.55)" />
    </> : <>
      <Stars p={[0, 8, -26]} s={[70, 34]} t={t} top="#02040c" bottom="#081422" n={150} />
      <Aurora p={[0, 8, -21]} s={[70, 28]} t={t} bloom={1.0} seed={8} red={0.25} />
      <Aurora p={[0, 7.6, -13]} s={[34, 12]} t={t} bloom={1.05} seed={9} red={0.18} />
      <Glow p={[0, 4.4, -10]} r={7.0} color="rgba(60,255,190,1)" o={0.18} />
      <Earth p={[0, 3.0, -7]} r={2.6} t={t} spin={0.8} />
      <Field p={[0, 3.0, -7.8]} s={13} t={t} a={0.75} />
      <CanvasPlane p={[0, 3.0, -6.3]} s={[9.5, 9.5]} face additive px={[512, 512]} draw={(c, W, H) => {
        c.clearRect(0, 0, W, H);
        c.globalCompositeOperation = "lighter";
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = `rgba(90,255,190,${0.4 - i * 0.1})`; c.lineWidth = 5 - i;
          c.beginPath(); c.ellipse(W / 2, H / 2, W * (0.37 + i * 0.015), H * (0.11 + i * 0.012), 0, 0, 7); c.stroke();
          c.strokeStyle = `rgba(150,120,255,${0.22 - i * 0.05})`; c.lineWidth = 4;
          c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.25, H * (0.38 + i * 0.02), 0, 0, 7); c.stroke();
        }
        c.globalCompositeOperation = "source-over";
      }} />
      <Label p={[-2.05, 4.55, -4.3]} text="CUBA" a={label1} color="#b9ffe2" s={[1.55, 0.38]} size={30} />
      <Label p={[2.0, 4.95, -4.3]} text="HAWAII" a={label2} color="#b9ffe2" s={[1.55, 0.38]} size={30} />
      <Label p={[1.9, 2.05, -4.3]} text="COLOMBIA" a={label3} color="#b9ffe2" s={[1.55, 0.38]} size={30} />
      <Title p={[0, 7.7, -9]} s={[5.2, 1.2]} a={title} text="AURORA" sub="DUNIYA KE HAR KONE MEIN" fg="#dffcff" border="#74ffc8" />
      <Glow p={[0, 3.0, -4.2]} r={5.0} color="rgba(90,255,190,1)" o={0.26} />
    </>}
  </>);
};

/* ================= S6 — telegraphs run without batteries, 57.22 – 67.06 ================= */
const K6 = K(CUTS[5], [
  { t: 0.0, pos: [0, 3.0, 8.6], look: [0, 1.8, -2.8], fov: 54 },
  { t: 5.0, pos: [0, 2.8, 7.4], look: [0, 1.7, -2.7], fov: 50 },
  { t: 9.84, pos: [0, 2.7, 6.6], look: [0, 1.6, -2.6], fov: 47 },
]);
const S6 = ({ t }: Ctx) => {
  const u = t - CUTS[5];
  const title = seg(u, 4.6, 5.6) * (1 - seg(u, 8.4, 9.4));
  return (<>
    <Cam t={t} keys={K6} impacts={[[CUTS[5] + 1.4, 0.12]]} />
    <Lights warm="#ffcf9a" />
    <directionalLight position={[0, 6, 4]} intensity={1.0} color="#ffb070" />
    <Box p={[0, 4.0, -5.2]} s={[14, 8, 0.3]} color="#343b47" line={3} />
    <Box p={[0, -0.1, 0]} s={[14, 0.2, 12]} color="#2a1e14" line={2} />
    <Box p={[-6.9, 4.0, -1]} s={[0.35, 8, 12]} color="#252c38" line={3} />
    <Box p={[6.9, 4.0, -1]} s={[0.35, 8, 12]} color="#252c38" line={3} />
    <Box p={[0, 1.0, -2.0]} s={[7.0, 0.2, 3.2]} color="#7a5230" line={3} />
    <Box p={[0, 0.5, -2.0]} s={[6.6, 1.0, 2.9]} color="#4a3018" line={2} />
    <TelegraphKey p={[0.75, 1.1, -1.7]} t={t} />
    <TelegraphKey p={[-0.8, 1.1, -2.1]} t={t + 0.7} />
    <BurningPaper p={[-1.35, 1.12, -1.3]} t={t} />
    <group position={[2.9, 1.1, -2.0]}>
      <Cyl p={[0, 0.3, 0]} rt={0.4} rb={0.5} h={0.6} color="#3a2514" line={3} />
      <Cyl p={[0, 0.65, 0]} rt={0.5} h={0.1} color="#7a5630" line={2} />
      <CanvasPlane p={[0, 0.0, 0.55]} s={[0.36, 1.5]} rot={[0, 0, 0.08]} px={[80, 380]} draw={(c, W, H) => {
        c.fillStyle = "#e8dcc0"; c.fillRect(0, 0, W, H);
        c.fillStyle = "#2a1a10"; for (let i = 0; i < 30; i++) { const x = 18 + (i % 2) * 22, y = 20 + i * 11; if (i % 3) c.fillRect(x, y, 10, 3); }
      }} />
    </group>
    <Figure p={[-2.2, 0, -3.1]} s={1.0} coat="#3a3a44" hat arms="up" flip />
    <Figure p={[2.0, 0, -3.3]} s={0.94} coat="#33404e" hat arms="up" />
    <group position={[-4.4, 3.2, -5.1]}>
      <Cyl p={[0, 0, 0]} rt={0.02} h={0.9} color="#0b0d12" line={1} />
      <Cyl p={[0, -0.4, 0]} rt={0.2} rb={0.32} h={0.38} color="#ffd88a" line={2} />
      <Glow p={[0, -0.45, 0.2]} r={1.7} color="rgba(255,200,120,1)" o={0.55} />
    </group>
    <group position={[4.4, 3.2, -5.1]}>
      <Cyl p={[0, 0, 0]} rt={0.02} h={0.9} color="#0b0d12" line={1} />
      <Cyl p={[0, -0.4, 0]} rt={0.2} rb={0.32} h={0.38} color="#ffd88a" line={2} />
      <Glow p={[0, -0.45, 0.2]} r={1.7} color="rgba(255,200,120,1)" o={0.55} />
    </group>
    <Glow p={[0, 2.4, -3.8]} r={4.6} color="rgba(255,160,80,1)" o={0.16} />
    <Glow p={[0, 3.6, -4.9]} r={5.2} color="rgba(255,190,120,1)" o={0.12} />
    <CanvasPlane p={[0, 3.1, -5.05]} s={[8.2, 4.2]} px={[640, 340]} additive draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      c.strokeStyle = "rgba(255,160,80,0.3)"; c.lineWidth = 3;
      for (let i = 0; i < 4; i++) { c.beginPath(); for (let x = 0; x <= W; x += 10) { const y = H * (0.18 + i * 0.2) + Math.sin(x * 0.018 + t * 1.6 + i) * 12; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      for (let i = 0; i < 8; i++) { const x = ((i * 7919 + t * 30) % 1000) / 1000 * W, y = ((i * 104729) % 1000) / 1000 * H; c.fillStyle = "rgba(255,220,160,0.8)"; c.beginPath(); c.arc(x, y, 2 + (i % 2), 0, 7); c.fill(); }
    }} />
    <CanvasPlane p={[1.95, 3.2, -5.0]} s={[1.8, 2.2]} px={[240, 300]} draw={(c, W, H) => {
      c.clearRect(0, 0, W, H);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#061624"); g.addColorStop(1, "#0c3330"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(100,255,190,0.55)"; c.lineWidth = 5;
      for (let i = 0; i < 3; i++) { c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = H * (0.25 + i * 0.2) + Math.sin(x * 0.03 + t * 2 + i) * 14; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.strokeStyle = "#0b0d1a"; c.lineWidth = 10; c.strokeRect(2, 2, W - 4, H - 4);
    }} />
    <Title p={[0, 4.35, -4.5]} s={[4.8, 1.1]} a={title} text="BINA BATTERY" sub="MESSAGE" fg="#ffe3c0" border="#ff9a5a" />
    <Dust t={t * 0.5} n={14} area={[7, 4, 5]} color="rgba(255,200,140,.6)" />
  </>);
};

/* ================= S7 — 1859 was lucky / today is not, 67.06 – 78.12 ================= */
const K7a = K(CUTS[6], [
  { t: 0.0, pos: [0, 3.0, 14.0], look: [0, 2.8, -8], fov: 55 },
  { t: 4.0, pos: [0, 3.1, 13.0], look: [0, 2.8, -8], fov: 52 },
]);
const K7b = K(CUTS[6] + 4.0, [
  { t: 0.0, pos: [0, 3.2, 13.0], look: [0, 4.5, -8], fov: 52 },
  { t: 7.06, pos: [0, 3.5, 9.5], look: [0, 4.8, -8], fov: 47 },
]);
const S7 = ({ t }: Ctx) => {
  const u = t - CUTS[6];
  const partB = u > 4.0;
  const out = seg(u, 5.2, 9.2, Easing.inOut(Easing.cubic));
  const old = seg(u, 0.3, 1.3) * (1 - seg(u, 2.6, 3.6));
  const now = seg(u, 4.4, 5.4) * (1 - seg(u, 8.0, 9.0));
  const end = seg(u, 8.8, 9.8);
  return (<>
    {partB ? <Cam t={t} keys={K7b} /> : <Cam t={t} keys={K7a} />}
    <Lights warm={partB ? "#9fb8d8" : "#9fb8d8"} />
    {partB ? <>
      <directionalLight position={[-4, 7, -10]} intensity={1.2} color="#66ffd0" />
      <Stars p={[0, 8, -26]} s={[70, 34]} t={t} top="#02040c" bottom="#0b2634" n={170} />
      <Aurora p={[0, 8, -22]} s={[70, 28]} t={t} bloom={0.85} seed={12} red={0.5} />
      <Glow p={[0, 5.4, -12]} r={10} color="rgba(60,255,190,1)" o={0.12} />
      <City t={t} out={out} />
      <Title p={[0, 8.2, -4.5]} s={[5.2, 1.2]} a={now} text="AAJ" sub="SATELLITES · GPS · GRID" fg="#dff4ff" border="#68c8ff" />
      <Title p={[0, 4.6, -4.0]} s={[5.4, 1.35]} a={end} text="SAB THAM SAKTA HAI" sub="ARABON KA NUKSAN" fg="#ffe0d0" border="#ff7a5a" />
    </> : <>
      <directionalLight position={[0, 7, -12]} intensity={1.1} color="#5affc8" />
      <Stars p={[0, 8, -28]} s={[70, 34]} t={t} top="#02040c" bottom="#0a2634" n={160} />
      <Aurora p={[0, 8, -26]} s={[70, 30]} t={t} bloom={0.85} seed={4} />
      <CanvasPlane p={[0, 0, 0]} s={[70, 50]} rot={[-Math.PI / 2, 0, 0]} px={[512, 512]} draw={(c, W, H) => {
        c.fillStyle = "#0c2016"; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 700; i++) { const x = ((i * 7919) % 1000) / 1000 * W, y = ((i * 104729) % 1000) / 1000 * H; c.fillStyle = i % 3 ? "rgba(34,78,52,0.28)" : "rgba(12,34,22,0.5)"; c.fillRect(x, y, 2, 2); }
      }} />
      <Farmhouse p={[0, 0, -8]} lit={0.9} s={1.0} />
      <Glow p={[0, 3.2, -11.5]} r={8.5} color="rgba(60,255,190,1)" o={0.16} />
      <Fence z={-4} />
      <Tree p={[4.8, 0, -5.5]} s={1.0} />
      <Title p={[0, 5.0, -4.2]} s={[5.2, 1.3]} a={old} text="1859" sub="NUKSAN KAM" fg="#eaf7ff" border="#77e6c4" />
    </>}
  </>);
};

/* ================= S8 — closing, 78.12 – 90.2 ================= */
const K8 = K(CUTS[7], [
  { t: 0.0, pos: [0, 3.5, 10.0], look: [0, 3.2, -12], fov: 52 },
  { t: 12.08, pos: [0, 3.6, 8.0], look: [0, 3.8, -14], fov: 48 },
]);
const S8 = ({ t }: Ctx) => {
  const u = t - CUTS[7];
  const flare = seg(u, 0.5, 2.0) * (0.5 + 0.5 * Math.sin(u * 1.2));
  const card = seg(u, 2.2, 3.4) * (1 - seg(u, 6.8, 7.8));
  const final = seg(u, 7.8, 9.0);
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#ffd0a0" />
    <Stars p={[0, 8, -30]} s={[80, 38]} t={t} top="#010207" bottom="#07101e" n={200} />
    <Sun p={[0, 4.2, -18]} r={4.0} t={t} flare={flare} />
    <Field p={[0, 4.2, -18.5]} s={20} t={t} a={0.25} flare={flare} rgb="255,170,60" />
    <Earth p={[3.0, 1.5, -7.5]} r={0.7} t={t} spin={0.5} />
    <Title p={[0, 7.2, -6.5]} s={[5.4, 1.4]} a={card} text="CARRINGTON EVENT" sub="1859" fg="#fff0d0" border="#ffb060" />
    <Title p={[0, 5.9, -5.5]} s={[4.8, 1.5]} a={final} text="KAB?" sub="SURAJ DOBARA KAR SAKTA HAI" fg="#ffe0d0" border="#ff6a4a" />
    <Glow p={[0, 4.2, -13.5]} r={7.0} color="rgba(255,140,50,1)" o={0.12 + 0.05 * flare} />
  </>);
};

/* ================= labels, captions, overlays ================= */
const Title: React.FC<{ p: V3; s: [number, number]; a: number; text: string; sub?: string; fg?: string; border?: string; face?: boolean }> = ({ p, s, a, text, sub, fg = "#dff0ff", border = "#7fd6ff", face }) => (
  <CanvasPlane p={p} s={s} face={face} px={[Math.round(s[0] * 200), Math.round(s[1] * 200)]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.globalAlpha = a;
    c.fillStyle = "rgba(8,12,18,0.92)"; c.fillRect(0, 0, W, H);
    c.strokeStyle = border; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
    c.textAlign = "center"; c.fillStyle = fg;
    c.font = `900 ${Math.round(H * (sub ? 0.32 : 0.42))}px Inter, Arial`;
    c.fillText(text, W / 2, H * (sub ? 0.44 : 0.6));
    if (sub) { c.fillStyle = "#9fc7e8"; c.font = `700 ${Math.round(H * 0.17)}px Inter, Arial`; c.fillText(sub, W / 2, H * 0.76); }
  }} />
);

const Label: React.FC<{ p: V3; text: string; a?: number; color?: string; size?: number; s?: [number, number] }> = ({ p, text, a = 1, color = "#dff4ff", size = 34, s = [1.7, 0.42] }) => (
  <CanvasPlane p={p} s={s} face px={[Math.round(s[0] * 220), Math.round(s[1] * 220)]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.globalAlpha = a;
    c.fillStyle = "rgba(5,10,16,0.82)"; c.fillRect(5, 8, W - 10, H - 16);
    c.strokeStyle = color; c.lineWidth = 2; c.strokeRect(5, 8, W - 10, H - 16);
    c.fillStyle = color; c.beginPath(); c.arc(24, H / 2, 5, 0, 7); c.fill();
    c.font = `900 ${size}px Inter, Arial`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(text, 38, H / 2 + 2);
  }} />
);

const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const idx = CAPTIONS.findIndex((c, i) => t >= c.a - 0.02 && t < (CAPTIONS[i + 1]?.a ?? 999) - 0.02);
  const g = CAPTIONS[Math.max(0, idx)];
  const sc = interpolateLocal(t - g.a);
  return <div style={{ position: "absolute", left: 26, right: 26, top: 884, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 76, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "11px #000", paintOrder: "stroke fill", transform: `scale(${sc})`, textShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{g.text}</div>;
};
function interpolateLocal(d: number) {
  const k = clamp(d / 0.12);
  const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  return 0.75 + 0.25 * (d <= 0 ? 0 : back);
}

const Flash: React.FC<{ at: number; dur?: number; color?: string; o?: number }> = ({ at, dur = 0.45, color = "#eaf6ff", o = 0.75 }) => {
  const f = useCurrentFrame(), t = f / FPS, k = t - at;
  if (k < 0 || k > dur) return null;
  return <AbsoluteFill style={{ background: color, opacity: o * (1 - k / dur), mixBlendMode: "screen", pointerEvents: "none" }} />;
};
const SolarWave: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const k = seg(t, 70.8, 74.4, Easing.inOut(Easing.cubic));
  if (k <= 0 || k >= 1) return null;
  return <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(90,255,190,${0.20 * (1 - k)}) 0%, rgba(255,100,70,${0.16 * (1 - k)}) ${18 + k * 70}%, transparent ${28 + k * 72}%)`, mixBlendMode: "screen", pointerEvents: "none" }} />;
};
const FadeOut: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  return <AbsoluteFill style={{ background: "#03060c", opacity: clamp((t - 89.0) / 1.2), pointerEvents: "none" }} />;
};

/* ================= MAIN ================= */
export const Carrington: React.FC = () => (
  <>
    <Audio src={staticFile("carrington-voice.wav")} />
    <Scene start={CUTS[0]} end={CUTS[1]} first bg="#050912">{c => <S1 {...c} />}</Scene>
    <Scene start={CUTS[1]} end={CUTS[2]} bg="#0a0d14">{c => <S2 {...c} />}</Scene>
    <Scene start={CUTS[2]} end={CUTS[3]} bg="#03050c">{c => <S3 {...c} />}</Scene>
    <Scene start={CUTS[3]} end={CUTS[4]} trans="flash" bg="#04070e">{c => <S4 {...c} />}</Scene>
    <Scene start={CUTS[4]} end={CUTS[5]} bg="#050912">{c => <S5 {...c} />}</Scene>
    <Scene start={CUTS[5]} end={CUTS[6]} bg="#0a0d12">{c => <S6 {...c} />}</Scene>
    <Scene start={CUTS[6]} end={CUTS[7]} bg="#040810">{c => <S7 {...c} />}</Scene>
    <Scene start={CUTS[7]} end={CUTS[8]} bg="#03050c">{c => <S8 {...c} />}</Scene>
    <Grade t={0} shaft={false} tint="rgba(40,100,130,.06)" />
    <SolarWave />
    <Flash at={CUTS[3] + 1.0} dur={0.7} o={0.8} />
    <Flash at={CUTS[3] + 4.15} dur={0.3} o={0.55} />
    <Flash at={CUTS[4] + 4.95} dur={0.3} o={0.45} />
    <Flash at={CUTS[6] + 3.95} dur={0.3} o={0.45} />
    <FadeOut />
    <Captions />
  </>
);
