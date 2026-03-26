const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/init');
const { JWT_SECRET, authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Login
router.post('/login', (req, res) => {
  try {
    const { email, password, deviceId } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Device binding for students — DISABLED until testing
    // if (user.role === 'student' && deviceId) {
    //   if (user.device_id && user.device_id !== deviceId) {
    //     return res.status(403).json({
    //       error: 'This account is bound to another device. Please contact your administrator for re-verification.',
    //       code: 'DEVICE_MISMATCH'
    //     });
    //   }
    //
    //   if (!user.device_id) {
    //     db.prepare('UPDATE users SET device_id = ? WHERE id = ?').run(deviceId, user.id);
    //   }
    // }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        classGroup: user.class_group
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user profile
router.get('/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, email, name, role, class_group, device_id FROM users WHERE id = ?')
    .get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    classGroup: user.class_group,
    deviceBound: !!user.device_id
  });
});

// Reset device binding (admin/professor action)
router.post('/reset-device/:studentId', authMiddleware, (req, res) => {
  if (req.user.role !== 'professor') {
    return res.status(403).json({ error: 'Only professors can reset device bindings' });
  }
  db.prepare('UPDATE users SET device_id = NULL WHERE id = ? AND role = ?').run(req.params.studentId, 'student');
  res.json({ message: 'Device binding reset successfully' });
});

module.exports = router;
