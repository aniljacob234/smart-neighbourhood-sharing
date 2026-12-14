const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { authenticateToken, generateToken } = require('../middleware/auth');

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    neighbourhood: user.neighbourhood,
    phone: user.phone,
    created_at: user.created_at
  };
}

router.post('/register', (req, res) => {
  const { name, email, password, neighbourhood, phone } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const trimmedEmail = String(email).trim().toLowerCase();
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(trimmedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = bcrypt.hashSync(String(password), 10);
  const result = db.prepare(`
    INSERT INTO users (name, email, password_hash, neighbourhood, phone)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    String(name).trim(),
    trimmedEmail,
    passwordHash,
    String(neighbourhood || 'Block A - Greenwoods').trim(),
    String(phone || '').trim()
  );

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);

  // Welcome notification for new user
  db.prepare(`
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (?, ?, ?, ?)
  `).run(
    user.id,
    'Welcome to Smart Neighbourhood Sharing!',
    'You can now list items to lend or rent and request items from your neighbours.',
    'info'
  );

  const token = generateToken(user);
  return res.status(201).json({ token, user: sanitizeUser(user) });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const trimmedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(trimmedEmail);

  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = generateToken(user);
  return res.json({ token, user: sanitizeUser(user) });
});

router.get('/me', authenticateToken, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.json({ user: sanitizeUser(user) });
});

module.exports = router;
