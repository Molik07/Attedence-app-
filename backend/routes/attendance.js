const express = require('express');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/init');
const { authMiddleware, professorOnly, studentOnly, QR_SECRET } = require('../middleware/auth');
const { haversineDistance } = require('../utils/haversine');
const { checkForSuspiciousSubmissions } = require('../utils/anticheat');

const router = express.Router();

// Student marks attendance by scanning QR
router.post('/mark', authMiddleware, studentOnly, (req, res) => {
  try {
    const { qrToken, studentLat, studentLng } = req.body;

    if (!qrToken || studentLat === undefined || studentLng === undefined) {
      return res.status(400).json({ error: 'QR token and GPS coordinates are required' });
    }

    // 1. Verify and decode the QR token
    let decoded;
    try {
      decoded = jwt.verify(qrToken, QR_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(400).json({
          error: 'This QR code has expired. Please ask your professor to generate a new one.',
          code: 'QR_EXPIRED'
        });
      }
      return res.status(400).json({
        error: 'Invalid QR code. Please scan a valid attendance QR code.',
        code: 'QR_INVALID'
      });
    }

    const { sessionId, professorLat, professorLng, subjectId } = decoded;

    // 2. Verify session exists and is active
    const session = db.prepare('SELECT * FROM attendance_sessions WHERE id = ? AND is_active = 1')
      .get(sessionId);

    if (!session) {
      return res.status(400).json({
        error: 'This attendance session is no longer active.',
        code: 'SESSION_INACTIVE'
      });
    }

    // 3. Check if student already marked attendance for this session
    const existing = db.prepare('SELECT * FROM attendance_records WHERE session_id = ? AND student_id = ?')
      .get(sessionId, req.user.id);

    if (existing) {
      return res.status(409).json({
        error: 'You have already marked attendance for this class.',
        code: 'ALREADY_MARKED',
        status: existing.status
      });
    }

    // 4. Check if student is enrolled in this subject
    const enrolled = db.prepare('SELECT 1 FROM student_subjects WHERE student_id = ? AND subject_id = ?')
      .get(req.user.id, subjectId);

    if (!enrolled) {
      return res.status(403).json({
        error: 'You are not enrolled in this subject.',
        code: 'NOT_ENROLLED'
      });
    }

    // 5. GPS proximity check (100 meters)
    const distance = haversineDistance(professorLat, professorLng, studentLat, studentLng);

    if (distance > 100) {
      return res.status(400).json({
        error: `You are too far from the classroom. You need to be within 100 meters of the class. Current distance: ${Math.round(distance)} meters.`,
        code: 'TOO_FAR',
        distance: Math.round(distance)
      });
    }

    // 6. Time window check
    const now = new Date();
    const sessionStart = new Date(session.started_at);
    const sessionExpiry = new Date(session.expires_at);
    const minutesSinceStart = (now.getTime() - sessionStart.getTime()) / 60000;
    const minutesSinceExpiry = (now.getTime() - sessionExpiry.getTime()) / 60000;

    let status = 'present';

    if (now > sessionExpiry) {
      if (minutesSinceExpiry <= 10) {
        // 5-15 minutes after session started (past the 5-min window but within grace)
        status = 'late';
      } else {
        return res.status(400).json({
          error: 'The attendance window has closed. You can no longer mark attendance for this class.',
          code: 'WINDOW_CLOSED'
        });
      }
    }

    // 7. Anti-cheat: check for suspicious proximity
    const markedAt = now.toISOString();
    const suspicious = checkForSuspiciousSubmissions(sessionId, req.user.id, studentLat, studentLng, markedAt);

    if (suspicious.length > 0) {
      status = 'suspicious';
    }

    // 8. Record attendance
    const recordId = uuidv4();
    const flagReason = suspicious.length > 0
      ? `GPS within 5m of ${suspicious.length} other student(s)`
      : null;

    db.prepare(`
      INSERT INTO attendance_records (id, session_id, student_id, subject_id, status, student_lat, student_lng, marked_at, flag_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(recordId, sessionId, req.user.id, subjectId, status, studentLat, studentLng, markedAt, flagReason);

    res.json({
      message: status === 'present'
        ? 'Attendance marked successfully!'
        : status === 'late'
        ? 'Attendance marked as Late.'
        : 'Attendance recorded but flagged for review.',
      status,
      distance: Math.round(distance)
    });
  } catch (err) {
    console.error('Mark attendance error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Professor gets attendance sheet for a session
router.get('/session/:sessionId', authMiddleware, professorOnly, (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = db.prepare(`
      SELECT a.*, s.name as subject_name, s.code as subject_code
      FROM attendance_sessions a
      JOIN subjects s ON a.subject_id = s.id
      WHERE a.id = ? AND a.professor_id = ?
    `).get(sessionId, req.user.id);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const records = db.prepare(`
      SELECT ar.*, u.name as student_name, u.email as student_email
      FROM attendance_records ar
      JOIN users u ON ar.student_id = u.id
      WHERE ar.session_id = ?
      ORDER BY 
        CASE ar.status 
          WHEN 'suspicious' THEN 0 
          WHEN 'present' THEN 1 
          WHEN 'late' THEN 2 
          WHEN 'absent' THEN 3 
        END,
        u.name ASC
    `).all(sessionId);

    // Get total enrolled students
    const totalEnrolled = db.prepare(`
      SELECT COUNT(*) as count FROM student_subjects WHERE subject_id = ?
    `).get(session.subject_id);

    res.json({
      session: {
        id: session.id,
        subjectName: session.subject_name,
        subjectCode: session.subject_code,
        startedAt: session.started_at,
        expiresAt: session.expires_at,
        isActive: session.is_active === 1
      },
      records: records.map(r => ({
        id: r.id,
        studentId: r.student_id,
        studentName: r.student_name,
        studentEmail: r.student_email,
        status: r.status,
        markedAt: r.marked_at,
        flagReason: r.flag_reason
      })),
      summary: {
        total: totalEnrolled.count,
        present: records.filter(r => r.status === 'present').length,
        late: records.filter(r => r.status === 'late').length,
        absent: records.filter(r => r.status === 'absent').length,
        suspicious: records.filter(r => r.status === 'suspicious').length
      }
    });
  } catch (err) {
    console.error('Get session error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all sessions for a subject (professor)
router.get('/subject/:subjectId/sessions', authMiddleware, professorOnly, (req, res) => {
  try {
    const sessions = db.prepare(`
      SELECT a.id, a.started_at, a.expires_at, a.is_active,
        (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = a.id AND ar.status = 'present') as present_count,
        (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = a.id AND ar.status = 'late') as late_count,
        (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = a.id AND ar.status = 'absent') as absent_count,
        (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = a.id AND ar.status = 'suspicious') as suspicious_count
      FROM attendance_sessions a
      WHERE a.subject_id = ? AND a.professor_id = ?
      ORDER BY a.started_at DESC
    `).all(req.params.subjectId, req.user.id);

    res.json(sessions);
  } catch (err) {
    console.error('Get sessions error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Student gets their attendance stats per subject
router.get('/student/stats', authMiddleware, studentOnly, (req, res) => {
  try {
    const subjects = db.prepare(`
      SELECT s.id, s.name, s.code
      FROM subjects s
      JOIN student_subjects ss ON ss.subject_id = s.id
      WHERE ss.student_id = ?
    `).all(req.user.id);

    const stats = subjects.map(subject => {
      const totalSessions = db.prepare(`
        SELECT COUNT(*) as count FROM attendance_sessions WHERE subject_id = ?
      `).get(subject.id).count;

      const records = db.prepare(`
        SELECT status, COUNT(*) as count 
        FROM attendance_records 
        WHERE student_id = ? AND subject_id = ?
        GROUP BY status
      `).all(req.user.id, subject.id);

      const statusMap = {};
      records.forEach(r => { statusMap[r.status] = r.count; });

      return {
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        totalSessions,
        present: statusMap['present'] || 0,
        late: statusMap['late'] || 0,
        absent: statusMap['absent'] || 0,
        suspicious: statusMap['suspicious'] || 0,
        percentage: totalSessions > 0
          ? Math.round(((statusMap['present'] || 0) + (statusMap['late'] || 0)) / totalSessions * 100)
          : 100
      };
    });

    res.json(stats);
  } catch (err) {
    console.error('Get student stats error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Export attendance as CSV
router.get('/export/:sessionId', authMiddleware, professorOnly, (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = db.prepare(`
      SELECT a.*, s.name as subject_name, s.code as subject_code
      FROM attendance_sessions a
      JOIN subjects s ON a.subject_id = s.id
      WHERE a.id = ? AND a.professor_id = ?
    `).get(sessionId, req.user.id);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const records = db.prepare(`
      SELECT ar.status, ar.marked_at, ar.flag_reason,
             u.name as student_name, u.email as student_email
      FROM attendance_records ar
      JOIN users u ON ar.student_id = u.id
      WHERE ar.session_id = ?
      ORDER BY u.name ASC
    `).all(sessionId);

    // Build CSV
    const csvRows = [
      ['Student Name', 'Email', 'Status', 'Time Marked', 'Flag'].join(',')
    ];

    for (const record of records) {
      csvRows.push([
        `"${record.student_name}"`,
        record.student_email,
        record.status,
        record.marked_at || '',
        record.flag_reason || ''
      ].join(','));
    }

    const csv = csvRows.join('\n');
    const filename = `attendance_${session.subject_code}_${session.started_at.split('T')[0]}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update attendance status (for professor to review suspicious)
router.patch('/record/:recordId', authMiddleware, professorOnly, (req, res) => {
  try {
    const { status } = req.body;
    if (!['present', 'late', 'absent', 'suspicious'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const record = db.prepare(`
      SELECT ar.*, a.professor_id
      FROM attendance_records ar
      JOIN attendance_sessions a ON ar.session_id = a.id
      WHERE ar.id = ?
    `).get(req.params.recordId);

    if (!record || record.professor_id !== req.user.id) {
      return res.status(404).json({ error: 'Record not found' });
    }

    db.prepare('UPDATE attendance_records SET status = ? WHERE id = ?')
      .run(status, req.params.recordId);

    res.json({ message: 'Status updated' });
  } catch (err) {
    console.error('Update record error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
