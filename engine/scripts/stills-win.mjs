// Windows variant of stills.mjs — one bundle, many frames, system Chrome.
// usage: node scripts/stills-win.mjs <engineDir> <compId> <outDir> <scale> <f1,f2,...>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import path from "node:path";
const [eng, id, out, scale, list] = process.argv.slice(2);
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c });
const composition = await selectComposition({ serveUrl, id, browserExecutable: CHROME, chromiumOptions: { gl: "angle" } });
for (const fr of list.split(",").map(Number)) {
  await renderStill({ serveUrl, composition, frame: fr, output: path.join(out, `f${String(fr).padStart(4, "0")}.png`), scale: Number(scale), browserExecutable: CHROME, chromiumOptions: { gl: "angle" } });
  console.log("still", fr);
}
