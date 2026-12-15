'use strict';

/**
 * RESERVATION FORM
 *
 * Sends the "Book A Table" form data to the backend API,
 * which saves it to MongoDB, and shows a success/error message
 * to the user without reloading the page.
 */

const reservationForm = document.getElementById('reservation-form');
const reservationMsg = document.getElementById('reservation-msg');

const API_URL = window.location.origin + '/api/reservations';

/**
 * Displays a message in the reservation message container.
 * @param {string} text - The message text to display.
 * @param {string} color - The text color for the message.
 * @returns {void}
 */
const showReservationMsg = (text, color) => {
  if (reservationMsg) {
    reservationMsg.textContent = text;
    reservationMsg.style.color = color;
  }
};

if (reservationForm) {
  /**
   * Handles the reservation form submission event.
   * Validates required input fields, sends a JSON payload to the API,
   * and handles successful responses, validation errors, and network failures.
   * @param {Event} event - The form submit event.
   * @returns {Promise<void>}
 */
  reservationForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const formData = new FormData(reservationForm);

    const payload = {
      name: formData.get('name'),
      phone: formData.get('phone'),
      guests: formData.get('person'),
      date: formData.get('reservation-date'),
      time: formData.get('time'),
      message: formData.get('message'),
    };

    const requiredFields = [payload.name, payload.phone, payload.date, payload.time];
    if (requiredFields.some(field => !field)) {
      showReservationMsg('Please fill your name, phone, date and time.', '#f44336');
      return;
    }

    showReservationMsg('Booking your table...', '#e0c08d');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok) {
        showReservationMsg('Table booked successfully! We will contact you shortly.', '#4caf50');
        reservationForm.reset();
      } else {
        showReservationMsg((result && result.message) || 'Something went wrong. Please try again.', '#f44336');
      }
    } catch (error) {
      showReservationMsg('Could not connect to server. Please make sure the backend is running.', '#f44336');
    }
  });
}
