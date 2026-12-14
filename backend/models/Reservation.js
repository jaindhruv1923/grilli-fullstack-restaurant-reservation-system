const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxLength: [100, 'Name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxLength: [30, 'Phone number cannot exceed 30 characters'],
    },
    guests: {
      type: String,
      default: '1-person',
      trim: true,
      maxLength: [50, 'Guests selection cannot exceed 50 characters'],
    },
    date: {
      type: String,
      required: [true, 'Reservation date is required'],
      trim: true,
      maxLength: [50, 'Reservation date cannot exceed 50 characters'],
    },
    time: {
      type: String,
      required: [true, 'Reservation time is required'],
      trim: true,
      maxLength: [50, 'Reservation time cannot exceed 50 characters'],
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxLength: [1000, 'Message cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'pending',
    },
  },
  { timestamps: true, readConcern: { level: 'majority' }, writeConcern: { w: 'majority', j: true } }
);

module.exports = mongoose.model('Reservation', reservationSchema);
