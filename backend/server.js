require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const reservationRoutes = require('./routes/reservations');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api/reservations', reservationRoutes);

// Precompute static path join to avoid redundant path calculations on SPA fallback requests
const frontendPath = path.join(__dirname, '..', 'frontend');
const indexPath = path.join(frontendPath, 'index.html');

/**
 * Health check endpoint
 * @param {express.Request} req - Express request object
 * @param {express.Response} res - Express response object
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Serve the frontend (Grilli website) as static files
app.use(express.static(frontendPath));

/**
 * Fallback route to serve the frontend SPA
 * @param {express.Request} req - Express request object
 * @param {express.Response} res - Express response object
 */
app.get('*', (req, res) => {
  res.sendFile(indexPath);
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Grilli server running at http://localhost:${PORT}`);
});
