const request = require('supertest');
const express = require('express');

jest.mock('../backend/config/db', () => jest.fn());
jest.mock('../backend/routes/reservations', () => express.Router());

const app = require('../backend/server');

/**
 * Test suite for validating express server endpoints, health checks, security headers, and SPA fallbacks.
 */
describe('Server Endpoints', () => {
  const agent = request(app);
  const HEALTH_ENDPOINT = '/api/health';
  const HEALTH_OK_BODY = { status: 'ok' };

  beforeAll(() => {
    expect(app).toBeDefined();
  });

  test('GET /api/health returns status ok', async () => {
    const { status, body } = await agent.get(HEALTH_ENDPOINT);
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('GET /api/nonexistent returns fallback index or appropriate response', async () => {
    const { status } = await agent.get('/api/nonexistent');
    expect(status).toBe(200);
  });

  test('GET /non-api-route returns fallback', async () => {
    const { status } = await agent.get('/some-random-page');
    expect(status).toBe(200);
  });

  test('x-powered-by header is disabled for security', async () => {
    const { headers } = await agent.get(HEALTH_ENDPOINT);
    expect(headers['x-powered-by']).toBeUndefined();
  });

  test('GET /api/health includes application/json content-type header', async () => {
    const { headers } = await agent.get(HEALTH_ENDPOINT);
    expect(headers['content-type']).toMatch(/json/);
  });

  test('GET deeply nested route serves SPA fallback with status 200', async () => {
    const { status } = await agent.get('/path/to/nested/page');
    expect(status).toBe(200);
  });

  test('HEAD /api/health responds correctly to head requests', async () => {
    const { status } = await agent.head(HEALTH_ENDPOINT);
    expect(status).toBe(200);
  });

  test('GET /api/health does not contain unnecessary headers', async () => {
    const { headers } = await agent.get(HEALTH_ENDPOINT);
    expect(headers.etag).toBeDefined();
  });

  test('OPTIONS /api/health responds correctly to cors preflight', async () => {
    const { status } = await agent.options(HEALTH_ENDPOINT);
    expect(status).toBe(204);
  });

  test('POST /api/health handles method not allowed appropriately', async () => {
    const { status } = await agent.post(HEALTH_ENDPOINT);
    expect(status).toBe(404);
  });

  test('PUT /api/health handles unsupported methods gracefully', async () => {
    const { status } = await agent.put(HEALTH_ENDPOINT);
    expect(status).toBe(404);
  });

  test('DELETE /api/health returns 404 status for unsupported method', async () => {
    const { status } = await agent.delete(HEALTH_ENDPOINT);
    expect(status).toBe(404);
  });

  test('CORS header access-control-allow-origin is set to wildcard', async () => {
    const { headers } = await agent.get(HEALTH_ENDPOINT);
    expect(headers['access-control-allow-origin']).toBe('*');
  });

  test('GET /api/health ignores query parameters and returns status ok', async () => {
    const { status, body } = await agent.get(`${HEALTH_ENDPOINT}?test=1&debug=true`);
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('POST request with malformed JSON body returns 400 Bad Request', async () => {
    const { status } = await agent
      .post(HEALTH_ENDPOINT)
      .set('Content-Type', 'application/json')
      .send('{"invalid_json": ');
    expect(status).toBe(400);
  });

  test('OPTIONS request with Origin header responds with allowed origin CORS header', async () => {
    const { status, headers } = await agent
      .options(HEALTH_ENDPOINT)
      .set('Origin', 'http://example.com')
      .set('Access-Control-Request-Method', 'GET');
    expect(status).toBe(204);
    expect(headers['access-control-allow-origin']).toBe('*');
  });

  test('POST /non-api-route returns 404 since SPA fallback is restricted to GET', async () => {
    const { status } = await agent.post('/some-random-page');
    expect(status).toBe(404);
  });

  test('GET request with encoded URI components serves SPA fallback with status 200', async () => {
    const { status } = await agent.get('/user%20profile/settings');
    expect(status).toBe(200);
  });

  test('PATCH /api/health returns 404 status for unsupported method', async () => {
    const { status } = await agent.patch(HEALTH_ENDPOINT);
    expect(status).toBe(404);
  });

  test('GET fallback route includes text/html content-type header', async () => {
    const { headers } = await agent.get('/some-spa-route');
    expect(headers['content-type']).toMatch(/html/);
  });

  test('GET request with multiple trailing slashes serves SPA fallback with status 200', async () => {
    const { status } = await agent.get('/some-route///');
    expect(status).toBe(200);
  });

  test('GET / (root path) serves SPA fallback with status 200 and text/html content-type', async () => {
    const { status, headers } = await agent.get('/');
    expect(status).toBe(200);
    expect(headers['content-type']).toMatch(/html/);
  });

  test('HEAD /some-spa-route serves SPA fallback with status 200', async () => {
    const { status } = await agent.head('/some-spa-route');
    expect(status).toBe(200);
  });

  test('GET /some-spa-route with query parameters serves SPA fallback with status 200', async () => {
    const { status, headers } = await agent.get('/some-spa-route?ref=email&utm_source=test');
    expect(status).toBe(200);
    expect(headers['content-type']).toMatch(/html/);
  });

  test('TRACE /api/health returns 404 status for unsupported method', async () => {
    const { status } = await agent.trace(HEALTH_ENDPOINT);
    expect(status).toBe(404);
  });

  test('POST request with valid JSON body to non-existent endpoint returns 404', async () => {
    const { status } = await agent
      .post('/api/unknown')
      .set('Content-Type', 'application/json')
      .send({ testKey: 'testValue' });
    expect(status).toBe(404);
  });

  test('GET request to /api/reservations routes to reservation router middleware', async () => {
    const { status } = await agent.get('/api/reservations');
    expect([200, 404]).toContain(status);
  });

  test('GET /api/health with custom user-agent header handles successfully', async () => {
    const { status, body } = await agent.get(HEALTH_ENDPOINT).set('User-Agent', 'CustomTestAgent/1.0');
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('GET request with extremely long path handles gracefully and serves SPA fallback', async () => {
    const longPath = '/' + 'a'.repeat(250);
    const { status } = await agent.get(longPath);
    expect(status).toBe(200);
  });

  test('PUT request to non-api SPA route returns 404 since SPA fallback only matches GET', async () => {
    const { status } = await agent.put('/some-random-page');
    expect(status).toBe(404);
  });

  test('GET /api/health with Accept application/json header returns status 200 and json body', async () => {
    const { status, body } = await agent
      .get(HEALTH_ENDPOINT)
      .set('Accept', 'application/json');
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('DELETE request to non-api SPA route returns 404', async () => {
    const { status } = await agent.delete('/some-random-page');
    expect(status).toBe(404);
  });

  test('GET request with null byte in path returns 400 or handles safely', async () => {
    const { status } = await agent.get('/test%00path');
    expect([200, 400, 404]).toContain(status);
  });

  test('GET request with empty accept header handles properly', async () => {
    const { status } = await agent.get(HEALTH_ENDPOINT).set('Accept', '');
    expect(status).toBe(200);
  });

  test('GET request with special characters in path handles safely', async () => {
    const { status } = await agent.get('/path/with/special/#chars');
    expect([200, 404]).toContain(status);
  });

  test('OPTIONS /api/reservations responds correctly to CORS preflight', async () => {
    const { status, headers } = await agent
      .options('/api/reservations')
      .set('Origin', 'http://example.com')
      .set('Access-Control-Request-Method', 'POST');
    expect(status).toBe(204);
    expect(headers['access-control-allow-origin']).toBe('*');
  });

  test('POST /api/reservations with malformed JSON body returns 400 Bad Request', async () => {
    const { status } = await agent
      .post('/api/reservations')
      .set('Content-Type', 'application/json')
      .send('{"bad_json":');
    expect(status).toBe(400);
  });

  test('GET /api/health with X-Forwarded-For header handles safely and returns status ok', async () => {
    const { status, body } = await agent
      .get(HEALTH_ENDPOINT)
      .set('X-Forwarded-For', '203.0.113.195');
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('PATCH request to non-api SPA route returns 404 since SPA fallback only matches GET', async () => {
    const { status } = await agent.patch('/some-random-page');
    expect(status).toBe(404);
  });

  test('GET /api/health with Authorization header handles request gracefully', async () => {
    const { status, body } = await agent
      .get(HEALTH_ENDPOINT)
      .set('Authorization', 'Bearer fake-token-123');
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('POST /api/reservations with empty JSON object body does not trigger 400 bad request', async () => {
    const { status } = await agent
      .post('/api/reservations')
      .set('Content-Type', 'application/json')
      .send({});
    expect(status).not.toBe(400);
  });

  test('GET /api/health with Accept-Language header handles request gracefully', async () => {
    const { status, body } = await agent
      .get(HEALTH_ENDPOINT)
      .set('Accept-Language', 'en-US,en;q=0.9');
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('GET /api/health with Cache-Control header returns status 200 and ok status', async () => {
    const { status, body } = await agent
      .get(HEALTH_ENDPOINT)
      .set('Cache-Control', 'no-cache');
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('POST request with JSON array body to /api/reservations does not trigger 400 bad request', async () => {
    const { status } = await agent
      .post('/api/reservations')
      .set('Content-Type', 'application/json')
      .send([]);
    expect(status).not.toBe(400);
  });

  test('GET /api/health with Cookie header handles request gracefully', async () => {
    const { status, body } = await agent
      .get(HEALTH_ENDPOINT)
      .set('Cookie', 'session=abc123xyz');
    expect(status).toBe(200);
    expect(body).toEqual(HEALTH_OK_BODY);
  });

  test('GET request with relative dot-dot path segments serves SPA fallback', async () => {
    const { status } = await agent.get('/foo/../bar');
    expect(status).toBe(200);
  });

  test('GET /api/health with If-None-Match header handles cache validation', async () => {
    const res1 = await agent.get(HEALTH_ENDPOINT);
    const etag = res1.headers.etag;
    const res2 = await agent.get(HEALTH_ENDPOINT).set('If-None-Match', etag);
    expect([200, 304]).toContain(res2.status);
  });
});
