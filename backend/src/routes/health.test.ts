import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { ErrorCode } from '../constants/enums.js';

describe('Foundation routes', () => {
  const app = createApp();

  it('GET /health returns ok envelope with requestId header', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });

  it('returns standard 404 envelope for unknown route', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(ErrorCode.NOT_FOUND);
    expect(res.body.error.requestId).toBeTruthy();
  });
});
