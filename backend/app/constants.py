"""
constants.py
------------
All the fixed dropdown choices live here, in ONE place.

The backend uses these lists to validate data, and the frontend
downloads them from GET /api/options to fill its dropdowns.
So to add a new option (for example a new doctor) you only
change this file - nothing else.
"""

GENDERS = ["Male", "Female", "Other"]

WARDS = ["General Ward", "ICU", "Private Ward", "Semi-Private Ward", "Emergency Ward"]

# Bed availability: how many beds each ward has.
# A new patient cannot be admitted to a ward when all its beds are taken.
# (Only patients with status "Admitted" use a bed.)
# Every ward in WARDS needs a number here. Change the numbers any time.
WARD_BEDS = {
    "General Ward": 20,
    "ICU": 5,
    "Private Ward": 8,
    "Semi-Private Ward": 10,
    "Emergency Ward": 6,
}

DEPARTMENTS = ["Cardiology", "Neurology", "Orthopedics", "Pediatrics", "General Medicine"]

DOCTORS = ["Dr. Anil Kumar", "Dr. Priya Sharma", "Dr. Rahul Mehta", "Dr. Sneha Rao", "Dr. Vikram Singh"]

STATUSES = ["Admitted", "Discharged"]

# Age limits used by the validation rules
MIN_AGE = 0
MAX_AGE = 120

# How many days the "Admissions per day" chart shows
CHART_DAYS = 14

# Sorting choices for the patient list: key -> label shown in the dropdown
SORT_OPTIONS = {
    "newest": "Newest first",
    "name_asc": "Name (A-Z)",
    "name_desc": "Name (Z-A)",
    "date_desc": "Admission date (latest)",
    "date_asc": "Admission date (oldest)",
}
