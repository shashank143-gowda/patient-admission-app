"""
routers/voice.py
----------------
Voice entry: the browser turns speech into text, sends the text here,
and Gemini (Google AI) picks out the patient details as JSON.

  POST /api/voice/parse   body: {"text": "..."}  ->  {"name": "...", "age": 45, ...}

The form is only FILLED with this data. Nothing is saved until
the staff member checks it and clicks "Add Patient".
"""

import json
import os
import urllib.error
import urllib.request
from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import constants

router = APIRouter(prefix="/api/voice", tags=["voice"])

# Model name can be changed in .env without touching the code
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class VoiceText(BaseModel):
    text: str


def ask_gemini(prompt: str) -> str:
    """Send the prompt to Gemini and return its text reply."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is missing in backend .env")

    model = os.getenv("GEMINI_MODEL", "gemini-4-hydrogen")
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode()
    req = urllib.request.Request(
        GEMINI_URL.format(model=model),
        data=body,
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.load(resp)
        return data["candidates"][0]["content"]["parts"][0]["text"]
    except urllib.error.HTTPError as err:
        raise HTTPException(status_code=502, detail=f"Gemini error {err.code}: {err.read().decode()[:200]}")
    except Exception:
        raise HTTPException(status_code=502, detail="Could not reach Gemini, please try again")


def pick(value, allowed):
    """Keep the value only if it is one of the allowed choices (ignores case)."""
    for item in allowed:
        if str(value).strip().lower() == item.lower():
            return item
    return ""


@router.post("/parse")
def parse_voice(payload: VoiceText):
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="No speech text received")

    # Tell Gemini exactly which choices are allowed and ask for JSON only
    prompt = f"""Extract patient admission details from this spoken text.
Reply with ONLY a JSON object, no extra words, with these keys:
name (string), age (number), gender, ward, department, doctor, admission_date (YYYY-MM-DD).
Allowed gender: {constants.GENDERS}
Allowed ward: {constants.WARDS}
Allowed department: {constants.DEPARTMENTS}
Allowed doctor: {constants.DOCTORS}
Today is {date.today().isoformat()}. Use "" for anything not mentioned.

Spoken text: "{payload.text}"
"""
    reply = ask_gemini(prompt)

    # Gemini sometimes wraps JSON in ```json ... ``` so cut out just the {...} part
    try:
        found = json.loads(reply[reply.index("{"): reply.rindex("}") + 1])
    except ValueError:
        raise HTTPException(status_code=502, detail="Could not understand Gemini's reply, please try again")

    # Double-check every value so only valid choices reach the form
    age = found.get("age", "")
    return {
        "name": str(found.get("name", "")).strip(),
        "age": age if isinstance(age, int) and constants.MIN_AGE <= age <= constants.MAX_AGE else "",
        "gender": pick(found.get("gender", ""), constants.GENDERS),
        "ward": pick(found.get("ward", ""), constants.WARDS),
        "department": pick(found.get("department", ""), constants.DEPARTMENTS),
        "doctor": pick(found.get("doctor", ""), constants.DOCTORS),
        "admission_date": str(found.get("admission_date", "")),
    }