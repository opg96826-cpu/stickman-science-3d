// THE BOSTON MOLASSES FLOOD — 15 January 1919, North End, Boston. 9:16 720x1280 30fps, Hinglish VO.
// The killer is sweet: a wall of industrial molasses. No gore — the deaths are read through
// stuck limbs, a cold blue grade and newspaper counters.
// Scene grammar is deliberately distinct per scene (see 02-videos/boston-molasses/_ledger.md):
//   S1 street-canyon dolly-back / S2 crane-up on the giant tank / S3 low lateral slide on the leak
//   S4 front-on cutaway push-in / S5 orbit on the rupture / S6 lateral tracking with the wave
//   S7 high-angle descent / S8 overhead evidence table / S9 slow pull-back rise (bookend).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, Easing, Audio, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Box, Cyl, CylMap, Ball, CanvasPlane, Shadow } from "../style/toon";
import { Look } from "../style/puppet";
import { Lights, Sign, Person, seg, lerp, clamp, V3, Grade } from "../style/kit";
import { Glow, Dust, Shaft } from "../style/props";
import { Cam, Key, Extrude, Arrow3D, Building, StreetLamp, Hydrant, Stars } from "../style/extra";
import CAPTIONS from "../../public/boston-molasses-captions.json";

const FPS = 30, LEAD = 6, TAIL = 8;
type Ctx = { t: number; f: number };
type Trans = "ghost" | "zoom" | "flash" | "whip";

/* cut list (seconds) — produced by tools/tts_voice.py, exact per scene */
const CUTS = [0, 9.17, 25.167, 36.583, 48.344, 59.285, 68.097, 79.968, 92.366, 106.036];
export const DURATION = 3181;

/* ---------- looks ---------- */
const WORKER: Look = { skin: "#f6d3ab", body: "#3f6f9e", outfit: "shirt", hair: "short", hairColor: "#241a12", shoe: "#241a12" };
const KID: Look = { skin: "#f8dcbb", body: "#c8552e", outfit: "shirt", hair: "short", hairColor: "#171008", shoe: "#241812" };
const PAINTER: Look = { skin: "#eec49a", body: "#4a8a6a", outfit: "shirt", hair: "short", hairColor: "#2c1c10", hat: "#e8c34a", shoe: "#241812" };
const BOSS: Look = { skin: "#f2cfa6", body: "#2f2a3c", outfit: "suit", shirt: "#eef0f4", tie: "#8a3b2a", hair: "grey", hairColor: "#8f8578", shoe: "#1b1b2a" };
const RESCUER: Look = { skin: "#f2cfa6", body: "#2f4b6e", outfit: "leather", hair: "short", hairColor: "#1d150e", hat: "#c02a2a", shoe: "#241812" };

/* ---------- scene wrapper ---------- */
const Scene: React.FC<{ start: number; end: number; first?: boolean; trans?: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ start, end, first, trans = "ghost", bg, children }) => {
  const from = Math.round(start * FPS) - (first ? 0 : LEAD), dur = Math.round(end * FPS) - from + TAIL;
  return <Sequence from={from} durationInFrames={dur} layout="none"><Inner from={from} first={first} trans={trans} bg={bg} children={children} /></Sequence>;
};
const Inner: React.FC<{ from: number; first?: boolean; trans: Trans; bg: string; children: (c: Ctx) => React.ReactNode }> = ({ from, first, trans, bg, children }) => {
  const f = useCurrentFrame(), t = (f + from) / FPS;
  const k = first ? 1 : clamp(f / (LEAD + 2)), ke = Easing.out(Easing.cubic)(k);
  const sc = !first && trans === "zoom" ? lerp(1.28, 1, ke) : 1;
  const tx = !first && trans === "whip" ? (1 - ke) * 620 : 0, blur = !first && trans === "whip" ? (1 - ke) * 12 : 0;
  return (
    <AbsoluteFill style={{ opacity: first || trans === "flash" || trans === "whip" ? 1 : k, transform: `translateX(${tx}px) scale(${sc})`, background: bg, filter: `saturate(1.08) contrast(1.05) brightness(1.0)${blur > 0.2 ? ` blur(${blur.toFixed(1)}px)` : ""}` }}>
      <ThreeCanvas width={720} height={1280} camera={{ fov: 60, position: [0, 2, 8], near: 0.1, far: 200 }} gl={{ antialias: true }}>
        <color attach="background" args={[bg]} />{children({ t, f })}
      </ThreeCanvas>
      {!first && trans === "flash" ? <AbsoluteFill style={{ background: "#ffe9c8", opacity: 1 - clamp(f / 7) }} /> : null}
    </AbsoluteFill>
  );
};
const K = (t0: number, ks: Key[]): Key[] => ks.map((k) => ({ ...k, t: k.t + t0 }));

/* ================= shared world ================= */

// cobblestone street with a thin crust of January frost
const Cobbles: React.FC<{ p?: V3; s?: [number, number]; rot?: V3; frost?: number }> = ({ p = [0, 0, 0], s = [26, 70], rot = [-Math.PI / 2, 0, 0], frost = 0 }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 26), Math.round(s[1] * 26)]} draw={(c, W, H) => {
    c.fillStyle = "#3c3340"; c.fillRect(0, 0, W, H);
    for (let y = 8, r = 0; y < H; y += 19, r++) for (let x = (r % 2) * 15 + 8; x < W; x += 30) {
      const k = ((x * 13 + y * 7) % 100) / 100;
      c.fillStyle = `rgba(${120 + k * 40},${112 + k * 38},${118 + k * 34},1)`;
      c.beginPath(); c.ellipse(x, y, 13, 8, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(20,16,26,.85)"; c.lineWidth = 2.4; c.stroke();
    }
    if (frost > 0) { c.globalAlpha = 0.5 * frost; c.fillStyle = "#dfe9f5"; for (let i = 0; i < 90; i++) { const x = (i * 7919) % W, y = (i * 104729) % H; c.beginPath(); c.ellipse(x, y, 26, 12, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
  }} />
);

// tenement row (both sides), lit windows, brick, fire escapes
const Row: React.FC<{ side: 1 | -1; z0: number; n: number; h: number; seed?: number }> = ({ side, z0, n, h, seed = 1 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const hh = h * (0.78 + ((seed * 7 + i * 13) % 45) / 100);
      return <group key={i} position={[side * 8.6, 0, z0 - i * 9]}>
        <Building p={[0, 0, 0]} s={[9, hh, 8]} color={i % 2 ? "#8b4a38" : "#7a4234"} face={side > 0 ? "-x" : "+x"} seed={seed + i} lit={0.28} trim="#2a2030" />
        <Box p={[side * -4.3, 1.6, 3.6]} s={[0.9, 3.2, 0.14]} color="#2b2436" line={3} />
        {[2.9, 4.6, 6.3, 8.0].map((y) => <Box key={y} p={[side * -4.35, y < hh ? y : hh - 0.4, 3.55]} s={[0.14, 0.1, 1.4]} color="#4a4256" line={1} />)}
      </group>;
    })}
  </>
);

// elevated railway girder over the street + support columns
const El: React.FC<{ z: number }> = ({ z }) => (
  <group position={[0, 0, z]}>
    <Box p={[0, 9.4, 0]} s={[17.6, 1.5, 2.4]} color="#4d5468" line={4} />
    <Box p={[0, 10.3, 0]} s={[18.2, 0.4, 2.8]} color="#333a4c" line={3} />
    {[-1, 1].map((s) => <Box key={s} p={[s * 8.2, 4.7, 0]} s={[0.7, 9.4, 1.6]} color="#5a6076" line={3} />)}
    {[-1, 1].map((s) => <Box key={"r" + s} p={[s * 8.2, 9.4, 0]} s={[1.1, 0.5, 2.0]} color="#2f3646" line={2} />)}
  </group>
);

// the molasses tank. Rivets, seams, leaks, brown paint and the crack live in a texture
// wrapped around a real cylinder (u=0 faces +z, i.e. the camera).
const Tank: React.FC<{ p: V3; h: number; r: number; leak?: number; paintK?: number; crackK?: number; bulge?: number; t?: number }> = ({ p, h, r, leak = 0, paintK = 0, crackK = 0, bulge = 0 }) => (
  <group position={p}>
    <CylMap p={[0, h / 2, 0]} r={r} h={h} px={[1600, 800]} draw={(c, W, H) => {
      c.fillStyle = "#98a0b2"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "#6d7486"; c.lineWidth = 4;
      for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(0, (i * H) / 5); c.lineTo(W, (i * H) / 5); c.stroke(); }
      for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo((i * W) / 24, 0); c.lineTo((i * W) / 24, H); c.stroke(); }
      for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 24; rx++) {
        const cx = (rx + 0.5) * (W / 24), cy = ry * (H / 5) + 10;
        c.fillStyle = "#c3c9d6"; c.beginPath(); c.arc(cx, cy, 5.5, 0, 7); c.fill();
        c.strokeStyle = "#5a6070"; c.lineWidth = 2.4; c.stroke();
        c.fillStyle = "#7f8898"; c.beginPath(); c.arc(cx, cy + H / 5 - 18, 4.5, 0, 7); c.fill(); c.stroke();
      }
      c.globalAlpha = 0.5; for (let i = 0; i < 30; i++) { const x = ((i * 137) % 100) / 100 * W, w = 8 + (i % 4) * 10; c.fillStyle = i % 3 ? "#5a3418" : "#6d3d1c"; c.fillRect(x, H * (0.12 + (i % 5) * 0.17), w, H * (0.2 + (i % 3) * 0.12)); } c.globalAlpha = 1;
      if (leak > 0) { c.globalAlpha = 0.85 * clamp(leak); c.fillStyle = "#3f1f08"; for (let i = 0; i < 10; i++) { const u = i < 5 ? 0.86 + i * 0.028 : (i - 5) * 0.028; c.fillRect(u * W, H * 0.3, 12, H * 0.7); } c.globalAlpha = 1; }
      if (bulge > 0) { c.globalAlpha = 0.3 * bulge; c.fillStyle = "#2b3140"; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(W * (0.9 + i * 0.035) % W, H * 0.6, 26, 240, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
      if (paintK > 0) {
        c.fillStyle = "#5e3316"; c.globalAlpha = 0.97;
        c.fillRect(0, H * 0.28, W * clamp(paintK), H * 0.72);
        c.globalAlpha = 0.45; c.fillStyle = "#7a4520";
        for (let i = 0; i < 40; i++) { const x = clamp(paintK) * W * (i / 40); c.fillRect(x, H * 0.3, 12, H * 0.66); }
        c.globalAlpha = 1;
      }
      if (crackK > 0) {
        c.strokeStyle = "#241a14"; c.lineWidth = 10; c.beginPath();
        let x = W * 0.004, y = H; c.moveTo(x, y);
        const steps = Math.max(1, Math.round(crackK * 9));
        for (let i = 1; i <= steps; i++) { x += ((i % 3) - 1) * 20 + 5; y -= H / 9; c.lineTo(x, y); }
        c.stroke(); c.strokeStyle = "rgba(255,235,190,.6)"; c.lineWidth = 3; c.stroke();
      }
    }} />
    <Cyl p={[0, h, 0]} rt={r} h={0.12} color="#7c8496" line={2} />
    <Cyl p={[0, h + 0.2, 0]} rt={r + 0.3} rb={r + 0.15} h={0.36} color="#5b6172" line={3} />
    <Cyl p={[0, 0.16, 0]} rt={r + 0.4} rb={r + 0.4} h={0.32} color="#4c5262" line={3} />
  </group>
);

// a wall of molasses with a curling crest (normalised profile scaled by h)
const WaveWall: React.FC<{ p: V3; h: number; w: number; k?: number; crest?: string }> = ({ p, h, w, k = 1, crest = "#a4551a" }) => {
  const S = (nx: number, ny: number): [number, number] => [nx * h * 0.42, ny * h];
  const body: [number, number][] = [[-1.05, 0], [1.15, 0], [1.15, 0.52], [0.72, 0.74], [0.1, 0.9], [-0.62, 1.0], [-1.28, 0.9], [-1.5, 0.66], [-1.15, 0.58], [-0.66, 0.66], [-0.2, 0.6], [0.2, 0.36], [0.34, 0.1], [0.1, 0]]
    .map(([a, b]) => S(a, b));
  const lip: [number, number][] = [[-1.28, 0.9], [-0.62, 1.0], [0.1, 0.9], [0.72, 0.74], [0.66, 0.62], [0.02, 0.74], [-0.6, 0.84], [-1.2, 0.74]].map(([a, b]) => S(a, b));
  return (
    <group position={p} scale={[1, 1, 1]}>
      <Extrude pts={body} depth={w} color="#2f1503" p={[0, 0, 0]} s={1} line={5} />
      <Extrude pts={body} depth={w * 0.35} color="#57280a" p={[0, 0, w * 0.2]} s={0.965} line={3} />
      <Extrude pts={lip} depth={w * 0.9} color={crest} p={[0, 0.0, w * 0.05]} s={1} line={3} />
      {/* shiny running highlights */}
      <CanvasPlane p={[0, h * 0.45, w / 2 + 0.04]} s={[h * 1.1, h * 0.9]} px={[256, 256]} draw={(c, W, H) => {
        c.clearRect(0, 0, W, H); c.globalAlpha = 0.5 * k;
        c.strokeStyle = "rgba(255,214,150,.55)";
        for (let i = 0; i < 5; i++) { c.lineWidth = 6 + i; c.beginPath(); c.moveTo(W * (0.2 + i * 0.13), H); c.bezierCurveTo(W * (0.12 + i * 0.13), H * 0.6, W * (0.34 + i * 0.13), H * 0.45, W * (0.3 + i * 0.13), H * 0.1); c.stroke(); }
        c.globalAlpha = 1;
      }} />
    </group>
  );
};

// falling droplets from a point (periodic, deterministic)
const Drips: React.FC<{ p: V3; t: number; n?: number; period?: number; drop?: number; color?: string; k?: number }> = ({ p, t, n = 3, period = 1.1, drop = 6, color = "#4a2205", k = 1 }) => (
  <>{Array.from({ length: n }, (_, i) => {
    const u = (((t * k) / period) + i / n) % 1; const y = drop * (1 - u);
    return <Ball key={i} p={[p[0], y + p[1] + 0.1, p[2]]} r={0.09 + 0.03 * (1 - u)} color={color} ink={0.02} />;
  })}</>
);

// glossy syrup blanket on the ground (aftermath), with slow strands
const Syrup: React.FC<{ p?: V3; s: [number, number]; t: number; thick?: number; rot?: V3 }> = ({ p = [0, 0.06, 0], s, t, thick = 1, rot = [-Math.PI / 2, 0, 0] }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 14), Math.round(s[1] * 14)]} draw={(c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#3a1a05"); g.addColorStop(0.5, "#5b2a08"); g.addColorStop(1, "#2c1303");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalAlpha = 0.55; c.strokeStyle = "rgba(255,205,140,.5)";
    for (let i = 0; i < 26; i++) { const y = (i / 26) * H; c.lineWidth = 3 + (i % 4); c.beginPath(); for (let x = 0; x <= W; x += 16) { const yy = y + Math.sin(x * 0.02 + t * (0.5 + i * 0.03) + i) * 9; x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke(); }
    c.globalAlpha = 0.35 * thick; c.fillStyle = "#170a02"; for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse((i * 173) % W, (i * 91) % H, 40 + (i % 3) * 22, 26 + (i % 4) * 12, i, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }} />
);

// newspaper / evidence card
const Paper: React.FC<{ p: V3; s: [number, number]; head: string; sub?: string; big?: string; rot?: V3; tone?: string }> = ({ p, s, head, sub, big, rot, tone = "#f4ead6" }) => (
  <CanvasPlane p={p} s={s} rot={rot} px={[Math.round(s[0] * 150), Math.round(s[1] * 150)]} frame="#d8c7a4" draw={(c, W, H) => {
    c.fillStyle = tone; c.fillRect(0, 0, W, H);
    c.fillStyle = "#20160c"; c.font = `900 ${H * 0.13}px Inter, Arial`; c.textAlign = "center"; c.fillText(head, W / 2, H * 0.2);
    c.strokeStyle = "#20160c"; c.lineWidth = 5; c.beginPath(); c.moveTo(W * 0.08, H * 0.26); c.lineTo(W * 0.92, H * 0.26); c.stroke();
    if (big) { c.fillStyle = "#b02020"; c.font = `900 ${H * 0.3}px Inter, Arial`; c.fillText(big, W / 2, H * 0.58); }
    if (sub) { c.fillStyle = "#3a2a18"; c.font = `700 ${H * 0.085}px Inter, Arial`; c.fillText(sub, W / 2, H * 0.78); }
    c.fillStyle = "rgba(90,70,40,.35)"; for (let i = 0; i < 14; i++) c.fillRect(W * 0.1, H * (0.85 + (i % 2) * 0.05), W * (0.3 + (i % 5) * 0.1), 4);
  }} />
);

// barrel of molasses
const Barrel: React.FC<{ p: V3; s?: number; color?: string }> = ({ p, s = 1, color = "#6b4a2a" }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.45, 0]} rt={0.42} rb={0.42} h={0.9} color={color} line={3} />
    <Cyl p={[0, 0.45, 0]} rt={0.455} rb={0.455} h={0.1} color="#3a2a18" line={2} />
    <Cyl p={[0, 0.82, 0]} rt={0.44} rb={0.44} h={0.08} color="#3a2a18" line={2} />
    <Cyl p={[0, 0.9, 0]} rt={0.36} h={0.04} color="#2b1a0c" line={1} />
  </group>
);

// streetcar (elevated railway car) that tips off the rails
const Tram: React.FC<{ p: V3; rot?: number; yaw?: number }> = ({ p, rot = 0, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, rot]}>
    <Box p={[0, 1.5, 0]} s={[9, 2.6, 2.5]} color="#c8503a" line={4} />
    <Box p={[0, 3.0, 0]} s={[9.3, 0.4, 2.7]} color="#2e3346" line={3} />
    {[-3.2, -1.6, 0, 1.6, 3.2].map((x) => <Box key={x} p={[x, 1.85, 1.28]} s={[1.2, 1.2, 0.06]} color="#bfe2ff" line={2} />)}
    {[-3.2, -1.6, 0, 1.6, 3.2].map((x) => <Box key={"b" + x} p={[x, 1.85, -1.28]} s={[1.2, 1.2, 0.06]} color="#bfe2ff" line={2} />)}
    {[-3.0, 3.0].map((x) => [-1.1, 1.1].map((z) => <Cyl key={x + "" + z} p={[x, 0.35, z]} rt={0.35} h={0.3} color="#1d1d28" rot={[Math.PI / 2, 0, 0]} />))}
    <Box p={[0, 0.55, 0]} s={[9.2, 0.4, 2.2]} color="#3a2020" line={3} />
  </group>
);

/* ================= captions ================= */
const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const idx = CAPTIONS.findIndex((c, i) => t >= c.a - 0.02 && t < (CAPTIONS[i + 1]?.a ?? 999) - 0.02);
  const g = CAPTIONS[Math.max(0, idx)];
  const k = clamp((t - g.a) / 0.12);
  const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  const sc = 0.75 + 0.25 * (t - g.a <= 0 ? 0 : back);
  return <div style={{ position: "absolute", left: 28, right: 28, top: 880, textAlign: "center", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 80, lineHeight: 1.06, color: "#fff", WebkitTextStroke: "11px #000", paintOrder: "stroke fill", transform: `scale(${sc})`, textShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{g.text}</div>;
};

/* ================= SCENE 1 — street canyon, the wave (0.00-9.17) ================= */
const S1: React.FC<Ctx> = ({ t, f }) => {
  const rise = seg(t, 0.1, 3.0), whoa = seg(t, 3.0, 4.0);
  const h = lerp(5.5, 12.5, rise);
  const kidBack = seg(t, 3.6, 4.5);
  const kidSquash = t > 3.55 && t < 3.75 ? 0.22 : t > 4.3 && t < 4.6 ? 0.16 : 0;
  const kidZ = -3 + kidBack * 1.6;
  const sig = seg(t, 6.5, 7.0);
  return (<>
    <Cam t={t} keys={[{ t: 0, pos: [0, 1.1, -0.5], look: [0, 3.4, -30], fov: 68 },
      { t: 3.2, pos: [0, 2.1, 1.8], look: [0, 4.6, -30], fov: 62 },
      { t: 6.4, pos: [0, 3.4, 3.6], look: [0, 6.4, -31], fov: 56 },
      { t: 9.2, pos: [0, 3.8, 4.6], look: [0, 7.2, -33], fov: 52 }]}
      impacts={[[3.6, 0.06]]} />
    <Lights warm="#ffe0b0" />
    <Cobbles frost={0.35} />
    <Row side={-1} z0={4} n={5} h={17} seed={2} /><Row side={1} z0={4} n={5} h={15} seed={5} />
    <El z={-16} />
    <WaveWall p={[0, 0, -33]} h={h} w={13} k={rise} />
    <WaveWall p={[-4.5, 0, -26]} h={h * 0.7} w={7} k={rise} crest="#8d4415" />
    <StreetLamp p={[-4.4, 0, -2]} h={5.4} />
    <StreetLamp p={[4.6, 0, -12]} h={5.6} flip />
    <Hydrant p={[4.2, 0, 1.5]} />
    <Glow p={[0, h * 0.9, -32]} r={7} color="rgba(255,180,110,.35)" o={0.5 * rise} />
    <Person p={[-1.5, 0, kidZ]} h={2.1} look={KID} f={f} pose={{ mood: t < 3.6 ? "worry" : whoa > 0.5 ? "shock" : "worry", arms: whoa > 0.6 ? "head" : t > 5.2 ? "point" : "down", squash: kidSquash, lookX: -0.3, flip: true }} />
    <Sign p={[-1.5, 4.2, -3.2]} s={[3.6, 0.9]} text="15 JAN 1919" bg="#f4ead6" fg="#20160c" size={86} />
    {sig > 0 ? <Sign p={[3.1, 7.2, -28]} s={[3.4, 1.05 * sig]} text="56 KM/H" bg="#b02020" fg="#fff5e0" size={92} /> : null}
    <Dust t={t * 0.5} n={10} area={[9, 5, 10]} color="rgba(200,220,235,.5)" fall />
  </>);
};

/* ================= SCENE 2 — crane up the giant tank (9.17-25.17) ================= */
const S2: React.FC<Ctx> = ({ t, f }) => {
  const g1 = seg(t, 16.87, 17.6), g2 = seg(t, 20.86, 21.5), g3 = seg(t, 22.23, 23.0);
  const shell = seg(t, 10.63, 11.6);
  return (<>
    <Cam t={t} keys={[{ t: 9.1, pos: [22, 1.4, 26], look: [0, 3.5, 0], fov: 64 },
      { t: 15, pos: [19, 12, 25], look: [0, 11, 0], fov: 60 },
      { t: 20, pos: [21, 17, 27], look: [0, 12, 0], fov: 62 },
      { t: 25.2, pos: [24, 12, 31], look: [0, 9, 0], fov: 58 }]} />
    <Lights warm="#dce8ff" />
    <Cobbles frost={0.7} />
    <CanvasPlane p={[0, 22, -46]} s={[120, 46]} px={[512, 256]} draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#9fb6d6"); g.addColorStop(1, "#d7e2ee"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(120,140,170,.5)"; for (let i = 0; i < 18; i++) { const x = i * 60, hh = 30 + ((i * 37) % 60); c.fillRect(x, H - hh, 46, hh); } }} />
    <Tank p={[0, 0, -14]} h={18} r={15} leak={shell * 0.9} />
    {/* scale figure at the base */}
    <Person p={[-17.5, 0, -5]} h={2.2} look={WORKER} f={f} pose={{ mood: "deadpan", arms: "down", lookX: 0.35 }} />
    <Shadow p={[-17.5, 0, -5]} r={0.7} />
    {/* 50 FT vertical arrow */}
    <Arrow3D p={[-21, 9.5, -14]} L={17} color="#e8dfc0" depth={0.4} />
    <Sign p={[-24.4, 9.5, -14]} rot={[0, Math.PI / 2, 0]} s={[4.4, 1.1]} text="50 FT" bg="#f4ead6" fg="#20160c" size={92} />
    <Arrow3D p={[0, 0.5, 2]} rot={[0, 0, Math.PI / 2]} L={30} color="#e8dfc0" depth={0.4} />
    <Sign p={[0, 3.4, 1.4]} s={[5.2, 1.15]} text="90 FT" bg="#f4ead6" fg="#20160c" size={96} />
    {/* cargo facts */}
    {g1 > 0 ? <Sign p={[13, 16.4, -14]} s={[7.2, 1.5 * g1]} text="2.3 MILLION GAL" bg="#b02020" fg="#fff5e0" size={86} /> : null}
    {g2 > 0 ? <><Sign p={[13, 13.6, -14]} s={[6.4, 1.4 * g2]} text="13,000 TON" bg="#20160c" fg="#ffd9a0" size={86} />
      <group position={[10.5, 0, -2]}>{[0, 1, 2, 3].map((i) => <Barrel key={i} p={[i * 1.4, 0, 0]} s={1 + g2 * 0.05} />)}</group></> : null}
    {g3 > 0 ? <><Extrude p={[17.5, 12.6, -14]} pts={[[0, 1.1], [0.5, 0.4], [0.5, -0.5], [0.9, -0.5], [0.9, -1.1], [-0.5, -1.1], [-0.5, -0.5], [-0.1, -0.5], [-0.1, 0.4], [0, 1.1]]} depth={0.7} color="#4a5a3a" />
      <Sign p={[17.5, 15.4, -14]} s={[6.6, 1.3 * g3]} text="GUNPOWDER" bg="#3a4a2a" fg="#ffe9a0" size={80} /></> : null}
    <Dust t={t * 0.35} n={12} area={[16, 9, 14]} color="rgba(255,255,255,.45)" />
    <Shaft p={[-6, 12, -6]} s={[9, 22]} rot={[0, 0, 0.2]} o={0.16} />
  </>);
};

/* ================= SCENE 3 — the leak, and the brown paint (25.17-36.58) ================= */
const S3: React.FC<Ctx> = ({ t, f }) => {
  const paint = seg(t, 31.06, 34.36);
  const hide = seg(t, 35.16, 35.9);
  const kidUp = seg(t, 27.81, 28.6);
  const sl = seg(t, 0, 1, Easing.linear);
  return (<>
    <Cam t={t} keys={[{ t: 25.2, pos: [-9, 1.5, 10.5], look: [-3, 2.4, -8], fov: 62 },
      { t: 31, pos: [1, 1.7, 11.5], look: [1, 2.6, -8], fov: 60 },
      { t: 36.6, pos: [9.5, 1.6, 10.5], look: [4, 3.2, -8], fov: 62 }]} />
    <Lights warm="#e8d8c0" />
    <Cobbles frost={0.5} />
    <Tank p={[0, 0, -12]} h={18} r={15} leak={1 - 0.85 * hide} paintK={paint} />
    {/* dripping seam at the base, with a growing puddle */}
    <Drips p={[-3.2, 0, -4.3]} t={t} n={3} period={1.15} drop={5.4} k={1} />
    <CanvasPlane p={[-3.2, 0.055, -1.6]} s={[4.6, 5.4]} rot={[-Math.PI / 2, 0, 0]} px={[220, 260]} draw={(c, W, H) => { const g = c.createRadialGradient(W / 2, H * 0.42, 4, W / 2, H * 0.5, W * 0.5); g.addColorStop(0, "rgba(52,24,4,.95)"); g.addColorStop(1, "rgba(52,24,4,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }} />
    <Glow p={[-3.2, 5.6, -4.2]} r={1.2} color="rgba(255,220,150,.4)" o={0.5} />
    {/* kid with the bucket */}
    <Barrel p={[-4.6, 0, 0.4]} s={0.72} color="#7a5230" />
    <Person p={[-5.3, 0, 1.5]} h={2.1} look={KID} f={f} pose={{ mood: kidUp > 0.2 ? "grin" : "smile", arms: kidUp > 0.2 ? "hold" : "down", lookX: 0.3 }} />
    {/* painter on a ladder, rolling the tank brown */}
    <group position={[5.6, 0, -3.4]}>
      <Box p={[-0.5, 2.0, 0]} s={[0.14, 4.2, 0.14]} color="#8a6a3a" line={2} />
      <Box p={[0.5, 2.0, 0]} s={[0.14, 4.2, 0.14]} color="#8a6a3a" line={2} />
      {[0.7, 1.6, 2.5, 3.4].map((y) => <Box key={y} p={[0, y, 0]} s={[1.1, 0.1, 0.12]} color="#8a6a3a" line={1} />)}
    </group>
    <Person p={[5.6, 2.6, -3.4]} h={2.1} look={PAINTER} f={f} shadow={false} pose={{ mood: "smile", arms: "up", armRK: paint < 1 ? 0.9 : 0.4, armR: [0.1 + sl * 0.05, 1.5], flip: true }} />
    <Extrude p={[4.1 + paint * 1.4, 3.6, -3.9]} pts={[[0, 0.5], [0.28, 0.5], [0.28, -0.5], [0, -0.5]]} depth={0.3} color="#d8b24a" rot={[0, Math.PI / 2, 0]} />
    {hide > 0 ? <Sign p={[0, 15.2, -12]} s={[7.4, 1.5 * hide]} text="KOI LEAK NAHI" bg="#5e3316" fg="#f4d9a0" size={78} /> : null}
  </>);
};

/* ================= SCENE 4 — cutaway: warm cargo, fermentation, pressure (36.58-48.34) ================= */
const S4: React.FC<Ctx> = ({ t, f }) => {
  const fill = seg(t, 39.46, 42.55);
  const ferm = seg(t, 43.38, 44.71);
  const press = seg(t, 45.53, 46.23);
  const shake = clamp((t - 47.05) / 0.25) * (t > 47.05 && t < 48.2 ? 1 : 0);
  const jit = Math.sin(t * 26) * 0.06 * shake;
  return (<>
    <Cam t={t} keys={[{ t: 36.6, pos: [0, 6, 24], look: [0, 8.5, 0], fov: 60 },
      { t: 43.4, pos: [0, 7.5, 18], look: [0, 8.5, 0], fov: 58 },
      { t: 48.4, pos: [0, 8.5, 12], look: [0, 8.5, 0], fov: 56 }]} impacts={[[47.05, 0.05]]} />
    <Lights warm="#cfe0ff" />
    <Cobbles frost={0.6} />
    <group position={[jit, 0, 0]}>
      <CanvasPlane p={[0, 9, -2]} s={[30, 18]} px={[900, 560]} frame="#5b6172" draw={(c, W, H) => {
        c.fillStyle = "#98a0b2"; c.fillRect(0, 0, W, H);
        // cold molasses already inside
        const coldTop = H * 0.72;
        c.fillStyle = "#2a1405"; c.fillRect(0, coldTop, W, H - coldTop);
        // warm shipment pouring in from the top-left pipe
        c.fillStyle = "#6b3208"; c.fillRect(0, coldTop - fill * coldTop * 0.98, W * fill, H);
        // interface shimmer
        c.globalAlpha = 0.5; c.fillStyle = "#a4551a"; c.fillRect(0, coldTop - fill * coldTop * 0.98 - 6, W * fill, 12); c.globalAlpha = 1;
        // fermentation bubbles
        for (let i = 0; i < 40; i++) { const u = ((t * 0.22 + i * 0.137) % 1); const x = ((i * 137) % 100) / 100 * W, y = H * 0.97 - u * (H * 0.95 - coldTop * (1 - fill)); c.globalAlpha = 0.35 * ferm; c.fillStyle = "#e8c07a"; c.beginPath(); c.arc(x, y, 4 + (i % 4) * 2.5, 0, 7); c.fill(); }
        c.globalAlpha = 1;
        // inner wall + rivets
        c.strokeStyle = "#5a6070"; c.lineWidth = 14; c.strokeRect(7, 7, W - 14, H - 14);
        for (let i = 0; i < 11; i++) { c.fillStyle = "#c3c9d6"; c.beginPath(); c.arc(20 + i * (W - 40) / 10, 22, 6, 0, 7); c.fill(); c.beginPath(); c.arc(20 + i * (W - 40) / 10, H - 22, 6, 0, 7); c.fill(); }
        // bulge under pressure
        if (press > 0) { c.globalAlpha = 0.8; c.strokeStyle = "#3a4150"; c.lineWidth = 8; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(W / 2 + s * 120, H * 0.1); c.quadraticCurveTo(W / 2 + s * (120 + 60 * press), H / 2, W / 2 + s * 120, H * 0.95); c.stroke(); } c.globalAlpha = 1; }
      }} />
      {/* thermometer rising with the heat */}
      <group position={[15.6, 0, -1]}>
        <Box p={[0, 6, 0]} s={[0.7, 12, 0.14]} color="#f4f0e6" line={3} />
        <Box p={[0, lerp(1.2, 10.4, Math.max(fill, press)), 0.1]} s={[0.34, lerp(2.4, 20, Math.max(fill, press)), 0.1]} color="#e0453a" />
        <Sign p={[0, 13.2, 0]} s={[3.6, 1.0]} text="PRESSURE" bg="#f4f0e6" fg="#20160c" size={78} />
      </group>
      <Sign p={[0, 18.4, -2]} s={[9, 1.5]} text="FERMENTATION" bg="#3a1e08" fg="#ffd9a0" size={92} />
    </group>
    <Dust t={t * 0.6} n={10} area={[12, 7, 6]} color="rgba(255,225,185,.5)" />
  </>);
};

/* ================= SCENE 5 — rupture (48.34-59.28) ================= */
const S5: React.FC<Ctx> = ({ t, f }) => {
  const pop = seg(t, 50.79, 53.25);
  const tear = seg(t, 54.08, 55.61);
  const wall = seg(t, 56.42, 59.1);
  const rivet = (i: number) => {
    const u = clamp(pop * 3.4 - i / 7);
    return { x: (i % 2 ? 1 : -1) * (14 + u * 16), y: 9 + ((i * 37) % 40) / 10 - u * u * 7, z: -14 + 15 + u * 26, hide: u <= 0 };
  };
  return (<>
    <Cam t={t} keys={[{ t: 48.4, pos: [-16, 4, 20], look: [0, 7, -6], fov: 62 },
      { t: 53.5, pos: [-9, 3.4, 26], look: [0, 6.5, -4], fov: 58 },
      { t: 56.4, pos: [4, 3.2, 28], look: [0, 6, -2], fov: 62 },
      { t: 59.3, pos: [10, 3.4, 30], look: [0, 6, 0], fov: 66 }]} impacts={[[50.9, 0.07], [54.1, 0.22], [56.5, 0.3]]} />
    <Lights warm="#ffd9a8" />
    <Cobbles frost={0.4} />
    <Tank p={[0, 0, -14]} h={18} r={15} crackK={tear} bulge={0.4 + 0.6 * tear} leak={0.6} t={t} />
    {Array.from({ length: 14 }, (_, i) => { const r = rivet(i); return r.hide ? null : <group key={i}><Ball p={[r.x, r.y, r.z]} r={0.34} color="#c3c9d6" ink={0.05} /></group>; })}
    <CanvasPlane p={[0, 12.6, 3.4]} s={[4.2, 4.2]} px={[300, 300]} face draw={(c, W, H) => {
      c.fillStyle = "#f4f0e6"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 6, 0, 7); c.fill(); c.strokeStyle = "#0b0d1a"; c.lineWidth = 12; c.stroke();
      c.fillStyle = "#b02020"; c.font = "900 62px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("12:30", W / 2, H * 0.34);
      c.save(); c.translate(W / 2, H / 2); c.strokeStyle = "#0b0d1a"; c.lineCap = "round";
      c.lineWidth = 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -70); c.stroke();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-62, 34); c.stroke(); c.restore();
    }} />
    {wall > 0 ? <WaveWall p={[0, 0, -4 + wall * 20]} h={12 + wall * 2} w={16} k={wall} /> : null}
    <Glow p={[0, 4, -6]} r={10} color="rgba(255,190,120,.5)" o={0.6 * tear} />
    <Dust t={t * 1.4} n={18} area={[14, 9, 12]} color="rgba(255,235,200,.6)" fall />
  </>);
};

/* ================= SCENE 6 — the wave takes the street (59.28-68.10) ================= */
const S6: React.FC<Ctx> = ({ t, f }) => {
  const waveX = lerp(-26, 24, seg(t, 59.28, 68.1, Easing.inOut(Easing.linear)));
  const slide = seg(t, 62.94, 64.2);
  const tip = seg(t, 66.09, 67.4);
  return (<>
    <Cam t={t} keys={[{ t: 59.3, pos: [-14, 2.4, 15], look: [-12, 5, -6], fov: 62 },
      { t: 63, pos: [-2, 2.6, 16], look: [2, 5.5, -6], fov: 60 },
      { t: 68.1, pos: [12, 2.6, 15], look: [18, 5, -6], fov: 64 }]} impacts={[[62.9, 0.12], [66.1, 0.1]]} />
    <Lights warm="#ffcf9a" />
    <Cobbles frost={0.25} />
    <Row side={-1} z0={2} n={4} h={14} seed={3} /><Row side={1} z0={2} n={4} h={16} seed={8} />
    <El z={-12} />
    {/* firehouse shoved off its foundation */}
    <group position={[6 + slide * 2.6, 0, -6]} rotation={[0, 0, slide * 0.06]}>
      <Building p={[0, 0, 0]} s={[8, 9, 7]} color="#a33a2e" face="+z" seed={4} lit={0.3} trim="#2a2030" />
      <Box p={[0, 9.6, 1.2]} s={[8.6, 0.5, 3]} color="#2a2030" line={3} />
      <Sign p={[0, 7.4, 3.6]} s={[4.6, 1.0]} text="FIRE HOUSE" bg="#f4ead6" fg="#b02020" size={80} />
      <Drips p={[0, 0, 3.4]} t={t} n={2} period={0.9} drop={4} color="#7a3a10" />
    </group>
    {/* streetcar tipping on the elevated line */}
    <Tram p={[16, 8.1, -12]} rot={-tip * 0.34} yaw={-0.12} />
    {/* the wave, lateral travel across the frame */}
    <WaveWall p={[waveX, 0, -4]} h={11.5} w={13} k={1} />
    <WaveWall p={[waveX - 12, 0, 1]} h={7.5} w={10} k={0.8} crest="#8d4415" />
    <Glow p={[waveX, 6, -2]} r={8} color="rgba(255,180,110,.35)" o={0.45} />
    <Dust t={t * 1.1} n={14} area={[16, 7, 10]} color="rgba(255,228,180,.55)" fall />
  </>);
};

/* ================= SCENE 7 — stuck, and the count (68.10-79.97) ================= */
const S7: React.FC<Ctx> = ({ t, f }) => {
  const cold = seg(t, 70.9, 72.9);
  const card1 = seg(t, 76.79, 77.3), card2 = seg(t, 78.69, 79.2);
  const lean = seg(t, 68.19, 69.4);
  return (<>
    <Cam t={t} keys={[{ t: 68.1, pos: [0, 11, 13], look: [0, 0.4, 0], fov: 58 },
      { t: 74, pos: [0.6, 7.5, 11], look: [0.4, 0.6, 0], fov: 56 },
      { t: 80, pos: [1.2, 5.2, 9.6], look: [0.6, 0.8, 0], fov: 54 }]} />
    <Lights warm={cold > 0.5 ? "#cfe0ff" : "#e8d0a8"} />
    <Cobbles frost={0.8} />
    <Row side={-1} z0={-2} n={3} h={13} seed={6} /><Row side={1} z0={-2} n={3} h={12} seed={9} />
    <Syrup s={[30, 34]} t={t} thick={lerp(0.7, 1, cold)} />
    {/* stuck worker: waist deep, arm up */}
    <Person p={[-0.6, 0, 0]} h={2.4} look={WORKER} f={f} pose={{ mood: "worry", arms: lean > 0.3 ? "up" : "hold", hunch: 0.3, nerv: 0.7, sweat: 0.5 }} />
    <CanvasPlane p={[-0.6, 0.42, 0.55]} s={[3.2, 1.0]} px={[256, 90]} draw={(c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(58,26,5,0)"); g.addColorStop(0.35, "rgba(46,20,3,.97)"); g.addColorStop(1, "rgba(34,14,2,1)"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 0.5; c.fillStyle = "#a4551a"; c.fillRect(0, 0, W, 6); }} />
    {/* rescuer hauling back on a rope */}
    <Person p={[3.4, 0, 1.2]} h={2.4} look={RESCUER} f={f} pose={{ mood: "angry", arms: "point", armR: [-0.2, 1.15] }} />
    <Extrude p={[1.5, 1.5, 0.7]} pts={[[0, 0.08], [3.2, 0.24], [3.2, 0.0], [0, -0.16]]} depth={0.06} color="#c9a06a" rot={[0, 0, 0.12]} line={2} />
    <Drips p={[-0.6, 0, 0.8]} t={t} n={2} period={1.6} drop={1.2} color="#3f1f08" k={0.6} />
    {card1 > 0 ? <Paper p={[-7.2, 8.6, -3]} s={[7.4, 5]} rot={[0, 0.5, 0.03]} head="BOSTON POST" big="21 DEAD" sub="150 INJURED" /> : null}
    {card2 > 0 ? <Paper p={[7.4, 8.8, -3]} s={[7.4, 5]} rot={[0, -0.5, -0.03]} head="NORTH END" big="21 LOG" sub="DEDH SAU ZAKHMI" /> : null}
    <Dust t={t * 0.4} n={12} area={[10, 6, 8]} color={cold > 0.5 ? "rgba(210,230,255,.6)" : "rgba(255,230,190,.5)"} fall />
  </>);
};

/* ================= SCENE 8 — evidence table (79.97-92.37) ================= */
const S8: React.FC<Ctx> = ({ t, f }) => {
  const plate = seg(t, 82.48, 83.4);
  const glass = seg(t, 85.63, 88.2);
  const notest = seg(t, 90.26, 91.1);
  return (<>
    <Cam t={t} keys={[{ t: 80, pos: [-8, 10.5, 8], look: [-5, 0.7, 0], fov: 56 },
      { t: 86, pos: [0.5, 11.5, 8], look: [0, 0.7, 0], fov: 54 },
      { t: 92.4, pos: [8.5, 10.2, 8], look: [5, 0.8, 0], fov: 58 }]} />
    <Lights warm="#e9eefb" />
    <Box p={[0, -0.1, 0]} s={[42, 0.2, 22]} color="#5a4630" line={2} />
    {/* the boss who "signed off" — deadpan, then angry */}
    <Person p={[0, 0, -7.5]} h={2.8} look={BOSS} f={f} pose={{ mood: glass > 0.3 && notest < 0.4 ? "angry" : "deadpan", arms: "chest" }} />
    {/* thick vs thin steel plate */}
    <group position={[-7, 0, 1.5]}>
      <Box p={[0, 0.55 + plate * 0.5, 0]} s={[5, 1.1, 3]} color="#b9c0cf" />
      <Sign p={[0, 0.05, 2.4]} s={[4.6, 0.8]} text="JO CHAHIYE THA" bg="#eef4ff" fg="#123" size={64} />
    </group>
    <group position={[0, 0, 1.8]}>
      <Box p={[0, 0.28, 0]} s={[5, 0.56, 3]} color="#98a0b2" />
      <Sign p={[0, 0.02, 2.4]} s={[4.6, 0.8]} text="JO THA" bg="#ffe6e6" fg="#b02020" size={64} />
      {plate > 0 ? <Sign p={[0, 2.4, 0]} s={[5.4, 1.1 * plate]} text="AADHA!" bg="#b02020" fg="#fff5e0" size={86} /> : null}
    </group>
    {/* glass pane = brittle cold steel */}
    <CanvasPlane p={[7.4, 1.9, 1.6]} s={[6, 3.6]} px={[420, 260]} frame="#7c88a0" draw={(c, W, H) => {
      c.fillStyle = "rgba(190,225,255,.35)"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 3; c.strokeRect(6, 6, W - 12, H - 12);
      c.strokeStyle = "#20160c"; c.lineWidth = 6; c.beginPath();
      let x = W * 0.5, y = 0; c.moveTo(x, y);
      const n = Math.max(1, Math.round(glass * 8));
      for (let i = 1; i <= n; i++) { x += ((i % 3) - 1) * 46 + 8; y += H / 8; c.lineTo(x, y); }
      c.stroke();
      if (glass > 0.4) { c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.5, H * 0.5); c.lineTo(W * 0.5 - 120 * glass, H * 0.5 + 90 * glass); c.moveTo(W * 0.5, H * 0.5); c.lineTo(W * 0.5 + 130 * glass, H * 0.5 + 80 * glass); c.stroke(); }
    }} />
    <Sign p={[7.4, 0.02, 1.6]} s={[5.6, 0.85]} text="THAND MEIN KANCH" bg="#eef4ff" fg="#123" size={64} />
    {/* the water test that never happened */}
    {notest > 0 ? <group>
      <Paper p={[0, 0.04, -4.6]} s={[9, 5.6]} head="TANK TEST" big="X" sub="KABHI NAHI HUA" />
    </group> : null}
  </>);
};

/* ================= SCENE 9 — blame, verdict, and the smell (92.37-106.04) ================= */
const S9: React.FC<Ctx> = ({ t, f }) => {
  const blame = seg(t, 92.46, 93.6);
  const verdict = seg(t, 95.35, 97.4);
  const money = seg(t, 97.6, 98.6);
  const now = seg(t, 99.17, 100.6);
  const sniff = seg(t, 100.9, 103.5);
  const title = seg(t, 102.6, 104.2);
  return (<>
    <Cam t={t} keys={[{ t: 92.4, pos: [-6, 4, 13], look: [0, 3.2, -2], fov: 62 },
      { t: 99, pos: [0, 3.6, 12], look: [0, 3.4, -2], fov: 58 },
      { t: 106, pos: [0, 6.4, 20], look: [0, 4.4, -2], fov: 54 }]} />
    <Lights warm={now > 0.4 ? "#ffe3ae" : "#d8dcea"} />
    <Cobbles frost={lerp(0.6, 0, now)} />
    <Row side={-1} z0={0} n={3} h={14} seed={2} /><Row side={1} z0={0} n={3} h={13} seed={7} />
    <El z={-14} />
    {blame > 0 && now < 0.5 ? <Paper p={[-6.4, 6.4, -4]} s={[9, 5.8]} rot={[0, 0.4, 0.02]} head="THE BOSTON POST" big="ANARCHISTS?" sub="BOMB KA ILAZAM" /> : null}
    {verdict > 0 && now < 0.6 ? <Sign p={[6, 6.4, -4]} s={[8, 3.2 * verdict]} rot={[0, -0.35, -0.05]} text={"COMPANY\nLAAPARWAAHI"} bg="#f4ead6" fg="#b02020" size={110} /> : null}
    {money > 0 && now < 0.7 ? <Sign p={[0, 11.4, -8]} s={[9, 1.7 * money]} text="$600,000 +" bg="#20160c" fg="#ffd9a0" size={100} /> : null}
    {/* modern-day: same street, warm summer, one sniffer */}
    <Person p={[-1.2, 0, 2.4]} h={2.3} look={KID} f={f} pose={{ mood: sniff > 0.3 ? "smile" : "deadpan", arms: "down", lookX: -0.6, hunch: 0.1 }} />
    <group position={[1.6, 0, 3.2]}>
      <Box p={[0, 0.06, 0]} s={[2.4, 0.12, 1.6]} color="#4c5262" line={2} />
      {[0, 1, 2, 3].map((i) => <Box key={i} p={[-0.7 + i * 0.45, 0.14, 0]} s={[0.34, 0.06, 1.4]} color="#6d7486" line={1} />)}
    </group>
    {/* wavy smell lines out of the grate */}
    {sniff > 0 ? <CanvasPlane p={[1.6, 2.2, 3.2]} s={[3.6, 4.4]} px={[256, 300]} additive face draw={(c, W, H) => {
      c.clearRect(0, 0, W, H); c.globalAlpha = 0.55; c.strokeStyle = "rgba(255,200,130,.9)";
      for (let i = 0; i < 4; i++) { c.lineWidth = 4 + i; c.beginPath(); const ph = t * 1.6 + i; for (let y = H; y > 0; y -= 10) { const x = W / 2 + Math.sin(y * 0.035 + ph) * (26 + i * 6); y === H ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } c.globalAlpha = 1;
    }} /> : null}
    {title > 0 ? <group>
      <Sign p={[0, 14.4, -6]} s={[12, 2.1 * title]} text="AAJ BHI" bg="#20160c" fg="#ffd9a0" size={130} />
      <Sign p={[0, 11.9, -6]} s={[13.4, 1.6 * title]} text="GUR KI KHUSHBOO" bg="#f4ead6" fg="#b02020" size={92} />
    </group> : null}
    <Glow p={[-3.6, 6, -4]} r={5} color="rgba(255,225,160,.5)" o={0.35 * now} />
    <Dust t={t * 0.5} n={12} area={[10, 6, 8]} color={now > 0.4 ? "rgba(255,232,180,.55)" : "rgba(215,228,245,.5)"} fall />
    <Stars p={[0, 16, -40]} s={[90, 34]} t={t} top="#0d1330" bottom="#2b3a5c" n={70} />
  </>);
};

/* ================= overlays ================= */
const FadeOut: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#0a0604", opacity: clamp((f - (CUTS[9] - 1.2) * FPS) / (1.2 * FPS)), pointerEvents: "none" }} />;
};
const Title: React.FC = () => {
  const f = useCurrentFrame();
  const o = clamp((f - 6) / 20) * (1 - clamp((f - 4.2 * FPS) / 20));
  if (o <= 0) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, top: 210, textAlign: "center", opacity: o, fontFamily: "Inter, Arial", fontWeight: 900, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", fontSize: 62, lineHeight: 1.1 }}>BOSTON<br />15 JAN 1919</div>;
};

/* ================= MAIN ================= */
export const Molasses: React.FC = () => (
  <>
    <Audio src={staticFile("boston-molasses-voice.wav")} />
    <Scene start={CUTS[0]} end={CUTS[1]} first bg="#3a2418">{c => <S1 {...c} />}</Scene>
    <Scene start={CUTS[1]} end={CUTS[2]} trans="zoom" bg="#9fb6d6">{c => <S2 {...c} />}</Scene>
    <Scene start={CUTS[2]} end={CUTS[3]} bg="#8b7a68">{c => <S3 {...c} />}</Scene>
    <Scene start={CUTS[3]} end={CUTS[4]} bg="#7b8798">{c => <S4 {...c} />}</Scene>
    <Scene start={CUTS[4]} end={CUTS[5]} trans="flash" bg="#8a5a34">{c => <S5 {...c} />}</Scene>
    <Scene start={CUTS[5]} end={CUTS[6]} trans="whip" bg="#7a4a28">{c => <S6 {...c} />}</Scene>
    <Scene start={CUTS[6]} end={CUTS[7]} bg="#4a4a56">{c => <S7 {...c} />}</Scene>
    <Scene start={CUTS[7]} end={CUTS[8]} bg="#b9c2d4">{c => <S8 {...c} />}</Scene>
    <Scene start={CUTS[8]} end={CUTS[9]} bg="#c8a878">{c => <S9 {...c} />}</Scene>
    <Grade t={0} shaft={false} tint="rgba(255,190,120,.05)" />
    <Title />
    <FadeOut />
    <Captions />
  </>
);
