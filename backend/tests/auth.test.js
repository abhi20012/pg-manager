import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/db.js';
import { loginAs, PASSWORD } from './helpers.js';

describe('auth', () => {
  it('health endpoint responds', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('registers an owner, sets an httpOnly cookie and hashes the password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test Owner', email: 'a@example.com', password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.owner.email).toBe('a@example.com');
    expect(res.body.owner.password).toBeUndefined();

    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');

    const row = await prisma.owner.findUnique({ where: { email: 'a@example.com' } });
    expect(row.password).not.toBe(PASSWORD);
    expect(row.password.startsWith('$2')).toBe(true); // bcrypt hash
  });

  it('rejects invalid input with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'x', email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('rejects a duplicate email with 409', async () => {
    await loginAs('a@example.com');
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'a@example.com', password: PASSWORD });
    expect(res.status).toBe(409);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await loginAs('a@example.com');
    const wrongPw = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@example.com', password: 'WrongPass999' });
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD });
    expect(wrongPw.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPw.body).toEqual(unknown.body);
  });

  it('/me needs a session and logout ends it', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);

    const agent = await loginAs('a@example.com');
    expect((await agent.get('/api/auth/me')).status).toBe(200);

    await agent.post('/api/auth/logout');
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});
