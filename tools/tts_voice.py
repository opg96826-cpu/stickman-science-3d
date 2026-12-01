#!/usr/bin/env python3
"""Per-scene TTS + timing builder for the stick-3D engine (Windows friendly, no pocketsphinx).

usage: python tools/tts_voice.py <script.txt> <slug> [--voice=en-IN-PrabhatNeural] [--rate=+10%]

Script = scene blocks separated by blank lines. Each block is synthesised on its own,
so scene cut times are exact and word timings can never drift across scenes.

Writes:
  engine/public/<slug>-voice.wav        voice only, 48k mono, scenes joined
  engine/public/<slug>-captions.json    [{text,a,b}] 1-2 word pop captions
  02-videos/<slug>/words.json           per script-token start/end (absolute)
  02-videos/<slug>/cuts.json            scene start times + final end
  02-videos/<slug>/sentences.json       per sentence timings (beat anchors)
  02-videos/<slug>/timing.txt           human readable anchors
"""
import asyncio, json, os, re, subprocess, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


async def synth(text, voice, rate, mp3):
    com = edge_tts.Communicate(text, voice, rate=rate, pitch="-2Hz", boundary="WordBoundary")
    out = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                out.append({"word": ch["text"], "start": round(ch["offset"] / 1e7, 3),
                            "end": round((ch["offset"] + ch["duration"]) / 1e7, 3)})
    return out


def align(tokens, wb):
    """Map script tokens onto spoken boundaries inside ONE scene.
    1:1 when counts match; otherwise span-proportional (digits expand when spoken)."""
    if not wb:
        return [{"word": t, "start": 0.0, "end": 0.3} for t in tokens]
    if len(tokens) == len(wb):
        return [{"word": t, "start": w["start"], "end": w["end"]} for t, w in zip(tokens, wb)]
    a, b = wb[0]["start"], wb[-1]["end"]
    weights = [max(1, len(norm(t))) for t in tokens]
    tot = sum(weights)
    out, acc = [], 0
    for t, w in zip(tokens, weights):
        s = a + (b - a) * acc / tot
        acc += w
        e = a + (b - a) * acc / tot
        out.append({"word": t, "start": round(s, 3), "end": round(e, 3)})
    return out


def main():
    script, slug = sys.argv[1], sys.argv[2]
    voice, rate = "en-IN-PrabhatNeural", "+10%"
    for a in sys.argv[3:]:
        if a.startswith("--voice="):
            voice = a.split("=", 1)[1]
        if a.startswith("--rate="):
            rate = a.split("=", 1)[1]
    work = os.path.join(ROOT, "02-videos", slug)
    pub = os.path.join(ROOT, "engine", "public")
    os.makedirs(work, exist_ok=True)
    os.makedirs(pub, exist_ok=True)
    blocks = [b.strip() for b in re.split(r"\n\s*\n", open(script, encoding="utf-8").read().strip()) if b.strip()]

    words, cuts, sents, lines = [], [], [], []
    offset, parts = 0.0, []
    for i, b in enumerate(blocks):
        text = " ".join(b.split())
        mp3 = os.path.join(work, f"s{i}.mp3")
        wb = asyncio.run(synth(text, voice, rate, mp3))
        wav = os.path.join(work, f"s{i}.wav")
        # trim ONLY trailing silence so boundary offsets stay valid
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-af",
                        "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse",
                        "-ar", "48000", "-ac", "1", wav], check=True)
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                            "-of", "csv=p=0", wav]))
        toks = text.split()
        local = align(toks, wb)
        cuts.append(round(offset, 3))
        lines.append(f"\n=== SCENE {i + 1} @ {offset:.2f}s  (audio {dur:.2f}s, tokens {len(toks)}/{len(wb)}) ===")
        for w in local:
            words.append({"word": w["word"], "start": round(w["start"] + offset, 3), "end": round(w["end"] + offset, 3)})
        idx = 0
        for s in re.split(r"(?<=[.!?])\s+", text):
            if not s.strip():
                continue
            n = len(s.split())
            grp = local[idx:idx + n]
            idx += n
            if not grp:
                continue
            sents.append({"text": s, "a": round(grp[0]["start"] + offset, 3), "b": round(grp[-1]["end"] + offset, 3)})
            lines.append(f"  {grp[0]['start'] + offset:7.2f}-{grp[-1]['end'] + offset:6.2f}  {s}")
        parts.append(wav)
        offset += dur + 0.12  # small breath between scenes

    lst = os.path.join(work, "concat.txt")
    open(lst, "w").write("".join(f"file '{os.path.basename(p)}'\n" for p in parts))
    voice_wav = os.path.join(pub, f"{slug}-voice.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-ar", "48000", "-ac", "1", voice_wav], check=True)

    caps, cur = [], []
    def flush():
        if cur:
            caps.append({"text": " ".join(re.sub(r"[.,!?;:]+$", "", w["word"]) for w in cur),
                         "a": cur[0]["start"], "b": cur[-1]["end"]})
            cur.clear()
    for w in words:
        cur.append(w)
        if len(cur) == 2 or re.search(r"[.,!?;:]$", w["word"]):
            flush()
    flush()
    json.dump(caps, open(os.path.join(pub, f"{slug}-captions.json"), "w"), ensure_ascii=False, indent=1)
    cuts.append(round(words[-1]["end"] + 1.0, 3))
    json.dump(cuts, open(os.path.join(work, "cuts.json"), "w"), indent=1)
    json.dump(sents, open(os.path.join(work, "sentences.json"), "w"), ensure_ascii=False, indent=1)
    json.dump(words, open(os.path.join(work, "words.json"), "w"), ensure_ascii=False, indent=1)
    open(os.path.join(work, "timing.txt"), "w", encoding="utf-8").write("\n".join(lines))
    print(f"duration={cuts[-1]:.2f}s frames={int(cuts[-1] * 30)} scenes={len(blocks)} captions={len(caps)}")
    print("cuts:", cuts)


main()
