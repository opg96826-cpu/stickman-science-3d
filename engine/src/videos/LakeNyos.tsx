// LAKE NYOS — Cameroon, 21 August 1986. 9:16 720x1280 30fps, Hinglish VO.
// 8 scenes cut on sentence boundaries. No gore: the killer is an invisible CO2
// cloud, read through mist, dead window-lights and a cold, quiet lake.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, Ball, CanvasPlane } from "../style/toon";
import { Lights, Sign, seg, lerp, clamp, V3, Grade } from "../style/kit";
import { Glow, Dust } from "../style/props";
import { Cam, Key, Stars } from "../style/extra";
import CAPTIONS from "../../public/nyos-captions.json";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip";

/* cut list (seconds, from aligned sentence boundaries) */
const CUTS = [0, 14.42, 27.06, 38.7, 55.14, 72.26, 86.78, 101.36, 111.0];
export const DURATION = 3330;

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
    <AbsoluteFill style={{ opacity: first || trans === "flash" || trans === "whip" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, background: bg, filter: `saturate(1.06) contrast(1.05) brightness(1.0)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 200 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#eaf4ff", opacity: 1 - clamp(f / 7) }} /> : null}
    </AbsoluteFill>
  );
};

const K = (t0: number, ks: Key[]): Key[] => ks.map((k) => ({ ...k, t: k.t + t0 }));

/* ================= shared props ================= */

// calm lake surface with drifting ripples + moon reflection
const Lake: React.FC<{ p: V3; t: number; s?: [number, number]; red?: number; ripple?: number }> = ({ p, t, s = [52, 40], red = 0, ripple = 1 }) => (
  <CanvasPlane p={p} s={s} rot={[-Math.PI / 2, 0, 0]} px={[512, 512]} draw={(c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, red > 0.02 ? "#241a1a" : "#0b1c30");
    g.addColorStop(0.55, red > 0.02 ? "#1a1416" : "#081524");
    g.addColorStop(1, red > 0.02 ? "#2a1214" : "#06101c");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const mx = W * 0.44;
    const rg = c.createLinearGradient(mx - 26, 0, mx + 26, 0);
    rg.addColorStop(0, "rgba(200,220,255,0)"); rg.addColorStop(0.5, `rgba(205,225,255,${0.15 - 0.1 * red})`); rg.addColorStop(1, "rgba(200,220,255,0)");
    c.fillStyle = rg; c.fillRect(mx - 34, 0, 68, H);
    c.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      const y0 = (i / 28) * H;
      c.strokeStyle = `rgba(150,190,235,${0.04 + 0.05 * (1 - i / 28)})`;
      c.beginPath();
      for (let x = 0; x <= W; x += 12) {
        const yy = y0 + Math.sin(x * 0.021 + t * (0.7 + i * 0.02) + i * 1.7) * (2.0 + i * 0.1) * ripple;
        x ? c.lineTo(x, yy) : c.moveTo(x, yy);
      }
      c.stroke();
    }
  }} />
);

// thatched hut with a warm window
const Hut: React.FC<{ p: V3; s?: number; lit?: number }> = ({ p, s = 1, lit = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.65, 0]} rt={0.85} rb={0.98} h={1.3} color="#5a4632" line={3} />
    <Cyl p={[0, 1.62, 0]} rt={0.02} rb={1.18} h={0.9} color="#3a2818" line={3} />
    <Box p={[0, 0.62, 0.92]} s={[0.36, 0.44, 0.06]} color={lit > 0.03 ? "#ffd48a" : "#241a12"} line={2} />
    {lit > 0.03 ? <Glow p={[0, 0.65, 1.02]} r={0.8} color="rgba(255,190,100,1)" o={0.7 * lit} /> : null}
  </group>
);

// row of forested cones
const Ridge: React.FC<{ p: V3; n?: number; spread?: number; color?: string }> = ({ p, n = 9, spread = 30, color = "#0c1a13" }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => {
      const x = -spread / 2 + (i / (n - 1)) * spread;
      const h = 3.4 + ((i * 37) % 5) * 0.8, r = 2.4 + ((i * 53) % 4) * 0.7;
      return <Cyl key={i} p={[x, h / 2 - 0.3, ((i * 29) % 5) * 0.4 - 0.8]} rt={0.02} rb={r} h={h} color={color} line={2} />;
    })}
  </group>
);

// far shore: bank + village + ridge behind
const Shore: React.FC<{ lit?: number; z?: number }> = ({ lit = 1, z = -9 }) => (
  <group>
    <Box p={[0, 0.1, z]} s={[30, 0.5, 6]} color="#1a2418" line={2} />
    {[[-4.4, 0.3], [-2.5, -0.2], [3.8, 0.4], [1.9, -0.3], [0.1, 0.15]].map(([x, dz], i) => (
      <Hut key={i} p={[x, 0.36, z + dz]} s={0.85 + (i % 3) * 0.14} lit={lit * (i % 2 ? 1 : 0.72)} />
    ))}
    <Ridge p={[0, 0.25, z - 4.2]} n={9} spread={32} color="#0b1710" />
  </group>
);

const Moon: React.FC<{ p: V3; r?: number }> = ({ p, r = 1.15 }) => (
  <group position={p}>
    <Ball p={[0, 0, 0]} r={r} color="#dfe9ff" ink={0.02} />
    <Glow p={[0, 0, 0.35]} r={r * 5.2} color="rgba(190,215,255,1)" o={0.14} />
  </group>
);

// drifting fog puff (semi-transparent, non-additive)
const Mist: React.FC<{ p: V3; w: number; h: number; o?: number; rot?: V3; seed?: number }> = ({ p, w, h, o = 0.5, rot, seed = 1 }) => (
  <CanvasPlane p={p} s={[w, h]} rot={rot} px={[160, 120]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H);
    const m = Math.min(W, H);
    for (let i = 0; i < 5; i++) {
      const cx = W * (0.3 + 0.4 * (((i * 37 + seed * 13) % 100) / 100));
      const cy = H * (0.36 + 0.28 * (((i * 53 + seed * 7) % 100) / 100));
      const rr = m * (0.16 + 0.06 * (((i * 29) % 10) / 10));
      const rg = c.createRadialGradient(cx, cy, 1, cx, cy, rr);
      rg.addColorStop(0, `rgba(214,232,244,${o})`);
      rg.addColorStop(0.55, `rgba(200,220,235,${o * 0.55})`);
      rg.addColorStop(1, "rgba(200,220,235,0)");
      c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.fill();
    }
  }} />
);

// expanding CO2 / vapour cloud
const Cloud: React.FC<{ p: V3; k: number; o?: number; spread?: number }> = ({ p, k, o = 0.42, spread = 8 }) => {
  const v = clamp(k * 2.5);
  return (
    <group position={p}>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2, ring = i % 3;
        const rr = (1.1 + 2.4 * k) * (0.75 + 0.25 * ring);
        return <Mist key={i} seed={i + 1} p={[Math.cos(a) * spread * k * (0.35 + 0.22 * ring), 1.3 * k + ring * 0.55 + Math.sin(i * 1.7) * 0.35, Math.sin(a) * spread * k * 0.32]} w={rr * 2.1} h={rr * 1.4} o={o * (1 - 0.12 * ring) * v} />;
      })}
    </group>
  );
};

// water fountain: narrow jet + ballistic spray crown
const Fountain: React.FC<{ p: V3; u: number; k: number }> = ({ p, u, k }) => {
  const h = 5.0 * k, parts: React.ReactNode[] = [];
  for (let i = 0; i < 54; i++) {
    const ph = (u * 0.85 + i * 0.053) % 1, ang = (i / 54) * Math.PI * 2;
    const rad = 0.12 + 2.3 * Math.pow(ph, 1.25);
    parts.push(<Ball key={i} p={[Math.cos(ang) * rad, h * (1 - ph) + 0.15, Math.sin(ang) * rad * 0.5]} r={0.03 + 0.035 * (1 - ph)} color="#d8f0ff" ink={0.01} />);
  }
  return (
    <group position={p}>
      <Cyl p={[0, h * 0.5, 0]} rt={0.13} rb={0.28} h={h} color="#b8dcf2" line={2} />
      <Glow p={[0, h * 0.62, 0.2]} r={2.4} color="rgba(190,230,255,1)" o={0.24 * k} />
      {parts}
    </group>
  );
};

// vertical cross-section of the lake (portrait slab)
const Slice: React.FC<{ p: V3; s: [number, number]; t: number; glow?: number }> = ({ p, s, t, glow = 1 }) => (
  <CanvasPlane p={p} s={s} px={[420, 676]} frame="#0b1622" draw={(c, W, H) => {
    c.fillStyle = "#140f0c"; c.fillRect(0, 0, W, H);
    const topH = H * 0.3;
    let g = c.createLinearGradient(0, 0, 0, topH);
    g.addColorStop(0, "#21557c"); g.addColorStop(1, "#163e5c");
    c.fillStyle = g; c.fillRect(0, 0, W, topH);
    g = c.createLinearGradient(0, topH, 0, H);
    g.addColorStop(0, "#134045"); g.addColorStop(0.6, "#0c2a2e"); g.addColorStop(1, "#081c20");
    c.fillStyle = g; c.fillRect(0, topH, W, H - topH);
    // chemocline
    c.strokeStyle = "rgba(120,230,195,0.9)"; c.lineWidth = 4;
    c.beginPath();
    for (let x = 0; x <= W; x += 8) { const y = topH + Math.sin(x * 0.02 + t * 1.1) * 7; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    // dissolved CO2
    for (let i = 0; i < 150; i++) {
      const x = ((i * 97) % 1000) / 1000 * W;
      const y = topH + 14 + ((i * 53) % 1000) / 1000 * (H - topH - 26);
      c.fillStyle = `rgba(150,235,210,${0.1 + 0.22 * ((i * 7) % 10) / 10})`;
      c.beginPath(); c.arc(x, y, 1.4 + (i % 3), 0, 7); c.fill();
    }
    // rising bubbles
    for (let i = 0; i < 18; i++) {
      const u = ((t * 0.1 + i * 0.137) % 1);
      const x = W * (0.16 + 0.68 * ((i * 37) % 100) / 100);
      const y = H - 30 - u * (H - topH - 44);
      c.strokeStyle = "rgba(190,255,230,0.7)"; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, 2.5 + (i % 3) * 2, 0, 7); c.stroke();
    }
    // volcano vent
    c.fillStyle = "#2a1a14";
    c.beginPath(); c.moveTo(W * 0.34, H); c.lineTo(W * 0.5, H * 0.74); c.lineTo(W * 0.66, H); c.closePath(); c.fill();
    c.strokeStyle = "#ff7a3a"; c.lineWidth = 4; c.stroke();
    const vg = c.createRadialGradient(W * 0.5, H * 0.74, 2, W * 0.5, H * 0.74, 70);
    vg.addColorStop(0, `rgba(255,140,60,${0.85 * glow})`); vg.addColorStop(1, "rgba(255,120,40,0)");
    c.fillStyle = vg; c.beginPath(); c.arc(W * 0.5, H * 0.74, 70, 0, 7); c.fill();
    // labels
    c.fillStyle = "rgba(232,245,255,0.94)"; c.font = "800 19px Inter, Arial"; c.textAlign = "left";
    c.fillText("SURFACE LAYER", 16, 28);
    c.fillText("DEEP WATER · CO2", 16, topH + 34);
    c.textAlign = "center"; c.fillText("VOLCANO", W * 0.5, H - 12);
  }} />
);

// stylised Africa map plate
const MapPlate: React.FC<{ p: V3; s: [number, number]; pin?: number; two?: boolean }> = ({ p, s, pin = 1, two }) => (
  <CanvasPlane p={p} s={s} px={[460, 540]} frame="#0d1a2a" draw={(c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0c1b2c"); g.addColorStop(1, "#08131f");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(120,170,220,0.12)"; c.lineWidth = 1;
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(0, H * i / 8); c.lineTo(W, H * i / 8); c.stroke(); c.beginPath(); c.moveTo(W * i / 8, 0); c.lineTo(W * i / 8, H); c.stroke(); }
    // africa silhouette
    const pts: [number, number][] = [[0.3, 0.08], [0.42, 0.05], [0.55, 0.09], [0.6, 0.17], [0.58, 0.25], [0.66, 0.3], [0.7, 0.4], [0.66, 0.5], [0.6, 0.56], [0.58, 0.68], [0.52, 0.8], [0.46, 0.89], [0.4, 0.86], [0.36, 0.76], [0.34, 0.64], [0.28, 0.56], [0.24, 0.46], [0.18, 0.4], [0.16, 0.3], [0.2, 0.22], [0.24, 0.14]];
    c.beginPath();
    pts.forEach(([x, y], i) => { const px = x * W, py = y * H; i ? c.lineTo(px, py) : c.moveTo(px, py); });
    c.closePath();
    c.fillStyle = "#1f4a34"; c.fill();
    c.strokeStyle = "#5fbf86"; c.lineWidth = 4; c.stroke();
    // cameroon pin
    const cx = 0.33 * W, cy = 0.42 * H;
    c.fillStyle = "#ff5a3a"; c.beginPath(); c.arc(cx, cy, 9 * pin, 0, 7); c.fill();
    c.strokeStyle = "rgba(255,90,58,0.5)"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 16 + 10 * pin, 0, 7); c.stroke();
    if (two) {
      const mx = 0.44 * W, my = 0.56 * H;
      c.fillStyle = "#ffb03a"; c.beginPath(); c.arc(mx, my, 7, 0, 7); c.fill();
      c.strokeStyle = "rgba(255,176,58,0.8)"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(mx, my); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#ffd9a0"; c.font = "800 17px Inter, Arial"; c.textAlign = "left"; c.fillText("MONOUN", mx + 14, my + 8);
    }
    c.fillStyle = "#cfe6ff"; c.font = "800 18px Inter, Arial"; c.textAlign = "left"; c.fillText("CAMEROON", cx + 14, cy - 14);
  }} />
);

// in-world info card
const Card: React.FC<{ p: V3; s: [number, number]; a: number; title?: string; value?: string; fg?: string; border?: string }> = ({ p, s, a, title, value, fg = "#cfeaff", border = "#7fc7ff" }) => (
  <CanvasPlane p={p} s={s} px={[Math.round(s[0] * 200), Math.round(s[1] * 200)]} face draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.globalAlpha = a;
    c.fillStyle = "rgba(8,12,18,0.92)"; c.fillRect(0, 0, W, H);
    c.strokeStyle = border; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
    c.textAlign = "center"; c.fillStyle = fg;
    if (title) { c.font = "800 28px Inter, Arial"; c.fillText(title, W / 2, H * 0.36); }
    if (value) { c.font = "900 64px Inter, Arial"; c.fillText(value, W / 2, H * 0.82); }
  }} />
);

// title plate with optional subline
const Title: React.FC<{ p: V3; s: [number, number]; a: number; text: string; sub?: string; fg?: string; border?: string }> = ({ p, s, a, text, sub, fg = "#dff0ff", border = "#7fd6ff" }) => (
  <CanvasPlane p={p} s={s} px={[Math.round(s[0] * 200), Math.round(s[1] * 200)]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.globalAlpha = a;
    c.fillStyle = "rgba(8,12,18,0.92)"; c.fillRect(0, 0, W, H);
    c.strokeStyle = border; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
    c.textAlign = "center"; c.fillStyle = fg;
    c.font = `900 ${Math.round(H * (sub ? 0.32 : 0.42))}px Inter, Arial`;
    c.fillText(text, W / 2, H * (sub ? 0.44 : 0.6));
    if (sub) { c.fillStyle = "#9fc7e8"; c.font = `700 ${Math.round(H * 0.17)}px Inter, Arial`; c.fillText(sub, W / 2, H * 0.76); }
  }} />
);

/* ================= S1 — the calm lake, 0 – 14.42 ================= */
const K1 = K(CUTS[0], [
  { t: 0.0, pos: [0.0, 3.1, 11.0], look: [0, 1.35, -8], fov: 55 },
  { t: 6.0, pos: [0.0, 2.7, 9.2], look: [0, 1.3, -8], fov: 51 },
  { t: 14.42, pos: [0.0, 2.35, 8.0], look: [0, 1.25, -8], fov: 47 },
]);
const S1 = ({ t, f }: Ctx) => {
  const u = t - CUTS[0];
  const title = seg(u, 4.2, 6.2, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K1} />
    <Lights warm="#9fb0c8" />
    <Stars p={[0, 6.5, -17]} s={[50, 20]} t={t} top="#03060d" bottom="#0b1526" n={150} />
    <Moon p={[-3.6, 7.4, -18]} r={1.25} />
    <Lake p={[0, 0, 0]} t={t} />
    <Shore lit={0.9} z={-9} />
    <Dust t={t * 0.4} n={10} area={[9, 4, 8]} color="rgba(170,200,235,.45)" />
    <Title p={[0, 4.15, -7.6]} s={[4.6, 1.5]} a={title} text="LAKE NYOS" sub="1986 · CAMEROON" />
    <Glow p={[0, 0.15, 2.5]} r={2.2} color="rgba(120,220,190,1)" o={0.05 + 0.03 * Math.sin(u * 1.6)} />
  </>);
};

/* ================= S2 — the place / the village, 14.42 – 27.06 ================= */
const K2a = K(CUTS[1], [
  { t: 0.0, pos: [0.0, 2.3, 9.6], look: [0, 2.3, -3], fov: 48 },
  { t: 6.2, pos: [0.0, 2.25, 8.5], look: [0, 2.25, -3], fov: 43 },
]);
const K2b = K(CUTS[1] + 6.2, [
  { t: 0.0, pos: [0.0, 3.1, 10.8], look: [0, 1.25, -7], fov: 52 },
  { t: 6.44, pos: [0.0, 2.55, 8.6], look: [0, 1.2, -7], fov: 47 },
]);
const S2 = ({ t }: Ctx) => {
  const u = t - CUTS[1];
  const partB = u > 6.2;
  const date = seg(u, 0.8, 1.8, Easing.out(Easing.cubic));
  return (<>
    {partB ? <Cam t={t} keys={K2b} /> : <Cam t={t} keys={K2a} />}
    <Lights warm={partB ? "#9fb0c8" : "#a8c0e0"} />
    {partB ? <>
      <Stars p={[0, 6.5, -17]} s={[50, 20]} t={t} top="#03060d" bottom="#0b1526" n={130} />
      <Moon p={[-4.8, 7.0, -16]} r={1.1} />
      <Lake p={[0, 0, 0]} t={t} />
      <Shore lit={0.95} z={-9} />
      <Glow p={[0.4, 0.08, 1.4]} r={1.8} color="rgba(120,225,195,1)" o={0.12 + 0.05 * Math.sin(u * 2)} />
      <Dust t={t * 0.4} n={10} area={[9, 4, 8]} color="rgba(170,200,235,.45)" />
    </> : <>
      <MapPlate p={[0, 2.45, -3]} s={[4.7, 5.3]} pin={date} />
      <Sign p={[0, 5.75, -2.95]} s={[3.4, 0.6]} text="21 AUGUST 1986" bg="#101820" fg="#cfe6ff" size={44} />
    </>}
  </>);
};

/* ================= S3 — the deep layer builds, 27.06 – 38.7 ================= */
const K3 = K(CUTS[2], [
  { t: 0.0, pos: [0.0, 3.7, 9.4], look: [0, 3.6, -4], fov: 48 },
  { t: 5.6, pos: [0.0, 3.65, 8.2], look: [0, 3.55, -4], fov: 44 },
  { t: 11.64, pos: [0.0, 3.6, 8.0], look: [0, 3.5, -4], fov: 43 },
]);
const S3 = ({ t }: Ctx) => {
  const u = t - CUTS[2];
  const glow = 0.7 + 0.3 * Math.sin(u * 1.8);
  return (<>
    <Cam t={t} keys={K3} />
    <Lights warm="#a8c8d8" />
    <Slice p={[0, 3.6, -4]} s={[4.8, 7.4]} t={t} glow={glow} />
    <Dust t={t * 0.6} n={10} area={[6, 5, 6]} color="rgba(150,235,210,.4)" />
  </>);
};

/* ================= S4 — the eruption, 38.7 – 55.14 ================= */
const K4 = K(CUTS[3], [
  { t: 0.0, pos: [0.0, 3.2, 12.5], look: [0, 2.2, -3], fov: 52 },
  { t: 5.0, pos: [0.0, 3.6, 14.0], look: [0, 2.7, -3], fov: 50 },
  { t: 16.44, pos: [0.0, 4.2, 15.5], look: [0, 3.0, -3], fov: 46 },
]);
const S4 = ({ t }: Ctx) => {
  const u = t - CUTS[3];
  const boom = seg(u, 1.3, 2.1, Easing.out(Easing.cubic));
  const jet = seg(u, 1.5, 2.4, Easing.out(Easing.cubic));
  const spread = seg(u, 1.7, 9.0, Easing.out(Easing.quad));
  const red = 0.18 * seg(u, 1.6, 5.0);
  return (<>
    <Cam t={t} keys={K4} impacts={[[CUTS[3] + 1.3, 0.22]]} fovKick={[CUTS[3] + 1.3]} />
    <Lights warm="#c8d8f0" />
    <Stars p={[0, 6.5, -17]} s={[50, 20]} t={t} top="#03060d" bottom="#0d1828" n={120} />
    <Moon p={[-4.8, 7.0, -16]} r={1.0} />
    <Lake p={[0, 0, 0]} t={t} red={red} ripple={1.6} />
    <Shore lit={0.75} z={-9} />
    <Fountain p={[0, 0, -3.2]} u={u} k={jet} />
    <Cloud p={[0, 4.0, -3.6]} k={spread} o={0.33} spread={7.6} />
    {[0, 1, 2].map((i) => (
      <Mist key={`plume${i}`} seed={i + 9} p={[Math.sin(i * 2.2) * 0.5, 4.4 + i * 0.9 * jet, -3.3]} w={2.0 + i * 0.6} h={1.5 + i * 0.5} o={0.22 * jet} />
    ))}
    {jet > 0.02 ? Array.from({ length: 14 }, (_, i) => {
      const ph = (u * 0.8 + i * 0.137) % 1, ang = (i / 14) * Math.PI * 2;
      return <Ball key={i} p={[Math.cos(ang) * (0.4 + 2.6 * ph), 5.0 * jet * (1 - ph) + 0.3, -3.2 + Math.sin(ang) * (0.4 + 1.1 * ph)]} r={0.045 + 0.03 * (1 - ph)} color="#bfe6ff" ink={0.01} />;
    }) : null}
    <Glow p={[0, 1.2 + 1.5 * boom, -3.0]} r={4.6} color="rgba(170,220,255,1)" o={0.3 * boom} />
    <Title p={[0, 8.3, -8.2]} s={[4.4, 1.1]} a={seg(u, 0.6, 1.6)} text="EK RAAT" sub="EK BADAL" />
  </>);
};

/* ================= S5 — the invisible cloud, 55.14 – 72.26 ================= */
const slopeY = (z: number) => 0.2 - 0.224 * (z + 2);
const K5 = K(CUTS[4], [
  { t: 0.0, pos: [0.0, 4.8, 14.5], look: [0, 1.4, -4], fov: 52 },
  { t: 7.0, pos: [0.0, 4.3, 13.0], look: [0, 1.1, -3], fov: 49 },
  { t: 17.12, pos: [0.0, 4.0, 11.6], look: [0, 0.9, -2], fov: 45 },
]);
const S5 = ({ t }: Ctx) => {
  const u = t - CUTS[4];
  const flow = seg(u, 1.0, 9.5, Easing.inOut(Easing.cubic));
  const cloudZ = lerp(-8.6, 2.8, flow);
  const huts: { x: number; z: number; s: number }[] = [
    { x: -3.1, z: -0.4, s: 1.0 }, { x: -1.3, z: 1.2, s: 0.9 }, { x: 1.2, z: -0.2, s: 1.1 },
    { x: 3.0, z: 1.4, s: 0.85 }, { x: 0.2, z: 2.6, s: 0.8 },
  ];
  const dead = seg(u, 12.2, 13.4, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K5} />
    <Lights warm="#8fa8c8" />
    <Stars p={[0, 6.0, -16]} s={[46, 18]} t={t} top="#03060d" bottom="#0b1424" n={90} />
    <Moon p={[3.6, 7.2, -16]} r={1.05} />
    <CanvasPlane p={[0, -0.25, 0]} s={[30, 34]} rot={[-Math.PI / 2 + 0.22, 0, 0]} px={[512, 512]} draw={(c, W, H) => {
      c.fillStyle = "#0c1710"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) { const x = ((i * 7919) % 1000) / 1000 * W, y = ((i * 104729) % 1000) / 1000 * H; c.fillStyle = i % 3 ? "rgba(40,80,50,0.32)" : "rgba(18,36,26,0.5)"; c.fillRect(x, y, 2, 2); }
    }} />
    <Lake p={[0, 1.86, -9.4]} t={t} s={[24, 8]} red={0.12} />
    <Ridge p={[0, 2.7, -13]} n={9} spread={30} color="#122a1c" />
    {huts.map((h, i) => {
      const arrive = 1.0 + ((h.z + 8.6) / 11.4) * 8.5;
      const lit = 1 - seg(u, Math.max(0.5, arrive), Math.max(0.5, arrive) + 0.6);
      return <Hut key={i} p={[h.x, slopeY(h.z), h.z]} s={h.s} lit={lit} />;
    })}
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const zz = cloudZ - i * 0.7;
      return <Mist key={i} seed={i + 2} p={[Math.sin(i * 1.9) * 1.8, slopeY(zz) + 0.4 + 0.25 * (1 - flow) + i * 0.04, zz]} w={5.2 + i * 0.5} h={2.4 + i * 0.2} o={0.42 - i * 0.03} />;
    })}
    <Card p={[0, 3.6, -6.0]} s={[3.0, 0.86]} a={dead} title="DEAD" value="1,746" fg="#ffd0c0" border="#ff7a5a" />
    <Dust t={t * 0.5} n={10} area={[8, 3, 7]} color="rgba(190,215,235,.4)" />
  </>);
};

/* ================= S6 — the mystery / Monoun, 72.26 – 86.78 ================= */
const K6 = K(CUTS[5], [
  { t: 0.0, pos: [0.0, 2.4, 9.8], look: [0, 2.3, -3], fov: 48 },
  { t: 6.0, pos: [0.0, 2.35, 8.6], look: [0, 2.3, -3], fov: 44 },
  { t: 14.52, pos: [0.0, 2.3, 7.6], look: [0, 2.25, -3], fov: 41 },
]);
const S6 = ({ t }: Ctx) => {
  const u = t - CUTS[5];
  const two = seg(u, 5.0, 6.2, Easing.out(Easing.cubic));
  const term = seg(u, 11.2, 12.4, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K6} />
    <Lights warm="#a8c0e0" />
    <MapPlate p={[0, 2.45, -3]} s={[4.7, 5.3]} pin={1} two={two > 0.4} />
    <Card p={[0, 0.85, 2.4]} s={[3.4, 0.8]} a={term} title="LIMNIC ERUPTION" value="" fg="#bfe6d8" border="#6fd6b0" />
    <Sign p={[0, 5.85, -2.95]} s={[3.0, 0.5]} text="DO SAAL PEHLE" bg="#101820" fg="#cfe6ff" size={40} />
    <Dust t={t * 0.5} n={8} area={[7, 4, 6]} color="rgba(170,200,235,.4)" />
  </>);
};

/* ================= S7 — the degassing pipe, 86.78 – 101.36 ================= */
const K7 = K(CUTS[6], [
  { t: 0.0, pos: [0.0, 4.2, 11.5], look: [0, 3.4, -3], fov: 50 },
  { t: 7.0, pos: [-1.6, 4.0, 10.6], look: [0, 3.3, -3], fov: 47 },
  { t: 14.58, pos: [-2.4, 3.8, 9.6], look: [0, 3.2, -3], fov: 44 },
]);
const S7 = ({ t }: Ctx) => {
  const u = t - CUTS[6];
  const pipeK = seg(u, 0.5, 2.2, Easing.out(Easing.cubic));
  const t1 = seg(u, 0.8, 1.8) * (1 - seg(u, 8.0, 9.0));
  const t2 = seg(u, 8.4, 9.4, Easing.out(Easing.cubic));
  return (<>
    <Cam t={t} keys={K7} />
    <Lights warm="#a8c8e0" />
    <Stars p={[0, 6.5, -17]} s={[50, 20]} t={t} top="#03060d" bottom="#0b1626" n={110} />
    <Lake p={[0, 0, 0]} t={t} ripple={0.8} />
    <Ridge p={[0, 0.2, -13]} n={9} spread={30} color="#0a150f" />
    <group position={[1.6, 0, -3]} scale={pipeK}>
      <Cyl p={[0, 3.1, 0]} rt={0.12} rb={0.18} h={6.2} color="#9aa8b8" line={3} />
      <Cyl p={[0, 6.2, 0]} rt={0.42} rb={0.16} h={0.45} color="#c8d4e0" line={2} />
      {Array.from({ length: 18 }, (_, i) => {
        const ph = (u * 1.05 + i * 0.13) % 1, ang = (i / 18) * Math.PI * 2;
        return <Ball key={i} p={[Math.cos(ang) * (0.15 + 0.95 * ph), 6.4 + Math.sin(ph * Math.PI) * 1.0, Math.sin(ang) * (0.15 + 0.5 * ph)]} r={0.05 + 0.035 * (1 - ph)} color="#bfe6ff" ink={0.02} />;
      })}
      <Glow p={[0, 6.6, 0]} r={1.6} color="rgba(190,230,255,1)" o={0.28 * pipeK} />
    </group>
    <Title p={[-0.5, 5.15, -7.4]} s={[3.6, 1.0]} a={t1} text="DEGASSING PIPE" sub="2001" />
    <Title p={[-0.5, 5.15, -7.4]} s={[3.6, 1.0]} a={t2} text="3 JHEELEIN" sub="NYOS · MONOUN · KIVU" />
    <Dust t={t * 0.5} n={9} area={[8, 4, 7]} color="rgba(170,205,235,.45)" />
  </>);
};

/* ================= S8 — closing, 101.36 – 111 ================= */
const K8 = K(CUTS[7], [
  { t: 0.0, pos: [0.0, 3.4, 11.5], look: [0, 1.6, -7], fov: 52 },
  { t: 9.64, pos: [0.0, 2.7, 8.6], look: [0, 1.45, -7], fov: 45 },
]);
const S8 = ({ t }: Ctx) => {
  const u = t - CUTS[7];
  const card = seg(u, 5.2, 6.4, Easing.out(Easing.cubic));
  const fadeMist = 1 - seg(u, 2.0, 7.0);
  return (<>
    <Cam t={t} keys={K8} />
    <Lights warm="#9fb0c8" />
    <Stars p={[0, 6.5, -17]} s={[50, 20]} t={t} top="#03060d" bottom="#0b1526" n={140} />
    <Moon p={[-3.6, 7.4, -18]} r={1.15} />
    <Lake p={[0, 0, 0]} t={t} />
    <Shore lit={0.55} z={-9} />
    <Mist p={[0, 0.3, 1.0]} w={7.5} h={3.0} o={0.22 * fadeMist} seed={4} />
    <Mist p={[1.8, 0.5, -1.5]} w={6.0} h={2.4} o={0.18 * fadeMist} seed={6} />
    <Title p={[0, 4.15, -7.6]} s={[4.6, 1.5]} a={card} text="AAJ BHI" sub="WAHI JHEEL" fg="#dff0ff" border="#7fd6ff" />
    <Dust t={t * 0.4} n={9} area={[9, 4, 8]} color="rgba(170,200,235,.45)" />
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
  const k = t - (CUTS[3] + 1.3);
  if (k < -0.05 || k > 0.8) return null;
  const o = k < 0 ? 0 : Math.max(0, 1 - k / 0.7);
  return <AbsoluteFill style={{ background: "#eaf4ff", opacity: 0.75 * o, mixBlendMode: "screen", pointerEvents: "none" }} />;
};
const FadeOut: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  return <AbsoluteFill style={{ background: "#04070c", opacity: clamp((t - 109.5) / 1.5), pointerEvents: "none" }} />;
};

/* ================= MAIN ================= */
export const LakeNyos: React.FC = () => (
  <>
    <Audio src={staticFile("nyos-voice.wav")} />
    <Scene start={CUTS[0]} end={CUTS[1]} first bg="#070c14">{c => <S1 {...c} />}</Scene>
    <Scene start={CUTS[1]} end={CUTS[2]} bg="#080d16">{c => <S2 {...c} />}</Scene>
    <Scene start={CUTS[2]} end={CUTS[3]} bg="#08121a">{c => <S3 {...c} />}</Scene>
    <Scene start={CUTS[3]} end={CUTS[4]} trans="flash" bg="#0a1018">{c => <S4 {...c} />}</Scene>
    <Scene start={CUTS[4]} end={CUTS[5]} bg="#070d10">{c => <S5 {...c} />}</Scene>
    <Scene start={CUTS[5]} end={CUTS[6]} bg="#08101c">{c => <S6 {...c} />}</Scene>
    <Scene start={CUTS[6]} end={CUTS[7]} bg="#070c14">{c => <S7 {...c} />}</Scene>
    <Scene start={CUTS[7]} end={CUTS[8]} bg="#070c14">{c => <S8 {...c} />}</Scene>
    <Grade t={0} shaft={false} tint="rgba(90,150,200,.05)" />
    <Blast />
    <FadeOut />
    <Captions />
  </>
);
