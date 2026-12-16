# CarePoint: Patient Admission Management App

## Live Link

- **Live app:** https://patient-admission-app-6swi.vercel.app/
- **GitHub:** https://github.com/shashank143-gowda/patient-admission-app

## Tech Stack

- **Frontend:** React + Vite, plain CSS, Recharts (charts)
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic
- **Database:** PostgreSQL (Neon) live, SQLite locally
- **AI:** Google Gemini (voice entry, discharge summary)
- **Hosting:** Vercel (frontend), Render (backend)

## Steps to Run

**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # Mac/Linux: cp .env.example .env
uvicorn app.main:app --reload
```
In `backend/.env`, add `GEMINI_API_KEY` (and `DATABASE_URL` for Postgres; leave it empty to use SQLite).

**Frontend** (new terminal)
```bash
cd frontend
npm install
copy .env.example .env         # Mac/Linux: cp .env.example .env
npm run dev
```
Open http://localhost:5173

## Screenshots

![Dashboard](screenshots/dashboard.png)
![Patient list](screenshots/patient-table.png)
![Admission slip](screenshots/admission-slip-print.png)

| AI discharge summary | Printed summary |
|---|---|
| ![AI summary](screenshots/ai-discharge-summary.png) | ![Summary print](screenshots/discharge-summary-print.png) |

| Mobile | Slip as PDF | AI summary on mobile |
|---|---|---|
| <img src="screenshots/mobile-charts-and-cards.jpg" width="230"> | <img src="screenshots/mobile-admission-slip-pdf.jpg" width="230"> | <img src="screenshots/mobile-ai-summary.jpg" width="230"> |
