"""
show_db.py
----------
Prints every row of the "patients" table, so you can SEE how the
data is stored in the database (works for SQLite and PostgreSQL).

Run it from the backend folder:
    python show_db.py
"""

from app.database import DATABASE_URL, Base, SessionLocal, engine
from app.models import Patient

Base.metadata.create_all(bind=engine)  # make sure the table exists
db = SessionLocal()
patients = db.query(Patient).order_by(Patient.id).all()

print(f"Database: {DATABASE_URL.split('@')[-1]}")  # hides the password part
print(f"Table: patients  ({len(patients)} rows)\n")

header = f"{'id':<4}{'name':<14}{'age':<5}{'gender':<8}{'ward':<14}{'department':<18}{'doctor':<18}{'admission_date':<16}{'status':<12}{'discharge_date'}"
print(header)
print("-" * len(header))
for p in patients:
    print(f"{p.id:<4}{p.name:<14}{p.age:<5}{p.gender:<8}{p.ward:<14}{p.department:<18}{p.doctor:<18}{str(p.admission_date):<16}{p.status:<12}{p.discharge_date or '-'}")

db.close()
