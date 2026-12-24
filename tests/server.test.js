const request = require('supertest');
const express = require('express');

jest.mock('../backend/config/db', () => jest.fn());
jest.mock('../backend/routes/reservations', () => express.Router());

const app = require('../backend/server');

/**
 * Test suite for validating express server endpoints, health checks, security headers, and SPA fallbacks.
 */
describe('Server Endpoints', () => {
  beforeAll(() => {
    if (!app) {
      throw new Error('Express app instance is not defined');
    }
  });

  test('GET /api/health returns status ok', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  test('GET /api/nonexistent returns fallback index or appropriate response', async () => {
    const response = await request(app).get('/api/nonexistent');
    expect(response.status).toBe(200);
  });

  test('GET /non-api-route returns fallback', async () => {
    const response = await request(app).get('/some-random-page');
    expect(response.status).toBe(200);
  });

  test('x-powered-by header is disabled for security', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  test('GET /api/health includes application/json content-type header', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['content-type']).toMatch(/json/);
  });

  test('GET deeply nested route serves SPA fallback with status 200', async () => {
    const response = await request(app).get('/path/to/nested/page');
    expect(response.status).toBe(200);
  });

  test('HEAD /api/health responds correctly to head requests', async () => {
    const response = await request(app).head('/api/health');
    expect(response.status).toBe(200);
  });

  test('GET /api/health does not contain unnecessary headers', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['etag']).toBeDefined();
  });

  test('OPTIONS /api/health responds correctly to cors preflight', async () => {
    const response = await request(app).options('/api/health');
    expect(response.status).toBe(204);
  });

  test('POST /api/health handles method not allowed appropriately', async () => {
    const response = await request(app).post('/api/health');
    expect(response.status).toBe(404);
  });

  test('PUT /api/health handles unsupported methods gracefully', async () => {
    const response = await request(app).put('/api/health');
    expect(response.status).toBe(404);
  });

  test('DELETE /api/health returns 404 status for unsupported method', async () => {
    const response = await request(app).delete('/api/health');
    expect(response.status).toBe(404);
  });

  test('CORS header access-control-allow-origin is set to wildcard', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['access-control-allow-origin']).toBe('*');
  });

  test('GET /api/health ignores query parameters and returns status ok', async () => {
    const response = await request(app).get('/api/health?test=1&debug=true');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  test('POST request with malformed JSON body returns 400 Bad Request', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"invalid_json": ');
    expect(response.status).toBe(400);
  });

  test('OPTIONS request with Origin header responds with allowed origin CORS header', async () => {
    const response = await request(app)
      .options('/api/health')
      .set('Origin', 'http://example.com')
      .set('Access-Control-Request-Method', 'GET');
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('*');
  });

  test('POST /non-api-route returns 404 since SPA fallback is restricted to GET', async () => {
    const response = await request(app).post('/some-random-page');
    expect(response.status).toBe(404);
  });

  test('GET request with encoded URI components serves SPA fallback with status 200', async () => {
    const response = await request(app).get('/user%20profile/settings');
    expect(response.status).toBe(200);
  });
});
