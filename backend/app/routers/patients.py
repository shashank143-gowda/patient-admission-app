"""
routers/patients.py
-------------------
All the API endpoints (URLs) for patients.

  GET    /api/options                  -> dropdown choices
  GET    /api/beds                     -> free / used beds in every ward
  GET    /api/patients                 -> list (with search, filters, sorting)
  GET    /api/patients/summary         -> counts for the summary cards
  GET    /api/patients/stats           -> numbers for the two charts
  GET    /api/patients/{id}            -> one patient
  POST   /api/patients                 -> add a patient
  PUT    /api/patients/{id}            -> edit a patient
  PATCH  /api/patients/{id}/discharge  -> mark as Discharged
  DELETE /api/patients/{id}            -> delete a patient
  POST   /api/patients/{id}/discharge-summary -> AI discharge note (Gemini)
"""

from datetime import date, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import constants
from ..database import get_db
from ..gemini import ask_gemini
from ..models import Patient
from ..schemas import PatientCreate, PatientOut, Summary

# Every route in this file starts with /api
router = APIRouter(prefix="/api", tags=["patients"])


def find_patient_or_404(db: Session, patient_id: int) -> Patient:
    """Helper: get one patient by id, or send a 404 error if not found."""
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise HTTPException(status_code=404, detail=f"Patient with id {patient_id} not found")
    return patient


def count_used_beds(db: Session, ward: str, skip_patient_id: Optional[int] = None) -> int:
    """How many beds are taken in a ward = how many patients there are still "Admitted"."""
    query = db.query(Patient).filter(Patient.ward == ward, Patient.status == "Admitted")
    if skip_patient_id is not None:
        # When editing, don't count the patient we are editing (they already have their bed)
        query = query.filter(Patient.id != skip_patient_id)
    return query.count()


def check_bed_free(db: Session, ward: str, skip_patient_id: Optional[int] = None):
    """Stop the request with a clear error if the ward has no free bed."""
    total_beds = constants.WARD_BEDS.get(ward, 0)
    used = count_used_beds(db, ward, skip_patient_id)
    if used >= total_beds:
        raise HTTPException(
            status_code=400,
            detail=f"{ward} is full ({used} of {total_beds} beds in use). Please choose another ward.",
        )


@router.get("/options")
def get_options():
    """Send the dropdown lists to the frontend (they come from constants.py)."""
    return {
        "genders": constants.GENDERS,
        "wards": constants.WARDS,
        "departments": constants.DEPARTMENTS,
        "doctors": constants.DOCTORS,
        "statuses": constants.STATUSES,
        "sort_options": constants.SORT_OPTIONS,
    }


@router.get("/beds")
def get_beds(db: Session = Depends(get_db)):
    """
    Bed availability for every ward, e.g.
    [{"ward": "ICU", "total": 5, "used": 3, "free": 2}, ...]
    """
    result = []
    for ward in constants.WARDS:
        total = constants.WARD_BEDS.get(ward, 0)
        used = count_used_beds(db, ward)
        result.append({"ward": ward, "total": total, "used": used, "free": max(total - used, 0)})
    return result


# Which database column (and direction) each sort choice uses
SORT_COLUMNS = {
    "newest": Patient.id.desc(),
    "name_asc": Patient.name.asc(),
    "name_desc": Patient.name.desc(),
    "date_desc": Patient.admission_date.desc(),
    "date_asc": Patient.admission_date.asc(),
}


@router.get("/patients", response_model=List[PatientOut])
def list_patients(
    search: Optional[str] = None,  # part of the patient's name
    ward: Optional[str] = None,
    department: Optional[str] = None,
    doctor: Optional[str] = None,
    status: Optional[str] = None,
    sort: str = "newest",  # one of the keys in SORT_COLUMNS
    db: Session = Depends(get_db),
):
    """
    Return all patients. Every query parameter is optional, e.g.
    /api/patients?search=ravi&ward=ICU&sort=name_asc
    """
    if sort not in SORT_COLUMNS:
        raise HTTPException(status_code=400, detail=f"Sort must be one of: {', '.join(SORT_COLUMNS)}")

    query = db.query(Patient)

    if search:
        # ilike = case-insensitive "contains" search
        query = query.filter(Patient.name.ilike(f"%{search.strip()}%"))
    if ward:
        query = query.filter(Patient.ward == ward)
    if department:
        query = query.filter(Patient.department == department)
    if doctor:
        query = query.filter(Patient.doctor == doctor)
    if status:
        query = query.filter(Patient.status == status)

    return query.order_by(SORT_COLUMNS[sort]).all()


# NOTE: this route must come BEFORE /patients/{patient_id},
# otherwise FastAPI would think "summary" is a patient id.
@router.get("/patients/summary", response_model=Summary)
def get_summary(db: Session = Depends(get_db)):
    """Counts for the 3 summary cards (Total / Admitted / Discharged)."""
    total = db.query(Patient).count()
    admitted = db.query(Patient).filter(Patient.status == "Admitted").count()
    return {"total": total, "admitted": admitted, "discharged": total - admitted}


@router.get("/patients/stats")
def get_stats(db: Session = Depends(get_db)):
    """
    Numbers for the two charts:
      - per_day:       admissions on each of the last CHART_DAYS days (0 if none)
      - by_department: how many patients each department has (all patients)
    """
    # 1) Admissions per day. Ask the database to count patients per admission_date.
    first_day = date.today() - timedelta(days=constants.CHART_DAYS - 1)
    rows = (
        db.query(Patient.admission_date, func.count(Patient.id))
        .filter(Patient.admission_date >= first_day)
        .group_by(Patient.admission_date)
        .all()
    )
    counts = {day: count for day, count in rows}  # {date(2026, 12, 10): 3, ...}

    # Make one entry for EVERY day, so days with no admissions show as 0
    per_day = []
    for i in range(constants.CHART_DAYS):
        day = first_day + timedelta(days=i)
        per_day.append({"date": day.isoformat(), "admissions": counts.get(day, 0)})

    # 2) Patients per department
    rows = db.query(Patient.department, func.count(Patient.id)).group_by(Patient.department).all()
    dept_counts = dict(rows)
    by_department = [{"department": d, "patients": dept_counts.get(d, 0)} for d in constants.DEPARTMENTS]

    return {"per_day": per_day, "by_department": by_department}


@router.get("/patients/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    return find_patient_or_404(db, patient_id)


@router.post("/patients", response_model=PatientOut, status_code=201)
def create_patient(data: PatientCreate, db: Session = Depends(get_db)):
    # "data" is already validated by PatientCreate (see schemas.py)
    if data.status == "Admitted":
        check_bed_free(db, data.ward)  # blocks the request if the ward is full

    patient = Patient(**data.model_dump())
    db.add(patient)
    db.commit()
    db.refresh(patient)  # reload to get the new id
    return patient


@router.put("/patients/{patient_id}", response_model=PatientOut)
def update_patient(patient_id: int, data: PatientCreate, db: Session = Depends(get_db)):
    patient = find_patient_or_404(db, patient_id)

    # Bed check: only needed if the patient will be in a bed after this edit
    # AND they are moving ward, or coming back from "Discharged".
    moving_in = data.ward != patient.ward or patient.status != "Admitted"
    if data.status == "Admitted" and moving_in:
        check_bed_free(db, data.ward, skip_patient_id=patient.id)

    # Copy every field from the request onto the saved patient
    for field, value in data.model_dump().items():
        setattr(patient, field, value)

    # Keep the discharge date in sync with the status
    if patient.status == "Admitted":
        patient.discharge_date = None
    elif patient.discharge_date is None:
        patient.discharge_date = date.today()

    db.commit()
    db.refresh(patient)
    return patient


@router.patch("/patients/{patient_id}/discharge", response_model=PatientOut)
def discharge_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = find_patient_or_404(db, patient_id)

    if patient.status == "Discharged":
        raise HTTPException(status_code=400, detail="Patient is already discharged")

    patient.status = "Discharged"
    patient.discharge_date = date.today()  # saved automatically
    db.commit()
    db.refresh(patient)
    return patient


@router.delete("/patients/{patient_id}")
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = find_patient_or_404(db, patient_id)
    db.delete(patient)
    db.commit()
    return {"message": f"Patient {patient.name} deleted"}


class SummaryRequest(BaseModel):
    """Optional extra notes typed by the doctor/nurse (diagnosis, treatment...)."""

    notes: str = ""


@router.post("/patients/{patient_id}/discharge-summary")
def discharge_summary(patient_id: int, payload: SummaryRequest, db: Session = Depends(get_db)):
    """
    Ask Gemini to write a short discharge note from the patient's details.
    The note is NOT saved in the database: staff read it, edit it, then copy or print it.
    """
    p = find_patient_or_404(db, patient_id)
    discharge_day = p.discharge_date or date.today()
    days_stayed = (discharge_day - p.admission_date).days

    prompt = f"""You are helping hospital staff write a short discharge summary.
Write it in simple, professional English, in plain text (no markdown, no ** or #).
Keep it under 180 words. Use these headings on their own lines:
Patient Details, Hospital Stay, Summary, Advice on Discharge, Follow-up.

Only use the facts below. Do NOT invent a diagnosis, test results or medicine names.
If the staff notes are empty, keep the Summary general and say details are to be added by the doctor.

Patient details:
- Name: {p.name}
- Age: {p.age}
- Gender: {p.gender}
- Ward: {p.ward}
- Department: {p.department}
- Doctor: {p.doctor}
- Admission date: {p.admission_date.isoformat()}
- Discharge date: {discharge_day.isoformat()} ({days_stayed} day(s) in hospital)
- Status: {p.status}

Staff notes: "{payload.notes.strip()}"
"""
    text = ask_gemini(prompt)
    # Remove any leftover markdown symbols so it looks clean on screen and on paper
    text = text.replace("**", "").replace("#", "").strip()
    return {"summary": text}
