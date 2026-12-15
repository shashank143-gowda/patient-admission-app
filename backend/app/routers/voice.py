"""
routers/voice.py
----------------
Voice entry: the browser turns speech into text, sends the text here,
and Gemini (Google AI) picks out the patient details as JSON.

  POST /api/voice/parse   body: {"text": "...", "language": "hi-IN"}
                          ->  {"name": "...", "age": 45, ...}

The text can be in English, Hindi, Kannada, or a mix of them
(e.g. "Ravi Kumar, pachas saal, ICU mein bharti karo").
Gemini always fills the form in ENGLISH, using only the allowed choices.

The form is only FILLED with this data. Nothing is saved until
the staff member checks it and clicks "Add Patient".
"""

import json
from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import constants
from ..gemini import ask_gemini

router = APIRouter(prefix="/api/voice", tags=["voice"])

# Language codes the browser can listen in -> their names (for the prompt)
LANGUAGE_NAMES = {"en-IN": "English", "hi-IN": "Hindi", "kn-IN": "Kannada"}


class VoiceText(BaseModel):
    text: str
    language: str = "en-IN"  # which language the mic was listening in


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

    language = LANGUAGE_NAMES.get(payload.language, "English")

    # Tell Gemini exactly which choices are allowed and ask for JSON only
    prompt = f"""Extract patient admission details from this spoken text.
The speaker used {language}, and may mix Hindi, Kannada and English words
in one sentence. The text may be in Devanagari or Kannada script.
Understand it, but ALWAYS answer in English.

Reply with ONLY a JSON object, no extra words, with these keys:
name (string), age (number), gender, ward, department, doctor, admission_date (YYYY-MM-DD).

Rules:
- name: write it in English letters only (A-Z), e.g. "रवि कुमार" -> "Ravi Kumar", "ರವಿ" -> "Ravi".
- age: a number. Convert number words in any language, e.g. "pachas" / "ಐವತ್ತು" -> 50.
- gender, ward, department, doctor: must be EXACTLY one of the allowed values
  (translate words like "purush"/"gandasu" -> "Male", "mahila"/"hennu" -> "Female",
  "dil ka doctor" -> "Cardiology", "haddi" / "mooLe" -> "Orthopedics", "bachche" / "makkalu" -> "Pediatrics").
- admission_date: words like "aaj"/"ivattu" = today, "kal"/"ninne" = yesterday.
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
    if isinstance(age, str) and age.strip().isdigit():
        age = int(age)  # "45" -> 45
    return {
        "name": str(found.get("name", "")).strip(),
        "age": age if isinstance(age, int) and constants.MIN_AGE <= age <= constants.MAX_AGE else "",
        "gender": pick(found.get("gender", ""), constants.GENDERS),
        "ward": pick(found.get("ward", ""), constants.WARDS),
        "department": pick(found.get("department", ""), constants.DEPARTMENTS),
        "doctor": pick(found.get("doctor", ""), constants.DOCTORS),
        "admission_date": str(found.get("admission_date", "")),
    }
