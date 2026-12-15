"""
main.py
-------
The starting point of the backend.

Run it locally with:
    uvicorn app.main:app --reload
Then open http://localhost:8000/docs to try every endpoint in the browser.
"""

import os

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import Base, engine
from .routers import patients, voice

# Create the database tables if they don't exist yet
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Patient Admission Management API")

# CORS: allow the React frontend (a different address) to call this API.
# ALLOWED_ORIGINS comes from .env, e.g. "https://my-app.vercel.app"
allowed_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Nice labels for the error messages
FIELD_LABELS = {
    "name": "Name",
    "age": "Age",
    "gender": "Gender",
    "ward": "Ward",
    "department": "Department",
    "doctor": "Doctor",
    "admission_date": "Admission date",
    "status": "Status",
}


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    """
    When validation fails, FastAPI's default error is long and technical.
    Here we turn it into a simple, clear response like:
    {
      "detail": "Name must contain letters only",
      "errors": {"name": "Name must contain letters only"}
    }
    """
    errors = {}
    for error in exc.errors():
        field = str(error["loc"][-1])  # e.g. "name"
        label = FIELD_LABELS.get(field, field)

        if error["type"] == "missing":
            message = f"{label} is required"
        elif error["type"] == "value_error":
            # Our own messages from schemas.py start with "Value error, "
            message = error["msg"].replace("Value error, ", "")
        elif field == "age":
            message = "Age must be a whole number"
        elif field == "admission_date":
            message = "Admission date must be a valid date (YYYY-MM-DD)"
        else:
            message = f"{label}: {error['msg']}"

        errors[field] = message

    return JSONResponse(
        status_code=422,
        content={"detail": " | ".join(errors.values()), "errors": errors},
    )


# Add all the /api/... routes from routers/patients.py
app.include_router(patients.router)
app.include_router(voice.router)  # voice entry (Gemini)


@app.get("/")
def home():
    """Simple check that the server is running."""
    return {"message": "Patient Admission API is running. Visit /docs to try it."}
