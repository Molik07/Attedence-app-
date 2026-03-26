# Attendance Tracker

A full-stack attendance tracking web application with an Apple-inspired minimal UI.

## Features

### Professor
- Dashboard showing today's classes from a weekly timetable
- Start attendance with GPS-anchored QR code generation
- Live 15-minute countdown timer on QR display
- Real-time attendance sheet (Present / Late / Absent / Suspicious)
- Export attendance to CSV
- Review and override suspicious flags

### Student
- Today's timetable with attendance status
- QR scanner to mark attendance
- Three-layer verification: QR validity, GPS proximity (100m), time window
- Per-subject attendance statistics
- Device binding for anti-cheat

### Anti-Cheat
- Signed JWT QR tokens with 15-minute expiry
- GPS proximity validation (Haversine formula, 100m radius)
- Duplicate GPS detection (flags students within 5m of each other)
- One device per student account

## Tech Stack

- **Frontend:** React 18, Tailwind CSS, Vite
- **Backend:** Node.js, Express
- **Database:** SQLite (via better-sqlite3)
- **QR:** qrcode (generation), html5-qrcode (scanning)
- **Auth:** JWT (jsonwebtoken), bcrypt

## Getting Started

### 1. Seed the database
```bash
cd backend
npm install
npm run seed
```

### 2. Start the backend
```bash
cd backend
npm start
# Runs on http://localhost:3001
```

### 3. Start the frontend
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Professor | prof.smith@university.edu | password123 |
| Professor | prof.jones@university.edu | password123 |
| Student | alice.johnson@student.edu | password123 |
| Student | bob.williams@student.edu | password123 |

All 10 student accounts use `password123`.

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/login | - | Login |
| GET | /api/auth/me | Yes | Get current user |
| GET | /api/classes/professor/today | Professor | Today's classes |
| GET | /api/classes/student/today | Student | Today's timetable |
| POST | /api/qr/generate | Professor | Generate attendance QR |
| POST | /api/qr/close/:sessionId | Professor | Close session |
| POST | /api/attendance/mark | Student | Mark attendance |
| GET | /api/attendance/session/:id | Professor | Attendance sheet |
| GET | /api/attendance/student/stats | Student | Student stats |
| GET | /api/attendance/export/:id | Professor | Export CSV |
| PATCH | /api/attendance/record/:id | Professor | Update status |
