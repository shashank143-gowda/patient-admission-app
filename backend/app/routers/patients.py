"""
routers/patients.py
-------------------
All the API endpoints (URLs) for patients.

  GET    /api/options                  -> dropdown choices
  GET    /api/patients                 -> list (with search, filters, sorting)
  GET    /api/patients/summary         -> counts for the summary cards
  GET    /api/patients/{id}            -> one patient
  POST   /api/patients                 -> add a patient
  PUT    /api/patients/{id}            -> edit a patient
  PATCH  /api/patients/{id}/discharge  -> mark as Discharged
  DELETE /api/patients/{id}            -> delete a patient
"""

from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import constants
from ..database import get_db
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


@router.get("/patients/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    return find_patient_or_404(db, patient_id)


@router.post("/patients", response_model=PatientOut, status_code=201)
def create_patient(data: PatientCreate, db: Session = Depends(get_db)):
    # "data" is already validated by PatientCreate (see schemas.py)
    patient = Patient(**data.model_dump())
    db.add(patient)
    db.commit()
    db.refresh(patient)  # reload to get the new id
    return patient


@router.put("/patients/{patient_id}", response_model=PatientOut)
def update_patient(patient_id: int, data: PatientCreate, db: Session = Depends(get_db)):
    patient = find_patient_or_404(db, patient_id)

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
