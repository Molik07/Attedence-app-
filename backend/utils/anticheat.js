const db = require('../db/init');
const { haversineDistance } = require('./haversine');

/**
 * Check if two students submitted from suspiciously close GPS coordinates
 * at approximately the same time (within 2 minutes).
 * Flag both as suspicious if within 5 meters of each other.
 */
function checkForSuspiciousSubmissions(sessionId, studentId, studentLat, studentLng, markedAt) {
  // Get all other records for this session
  const records = db.prepare(`
    SELECT id, student_id, student_lat, student_lng, marked_at
    FROM attendance_records
    WHERE session_id = ? AND student_id != ? AND student_lat IS NOT NULL
  `).all(sessionId, studentId);

  const suspicious = [];

  for (const record of records) {
    const distance = haversineDistance(
      studentLat, studentLng,
      record.student_lat, record.student_lng
    );

    const timeDiffMs = Math.abs(new Date(markedAt).getTime() - new Date(record.marked_at).getTime());
    const timeDiffMinutes = timeDiffMs / 60000;

    // If within 5 meters and within 2 minutes
    if (distance <= 5 && timeDiffMinutes <= 2) {
      suspicious.push({
        existingRecordId: record.id,
        existingStudentId: record.student_id,
        distance: distance.toFixed(2),
      });

      // Flag the existing record as suspicious
      db.prepare(`
        UPDATE attendance_records 
        SET status = 'suspicious', flag_reason = ?
        WHERE id = ?
      `).run(
        `GPS within ${distance.toFixed(1)}m of student ${studentId} at same time`,
        record.id
      );
    }
  }

  return suspicious;
}

module.exports = { checkForSuspiciousSubmissions };
