import json
import re

with open(r"D:\Stick3D-Pack\Stick3D-Pack\02-videos\winslow\whisper.json", "r", encoding="utf-8") as f:
    data = json.load(f)

# Load the clean script (tags removed)
with open(r"D:\Stick3D-Pack\Stick3D-Pack\02-videos\winslow\script.txt", "r", encoding="utf-8") as f:
    script_text = f.read().strip()

# Split script into words (keeping punctuation attached)
script_words = re.findall(r'\S+', script_text)
print(f"Script words: {len(script_words)}")

# Whisper words
whisper_words = data["words"]
print(f"Whisper words: {len(whisper_words)}")

# Better alignment: use sequence matching with word similarity
# For each script word, find the best matching whisper word in a window
aligned = []
wi = 0
for si, sw in enumerate(script_words):
    sw_clean = sw.strip(".,?!।—").lower()
    best_j = wi
    best_score = -1
    
    # Search in a window around current position
    search_start = max(0, wi - 3)
    search_end = min(len(whisper_words), wi + 8)
    
    for j in range(search_start, search_end):
        ww = whisper_words[j]["word"].strip(".,?!।—").lower()
        
        # Exact match
        if ww == sw_clean:
            best_j = j
            best_score = 1.0
            break
        # Substring match
        elif sw_clean in ww or ww in sw_clean:
            if best_score < 0.7:
                best_j = j
                best_score = 0.7
        # Fuzzy: first 3 chars match
        elif len(sw_clean) >= 3 and len(ww) >= 3 and sw_clean[:3] == ww[:3]:
            if best_score < 0.4:
                best_j = j
                best_score = 0.4
    
    if best_score >= 0:
        aligned.append((sw, whisper_words[best_j]["start"], whisper_words[best_j]["end"]))
        wi = best_j + 1
    else:
        # Fallback: interpolate time
        if wi < len(whisper_words):
            aligned.append((sw, whisper_words[wi]["start"], whisper_words[wi]["end"]))
            wi += 1
        else:
            # Use last known time
            aligned.append((sw, 61.58, 61.58))

print(f"Aligned: {len(aligned)} words")
for w, s, e in aligned[:5]:
    print(f"  {w}: {s:.2f}-{e:.2f}")
print("...")
for w, s, e in aligned[-5:]:
    print(f"  {w}: {s:.2f}-{e:.2f}")

# Fix last words if they have same timestamp - distribute them
# Find the last unique timestamp
last_unique_idx = len(aligned) - 1
while last_unique_idx > 0 and aligned[last_unique_idx][2] == aligned[last_unique_idx - 1][2]:
    last_unique_idx -= 1

if last_unique_idx < len(aligned) - 1:
    # Distribute the remaining words between last_unique_idx and end
    last_time = aligned[last_unique_idx][2]
    # Find next whisper word after last_unique_idx's whisper index
    next_time = 61.58
    num_extra = len(aligned) - 1 - last_unique_idx
    for i in range(last_unique_idx + 1, len(aligned)):
        progress = (i - last_unique_idx) / (num_extra + 1)
        s = aligned[i - 1][2]
        e = s + (next_time - s) * progress * 2
        aligned[i] = (aligned[i][0], round(s, 3), round(e, 3))
    # Ensure final word ends at 61.58
    aligned[-1] = (aligned[-1][0], round(aligned[-1][1], 3), 61.58)

# Write script.json (sentences)
sentences = re.split(r'(?<=[.!?])\s+', script_text)
sentences = [s.strip() for s in sentences if s.strip()]
print(f"Sentences: {len(sentences)}")

with open(r"D:\Stick3D-Pack\Stick3D-Pack\engine\public\script.json", "w", encoding="utf-8") as f:
    json.dump(sentences, f, ensure_ascii=False, indent=2)

# Write words.json
words_out = [{"w": w, "s": round(s, 3), "e": round(e, 3)} for w, s, e in aligned]
with open(r"D:\Stick3D-Pack\Stick3D-Pack\engine\public\words.json", "w", encoding="utf-8") as f:
    json.dump(words_out, f, ensure_ascii=False, indent=2)

print("Done.")