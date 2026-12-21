const request = require('supertest');
const express = require('express');

jest.mock('../backend/config/db', () => jest.fn());
jest.mock('../backend/routes/reservations', () => express.Router());

const app = require('../backend/server');

describe('Server Endpoints', () => {
  beforeAll(() => {
    if (!app) {
      throw new Error('Express app instance is not defined');
    }
  });

  test('GET /api/health returns status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res).toBeDefined();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('GET /api/nonexistent returns fallback index or appropriate response', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res).toBeDefined();
    expect(res.status).toBe(200);
  });

  test('GET /non-api-route returns fallback', async () => {
    const res = await request(app).get('/some-random-page');
    expect(res).toBeDefined();
    expect(res.status).toBe(200);
  });
});
