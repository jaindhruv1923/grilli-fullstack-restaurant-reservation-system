const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Reservation = require('../models/Reservation');

const ALLOWED_STATUSES = new Set(['pending', 'confirmed', 'cancelled']);

function normalizeRequiredString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function handleRouteError(res, error, logLabel) {
  if (error && (error.name === 'ValidationError' || error.name === 'CastError')) {
    return res.status(400).json({ message: error.message });
  }
  console.error(logLabel, error && error.message ? error.message : error);
  return res.status(500).json({ message: 'Server error. Please try again later.' });
}

// POST /api/reservations - create a new table reservation
router.post('/', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = normalizeRequiredString(body.name);
    const phone = normalizeRequiredString(body.phone);
    const date = normalizeRequiredString(body.date);
    const time = normalizeRequiredString(body.time);

    if (!name || !phone || !date || !time) {
      return res.status(400).json({
        message: 'Name, phone, date and time are required.',
      });
    }

    const guests = typeof body.guests === 'string' && body.guests.trim()
      ? body.guests.trim()
      : '1-person';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    const reservation = await Reservation.create({
      name,
      phone,
      guests,
      date,
      time,
      message,
    });

    res.status(201).json({
      message: 'Reservation created successfully',
      reservation,
    });
  } catch (error) {
    handleRouteError(res, error, 'Error creating reservation:');
  }
});

// GET /api/reservations - list all reservations (for admin/owner use)
router.get('/', async (req, res) => {
  try {
    const reservations = await Reservation.find().sort({ createdAt: -1 });
    res.json(reservations);
  } catch (error) {
    handleRouteError(res, error, 'Error fetching reservations:');
  }
});

// GET /api/reservations/:id - get a single reservation
router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid reservation ID.' });
  }

  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }
    res.json(reservation);
  } catch (error) {
    handleRouteError(res, error, 'Error fetching reservation:');
  }
});

// PATCH /api/reservations/:id - update reservation status (confirm/cancel)
router.patch('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid reservation ID.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const status = typeof body.status === 'string' ? body.status.trim() : '';

  if (!ALLOWED_STATUSES.has(status)) {
    return res.status(400).json({
      message: 'Status must be one of: pending, confirmed, cancelled.',
    });
  }

  try {
    const reservation = await Reservation.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }
    res.json({ message: 'Reservation updated', reservation });
  } catch (error) {
    handleRouteError(res, error, 'Error updating reservation:');
  }
});

// DELETE /api/reservations/:id - delete a reservation
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid reservation ID.' });
  }

  try {
    const reservation = await Reservation.findByIdAndDelete(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }
    res.json({ message: 'Reservation deleted' });
  } catch (error) {
    handleRouteError(res, error, 'Error deleting reservation:');
  }
});

module.exports = router;
