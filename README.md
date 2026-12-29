# Autism Care and Development ERP (MERN Stack)

A simple, college-ERP-style web portal for managing the assessment, individualized training, scheduling, attendance, progress monitoring, specialist consultations, and parent collaboration for **autistic adults aged 18 and above**.

This project is inspired by the adult training practices of **Autism Residential Community (ARC), Vellore** (<https://www.autismresidentialcommunity.org/>). It is an **independent ERP application** and does not recreate or represent the official ARC website, diagnostic instruments, or timetable.

---

## Technology Stack

- **Database:** MongoDB (local MongoDB or MongoDB Atlas)
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs, CORS, dotenv
- **Frontend:** React.js (Vite), Axios, React Router DOM, plain CSS

---

## Project Structure

```
erp-portal-autism/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/db.js
│       ├── middleware/        # auth (JWT + RBAC + student access), errorHandler
│       ├── models/            # 16 Mongoose models + Counter
│       ├── routes/            # REST APIs for every module
│       ├── seed/seed.js       # Fictional demo data + initial admin/parent accounts
│       ├── utils/             # auto ID generator, schedule overlap detection
│       └── server.js
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/axios.js
│       ├── components/        # Layout, Modal, ProtectedRoute, StatusBadge
│       ├── context/AuthContext.jsx
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── admin/         # 15 admin pages
│       │   └── parent/        # 10 parent portal pages
│       ├── styles.css
│       └── App.jsx
└── README.md
```

---

## MongoDB Collections

1. `users`
2. `students`
3. `parents`
4. `specialists`
5. `trainers`
6. `assessmentTemplates`
7. `assessments`
8. `trainingCategories`
9. `trainingMethods`
10. `trainingPlans`
11. `schedules`
12. `trainingSessions`
13. `progressReports`
14. `appointments`
15. `homeActivities`
16. `feedback`

---

## Prerequisites

- **Node.js** v18+ (tested with Node v26)
- **npm** v9+
- **MongoDB**: either
  - **MongoDB Atlas** (cloud — free M0 cluster works well), **or**
  - **Local MongoDB Community Server** running on `127.0.0.1:27017`

---

## Installation & Setup

### 1. Configure Backend Environment

```bash
cd backend
cp .env.example .env
npm install
```

Edit `backend/.env`:

```env
PORT=5001
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/autism_erp?retryWrites=true&w=majority
MONGO_DB_NAME=autism_erp
# Or for local MongoDB:
# MONGO_URI=mongodb://127.0.0.1:27017/autism_erp
JWT_SECRET=your_strong_secret_key_here
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

### 2. Seed Initial Data (Admin, Templates, Training Methods & Fictional Demo Records)

```bash
cd backend
npm run seed
```

To reset and re-seed all collections:

```bash
cd backend
node src/seed/seed.js --reset
```

#### Demo Login Accounts

| Role | Email | Password | Access |
|---|---|---|---|
| **Admin** | Set via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars | Full ERP management |
| **Parent** | Created by Admin or self-registered via `/register` | Authorized student view |
| **Doctor / Specialist** | Created by Admin in **Doctors & Specialists** | Assigned student view |

> **Security Note:** Do not commit default passwords or `.env` files to GitHub. All passwords are stored as one-way `bcryptjs` hashes in MongoDB. Change any initial/seed passwords before production use. All demonstration records are fictional.

### 3. Start the Backend Server

```bash
cd backend
npm run dev
# Runs on http://localhost:5001
```

Health check: `GET http://localhost:5001/api/health`

### 4. Configure & Start the Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
# Runs on http://localhost:5173
```

To create a production build:

```bash
cd frontend
npm run build
```

---

## Key Features & Modules

### Roles & Security
- Two login roles only: **Admin** and **Parent** (no separate login pages for doctors or trainers).
- Password hashing with `bcryptjs`, stateless auth with JWT.
- Adult consent verification: parents only see students linked to their profile with `consentRecorded: true`.
- Strict backend authorization prevents parents from modifying official assessments, training plans, training methods, or centre schedules, or accessing another student's records.

### Admin Portal
- **Dashboard:** Live MongoDB counts (total students, parents, specialists, trainers, training methods, pending assessments, today's sessions, open feedback/requests).
- **Student Management:** Auto-generated `STU-XXX` IDs, strictly enforces adult age (18+), full profile view with tabs for assessments, plans, schedules, sessions, progress reports, and appointments.
- **Parent Management:** Auto-generated `PAR-XXX` IDs, adult consent tracking, link to authorized students, create/reset login credentials, activate/deactivate accounts.
- **Specialist Doctors & Trainers:** Full CRUD + activate/deactivate (`DOC-XXX`, `TRN-XXX`), assign multiple specialists/trainers to students.
- **Assessment Templates & Assessments:** All 7 proposed functional categories pre-seeded (Communication Skills, Daily Living Skills, Motor Skills, Social Skills, Functional Academics, Vocational Skills, Sensory Support) with all 7 support options (`Independent`, `Prompting required`, `Partial assistance`, `Full assistance`, `Not assessed`, `Not applicable`, `Declined`). Admin can add/edit categories and questions.
- **Training Methods:** All 6 ARC-Vellore-inspired categories and 28 initial methods pre-seeded. Admin can dynamically add/edit/archive categories and methods with step-by-step task breakdowns.
- **Individualized Training Plans:** Linked to student & assessment, multiple methods, assigned specialist/trainer, objectives, review dates.
- **Individual Training Schedules:** Individual or group sessions, recurring days or single date, automatic **overlap conflict detection** for both student and trainer.
- **Attendance & Session Records:** Daily status (`Present`, `Absent`, `Completed`, `Partially completed`, `Cancelled`, `Declined`) plus **step-by-step support level recording** (e.g., Pottery painting steps).
- **Progress Monitoring:** Real calculations from actual MongoDB assessment and session records (attendance rate, initial vs recent comparison table, category stacked bar chart, saveable progress reports). Does not generate random numbers or claim to measure autism recovery.
- **Specialist Appointments:** Schedule consultations, process parent requests, record observations, recommendations, and follow-up dates.
- **Parent Feedback:** View and reply to parent feedback, home observations, concerns, and questions.

### Parent Portal
- Read-only views of authorized student profile, assigned specialists & trainers, assessments, training plans, daily/weekly schedules, attendance records, and progress reports.
- Interactive actions: request specialist appointments, log assigned home training activities, and submit feedback/observations.

---

## REST API Overview

- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password`
- `GET /api/dashboard/admin`, `GET /api/dashboard/parent`
- `/api/students` (GET, POST, GET/:id, PUT/:id, PATCH/:id/status)
- `/api/parents` (GET, POST, PUT/:id, PATCH/:id/status)
- `/api/specialists` (GET, POST, PUT/:id, PATCH/:id/status)
- `/api/trainers` (GET, POST, PUT/:id, PATCH/:id/status)
- `/api/assessment-templates` (GET, POST, PUT/:id, POST/:id/questions, DELETE/:id/questions/:qId)
- `/api/assessments` (GET, GET/:id, POST, PUT/:id)
- `/api/training-categories` (GET, POST, PUT/:id, PATCH/:id/status)
- `/api/training-methods` (GET, GET/:id, POST, PUT/:id, PATCH/:id/status)
- `/api/training-plans` (GET, GET/:id, POST, PUT/:id)
- `/api/schedules` (GET, POST, PUT/:id, PATCH/:id/cancel)
- `/api/training-sessions` (GET, POST, PUT/:id)
- `/api/progress/student/:studentId` (GET), `/api/progress/reports` (POST)
- `/api/appointments` (GET, POST, PUT/:id)
- `/api/home-activities` (GET, POST, PUT/:id)
- `/api/feedback` (GET, POST, PUT/:id/reply)

---

## Connecting MongoDB Atlas

1. Create a free account at <https://www.mongodb.com/atlas>.
2. Create an M0 (Free) cluster.
3. Under **Database Access**, create a database user with username and password.
4. Under **Network Access**, add your current IP address (or `0.0.0.0/0` for development).
5. Click **Connect → Drivers → Node.js** and copy the connection string.
6. Replace `<password>` with your database user's password and append `/autism_erp` before `?retryWrites=true&w=majority` (the backend also sets `dbName: 'autism_erp'` automatically via Mongoose).
7. Paste into `backend/.env` as `MONGO_URI=...`.
8. Run `npm run seed` inside `backend/`.

---

## Verification Notes

This project intentionally omits non-requested modules such as finance, payroll, inventory, product sales, room allocation, and payment gateways.
