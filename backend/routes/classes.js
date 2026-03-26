const express = require('express');
const db = require('../db/init');
const { authMiddleware, professorOnly, studentOnly } = require('../middleware/auth');

const router = express.Router();

// Get today's classes for professor
router.get('/professor/today', authMiddleware, professorOnly, (req, res) => {
  try {
    const today = new Date().getDay(); // 0=Sunday, 6=Saturday

    const classes = db.prepare(`
      SELECT t.id as timetable_id, t.day_of_week, t.start_time, t.end_time, t.room,
             s.id as subject_id, s.name as subject_name, s.code as subject_code,
             (SELECT COUNT(*) FROM student_subjects ss WHERE ss.subject_id = s.id) as student_count,
             (SELECT a.id FROM attendance_sessions a 
              WHERE a.timetable_id = t.id 
              AND date(a.started_at) = date('now')
              AND a.is_active = 1) as active_session_id
      FROM timetable t
      JOIN subjects s ON t.subject_id = s.id
      WHERE s.professor_id = ? AND t.day_of_week = ?
      ORDER BY t.start_time ASC
    `).all(req.user.id, today);

    res.json(classes);
  } catch (err) {
    console.error('Error fetching professor classes:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get today's classes for student
router.get('/student/today', authMiddleware, studentOnly, (req, res) => {
  try {
    const today = new Date().getDay();

    // Get student's class group
    const student = db.prepare('SELECT class_group FROM users WHERE id = ?').get(req.user.id);

    const classes = db.prepare(`
      SELECT t.id as timetable_id, t.day_of_week, t.start_time, t.end_time, t.room,
             s.id as subject_id, s.name as subject_name, s.code as subject_code,
             u.name as professor_name,
             (SELECT ar.status FROM attendance_records ar 
              JOIN attendance_sessions asess ON ar.session_id = asess.id
              WHERE ar.student_id = ? AND asess.timetable_id = t.id 
              AND date(ar.marked_at) = date('now')
              LIMIT 1) as attendance_status,
             (SELECT a.id FROM attendance_sessions a 
              WHERE a.timetable_id = t.id 
              AND date(a.started_at) = date('now')
              AND a.is_active = 1) as active_session_id
      FROM timetable t
      JOIN subjects s ON t.subject_id = s.id
      JOIN student_subjects ss ON ss.subject_id = s.id AND ss.student_id = ?
      JOIN users u ON s.professor_id = u.id
      WHERE t.class_group = ? AND t.day_of_week = ?
      ORDER BY t.start_time ASC
    `).all(req.user.id, req.user.id, student.class_group, today);

    res.json(classes);
  } catch (err) {
    console.error('Error fetching student classes:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all subjects for a student (for stats)
router.get('/student/subjects', authMiddleware, studentOnly, (req, res) => {
  try {
    const subjects = db.prepare(`
      SELECT s.id, s.name, s.code, u.name as professor_name
      FROM subjects s
      JOIN student_subjects ss ON ss.subject_id = s.id
      JOIN users u ON s.professor_id = u.id
      WHERE ss.student_id = ?
    `).all(req.user.id);

    res.json(subjects);
  } catch (err) {
    console.error('Error fetching student subjects:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
