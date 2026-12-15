"""
models.py
---------
Describes the "patients" TABLE in the database.
Each class attribute = one column in the table.
"""

from sqlalchemy import Column, Date, Integer, String

from .database import Base


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)  # auto-increment number
    name = Column(String(100), nullable=False, index=True)
    age = Column(Integer, nullable=False)
    gender = Column(String(20), nullable=False)
    ward = Column(String(50), nullable=False)
    department = Column(String(50), nullable=False)
    doctor = Column(String(50), nullable=False)
    admission_date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False, default="Admitted")
    # Filled in automatically when the patient is discharged (empty while admitted)
    discharge_date = Column(Date, nullable=True)
