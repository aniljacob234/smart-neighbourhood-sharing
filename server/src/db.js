const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const CATEGORIES = [
  'Tools',
  'Books',
  'Sports Equipment',
  'Electronics',
  'Household Appliances'
];

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'neighbourhood.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      neighbourhood TEXT NOT NULL DEFAULT 'Block A - Maple Residency',
      phone TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('Tools', 'Books', 'Sports Equipment', 'Electronics', 'Household Appliances')),
      listing_type TEXT NOT NULL DEFAULT 'Lend' CHECK(listing_type IN ('Lend', 'Rent')),
      daily_rate REAL NOT NULL DEFAULT 0,
      condition TEXT NOT NULL DEFAULT 'Good',
      location TEXT NOT NULL,
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS borrow_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL,
      borrower_id INTEGER NOT NULL,
      owner_id INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      return_date TEXT NOT NULL,
      actual_return_date TEXT,
      message TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'returned', 'cancelled')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
      FOREIGN KEY (borrower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      is_read INTEGER NOT NULL DEFAULT 0,
      related_request_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedSampleData();
}

function formatOffsetDate(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
}

function seedSampleData() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0) {
    return;
  }

  const demoPasswordHash = bcrypt.hashSync('demo1234', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, neighbourhood, phone)
    VALUES (?, ?, ?, ?, ?)
  `);

  const aaravId = insertUser.run(
    'Aarav Sharma',
    'aarav@neighbour.local',
    demoPasswordHash,
    'Block A - Greenwoods',
    '+91 98765 43210'
  ).lastInsertRowid;

  const priyaId = insertUser.run(
    'Priya Nair',
    'priya@neighbour.local',
    demoPasswordHash,
    'Block B - Greenwoods',
    '+91 98765 43211'
  ).lastInsertRowid;

  const rohanId = insertUser.run(
    'Rohan Kulkarni',
    'rohan@neighbour.local',
    demoPasswordHash,
    'Block C - Greenwoods',
    '+91 98765 43212'
  ).lastInsertRowid;

  const insertItem = db.prepare(`
    INSERT INTO items (owner_id, title, description, category, listing_type, daily_rate, condition, location, is_available)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const item1 = insertItem.run(
    aaravId,
    'Bosch Cordless Power Drill Kit',
    '18V cordless hammer drill with 2 batteries, charger, and masonry/wood drill bits. Ideal for home shelving and DIY fixes.',
    'Tools',
    'Lend',
    0,
    'Like New',
    'Block A - Apt 204',
    1
  ).lastInsertRowid;

  const item2 = insertItem.run(
    priyaId,
    'Clean Code & DevOps Handbook Bundle',
    'Includes "Clean Code" by Robert C. Martin and "The DevOps Handbook". Great reference books for software engineering students.',
    'Books',
    'Lend',
    0,
    'Excellent',
    'Block B - Apt 102',
    1
  ).lastInsertRowid;

  const item3 = insertItem.run(
    rohanId,
    'Yonex Badminton Racket Set (2 Rackets + Net)',
    'Lightweight graphite rackets with carry bag and shuttlecock tube for weekend matches at the society court.',
    'Sports Equipment',
    'Lend',
    0,
    'Good',
    'Block C - Apt 305',
    1
  ).lastInsertRowid;

  const item4 = insertItem.run(
    priyaId,
    'Epson Portable HD Projector',
    '1080p mini projector with HDMI cable and tabletop tripod. Perfect for movie nights or group study presentations.',
    'Electronics',
    'Rent',
    150,
    'Like New',
    'Block B - Apt 102',
    1
  ).lastInsertRowid;

  const item5 = insertItem.run(
    rohanId,
    'Karcher High-Pressure Washer',
    'Compact electric pressure washer for balcony cleaning, car washing, and patio tiles. Comes with 5m hose.',
    'Household Appliances',
    'Rent',
    120,
    'Good',
    'Block C - Apt 305',
    1
  ).lastInsertRowid;

  const item6 = insertItem.run(
    aaravId,
    'Stanley 42-Piece Socket & Wrench Set',
    'Heavy-duty chrome vanadium metric toolkit for bicycle maintenance, furniture assembly, and quick repairs.',
    'Tools',
    'Lend',
    0,
    'Good',
    'Block A - Apt 204',
    1
  ).lastInsertRowid;

  const item7 = insertItem.run(
    priyaId,
    'Decathlon 4-Person Camping Tent',
    'Waterproof pop-up dome tent with groundsheet and pegs. Easy 5-minute setup for weekend treks.',
    'Sports Equipment',
    'Rent',
    100,
    'Like New',
    'Block B - Apt 102',
    0
  ).lastInsertRowid;

  const item8 = insertItem.run(
    aaravId,
    'Philips Air Fryer (4.1L)',
    'Digital Rapid Air fryer, cleaned and sanitized after every use. Great for trying out recipes before buying your own.',
    'Household Appliances',
    'Lend',
    0,
    'Excellent',
    'Block A - Apt 204',
    1
  ).lastInsertRowid;

  const item9 = insertItem.run(
    rohanId,
    'Arduino & Raspberry Pi 4 Starter Lab Kit',
    'Includes Raspberry Pi 4 (4GB), breadboard, jumper wires, ultrasonic sensor, and multimeter for college mini-projects.',
    'Electronics',
    'Lend',
    0,
    'Excellent',
    'Block C - Apt 305',
    1
  ).lastInsertRowid;

  const item10 = insertItem.run(
    aaravId,
    'Atomic Habits + Deep Work (Hardcover)',
    'Two productivity bestsellers in crisp condition, available for a 2-week neighbourhood read.',
    'Books',
    'Lend',
    0,
    'Like New',
    'Block A - Apt 204',
    1
  ).lastInsertRowid;

  const insertRequest = db.prepare(`
    INSERT INTO borrow_requests (item_id, borrower_id, owner_id, start_date, return_date, actual_return_date, message, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Pending request for Aarav to approve/reject during demo
  const pendingReqId = insertRequest.run(
    item1,
    priyaId,
    aaravId,
    formatOffsetDate(1),
    formatOffsetDate(4),
    null,
    'Need to mount two bookshelves in my study room this weekend.',
    'pending'
  ).lastInsertRowid;

  // Approved active loan (Aarav borrowed Priya's Camping Tent)
  const activeReqId = insertRequest.run(
    item7,
    aaravId,
    priyaId,
    formatOffsetDate(-2),
    formatOffsetDate(3),
    null,
    'Going on a weekend camp with college friends. Will return clean!',
    'approved'
  ).lastInsertRowid;

  // Returned history item (Rohan borrowed Aarav's Socket Set)
  const returnedReqId = insertRequest.run(
    item6,
    rohanId,
    aaravId,
    formatOffsetDate(-10),
    formatOffsetDate(-7),
    formatOffsetDate(-7),
    'Need to tighten bike brakes and assemble a desk.',
    'returned'
  ).lastInsertRowid;

  // Keep reference to item2..item5, item8..item10 used cleanly
  void [item2, item3, item4, item5, item8, item9, item10];

  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, title, message, type, is_read, related_request_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertNotif.run(
    aaravId,
    'New Borrow Request',
    'Priya Nair requested to borrow "Bosch Cordless Power Drill Kit".',
    'request',
    0,
    pendingReqId
  );

  insertNotif.run(
    aaravId,
    'Request Approved',
    'Priya Nair approved your request for "Decathlon 4-Person Camping Tent". Return by ' + formatOffsetDate(3) + '.',
    'approved',
    0,
    activeReqId
  );

  insertNotif.run(
    priyaId,
    'Item Returned Reminder',
    '"Decathlon 4-Person Camping Tent" is currently borrowed by Aarav Sharma until ' + formatOffsetDate(3) + '.',
    'info',
    0,
    activeReqId
  );

  insertNotif.run(
    rohanId,
    'Return Completed',
    'Your borrowing of "Stanley 42-Piece Socket & Wrench Set" was marked as returned.',
    'returned',
    1,
    returnedReqId
  );
}

module.exports = {
  db,
  CATEGORIES,
  initializeDatabase
};
