import json
import re
from pathlib import Path

BASE = Path(r"D:\stickman-science-3d\Stick3D-Pack\Stick3D-Pack")
PROJ = BASE / "02-videos" / "carrington"
PUBLIC = BASE / "engine" / "public"

w = json.loads((PUBLIC / "carrington-words.json").read_text(encoding="utf-8"))
paras = [p for p in (PROJ / "script.txt").read_text(encoding="utf-8").strip().split("\n\n") if p.strip()]

assert len(w) == sum(len(re.findall(r"\S+", p)) for p in paras), f"token mismatch: {len(w)}"

idx = 0
cuts = []
for n, p in enumerate(paras):
    toks = re.findall(r"\S+", p)
    cuts.append(round(w[idx]["s"], 2))
    print(f"S{n + 1}: start {w[idx]['s']:.3f}s  first='{w[idx]['w']}'  ({len(toks)} words)")
    idx += len(toks)
cuts.append(round(w[-1]["e"], 2))
print("CUTS =", cuts)
print("duration =", cuts[-1], " frames@30 =", round(cuts[-1] * 30))
