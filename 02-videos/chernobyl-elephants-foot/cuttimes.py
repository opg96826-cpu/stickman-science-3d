import json
import re
from pathlib import Path

w = json.loads(Path(r"D:\Stick3D-Pack\Stick3D-Pack\engine\public\chernobyl-words.json").read_text(encoding="utf-8"))


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


targets = ["Ye", "26", "Core", "Woh", "Iski", "Iska", "2016", "Insaan"]
for t in targets:
    hits = [i for i, x in enumerate(w) if norm(x["w"]) == norm(t)]
    i = hits[-1] if t == "Insaan" else hits[0]
    prev = w[i - 1]
    print(f"{t:8s} -> idx {i:3d}  start {w[i]['s']:.3f}  end {w[i]['e']:.3f}  prev='{prev['w']}' prev_end={prev['e']:.3f}")
print("--- last word:", w[-1])
print("--- total words:", len(w))
