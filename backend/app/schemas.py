"""
schemas.py
----------
Pydantic "schemas" describe what data the API accepts and returns.
They also contain the VALIDATION RULES. If any rule fails, FastAPI
automatically rejects the request with status 422 and our clear
error message (see main.py for how the message is formatted).

Rules (same as the frontend, see frontend/src/validation.js):
- Name: required, letters only (spaces between words allowed)
- Age: required, number between 0 and 120
- Gender, Ward, Department, Doctor: required, must be from the list
- Admission Date: required, cannot be a future date
"""

import re
from datetime import date
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator

from .constants import DEPARTMENTS, DOCTORS, GENDERS, MAX_AGE, MIN_AGE, STATUSES, WARDS

# Letters (A-Z, a-z) and single spaces between words, e.g. "Ravi Kumar"
NAME_PATTERN = re.compile(r"^[A-Za-z]+( [A-Za-z]+)*$")


def check_in_list(value, allowed, field_label):
    """Helper: make sure a dropdown value is one of the allowed options."""
    if value is None or str(value).strip() == "":
        raise ValueError(f"{field_label} is required")
    if value not in allowed:
        raise ValueError(f"{field_label} must be one of: {', '.join(allowed)}")
    return value


class PatientCreate(BaseModel):
    """Data needed to ADD or EDIT a patient."""

    name: str
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str = "Admitted"  # optional, new patients are "Admitted" by default

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()
        if value == "":
            raise ValueError("Name is required")
        if not NAME_PATTERN.match(value):
            raise ValueError("Name must contain letters only")
        return value

    @field_validator("age")
    @classmethod
    def validate_age(cls, value):
        if value < MIN_AGE or value > MAX_AGE:
            raise ValueError(f"Age must be between {MIN_AGE} and {MAX_AGE}")
        return value

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, value):
        return check_in_list(value, GENDERS, "Gender")

    @field_validator("ward")
    @classmethod
    def validate_ward(cls, value):
        return check_in_list(value, WARDS, "Ward")

    @field_validator("department")
    @classmethod
    def validate_department(cls, value):
        return check_in_list(value, DEPARTMENTS, "Department")

    @field_validator("doctor")
    @classmethod
    def validate_doctor(cls, value):
        return check_in_list(value, DOCTORS, "Doctor")

    @field_validator("admission_date")
    @classmethod
    def validate_admission_date(cls, value):
        if value > date.today():
            raise ValueError("Admission date cannot be in the future")
        return value

    @field_validator("status")
    @classmethod
    def validate_status(cls, value):
        return check_in_list(value, STATUSES, "Status")


class Summary(BaseModel):
    """Numbers for the summary cards at the top of the page."""

    total: int
    admitted: int
    discharged: int


class PatientOut(BaseModel):
    """Data the API SENDS BACK (no validation needed, it is already saved)."""

    id: int
    name: str
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str
    discharge_date: Optional[date] = None  # set by the backend, never by the form

    # Lets Pydantic read data straight from a SQLAlchemy model object
    model_config = ConfigDict(from_attributes=True)
