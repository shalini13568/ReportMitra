"""Optional device-local neural speech. No report content is sent to a cloud service."""
from __future__ import annotations
import io
import os
import threading
import wave
from pathlib import Path

try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:
    PiperVoice = SynthesisConfig = None

MODELS = {"te": "te_IN-padmavathi-medium", "en": "en_US-amy-medium", "hi": "hi_IN-priyamvada-medium"}
MODEL_DIR = Path(os.environ.get("REPORTMITRA_VOICE_DIR", Path(__file__).resolve().parent / "voices"))
_lock = threading.Lock()
_cache: dict[str, object] = {}


def available(lang: str) -> bool:
    name = MODELS[lang]
    return bool(PiperVoice and (MODEL_DIR / f"{name}.onnx").is_file()
                and (MODEL_DIR / f"{name}.onnx.json").is_file())


def capabilities():
    return {lang: available(lang) for lang in MODELS}


def synthesize(text: str, lang: str, speed: float = .85) -> bytes:
    if not available(lang):
        raise RuntimeError("Private neural voice is not installed.")
    if not text.strip() or len(text) > 2000 or not .7 <= speed <= 1.1:
        raise ValueError("Invalid speech request")
    with _lock:
        if lang not in _cache:
            _cache[lang] = PiperVoice.load(str(MODEL_DIR / (MODELS[lang] + ".onnx")))
        output = io.BytesIO()
        with wave.open(output, "wb") as stream:
            _cache[lang].synthesize_wav(
                text, stream, syn_config=SynthesisConfig(length_scale=1/speed)
            )
        data = output.getvalue()
        if len(data) <= 44 or len(data) > 20 * 1024 * 1024:
            raise ValueError("Invalid generated audio")
        return data
