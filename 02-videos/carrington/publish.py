import difflib
import json
import re
import shutil
from pathlib import Path

BASE = Path(r"D:\stickman-science-3d\Stick3D-Pack\Stick3D-Pack")
PROJ = BASE / "02-videos" / "carrington"
PUBLIC = BASE / "engine" / "public"
SLUG = "carrington"


def normalize(token: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", token.lower())


def main() -> None:
    data = json.loads((PROJ / "whisper.json").read_text(encoding="utf-8"))
    script_tokens = re.findall(r"\S+", (PROJ / "script.txt").read_text(encoding="utf-8").strip())

    heard = data["words"]
    script_norm = [normalize(t) for t in script_tokens]
    heard_norm = [normalize(w["word"]) for w in heard]

    matched: list[tuple[float, float] | None] = [None] * len(script_tokens)
    matcher = difflib.SequenceMatcher(None, script_norm, heard_norm, autojunk=False)
    for tag, i1, i2, j1, _ in matcher.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                matched[i1 + k] = (heard[j1 + k]["start"], heard[j1 + k]["end"])
    direct = sum(1 for slot in matched if slot is not None)

    for i, slot in enumerate(matched):
        if slot is not None:
            continue
        nxt = i + 1
        while nxt < len(matched) and matched[nxt] is None:
            nxt += 1
        prev = i - 1
        while prev >= 0 and matched[prev] is None:
            prev -= 1
        if prev >= 0 and nxt < len(matched):
            start = matched[prev][1]  # type: ignore[index]
            end = matched[nxt][0]  # type: ignore[index]
            span = max(end - start, 0.16 * (nxt - prev))
            frac = (i - prev) / (nxt - prev)
            t = start + span * frac
            matched[i] = (t, t + span / (nxt - prev))
        elif prev >= 0:
            start = matched[prev][1] + 0.09 * (i - prev)  # type: ignore[index]
            matched[i] = (start, start + 0.14)
        else:
            end = matched[nxt][0] if nxt < len(matched) else 0.0  # type: ignore[index]
            start = end - 0.12 * (nxt - i)
            matched[i] = (start, start + 0.1)

    words: list[dict[str, object]] = []
    last_end = 0.0
    for token, (start, end) in zip(script_tokens, matched):  # type: ignore[misc]
        start = max(float(start), last_end + 0.001)
        end = max(float(end), start + 0.05)
        words.append({"w": token, "s": round(start, 3), "e": round(end, 3)})
        last_end = end
    words[-1]["e"] = round(min(float(words[-1]["e"]), data["duration"]), 3)

    # Whisper mis-hears the opening date, so the fuzzy aligner parks the first
    # phrase late. Pin it to the measured speech instead.
    for i, (start, end) in {
        0: (0.00, 0.14),
        1: (0.14, 0.68),
        2: (0.68, 1.34),
        3: (1.90, 2.22),
        4: (2.22, 2.30),
        5: (2.30, 2.44),
        6: (2.44, 2.64),
    }.items():
        words[i]["s"], words[i]["e"] = start, end

    captions: list[dict[str, object]] = []
    current: list[str] = []
    for word in words:
        current.append(str(word["w"]))
        text = " ".join(current)
        if len(current) >= 3 or len(text) >= 18 or re.search(r"[.,!?;:—]$", str(word["w"])):
            captions.append({"text": text.rstrip("."), "a": word["s"]})
            current = []
    if current:
        captions.append({"text": " ".join(current).rstrip("."), "a": words[-len(current)]["s"]})

    (PUBLIC / f"{SLUG}-words.json").write_text(
        json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (PUBLIC / f"{SLUG}-captions.json").write_text(
        json.dumps(captions, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    shutil.copy2(PROJ / "voice.wav", PUBLIC / f"{SLUG}-voice.wav")

    print(f"Script tokens: {len(script_tokens)} | heard words: {len(heard)} | captions: {len(captions)}")
    print(f"First: {words[0]['w']} @ {words[0]['s']}s | Last: {words[-1]['w']} @ ...{words[-1]['e']}s")
    print(f"Matched by transcript: {direct}/{len(script_tokens)} tokens")


if __name__ == "__main__":
    main()
