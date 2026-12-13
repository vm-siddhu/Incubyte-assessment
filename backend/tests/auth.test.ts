import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, seedAdminUser, TestContext } from './helpers/testApp';

describe('Authentication API (TDD)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without exposing passwordHash', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice Craft',
        email: 'Alice@Example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Craft',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const dupRes = await request(ctx.app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'Password123!',
      });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/already/i);
    });

    it('always assigns USER role even if client passes role ADMIN', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });

    it('validates required registration fields and rejects invalid payloads with 400', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeTruthy();
    });
  });

  describe('POST /api/auth/login', () => {
    it('authenticates an existing user and returns a valid JWT token', async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Bob Builder',
        email: 'bob@example.com',
        password: 'Password123!',
      });

      const loginRes = await request(ctx.app).post('/api/auth/login').send({
        email: 'BOB@example.com',
        password: 'Password123!',
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTypeOf('string');
      expect(loginRes.body.user).toMatchObject({
        name: 'Bob Builder',
        email: 'bob@example.com',
        role: 'USER',
      });
    });

    it('authenticates a seeded admin user with ADMIN role', async () => {
      const admin = seedAdminUser(ctx.db);

      const loginRes = await request(ctx.app).post('/api/auth/login').send({
        email: admin.email,
        password: admin.password,
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.role).toBe('ADMIN');
    });

    it('rejects wrong password with 401 Unauthorized', async () => {
      await request(ctx.app).post('/api/auth/register').send({
        name: 'Bob Builder',
        email: 'bob@example.com',
        password: 'Password123!',
      });

      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects unknown email with 401 Unauthorized', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({
        email: 'missing@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('JWT protection middleware', () => {
    it('rejects unauthenticated access to protected routes with 401', async () => {
      const res = await request(ctx.app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects malformed or tampered bearer tokens with 401', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });
  });
});
