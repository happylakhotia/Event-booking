import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, createTestUser, resetDatabase } from './setup.js';

describe('Auth API', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('registers a new user, ignores role in body, and never exposes passwordHash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Aarav Mehta',
        email: '  AARAV@Example.COM ',
        password: 'StrongPassword123',
        role: 'ADMIN',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user.email).toBe('aarav@example.com');
    expect(res.body.data.user.role).toBe('USER');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'DUP@example.com',
      password: 'Password123!',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_EXISTS');
  });

  it('rejects passwords shorter than 8 bytes or longer than 72 bytes', async () => {
    const shortRes = await request(app).post('/api/auth/register').send({
      name: 'Short Pass',
      email: 'short@example.com',
      password: '1234567',
    });
    expect(shortRes.status).toBe(400);

    const longRes = await request(app).post('/api/auth/register').send({
      name: 'Long Pass',
      email: 'long@example.com',
      password: 'a'.repeat(73),
    });
    expect(longRes.status).toBe(400);
  });

  it('logs in with valid credentials and returns identical 401 for unknown email or wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Meera Nair',
      email: 'meera@example.com',
      password: 'Password123!',
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'MEERA@example.com',
      password: 'Password123!',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTypeOf('string');
    expect(okRes.body.data.user.passwordHash).toBeUndefined();

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'meera@example.com',
      password: 'WrongPassword!',
    });
    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'WrongPassword!',
    });

    expect(wrongPass.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPass.body.error.message).toBe(unknownEmail.body.error.message);
  });

  it('returns 401 when protected routes are called without a valid token', async () => {
    const res1 = await request(app).get('/api/events');
    expect(res1.status).toBe(401);

    const res2 = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', 'Bearer invalid-token');
    expect(res2.status).toBe(401);
  });

  it('returns 400 on malformed JSON', async () => {
    const { token } = await createTestUser();
    const res = await request(app)
      .post('/api/auth/login')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

