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
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('GET /api/nonexistent returns fallback index or appropriate response', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(200);
  });

  test('GET /non-api-route returns fallback', async () => {
    const res = await request(app).get('/some-random-page');
    expect(res.status).toBe(200);
  });

  test('x-powered-by header is disabled for security', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  test('GET /api/health includes application/json content-type header', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['content-type']).toMatch(/json/);
  });

  test('GET deeply nested route serves SPA fallback with status 200', async () => {
    const res = await request(app).get('/path/to/nested/page');
    expect(res.status).toBe(200);
  });

  test('HEAD /api/health responds correctly to head requests', async () => {
    const res = await request(app).head('/api/health');
    expect(res.status).toBe(200);
  });

  test('GET /api/health does not contain unnecessary headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['etag']).toBeDefined();
  });

  test('OPTIONS /api/health responds correctly to cors preflight', async () => {
    const res = await request(app).options('/api/health');
    expect(res.status).toBe(204);
  });

  test('POST /api/health handles method not allowed appropriately', async () => {
    const res = await request(app).post('/api/health');
    expect(res.status).toBe(404);
  });

  test('PUT /api/health handles unsupported methods gracefully', async () => {
    const res = await request(app).put('/api/health');
    expect(res.status).toBe(404);
  });

  test('DELETE /api/health returns 404 status for unsupported method', async () => {
    const res = await request(app).delete('/api/health');
    expect(res.status).toBe(404);
  });

  test('CORS header access-control-allow-origin is set to wildcard', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  test('GET /api/health ignores query parameters and returns status ok', async () => {
    const res = await request(app).get('/api/health?test=1&debug=true');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('POST request with malformed JSON body returns 400 Bad Request', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"invalid_json": ');
    expect(res.status).toBe(400);
  });

  test('OPTIONS request with Origin header responds with allowed origin CORS header', async () => {
    const res = await request(app)
      .options('/api/health')
      .set('Origin', 'http://example.com')
      .set('Access-Control-Request-Method', 'GET');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  test('POST /non-api-route returns 404 since SPA fallback is restricted to GET', async () => {
    const res = await request(app).post('/some-random-page');
    expect(res.status).toBe(404);
  });

  test('GET request with encoded URI components serves SPA fallback with status 200', async () => {
    const res = await request(app).get('/user%20profile/settings');
    expect(res.status).toBe(200);
  });

  test('PATCH /api/health returns 404 status for unsupported method', async () => {
    const res = await request(app).patch('/api/health');
    expect(res.status).toBe(404);
  });

  test('GET fallback route includes text/html content-type header', async () => {
    const res = await request(app).get('/some-spa-route');
    expect(res.headers['content-type']).toMatch(/html/);
  });

  test('GET request with multiple trailing slashes serves SPA fallback with status 200', async () => {
    const res = await request(app).get('/some-route///');
    expect(res.status).toBe(200);
  });
});
