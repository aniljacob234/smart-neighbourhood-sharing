const express = require('express');
const { db } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function enrichRequestRow(row) {
  const today = getTodayDate();
  const isOverdue = row.status === 'approved' && row.return_date < today;
  return {
    ...row,
    is_overdue: isOverdue
  };
}

function createNotification(userId, title, message, type, relatedRequestId = null) {
  db.prepare(`
    INSERT INTO notifications (user_id, title, message, type, related_request_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, title, message, type, relatedRequestId);
}

router.get('/mine', authenticateToken, (req, res) => {
  const userId = req.user.id;

  const baseQuery = `
    SELECT
      br.*,
      i.title AS item_title,
      i.category AS item_category,
      i.listing_type AS item_listing_type,
      i.daily_rate AS item_daily_rate,
      i.location AS item_location,
      borrower.name AS borrower_name,
      borrower.email AS borrower_email,
      borrower.neighbourhood AS borrower_neighbourhood,
      owner.name AS owner_name,
      owner.email AS owner_email,
      owner.neighbourhood AS owner_neighbourhood
    FROM borrow_requests br
    JOIN items i ON br.item_id = i.id
    JOIN users borrower ON br.borrower_id = borrower.id
    JOIN users owner ON br.owner_id = owner.id
  `;

  const incoming = db.prepare(`
    ${baseQuery}
    WHERE br.owner_id = ? AND br.status IN ('pending', 'approved')
    ORDER BY
      CASE br.status WHEN 'pending' THEN 0 ELSE 1 END,
      br.created_at DESC
  `).all(userId).map(enrichRequestRow);

  const outgoing = db.prepare(`
    ${baseQuery}
    WHERE br.borrower_id = ? AND br.status IN ('pending', 'approved')
    ORDER BY
      CASE br.status WHEN 'approved' THEN 0 ELSE 1 END,
      br.created_at DESC
  `).all(userId).map(enrichRequestRow);

  const history = db.prepare(`
    ${baseQuery}
    WHERE br.owner_id = ? OR br.borrower_id = ?
    ORDER BY br.updated_at DESC, br.id DESC
  `).all(userId, userId).map(enrichRequestRow);

  return res.json({ incoming, outgoing, history });
});

router.post('/', authenticateToken, (req, res) => {
  const { item_id, start_date, return_date, message } = req.body;

  if (!item_id || !start_date || !return_date) {
    return res.status(400).json({ error: 'Item, start date, and return date are required.' });
  }

  if (return_date < start_date) {
    return res.status(400).json({ error: 'Return date cannot be earlier than start date.' });
  }

  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(Number(item_id));
  if (!item) {
    return res.status(404).json({ error: 'Item not found.' });
  }

  if (item.owner_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot request to borrow your own item.' });
  }

  if (!item.is_available) {
    return res.status(409).json({ error: 'This item is currently borrowed and unavailable.' });
  }

  const duplicatePending = db.prepare(`
    SELECT id FROM borrow_requests
    WHERE item_id = ? AND borrower_id = ? AND status = 'pending'
  `).get(item.id, req.user.id);

  if (duplicatePending) {
    return res.status(409).json({ error: 'You already have a pending request for this item.' });
  }

  const result = db.prepare(`
    INSERT INTO borrow_requests (item_id, borrower_id, owner_id, start_date, return_date, message, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')
  `).run(item.id, req.user.id, item.owner_id, start_date, return_date, String(message || '').trim());

  const requestId = result.lastInsertRowid;

  createNotification(
    item.owner_id,
    'New Borrow Request',
    `${req.user.name} requested "${item.title}" from ${start_date} to ${return_date}.`,
    'request',
    requestId
  );

  const created = db.prepare('SELECT * FROM borrow_requests WHERE id = ?').get(requestId);
  return res.status(201).json({ request: enrichRequestRow(created) });
});

router.patch('/:id/approve', authenticateToken, (req, res) => {
  const requestId = Number(req.params.id);

  const tx = db.transaction(() => {
    const request = db.prepare(`
      SELECT br.*, i.title AS item_title, i.is_available AS item_available
      FROM borrow_requests br
      JOIN items i ON br.item_id = i.id
      WHERE br.id = ?
    `).get(requestId);

    if (!request) {
      return { status: 404, body: { error: 'Borrow request not found.' } };
    }
    if (request.owner_id !== req.user.id) {
      return { status: 403, body: { error: 'Only the item owner can approve this request.' } };
    }
    if (request.status !== 'pending') {
      return { status: 409, body: { error: `Request is already ${request.status}.` } };
    }
    if (!request.item_available) {
      return { status: 409, body: { error: 'Item is already borrowed by someone else.' } };
    }

    db.prepare(`
      UPDATE borrow_requests
      SET status = 'approved', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(requestId);

    db.prepare('UPDATE items SET is_available = 0 WHERE id = ?').run(request.item_id);

    // Reject other competing pending requests for the same item so state stays consistent
    const competing = db.prepare(`
      SELECT id, borrower_id FROM borrow_requests
      WHERE item_id = ? AND id != ? AND status = 'pending'
    `).all(request.item_id, requestId);

    for (const other of competing) {
      db.prepare(`
        UPDATE borrow_requests
        SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(other.id);

      createNotification(
        other.borrower_id,
        'Request Declined',
        `"${request.item_title}" was approved for another neighbour.`,
        'rejected',
        other.id
      );
    }

    createNotification(
      request.borrower_id,
      'Request Approved!',
      `${req.user.name} approved your request for "${request.item_title}". Return by ${request.return_date}.`,
      'approved',
      requestId
    );

    const updated = db.prepare('SELECT * FROM borrow_requests WHERE id = ?').get(requestId);
    return { status: 200, body: { request: enrichRequestRow(updated) } };
  });

  const outcome = tx();
  return res.status(outcome.status).json(outcome.body);
});

router.patch('/:id/reject', authenticateToken, (req, res) => {
  const requestId = Number(req.params.id);
  const request = db.prepare(`
    SELECT br.*, i.title AS item_title
    FROM borrow_requests br
    JOIN items i ON br.item_id = i.id
    WHERE br.id = ?
  `).get(requestId);

  if (!request) {
    return res.status(404).json({ error: 'Borrow request not found.' });
  }
  if (request.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the item owner can reject this request.' });
  }
  if (request.status !== 'pending') {
    return res.status(409).json({ error: `Request is already ${request.status}.` });
  }

  db.prepare(`
    UPDATE borrow_requests
    SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(requestId);

  createNotification(
    request.borrower_id,
    'Request Declined',
    `${req.user.name} declined your request for "${request.item_title}".`,
    'rejected',
    requestId
  );

  const updated = db.prepare('SELECT * FROM borrow_requests WHERE id = ?').get(requestId);
  return res.json({ request: enrichRequestRow(updated) });
});

router.patch('/:id/cancel', authenticateToken, (req, res) => {
  const requestId = Number(req.params.id);
  const request = db.prepare(`
    SELECT br.*, i.title AS item_title
    FROM borrow_requests br
    JOIN items i ON br.item_id = i.id
    WHERE br.id = ?
  `).get(requestId);

  if (!request) {
    return res.status(404).json({ error: 'Borrow request not found.' });
  }
  if (request.borrower_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the requester can cancel this request.' });
  }
  if (request.status !== 'pending') {
    return res.status(409).json({ error: `Only pending requests can be cancelled.` });
  }

  db.prepare(`
    UPDATE borrow_requests
    SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(requestId);

  createNotification(
    request.owner_id,
    'Request Cancelled',
    `${req.user.name} cancelled their borrow request for "${request.item_title}".`,
    'info',
    requestId
  );

  const updated = db.prepare('SELECT * FROM borrow_requests WHERE id = ?').get(requestId);
  return res.json({ request: enrichRequestRow(updated) });
});

router.patch('/:id/return', authenticateToken, (req, res) => {
  const requestId = Number(req.params.id);
  const actualReturnDate = getTodayDate();

  const tx = db.transaction(() => {
    const request = db.prepare(`
      SELECT br.*, i.title AS item_title
      FROM borrow_requests br
      JOIN items i ON br.item_id = i.id
      WHERE br.id = ?
    `).get(requestId);

    if (!request) {
      return { status: 404, body: { error: 'Borrow request not found.' } };
    }
    if (request.owner_id !== req.user.id && request.borrower_id !== req.user.id) {
      return { status: 403, body: { error: 'Not authorized to mark this item as returned.' } };
    }
    if (request.status !== 'approved') {
      return { status: 409, body: { error: 'Only approved active loans can be marked as returned.' } };
    }

    db.prepare(`
      UPDATE borrow_requests
      SET status = 'returned', actual_return_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(actualReturnDate, requestId);

    db.prepare('UPDATE items SET is_available = 1 WHERE id = ?').run(request.item_id);

    const recipientId = req.user.id === request.owner_id ? request.borrower_id : request.owner_id;
    createNotification(
      recipientId,
      'Item Returned',
      `"${request.item_title}" was marked as returned on ${actualReturnDate} by ${req.user.name}.`,
      'returned',
      requestId
    );

    const updated = db.prepare('SELECT * FROM borrow_requests WHERE id = ?').get(requestId);
    return { status: 200, body: { request: enrichRequestRow(updated) } };
  });

  const outcome = tx();
  return res.status(outcome.status).json(outcome.body);
});

router.patch('/:id/extend', authenticateToken, (req, res) => {
  const requestId = Number(req.params.id);
  const { return_date } = req.body;

  if (!return_date) {
    return res.status(400).json({ error: 'New return date is required.' });
  }

  const request = db.prepare(`
    SELECT br.*, i.title AS item_title
    FROM borrow_requests br
    JOIN items i ON br.item_id = i.id
    WHERE br.id = ?
  `).get(requestId);

  if (!request) {
    return res.status(404).json({ error: 'Borrow request not found.' });
  }
  if (request.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the item owner can update the return date.' });
  }
  if (request.status !== 'approved') {
    return res.status(409).json({ error: 'Only active approved loans can have their return date updated.' });
  }
  if (return_date < request.start_date) {
    return res.status(400).json({ error: 'Return date cannot be earlier than start date.' });
  }

  db.prepare(`
    UPDATE borrow_requests
    SET return_date = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(return_date, requestId);

  createNotification(
    request.borrower_id,
    'Return Date Updated',
    `${req.user.name} updated the return date for "${request.item_title}" to ${return_date}.`,
    'info',
    requestId
  );

  const updated = db.prepare('SELECT * FROM borrow_requests WHERE id = ?').get(requestId);
  return res.json({ request: enrichRequestRow(updated) });
});

module.exports = router;
