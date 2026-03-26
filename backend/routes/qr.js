const express = require('express');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/init');
const { authMiddleware, professorOnly, QR_SECRET } = require('../middleware/auth');

const router = express.Router();

// Generate QR code for attendance session
router.post('/generate', authMiddleware, professorOnly, (req, res) => {
  try {
    const { timetableId, lat, lng } = req.body;

    if (!timetableId || lat === undefined || lng === undefined) {
      return res.status(400).json({ error: 'timetableId, lat, and lng are required' });
    }

    // Verify the timetable entry belongs to this professor
    const timetableEntry = db.prepare(`
      SELECT t.*, s.id as subject_id, s.name as subject_name, s.professor_id
      FROM timetable t
      JOIN subjects s ON t.subject_id = s.id
      WHERE t.id = ?
    `).get(timetableId);

    if (!timetableEntry) {
      return res.status(404).json({ error: 'Class not found' });
    }

    if (timetableEntry.professor_id !== req.user.id) {
      return res.status(403).json({ error: 'This class does not belong to you' });
    }

    // Check if there's already an active session for this timetable entry today
    const existingSession = db.prepare(`
      SELECT id FROM attendance_sessions
      WHERE timetable_id = ? AND date(started_at) = date('now') AND is_active = 1
    `).get(timetableId);

    if (existingSession) {
      return res.status(409).json({ error: 'An attendance session is already active for this class', sessionId: existingSession.id });
    }

    // Create attendance session
    const sessionId = uuidv4();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000); // 15 minutes

    db.prepare(`
      INSERT INTO attendance_sessions (id, timetable_id, subject_id, professor_id, professor_lat, professor_lng, started_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sessionId, timetableId, timetableEntry.subject_id, req.user.id, lat, lng, now.toISOString(), expiresAt.toISOString());

    // Create JWT token for QR code
    const qrPayload = {
      sessionId,
      classId: timetableId,
      subjectId: timetableEntry.subject_id,
      professorLat: lat,
      professorLng: lng,
      timestamp: now.toISOString(),
      exp: Math.floor(expiresAt.getTime() / 1000)
    };

    const qrToken = jwt.sign(qrPayload, QR_SECRET);

    // Generate QR code as data URL
    QRCode.toDataURL(qrToken, {
      width: 400,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' }
    }).then(qrDataUrl => {
      res.json({
        sessionId,
        qrToken,
        qrDataUrl,
        expiresAt: expiresAt.toISOString(),
        subjectName: timetableEntry.subject_name
      });
    });
  } catch (err) {
    console.error('QR generation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Close/expire an attendance session
router.post('/close/:sessionId', authMiddleware, professorOnly, (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = db.prepare('SELECT * FROM attendance_sessions WHERE id = ? AND professor_id = ?')
      .get(sessionId, req.user.id);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    db.prepare('UPDATE attendance_sessions SET is_active = 0 WHERE id = ?').run(sessionId);

    // Mark all enrolled students who didn't submit as absent
    const enrolledStudents = db.prepare(`
      SELECT ss.student_id FROM student_subjects ss
      WHERE ss.subject_id = ?
    `).all(session.subject_id);

    const existingRecords = db.prepare(`
      SELECT student_id FROM attendance_records WHERE session_id = ?
    `).all(sessionId);

    const markedStudentIds = new Set(existingRecords.map(r => r.student_id));

    const insertAbsent = db.prepare(`
      INSERT OR IGNORE INTO attendance_records (id, session_id, student_id, subject_id, status, marked_at)
      VALUES (?, ?, ?, ?, 'absent', datetime('now'))
    `);

    for (const student of enrolledStudents) {
      if (!markedStudentIds.has(student.student_id)) {
        insertAbsent.run(uuidv4(), sessionId, student.student_id, session.subject_id);
      }
    }

    res.json({ message: 'Session closed successfully' });
  } catch (err) {
    console.error('Close session error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
