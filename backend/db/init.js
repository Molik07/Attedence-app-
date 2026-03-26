const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'attendance.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('professor', 'student')),
    device_id TEXT,
    class_group TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    professor_id TEXT NOT NULL,
    room TEXT,
    FOREIGN KEY (professor_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS timetable (
    id TEXT PRIMARY KEY,
    subject_id TEXT NOT NULL,
    class_group TEXT NOT NULL,
    day_of_week INTEGER NOT NULL CHECK(day_of_week BETWEEN 0 AND 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    room TEXT,
    FOREIGN KEY (subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS attendance_sessions (
    id TEXT PRIMARY KEY,
    timetable_id TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    professor_id TEXT NOT NULL,
    professor_lat REAL NOT NULL,
    professor_lng REAL NOT NULL,
    started_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    FOREIGN KEY (timetable_id) REFERENCES timetable(id),
    FOREIGN KEY (subject_id) REFERENCES subjects(id),
    FOREIGN KEY (professor_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS attendance_records (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('present', 'late', 'absent', 'suspicious')),
    student_lat REAL,
    student_lng REAL,
    marked_at TEXT DEFAULT (datetime('now')),
    flag_reason TEXT,
    FOREIGN KEY (session_id) REFERENCES attendance_sessions(id),
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (subject_id) REFERENCES subjects(id),
    UNIQUE(session_id, student_id)
  );

  CREATE TABLE IF NOT EXISTS student_subjects (
    student_id TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    PRIMARY KEY (student_id, subject_id),
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (subject_id) REFERENCES subjects(id)
  );
`);

module.exports = db;
