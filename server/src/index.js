const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { db, initializeDatabase } = require('./db');

const authRoutes = require('./routes/auth');
const itemRoutes = require('./routes/items');
const requestRoutes = require('./routes/requests');
const notificationRoutes = require('./routes/notifications');

initializeDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

// Health-check endpoint for Docker & Jenkins verification
app.get('/api/health', (req, res) => {
  try {
    db.prepare('SELECT 1').get();
    return res.status(200).json({
      status: 'ok',
      service: 'smart-neighbourhood-item-sharing',
      database: 'connected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return res.status(503).json({
      status: 'error',
      service: 'smart-neighbourhood-item-sharing',
      database: 'disconnected',
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/notifications', notificationRoutes);

// Serve built React frontend in production / Docker
const clientDistPath = process.env.CLIENT_DIST || path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    return res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Neighbourhood Item Sharing server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
