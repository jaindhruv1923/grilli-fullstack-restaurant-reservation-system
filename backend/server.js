require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const reservationRoutes = require('./routes/reservations');

function createApp() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // API routes
  app.use('/api/reservations', reservationRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Unknown API routes return JSON 404 rather than falling through to SPA HTML
  app.use('/api', (req, res) => {
    res.status(404).json({ message: 'API route not found.' });
  });

  // Serve the frontend (Grilli website) as static files
  const frontendPath = path.join(__dirname, '..', 'frontend');
  app.use(express.static(frontendPath));

  // Any non-API route falls back to the main site (so the site works when opened at any URL)
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB();
  app.listen(PORT, () => {
    console.log(`Grilli server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
module.exports.createApp = createApp;
