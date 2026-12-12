"""
Local AI Inference Service (8 GB RAM / CPU-Only Optimized)
- STT: SYSTRAN/faster-whisper (base, int8)
- LLM: Qwen3-1.7B (GGUF Q4_K_M via Ollama)
- TTS: Optional IndicF5 for Tamil (or browser SpeechSynthesis fallback)
"""
import gc
import os
import tempfile
import json
import psutil
import requests
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Hospital Voice AI Inference Service")

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")
QWEN_MODEL = os.getenv("QWEN_MODEL", "qwen3:1.7b")
WHISPER_SIZE = os.getenv("WHISPER_SIZE", "base")

_whisper_model = None


def get_memory_mb():
    return round(psutil.Process(os.getpid()).memory_info().rss / (1024 * 1024), 1)


def load_whisper():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel
        _whisper_model = WhisperModel(WHISPER_SIZE, device="cpu", compute_type="int8")
    return _whisper_model


def unload_whisper():
    global _whisper_model
    if _whisper_model is not None:
        del _whisper_model
        _whisper_model = None
        gc.collect()


class IntentRequest(BaseModel):
    text: str
    language: str = "en"  # en | ta | tanglish


@app.get("/health")
def health():
    return {"status": "ok", "memory_mb": get_memory_mb(), "whisper_size": WHISPER_SIZE, "qwen_model": QWEN_MODEL}


@app.post("/stt")
async def speech_to_text(audio: UploadFile = File(...), language: str = Form("en")):
    """Transcribe audio sequentially using faster-whisper int8 on CPU."""
    suffix = os.path.splitext(audio.filename or "audio.webm")[1] or ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await audio.read())
        tmp_path = tmp.name

    try:
        model = load_whisper()
        lang_code = "ta" if language == "ta" else ("en" if language == "en" else None)
        segments, info = model.transcribe(tmp_path, language=lang_code, beam_size=3)
        transcript = " ".join(seg.text.strip() for seg in segments).strip()
        return {
            "text": transcript,
            "detected_language": info.language,
            "probability": round(info.language_probability, 3),
            "memory_mb": get_memory_mb(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"STT error: {str(e)}")
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        # Unload Whisper if RAM usage exceeds 2.5 GB to keep 8 GB system safe
        if get_memory_mb() > 2500:
            unload_whisper()


@app.post("/intent")
def extract_intent(req: IntentRequest):
    """Extract structured appointment intent using Qwen3-1.7B via Ollama."""
    system_prompt = (
        "You are a Hospital AI Voice Receptionist. Extract the patient's intent into strict JSON.\n"
        "Allowed intents: CONFIRM, CANCEL, RESCHEDULE, ALTER, ESCALATE, UNKNOWN.\n"
        "Return ONLY JSON with keys: intent, appointment_date (YYYY-MM-DD or null), "
        "appointment_time (HH:MM or null), doctor_name (or null), department (or null), "
        "appointment_type (in-person|telehealth|follow-up or null), reason (or null), "
        "confirmed (boolean, true ONLY if user explicitly says yes/confirm/ok), reply (short polite response)."
    )
    prompt = f"{system_prompt}\n\nLanguage: {req.language}\nPatient said: {req.text}\nJSON:"
    try:
        resp = requests.post(
            OLLAMA_URL,
            json={"model": QWEN_MODEL, "prompt": prompt, "stream": False, "format": "json"},
            timeout=30,
        )
        resp.raise_for_status()
        raw = resp.json().get("response", "{}")
        return json.loads(raw)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"LLM unavailable: {str(e)}")
