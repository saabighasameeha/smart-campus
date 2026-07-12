# AI Smart Campus Management System (with Student Digital Twin)

A full-stack MERN application (MongoDB, Express, React, Node.js) for college campus management, with rule-based "AI" logic for attendance prediction, risk scoring, assignment completion prediction, fine/leave intelligence, and a composite **Student Digital Twin** profile.

> **Scope note:** This is a working, runnable foundation covering the core flow end-to-end — auth, role-based dashboards, attendance, assignments, fines, leaves, and the Digital Twin/AI risk engine. It is *not* a finished production system with every module in the original spec (e.g. full audit-log UI, PDF/Excel export, push notifications) — those are stubbed or noted as TODOs so you can extend them module-by-module in VS Code.

---

## 📁 Project Structure

```
smart-campus/
├── backend/          Node.js + Express + MongoDB REST API
└── frontend/          React (Vite) + Tailwind CSS + Recharts
```

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 18+ installed
- MongoDB running locally (or a MongoDB Atlas connection string)
- VS Code (or any editor)

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI, JWT_SECRET, SMTP_* (SMTP is optional)
npm run seed      # populates sample data + demo accounts
npm run dev       # starts server on http://localhost:5000
```

### 3. Frontend Setup

Open a **second terminal**:

```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL should point to your backend, e.g. http://localhost:5000/api
npm run dev       # starts app on http://localhost:3000
```

### 4. Login

After `npm run seed`, use these demo accounts (password for all: `password123`):

| Role | Email |
|---|---|
| Principal | principal@college.edu |
| HOD (CSE) | hod.cse@college.edu |
| Faculty | faculty1@college.edu |
| Office/Admin | admin@college.edu |
| Class Representative | student1@college.edu |
| Student | student2@college.edu ... student6@college.edu |

---

## 🧠 What's implemented

- **Auth & RBAC** — JWT login, role-based route protection (student, cr, faculty, hod, principal, admin). Only admin/HOD can create new user accounts.
- **Live Attendance Sessions** — faculty clicks "Start Attendance", students are auto-classified **Present / Late / Absent** based on check-in time vs class start (e.g. 9:00–9:10 present, 9:10–9:20 late, after = absent, unmarked-at-close = absent). AI shortage prediction at an 80% threshold.
- **Smart Classroom Assignment Collection** — faculty opens a timed collection window (e.g. 10 min); students can only submit while the window is open; CR sees a live submitted/pending list and can confirm collection to faculty.
- **Fines** — faculty issues fines (Uniform, Haircut, ID Card, Late Entry, Library, Lab Damage, Other) by roll-number lookup, with duplicate/repeat-offender detection. Office staff search by roll number, verify, and mark paid with a **receipt number** ("Pay at Office" only — no online payment).
- **Leave** — student applies with proof upload; AI recommendation (Approve / Review / High Risk); short leaves go to faculty, long leaves (>3 days) auto-route to HOD; frequent-leave pattern flag; parent email on decision.
- **Student Digital Twin** — aggregates attendance, assignments, marks, fines, leaves into Performance / Discipline / Risk / Placement-Readiness scores, shown on a radar chart.
- **At-risk detection** — HOD dashboard lists students flagged by the risk engine
- **Dashboards** — Student, CR, Faculty, HOD, Principal, Admin — each with real API-backed data, including an in-app "Add Student / Faculty" form for admins
- **Dark/Light mode**, responsive layout, Tailwind styling

## 🛠️ What's stubbed / left for you to extend

- Internal marks entry UI (API exists: `/api/internal-marks`, just needs a form)
- PDF/Excel report export (`pdf`/`xlsx` generation libraries need to be added)
- SMS notifications (email via Nodemailer is implemented; SMS needs a provider like Twilio/MSG91)
- Skill score / placement module (currently a fixed placeholder value in the Digital Twin)
- Audit logs collection + viewer
- Subject "class start time" is set per-session when faculty clicks Start (not a fixed timetable) — add a Timetable model if you want fixed daily schedules

## 🔌 API Overview (backend/routes)

- `/api/auth` — register (admin/HOD only), login, me
- `/api/users` — CRUD + role dashboards
- `/api/subjects` — subject/faculty mapping
- `/api/attendance` — manual mark, student/subject views, analytics
- `/api/attendance-sessions` — start/close a live check-in window, mark arrival, get active roster
- `/api/assignments` — create, class/student/faculty views, submission marking, analytics, AI completion score
- `/api/assignment-collection` — start/close a timed submission window, student self-submit, CR confirm
- `/api/fines` — issue, approve, pay (with receipt number), roll-number search, department analytics
- `/api/leaves` — apply, review, pending queue (faculty + HOD), department report
- `/api/internal-marks` — add/update/view
- `/api/digital-twin/:studentId` — full AI profile
- `/api/digital-twin/at-risk/:department` — at-risk student list

## 🌐 Deployment

- **Frontend** → Vercel (`vite build`, output `dist/`)
- **Backend** → Render / Railway (Node service, set env vars from `.env.example`)
- **Database** → MongoDB Atlas (update `MONGO_URI` accordingly)

Remember to update `CLIENT_URL` (backend) and `VITE_API_URL` (frontend) to your deployed URLs.
