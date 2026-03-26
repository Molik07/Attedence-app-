# Attendance App — User Guide

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Professor | prof.smith@university.edu | password123 |
| Student | alice.johnson@student.edu | password123 |

---

## For Professors

### 1. Sign In
Open the app and log in with your professor email and password.

### 2. View Today's Classes
Your dashboard shows all classes scheduled for today — subject name, time, room, and student count.

### 3. Start an Attendance Session
- Tap **Start Attendance** on any class card.
- Allow location access when prompted (your GPS is used to set the classroom zone).
- A **QR code** appears on screen with a **15-minute countdown**.

### 4. Show the QR Code
Display your screen to students. They scan the QR code with their phones to mark attendance.

### 5. End the Session
- The session closes automatically when the timer expires, **or**
- Tap **End Session Early** to close it manually.

### 6. Review Attendance
- Tap **View Attendance Sheet** to see who marked present, late, or absent.
- Students flagged as **Suspicious** (too far from classroom, possible proxy) can be accepted or rejected.
- Tap **Export CSV** to download the attendance data.

---

## For Students

### 1. Sign In
Open the app and log in with your student email and password.

### 2. Check Today's Schedule
The **Today** tab shows your classes for the day and your attendance status for each.

- **"Waiting for professor to start session"** — session hasn't begun yet.
- **"Mark Attendance"** button — session is live, go scan!

### 3. Scan the QR Code
- Tap **Mark Attendance** or go to the **Scan** tab.
- Tap **Start Camera** and point your phone at the professor's QR code.
- Allow **camera** and **location** access when prompted.
- You'll see a success or failure message instantly.

### 4. View Your Stats
The **Stats** tab shows your attendance percentage for each subject with a color-coded breakdown:
- 🟢 **75%+** — Good standing
- 🟡 **50–74%** — Needs improvement
- 🔴 **Below 50%** — At risk

---

## Important Notes

- **GPS required** — Both professors and students need location access enabled. Students must be within ~100 meters of the classroom.
- **One device per student** — Your account is bound to the first device you scan from. You cannot mark attendance from someone else's phone.
- **QR codes expire** — Each code is valid for 15 minutes only. Don't wait too long to scan.
- **No screenshots** — QR codes are cryptographically signed and time-limited, so a screenshot won't work after expiry.
