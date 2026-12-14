const express = require('express');
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  const notifications = db.prepare(`
    SELECT * FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 50
  `).all(req.user.id);

  const unreadCount = db.prepare(`
    SELECT COUNT(*) AS count FROM notifications
    WHERE user_id = ? AND is_read = 0
  `).get(req.user.id).count;

  return res.json({ notifications, unreadCount });
});

router.patch('/read-all', authenticateToken, (req, res) => {
  db.prepare(`
    UPDATE notifications
    SET is_read = 1
    WHERE user_id = ? AND is_read = 0
  `).run(req.user.id);

  return res.json({ message: 'All notifications marked as read.' });
});

router.patch('/:id/read', authenticateToken, (req, res) => {
  const notifId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM notifications WHERE id = ? AND user_id = ?').get(notifId, req.user.id);

  if (!existing) {
    return res.status(404).json({ error: 'Notification not found.' });
  }

  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(notifId);
  return res.json({ message: 'Notification marked as read.' });
});

module.exports = router;
