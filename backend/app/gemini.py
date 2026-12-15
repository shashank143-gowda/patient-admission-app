"""
gemini.py
---------
One small helper that talks to Google Gemini.
Both features that use AI call it:
  - routers/voice.py    -> voice entry (fills the form)
  - routers/patients.py -> AI discharge summary

It only needs GEMINI_API_KEY in the backend .env file.
GEMINI_MODEL is optional (change the model without touching code).
We use Python's built-in urllib, so no extra package is needed.
"""

import json
import os
import urllib.error
import urllib.request

from fastapi import HTTPException

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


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
