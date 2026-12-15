# Patient Admission Management App

A web app where hospital staff can add, view, search, filter, edit, discharge and delete admitted patients.

**Live app:** `<ADD YOUR VERCEL LINK HERE>`
**Live API (docs):** `<ADD YOUR RENDER LINK HERE>/docs`

---

## Tech Stack

| Part | Technology | Why |
|------|------------|-----|
| Frontend | React 19 + Vite, plain CSS | Fast, simple, no extra UI library to explain |
| Backend | Python + FastAPI | Automatic validation and free API docs at `/docs` |
| ORM | SQLAlchemy | Talk to the database with Python classes instead of raw SQL |
| Validation | Pydantic (backend) + `validation.js` (frontend) | Same rules on both sides |
| Database | PostgreSQL in production, SQLite locally | Data stays saved after a server restart |
| Hosting | Render (backend), Neon or Render Postgres (database), Vercel (frontend) | All have free plans |

## Features

1. Add a patient
2. View all patients (table on desktop, cards on mobile)
3. Filter by Ward, Department, Doctor (and Status)
4. Search by name
5. Edit a patient
6. Delete a patient (with a confirmation pop-up)
7. Mark a patient as Discharged
8. Responsive design for mobile, tablet and desktop

### Extra features (beyond the task)

- **Summary cards**: Total, Admitted and Discharged counts at the top (`GET /api/patients/summary`)
- **Sorting**: newest first, name A-Z / Z-A, admission date latest / oldest
- **Status filter** (Admitted / Discharged) and a **Clear filters** button
- **Automatic discharge date**: saved when a patient is discharged, cleared if they are set back to Admitted
- **Toast messages** ("Patient added") and **loading spinners**
- **Friendly empty state**: different messages for "no patients yet" and "no match"
- **Polished header and theme**: logo, app name (CarePoint) and one colour theme set in `index.css`

### New features

| Feature | How it works | Main files |
|---------|--------------|------------|
| **Search + Ward / Department filters** | Search box and dropdowns send query params to `GET /api/patients` | `FilterBar.jsx`, `routers/patients.py` |
| **Export to CSV (Excel)** | One button downloads the patients on screen (filters applied) as a `.csv` that opens in Excel. Done in the browser. | `exportCsv.js` |
| **Print admission slip** | "🖨️ Slip" opens a printable page for that patient (can also "Save as PDF") | `print.js` |
| **Charts** | Admissions per day (last 14 days) and patients by department, made with **Recharts**. Data from `GET /api/patients/stats` | `Charts.jsx` |
| **Voice in Hindi / Kannada / mixed** | Pick the language, speak; the browser turns speech into text and **Gemini** fills the form in English (names written in English letters) | `PatientForm.jsx`, `routers/voice.py` |
| **AI discharge summary** | "✨ Summary" lets staff add optional notes, then **Gemini** writes a short discharge note. Edit, copy or print it. Not saved in the DB. | `DischargeSummaryModal.jsx`, `routers/patients.py` |
| **Bed availability** | Each ward has a fixed number of beds (`WARD_BEDS` in `constants.py`). Only "Admitted" patients use a bed. Admitting to a full ward is blocked by the form AND the backend (`400` error). | `BedAvailability.jsx`, `routers/patients.py` |

No new database columns were added, so these features work on an existing Neon / Render table without any migration.

**Validation (frontend AND backend):** Name required, letters only. Age required, 0 to 120. Gender, Ward, Department, Doctor required and must be from the list. Admission date required and not in the future. The backend replies with status `422` and a clear message, for example `{"detail": "Name must contain letters only", "errors": {"name": "Name must contain letters only"}}`.

---

## Project Structure

```
patient-admission-app/
├── backend/
│   ├── app/
│   │   ├── main.py            # starts FastAPI, CORS, friendly error messages
│   │   ├── database.py        # DB connection (DATABASE_URL or SQLite)
│   │   ├── models.py          # the "patients" table
│   │   ├── schemas.py         # Pydantic validation rules
│   │   ├── constants.py       # dropdown lists, beds per ward
│   │   ├── gemini.py          # one helper that calls Google Gemini
│   │   └── routers/
│   │       ├── patients.py    # patients, beds, stats, AI discharge summary
│   │       └── voice.py       # voice entry (Gemini)
│   ├── show_db.py             # prints the patients table
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # main screen, holds the state
│   │   ├── api.js             # all calls to the backend
│   │   ├── validation.js      # frontend validation rules
│   │   ├── utils.js           # date formatting
│   │   ├── exportCsv.js       # Export CSV button
│   │   ├── print.js           # admission slip + discharge summary printouts
│   │   ├── index.css          # all styles + mobile rules
│   │   └── components/
│   │       ├── FilterBar.jsx
│   │       ├── PatientList.jsx    # table + cards
│   │       ├── PatientForm.jsx    # add / edit pop-up
│   │       ├── ConfirmDialog.jsx  # delete confirmation
│   │       ├── SummaryCards.jsx   # Total / Admitted / Discharged boxes
│   │       ├── BedAvailability.jsx # free beds per ward
│   │       ├── Charts.jsx         # Recharts charts
│   │       ├── DischargeSummaryModal.jsx # AI discharge summary pop-up
│   │       └── Toast.jsx          # pop-up success / error message
│   ├── package.json
│   └── .env.example
└── README.md
```

## API Endpoints

| Method | URL | What it does |
|--------|-----|--------------|
| GET | `/api/options` | Dropdown lists |
| GET | `/api/patients?search=&ward=&department=&doctor=&status=&sort=` | List patients (all params optional; `sort` = `newest`, `name_asc`, `name_desc`, `date_desc`, `date_asc`) |
| GET | `/api/patients/summary` | Counts for the summary cards |
| GET | `/api/patients/{id}` | One patient |
| POST | `/api/patients` | Add a patient |
| PUT | `/api/patients/{id}` | Edit a patient |
| PATCH | `/api/patients/{id}/discharge` | Mark as Discharged (also saves today as `discharge_date`) |
| DELETE | `/api/patients/{id}` | Delete a patient |
| GET | `/api/beds` | Free / used beds for every ward |
| GET | `/api/patients/stats` | Data for the two charts |
| POST | `/api/patients/{id}/discharge-summary` | AI discharge note (body: `{"notes": "..."}`, optional) |
| POST | `/api/voice/parse` | Speech text to form fields (body: `{"text": "...", "language": "hi-IN"}`) |

---

## Run It Locally

You need **Python 3.10+** and **Node.js 20.19+ (or 22+)**.

### 1. Backend

```bash
cd backend
python -m venv venv
# Windows:      venv\Scripts\activate
# Mac / Linux:  source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # Windows: copy .env.example .env
uvicorn app.main:app --reload
```

The API runs at http://localhost:8000. Open http://localhost:8000/docs to test every endpoint.
With `DATABASE_URL` empty it uses a local file `patients.db` (SQLite), created automatically.
If you ran an older version of this project before, delete `backend/patients.db` once so the new `discharge_date` column is created.

To see the rows saved in the database at any time (in a new terminal, inside `backend` with the venv active):

```bash
python show_db.py
```

### 2. Frontend (in a second terminal)

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173.

---

## Deployment

### Step 1: Database (pick one)

- **Neon:** sign up at https://neon.tech, create a project, and copy the connection string (`postgresql://...?sslmode=require`).
- **Render Postgres:** on https://render.com click **New > PostgreSQL**, create it (free plan) and copy the **Internal Database URL**.

### Step 2: Backend on Render

1. Push this project to a **public GitHub repo** (the `.gitignore` keeps `.env` out).
2. On Render click **New > Web Service** and pick your repo.
3. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** Python
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Under **Environment** add:
   - `DATABASE_URL` = your database URL from Step 1
   - `ALLOWED_ORIGINS` = `*` for now (change to your Vercel URL after Step 3)
   - `GEMINI_API_KEY` = your key from https://aistudio.google.com/apikey (voice entry + AI summary)
   - `GEMINI_MODEL` = optional, only if you want a different Gemini model
5. Deploy, then open `https://<your-service>.onrender.com/docs` to check it works.

> The free Render plan sleeps after 15 minutes of no traffic, so the first request can take about a minute.

### Step 3: Frontend on Vercel

1. On https://vercel.com click **Add New > Project** and import the same repo.
2. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (detected automatically)
3. Under **Environment Variables** add `VITE_API_URL` = `https://<your-service>.onrender.com` (no slash at the end).
4. Deploy. Then go back to Render and set `ALLOWED_ORIGINS` to your Vercel URL, e.g. `https://my-app.vercel.app`.

> If you change `VITE_API_URL` later, redeploy on Vercel, because Vite puts the value in at build time.

---

## Screenshots

Replace these with screenshots of your live app.

| Desktop | Mobile |
|---------|--------|
| ![Desktop](screenshots/desktop.png) | ![Mobile](screenshots/mobile.png) |

![Add form on mobile](screenshots/add-form-mobile.png)

---

## How to Make Common Changes

### Add a dropdown option (e.g. a new doctor)
Edit `backend/app/constants.py` and add the name to the list:
```python
DOCTORS = ["Dr. Anil Kumar", ..., "Dr. New Doctor"]
```
That's all. The frontend loads the lists from `GET /api/options`, and validation uses the same list.

### Add a new field (e.g. `phone`)
1. **`backend/app/models.py`**: add a column: `phone = Column(String(15), nullable=True)`
2. **`backend/app/schemas.py`**: add `phone: str = ""` to `PatientCreate` and `phone: str | None = None` to `PatientOut`. Add a `@field_validator("phone")` if it needs rules.
3. **`frontend/src/components/PatientForm.jsx`**: add `phone: ""` to `EMPTY_FORM` and copy one of the `<div className="field">` blocks for the input.
4. **`frontend/src/components/PatientList.jsx`**: add a `<th>` and `<td>` in the table, and a `<p>` in the card.
5. **`frontend/src/validation.js`**: add the same rule as the backend.
6. **Database:** `create_all` does not add columns to an existing table. Locally, delete `backend/patients.db` and restart. On Postgres run `ALTER TABLE patients ADD COLUMN phone VARCHAR(15);` in the Neon/Render SQL console.

### Add a new filter (e.g. Gender)
1. **`backend/app/routers/patients.py`**: add `gender: Optional[str] = None` to `list_patients` and
   ```python
   if gender:
       query = query.filter(Patient.gender == gender)
   ```
2. **`frontend/src/App.jsx`**: add `gender: ""` to `EMPTY_FILTERS`.
3. **`frontend/src/components/FilterBar.jsx`**: copy one `<select>` block and use `name="gender"` and `options.genders`.
   `api.js` already sends every filter, so nothing to change there.

### Add a sort option (e.g. by age)
1. **`backend/app/constants.py`**: add `"age_asc": "Age (youngest)"` to `SORT_OPTIONS`.
2. **`backend/app/routers/patients.py`**: add `"age_asc": Patient.age.asc(),` to `SORT_COLUMNS`.
   The frontend dropdown fills itself from `/api/options`, so nothing to change there.

### Change the app name or colours
- Name and logo: the `<header>` in `frontend/src/App.jsx`.
- Colours: the `:root` variables at the top of `frontend/src/index.css` (e.g. `--primary`).

### Change the number of beds in a ward
Edit `WARD_BEDS` in `backend/app/constants.py`, e.g. `"ICU": 8`. The bed boxes and the "full" check update automatically.

### Change a validation rule (e.g. max age 110)
Change `MAX_AGE` in `backend/app/constants.py`, and the `120` in `frontend/src/validation.js`.
