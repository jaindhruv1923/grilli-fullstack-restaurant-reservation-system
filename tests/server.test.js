const request = require('supertest');
const express = require('express');

jest.mock('../backend/config/db', () => jest.fn());
jest.mock('../backend/routes/reservations', () => express.Router());

const app = require('../backend/server');

describe('Server Endpoints', () => {
  test('GET /api/health returns status ok', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
