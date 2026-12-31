"""Download the official voice model weights once and verify each offline voice."""
import subprocess
import sys
import wave
import io
from private_voice import MODELS, MODEL_DIR, synthesize

MODEL_DIR.mkdir(parents=True, exist_ok=True)
for lang, name in MODELS.items():
    print(f"Preparing {name}. This downloads a model of roughly 64 MB.", flush=True)
    subprocess.run([sys.executable, "-m", "piper_tts.download_voices",
                    "--data-dir", str(MODEL_DIR), name], check=True)
    sample = {"te": "నమస్కారం. రిపోర్ట్ మిత్రకు స్వాగతం.", "en": "Welcome to ReportMitra.", "hi": "नमस्ते। रिपोर्ट मित्र में आपका स्वागत है।"}[lang]
    with wave.open(io.BytesIO(synthesize(sample, lang)), "rb") as wav:
        assert wav.getnframes() > 0
        print(f"{lang}: generated {wav.getnframes()/wav.getframerate():.1f} seconds of local speech.")
print("All three voices are ready. Restart ReportMitra if it was already running.")
