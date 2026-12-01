import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

TARGET_RATE = 16000


def load_audio(path: Path) -> np.ndarray:
    """Decode any audio to 16 kHz mono float32 without relying on PyAV."""
    command = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(path),
        "-f",
        "f32le",
        "-ac",
        "1",
        "-ar",
        str(TARGET_RATE),
        "-",
    ]
    raw = subprocess.run(command, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def main() -> None:
    project_dir = Path(__file__).resolve().parent
    audio_path = Path(sys.argv[1]) if len(sys.argv) > 1 else project_dir / "voice.wav"
    output_path = project_dir / "whisper.json"
    prompt = (project_dir / "script.txt").read_text(encoding="utf-8").strip().replace("\n\n", " ")

    model = WhisperModel("small", device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        load_audio(audio_path),
        language="en",
        beam_size=5,
        word_timestamps=True,
        vad_filter=False,
        initial_prompt=prompt,
    )

    result = {
        "language": info.language,
        "duration": info.duration,
        "segments": [],
        "words": [],
    }
    for segment in segments:
        words = [
            {
                "start": word.start,
                "end": word.end,
                "word": word.word,
                "probability": word.probability,
            }
            for word in (segment.words or [])
        ]
        result["segments"].append(
            {"start": segment.start, "end": segment.end, "text": segment.text, "words": words}
        )
        result["words"].extend(words)
        print(f"[{segment.start:6.2f} - {segment.end:6.2f}] {segment.text}", flush=True)

    output_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {output_path} ({len(result['words'])} words)", flush=True)


if __name__ == "__main__":
    main()
