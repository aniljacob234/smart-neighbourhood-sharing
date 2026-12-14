const express = require('express');
const { db, CATEGORIES } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', (req, res) => {
  const totalItems = db.prepare('SELECT COUNT(*) AS count FROM items').get().count;
  const availableItems = db.prepare('SELECT COUNT(*) AS count FROM items WHERE is_available = 1').get().count;
  const activeLoans = db.prepare("SELECT COUNT(*) AS count FROM borrow_requests WHERE status = 'approved'").get().count;
  const completedShares = db.prepare("SELECT COUNT(*) AS count FROM borrow_requests WHERE status = 'returned'").get().count;
  const totalNeighbours = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;

  const categoryBreakdown = db.prepare(`
    SELECT category, COUNT(*) AS count
    FROM items
    GROUP BY category
  `).all();

  return res.json({
    totalItems,
    availableItems,
    activeLoans,
    completedShares,
    totalNeighbours,
    categoryBreakdown
  });
});

router.get('/', (req, res) => {
  const { search, category, listingType, availability, ownerId } = req.query;

  const conditions = [];
  const params = [];

  if (search && String(search).trim() !== '') {
    const term = `%${String(search).trim()}%`;
    conditions.push('(i.title LIKE ? OR i.description LIKE ? OR i.location LIKE ? OR u.name LIKE ?)');
    params.push(term, term, term, term);
  }

  if (category && category !== 'All') {
    conditions.push('i.category = ?');
    params.push(category);
  }

  if (listingType && listingType !== 'All') {
    conditions.push('i.listing_type = ?');
    params.push(listingType);
  }

  if (availability === 'available') {
    conditions.push('i.is_available = 1');
  } else if (availability === 'borrowed') {
    conditions.push('i.is_available = 0');
  }

  if (ownerId) {
    conditions.push('i.owner_id = ?');
    params.push(Number(ownerId));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const items = db.prepare(`
    SELECT
      i.*,
      u.name AS owner_name,
      u.neighbourhood AS owner_neighbourhood,
      u.email AS owner_email,
      (
        SELECT br.return_date
        FROM borrow_requests br
        WHERE br.item_id = i.id AND br.status = 'approved'
        ORDER BY br.id DESC
        LIMIT 1
      ) AS current_return_date
    FROM items i
    JOIN users u ON i.owner_id = u.id
    ${whereClause}
    ORDER BY i.is_available DESC, i.created_at DESC, i.id DESC
  `).all(...params);

  return res.json({ items, categories: CATEGORIES });
});

router.post('/', authenticateToken, (req, res) => {
  const { title, description, category, listing_type, daily_rate, condition, location } = req.body;

  if (!title || !description || !category) {
    return res.status(400).json({ error: 'Title, description, and category are required.' });
  }

  if (!CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(', ')}` });
  }

  const type = listing_type === 'Rent' ? 'Rent' : 'Lend';
  const rate = type === 'Rent' ? Math.max(0, Number(daily_rate) || 0) : 0;

  if (type === 'Rent' && rate <= 0) {
    return res.status(400).json({ error: 'Please specify a positive daily rate for rented items.' });
  }

  const result = db.prepare(`
    INSERT INTO items (owner_id, title, description, category, listing_type, daily_rate, condition, location, is_available)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(
    req.user.id,
    String(title).trim(),
    String(description).trim(),
    category,
    type,
    rate,
    String(condition || 'Good').trim(),
    String(location || req.user.neighbourhood || 'Neighbourhood').trim()
  );

  const created = db.prepare(`
    SELECT i.*, u.name AS owner_name, u.neighbourhood AS owner_neighbourhood, u.email AS owner_email
    FROM items i
    JOIN users u ON i.owner_id = u.id
    WHERE i.id = ?
  `).get(result.lastInsertRowid);

  return res.status(201).json({ item: created });
});

router.patch('/:id', authenticateToken, (req, res) => {
  const itemId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM items WHERE id = ?').get(itemId);

  if (!existing) {
    return res.status(404).json({ error: 'Item not found.' });
  }
  if (existing.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own items.' });
  }

  const { title, description, category, listing_type, daily_rate, condition, location } = req.body;
  const nextCategory = category || existing.category;
  if (!CATEGORIES.includes(nextCategory)) {
    return res.status(400).json({ error: 'Invalid category.' });
  }

  const nextType = listing_type ? (listing_type === 'Rent' ? 'Rent' : 'Lend') : existing.listing_type;
  const nextRate = nextType === 'Rent' ? Math.max(0, Number(daily_rate ?? existing.daily_rate)) : 0;

  db.prepare(`
    UPDATE items
    SET title = ?, description = ?, category = ?, listing_type = ?, daily_rate = ?, condition = ?, location = ?
    WHERE id = ?
  `).run(
    String(title ?? existing.title).trim(),
    String(description ?? existing.description).trim(),
    nextCategory,
    nextType,
    nextRate,
    String(condition ?? existing.condition).trim(),
    String(location ?? existing.location).trim(),
    itemId
  );

  const updated = db.prepare(`
    SELECT i.*, u.name AS owner_name, u.neighbourhood AS owner_neighbourhood, u.email AS owner_email
    FROM items i
    JOIN users u ON i.owner_id = u.id
    WHERE i.id = ?
  `).get(itemId);

  return res.json({ item: updated });
});

router.delete('/:id', authenticateToken, (req, res) => {
  const itemId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM items WHERE id = ?').get(itemId);

  if (!existing) {
    return res.status(404).json({ error: 'Item not found.' });
  }
  if (existing.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only remove your own items.' });
  }

  const activeLoan = db.prepare(
    "SELECT id FROM borrow_requests WHERE item_id = ? AND status = 'approved'"
  ).get(itemId);
  if (activeLoan) {
    return res.status(409).json({ error: 'Cannot delete an item that is currently borrowed.' });
  }

  db.prepare('DELETE FROM items WHERE id = ?').run(itemId);
  return res.json({ message: 'Item deleted successfully.' });
});

module.exports = router;
