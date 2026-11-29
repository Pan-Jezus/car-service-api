// tests/api.test.js
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_123';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://user:pass@localhost:5432/testdb';

const request = require('supertest');
const app = require('../app');

describe('Car Service API — Health, Metrics & Security Tests', () => {
    it('GET /health должен возвращать 200 OK и статус работы', async () => {
        const res = await request(app).get('/health');
        expect(res.statusCode).toBe(200);
        expect(res.body.status).toBe('OK');
        expect(typeof res.body.uptimeSeconds).toBe('number');
    });

    it('GET /metrics?format=json должен отдавать метрики памяти и запросов', async () => {
        const res = await request(app).get('/metrics?format=json');
        expect(res.statusCode).toBe(200);
        expect(res.body.status).toBe('UP');
        expect(res.body.memoryMB).toHaveProperty('rss');
    });

    it('GET /api/services без токена должен блокироваться со статусом 401', async () => {
        const res = await request(app).get('/api/services');
        expect(res.statusCode).toBe(401);
    });
});