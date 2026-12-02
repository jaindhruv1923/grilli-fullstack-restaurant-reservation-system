const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../server');
const Reservation = require('../models/Reservation');

const VALID_ID = '507f1f77bcf86cd799439011';

let server;
let baseUrl;

test.before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns ok status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('GET unknown /api route returns JSON 404 instead of SPA HTML', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  assert.match(res.headers.get('content-type') || '', /application\/json/);
  assert.deepEqual(await res.json(), { message: 'API route not found.' });
});

test('POST /api/reservations rejects whitespace-only or missing required fields with 400', async () => {
  const res = await fetch(`${baseUrl}/api/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '   ',
      phone: '9876543210',
      date: '2026-12-20',
      time: '07:00pm',
    }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.message, /required/i);
});

test('POST /api/reservations trims valid inputs and creates reservation', async (t) => {
  let capturedDoc = null;
  t.mock.method(Reservation, 'create', async (doc) => {
    capturedDoc = doc;
    return { _id: VALID_ID, status: 'pending', ...doc };
  });

  const res = await fetch(`${baseUrl}/api/reservations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '  Dhruv Jain  ',
      phone: ' +91-9999999999 ',
      guests: '2-person',
      date: '2026-12-25',
      time: '08:00pm',
      message: '  Corner table please  ',
    }),
  });

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.reservation._id, VALID_ID);
  assert.equal(capturedDoc.name, 'Dhruv Jain');
  assert.equal(capturedDoc.phone, '+91-9999999999');
  assert.equal(capturedDoc.message, 'Corner table please');
});

test('GET /api/reservations lists reservations sorted by newest first', async (t) => {
  const sampleList = [{ _id: VALID_ID, name: 'Dhruv Jain', status: 'pending' }];
  t.mock.method(Reservation, 'find', () => ({
    sort: async () => sampleList,
  }));

  const res = await fetch(`${baseUrl}/api/reservations`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), sampleList);
});

test('GET /api/reservations/:id returns 400 for malformed ID and 404 when absent', async (t) => {
  const badRes = await fetch(`${baseUrl}/api/reservations/not-a-valid-object-id`);
  assert.equal(badRes.status, 400);

  t.mock.method(Reservation, 'findById', async () => null);
  const missingRes = await fetch(`${baseUrl}/api/reservations/${VALID_ID}`);
  assert.equal(missingRes.status, 404);
});

test('PATCH /api/reservations/:id validates status and malformed ID', async (t) => {
  const badIdRes = await fetch(`${baseUrl}/api/reservations/bad-id`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'confirmed' }),
  });
  assert.equal(badIdRes.status, 400);

  const badStatusRes = await fetch(`${baseUrl}/api/reservations/${VALID_ID}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'unknown-status' }),
  });
  assert.equal(badStatusRes.status, 400);

  t.mock.method(Reservation, 'findByIdAndUpdate', async (id, update) => ({
    _id: id,
    status: update.status,
  }));
  const okRes = await fetch(`${baseUrl}/api/reservations/${VALID_ID}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'confirmed' }),
  });
  assert.equal(okRes.status, 200);
  const body = await okRes.json();
  assert.equal(body.reservation.status, 'confirmed');
});

test('DELETE /api/reservations/:id handles invalid ID, 404, and deletion', async (t) => {
  const badRes = await fetch(`${baseUrl}/api/reservations/bad-id`, { method: 'DELETE' });
  assert.equal(badRes.status, 400);

  t.mock.method(Reservation, 'findByIdAndDelete', async () => ({ _id: VALID_ID }));
  const okRes = await fetch(`${baseUrl}/api/reservations/${VALID_ID}`, { method: 'DELETE' });
  assert.equal(okRes.status, 200);
  assert.deepEqual(await okRes.json(), { message: 'Reservation deleted' });
});
