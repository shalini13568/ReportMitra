"""Local speech API and browser app host for the fictional-data hackathon demo."""
import asyncio
import base64
import time
from collections import deque
import os
from pathlib import Path
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import Response, JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.concurrency import run_in_threadpool
import private_voice
from accounts import install_routes, require_user, same_origin
from pydantic import BaseModel, Field

try:
    import edge_tts
except ImportError:
    edge_tts = None

app = FastAPI(title="ReportMitra AI", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "[::1]"] + [h for h in os.environ.get("REPORTMITRA_HOSTS", "").split(",") if h])
install_routes(app)


@app.middleware("http")
async def privacy_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith("/api/") or request.url.path == "/":
        response.headers["Cache-Control"] = "no-store"
    return response


def private_speech_allowed(request: Request):
    return request.url.hostname in {"localhost", "127.0.0.1", "::1"} or os.environ.get("REPORTMITRA_ALLOW_HOSTED_PRIVATE_VOICE") == "1"


_voice_slots = asyncio.Semaphore(3)
_full_voice_attempts = {}

def throttle_full_voice(request: Request):
    now = time.monotonic()
    for key, entries in list(_full_voice_attempts.items()):
        while entries and entries[0] < now - 60:
            entries.popleft()
        if not entries:
            del _full_voice_attempts[key]
    key = request.client.host if request.client else "unknown"
    if key not in _full_voice_attempts and len(_full_voice_attempts) >= 1000:
        raise HTTPException(429, "Speech service busy. Try again shortly.")
    entries = _full_voice_attempts.setdefault(key, deque())
    if len(entries) >= 8:
        raise HTTPException(429, "Please wait before requesting more audio.")
    entries.append(now)

def full_online_allowed():
    return os.environ.get("REPORTMITRA_ALLOW_ONLINE_FULL_VOICE") == "1"

@app.exception_handler(RequestValidationError)
async def invalid_request(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=422, content={"detail": "Invalid or incomplete request."})

VOICES = {"te": "te-IN-ShrutiNeural", "en": "en-IN-NeerjaNeural", "hi": "hi-IN-SwaraNeural"}


TOPICS = {
    "hb": ("Hemoglobin is the protein in red blood cells that transports oxygen.", "ఎర్ర రక్తకణాల్లో ఉండే హీమోగ్లోబిన్ శరీరానికి ఆక్సిజన్‌ను చేరవేస్తుంది."),
    "rbc": ("Red blood cells move oxygen from the lungs through the body.", "ఎర్ర రక్తకణాలు ఊపిరితిత్తుల నుంచి శరీరమంతా ఆక్సిజన్‌ను తీసుకెళ్తాయి."),
    "wbc": ("White blood cells are part of the body's defense against illness.", "తెల్ల రక్తకణాలు శరీరాన్ని వ్యాధుల నుంచి రక్షించడంలో భాగం."),
    "plt": ("Platelets help blood form clots to control bleeding.", "రక్తస్రావాన్ని ఆపేందుకు రక్తం గడ్డకట్టడంలో ప్లేట్‌లెట్లు సహాయపడతాయి."),
    "hct": ("Hematocrit measures the proportion of blood occupied by red blood cells.", "రక్తంలో ఎర్ర రక్తకణాలు ఎంత శాతం ఉన్నాయో హీమటోక్రిట్ సూచిస్తుంది."),
    "mcv": ("MCV describes the average size of red blood cells.", "ఎంసీవీ ఎర్ర రక్తకణాల సగటు పరిమాణాన్ని సూచిస్తుంది."),
}


HINDI_TOPICS = {
    "hb": "हीमोग्लोबिन लाल रक्त कोशिकाओं में रहता है और शरीर तक ऑक्सीजन पहुँचाता है।",
    "rbc": "लाल रक्त कोशिकाएँ शरीर के हिस्सों तक ऑक्सीजन ले जाती हैं।",
    "wbc": "सफेद रक्त कोशिकाएँ शरीर को संक्रमण से बचाने में मदद करती हैं।",
    "plt": "प्लेटलेट्स खून का थक्का बनने और रक्तस्राव रुकने में मदद करते हैं।",
    "hct": "हीमैटोक्रिट बताता है कि खून का कितना हिस्सा लाल रक्त कोशिकाओं से बना है।",
    "mcv": "एमसीवी लाल रक्त कोशिकाओं का औसत आकार बताता है।",
}


class VoiceRequest(BaseModel):
    text: str | None = Field(default=None, max_length=2000)
    lang: Literal["te", "en", "hi"]
    consent: Literal[True]
    fictional: bool = False
    topic: Literal["hb", "rbc", "wbc", "plt", "hct", "mcv"] | None = None


@app.get("/api/voice/capabilities")
async def capabilities(request: Request):
    require_user(request)
    allowed = private_speech_allowed(request)
    return {"neural": edge_tts is not None, "online_full": edge_tts is not None and full_online_allowed(), "private_allowed": allowed, "private_neural": private_voice.capabilities() if allowed else {lang: False for lang in private_voice.MODELS}}


async def generate_audio(text: str, lang: str) -> bytes:
    output = bytearray()
    async for chunk in edge_tts.Communicate(
        text, VOICES[lang], rate="-15%"
    ).stream():
        if chunk["type"] == "audio":
            output.extend(chunk["data"])
            if len(output) > 5 * 1024 * 1024:
                raise ValueError("Audio too large")
    if not output:
        raise ValueError("Empty audio")
    return bytes(output)


@app.post("/api/voice")
async def voice(data: VoiceRequest, request: Request):
    same_origin(request)
    require_user(request)
    if data.topic and data.text is None:
        # Never trust a client claim that arbitrary text is fictional.
        text = HINDI_TOPICS[data.topic] if data.lang == "hi" else TOPICS[data.topic][1 if data.lang == "te" else 0]
    else:
        raise HTTPException(400, "Online voice accepts general test topics only.")
    if edge_tts is None:
        raise HTTPException(503, "Install the requirements to enable online voice.")
    try:
        async with _voice_slots:
            audio = await asyncio.wait_for(generate_audio(text, data.lang), timeout=40)
    except Exception:
        # Do not echo or log submitted explanation text.
        raise HTTPException(503, "Online speech is temporarily unavailable.") from None
    return Response(audio, media_type="audio/mpeg", headers={"Cache-Control": "no-store"})


class FullOnlineVoiceRequest(BaseModel):
    segments: list[Annotated[str, Field(min_length=1, max_length=2000)]] = Field(min_length=1, max_length=8)
    lang: Literal["te", "en", "hi"]
    consent: Literal[True]
    deidentified: Literal[True]


@app.post("/api/voice/online-full")
async def online_full_voice(data: FullOnlineVoiceRequest, request: Request):
    """Explicitly enabled online narration; never silently forwards report text."""
    same_origin(request)
    require_user(request)
    if not full_online_allowed():
        raise HTTPException(403, "Online full narration is disabled.")
    if edge_tts is None:
        raise HTTPException(503, "Online speech is unavailable.")
    if sum(map(len, data.segments)) > 4000 or any(not s.strip() for s in data.segments):
        raise HTTPException(400, "Invalid speech text.")
    throttle_full_voice(request)

    async def generate_segment(text):
        async with _voice_slots:
            return await generate_audio(text, data.lang)

    tasks = [asyncio.create_task(generate_segment(text)) for text in data.segments]
    try:
        clips = await asyncio.wait_for(asyncio.gather(*tasks), timeout=55)
        if sum(map(len, clips)) > 8 * 1024 * 1024:
            raise ValueError("Audio too large")
        return JSONResponse({"clips": [base64.b64encode(c).decode("ascii") for c in clips]},
                            headers={"Cache-Control": "no-store"})
    except Exception:
        raise HTTPException(503, "Online speech is temporarily unavailable.") from None
    finally:
        for task in tasks:
            if not task.done():
                task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)


class PrivateVoiceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    lang: Literal["te", "en", "hi"]
    speed: float = Field(default=.85, ge=.7, le=1.1)
    consent: Literal[True]


@app.post("/api/voice/private")
async def local_voice(data: PrivateVoiceRequest, request: Request):
    same_origin(request)
    require_user(request)
    if not private_speech_allowed(request):
        raise HTTPException(403, "Server speech is disabled on hosted deployments.")
    if not private_voice.available(data.lang):
        raise HTTPException(503, "Private neural voice not installed. Run SETUP_PRIVATE_VOICES.bat.")
    try:
        wav = await run_in_threadpool(private_voice.synthesize, data.text, data.lang, data.speed)
    except Exception:
        raise HTTPException(503, "Local neural voice generation failed.") from None
    return Response(wav, media_type="audio/wav", headers={"Cache-Control": "no-store"})


app.mount("/", StaticFiles(directory=Path(__file__).resolve().parent / "dist",
                           html=True), name="web")
