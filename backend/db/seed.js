const db = require('./init');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Clear existing data
db.exec(`
  DELETE FROM attendance_records;
  DELETE FROM attendance_sessions;
  DELETE FROM student_subjects;
  DELETE FROM timetable;
  DELETE FROM subjects;
  DELETE FROM users;
`);

// Create professors
const prof1Id = uuidv4();
const prof2Id = uuidv4();
const profPassword = bcrypt.hashSync('password123', 10);

db.prepare(`INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, 'professor')`)
  .run(prof1Id, 'prof.smith@university.edu', profPassword, 'Dr. Sarah Smith');
db.prepare(`INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, 'professor')`)
  .run(prof2Id, 'prof.jones@university.edu', profPassword, 'Dr. Michael Jones');

// Create students
const studentIds = [];
const studentPassword = bcrypt.hashSync('password123', 10);
const studentNames = [
  'Alice Johnson', 'Bob Williams', 'Charlie Brown', 'Diana Garcia',
  'Ethan Martinez', 'Fiona Davis', 'George Wilson', 'Hannah Moore',
  'Ivan Taylor', 'Julia Anderson'
];

for (let i = 0; i < studentNames.length; i++) {
  const id = uuidv4();
  studentIds.push(id);
  const email = studentNames[i].toLowerCase().replace(' ', '.') + '@student.edu';
  db.prepare(`INSERT INTO users (id, email, password, name, role, class_group) VALUES (?, ?, ?, ?, 'student', 'CS-A')`)
    .run(id, email, studentPassword, studentNames[i]);
}

// Create subjects
const sub1Id = uuidv4();
const sub2Id = uuidv4();
const sub3Id = uuidv4();
const sub4Id = uuidv4();
const sub5Id = uuidv4();
const sub6Id = uuidv4();
const sub7Id = uuidv4();
const sub8Id = uuidv4();
const sub9Id = uuidv4();
const sub10Id = uuidv4();
const sub11Id = uuidv4();

db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub1Id, 'Data Structures & Algorithms', 'CS201', prof1Id, 'Room 301');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub2Id, 'Operating Systems', 'CS301', prof1Id, 'Room 405');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub3Id, 'Database Systems', 'CS302', prof2Id, 'Room 202');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub4Id, 'Computer Networks', 'CS303', prof2Id, 'Room 108');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub5Id, 'Artificial Intelligence', 'CS401', prof1Id, 'Room 310');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub6Id, 'Machine Learning', 'CS402', prof1Id, 'Room 312');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub7Id, 'Software Engineering', 'CS304', prof2Id, 'Room 215');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub8Id, 'Cyber Security', 'CS405', prof2Id, 'Room 110');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub9Id, 'Web Development', 'CS305', prof1Id, 'Room 320');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub10Id, 'Cloud Computing', 'CS406', prof2Id, 'Room 118');
db.prepare(`INSERT INTO subjects (id, name, code, professor_id, room) VALUES (?, ?, ?, ?, ?)`)
  .run(sub11Id, 'Mobile App Development', 'CS306', prof1Id, 'Room 325');

// Create timetable (Monday=1 to Friday=5)
// We'll set entries for every weekday so the app always shows classes
const timetableEntries = [
  // Monday
  { subjectId: sub1Id, day: 1, start: '09:00', end: '10:30', room: 'Room 301' },
  { subjectId: sub3Id, day: 1, start: '11:00', end: '12:30', room: 'Room 202' },
  { subjectId: sub2Id, day: 1, start: '14:00', end: '15:30', room: 'Room 405' },
  { subjectId: sub5Id, day: 1, start: '16:00', end: '17:30', room: 'Room 310' },
  // Tuesday
  { subjectId: sub4Id, day: 2, start: '09:00', end: '10:30', room: 'Room 108' },
  { subjectId: sub1Id, day: 2, start: '11:00', end: '12:30', room: 'Room 301' },
  { subjectId: sub6Id, day: 2, start: '14:00', end: '15:30', room: 'Room 312' },
  { subjectId: sub7Id, day: 2, start: '16:00', end: '17:30', room: 'Room 215' },
  // Wednesday
  { subjectId: sub2Id, day: 3, start: '09:00', end: '10:30', room: 'Room 405' },
  { subjectId: sub3Id, day: 3, start: '14:00', end: '15:30', room: 'Room 202' },
  { subjectId: sub8Id, day: 3, start: '11:00', end: '12:30', room: 'Room 110' },
  { subjectId: sub9Id, day: 3, start: '16:00', end: '17:30', room: 'Room 320' },
  // Thursday
  { subjectId: sub1Id, day: 4, start: '09:00', end: '10:30', room: 'Room 301' },
  { subjectId: sub4Id, day: 4, start: '11:00', end: '12:30', room: 'Room 108' },
  { subjectId: sub10Id, day: 4, start: '14:00', end: '15:30', room: 'Room 118' },
  { subjectId: sub11Id, day: 4, start: '16:00', end: '17:30', room: 'Room 325' },
  // Friday
  { subjectId: sub2Id, day: 5, start: '09:00', end: '10:30', room: 'Room 405' },
  { subjectId: sub3Id, day: 5, start: '11:00', end: '12:30', room: 'Room 202' },
  { subjectId: sub4Id, day: 5, start: '14:00', end: '15:30', room: 'Room 108' },
  { subjectId: sub5Id, day: 5, start: '16:00', end: '17:30', room: 'Room 310' },
  // Saturday
  { subjectId: sub1Id, day: 6, start: '10:00', end: '11:30', room: 'Room 301' },
  { subjectId: sub3Id, day: 6, start: '12:00', end: '13:30', room: 'Room 202' },
  { subjectId: sub6Id, day: 6, start: '14:00', end: '15:30', room: 'Room 312' },
  { subjectId: sub9Id, day: 6, start: '16:00', end: '17:30', room: 'Room 320' },
  // Sunday
  { subjectId: sub1Id, day: 0, start: '09:00', end: '10:30', room: 'Room 301' },
  { subjectId: sub2Id, day: 0, start: '11:00', end: '12:30', room: 'Room 405' },
  { subjectId: sub3Id, day: 0, start: '10:00', end: '11:30', room: 'Room 202' },
  { subjectId: sub4Id, day: 0, start: '13:00', end: '14:30', room: 'Room 108' },
  { subjectId: sub5Id, day: 0, start: '15:00', end: '16:30', room: 'Room 310' },
  { subjectId: sub7Id, day: 0, start: '09:30', end: '11:00', room: 'Room 215' },
  { subjectId: sub8Id, day: 0, start: '11:30', end: '13:00', room: 'Room 110' },
  { subjectId: sub9Id, day: 0, start: '14:00', end: '15:30', room: 'Room 320' },
  { subjectId: sub10Id, day: 0, start: '16:00', end: '17:30', room: 'Room 118' },
  { subjectId: sub11Id, day: 0, start: '17:30', end: '19:00', room: 'Room 325' },
  { subjectId: sub6Id, day: 0, start: '08:00', end: '09:30', room: 'Room 312' },
];

const insertTimetable = db.prepare(
  `INSERT INTO timetable (id, subject_id, class_group, day_of_week, start_time, end_time, room) VALUES (?, ?, ?, ?, ?, ?, ?)`
);

for (const entry of timetableEntries) {
  insertTimetable.run(uuidv4(), entry.subjectId, 'CS-A', entry.day, entry.start, entry.end, entry.room);
}

// Enroll all students in all subjects
const insertEnrollment = db.prepare(
  `INSERT INTO student_subjects (student_id, subject_id) VALUES (?, ?)`
);

for (const studentId of studentIds) {
  insertEnrollment.run(studentId, sub1Id);
  insertEnrollment.run(studentId, sub2Id);
  insertEnrollment.run(studentId, sub3Id);
  insertEnrollment.run(studentId, sub4Id);
  insertEnrollment.run(studentId, sub5Id);
  insertEnrollment.run(studentId, sub6Id);
  insertEnrollment.run(studentId, sub7Id);
  insertEnrollment.run(studentId, sub8Id);
  insertEnrollment.run(studentId, sub9Id);
  insertEnrollment.run(studentId, sub10Id);
  insertEnrollment.run(studentId, sub11Id);
}

console.log('Database seeded successfully!');
console.log('');
console.log('Professor accounts:');
console.log('  prof.smith@university.edu / password123');
console.log('  prof.jones@university.edu / password123');
console.log('');
console.log('Student accounts:');
console.log('  alice.johnson@student.edu / password123');
console.log('  bob.williams@student.edu / password123');
console.log('  ... (all use password123)');
