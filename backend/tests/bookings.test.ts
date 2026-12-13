import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, seedAdminUser, TestContext } from './helpers/testApp';

describe('Bookings & Cancellation Business Rules (TDD)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

  const futureIso = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

  const pastIso = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  async function createEvent(overrides: Record<string, unknown> = {}) {
    const res = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        name: 'TDD Concert',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 500,
        seatsAvailable: 10,
        ...overrides,
      });
    return res.body.event;
  }

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = seedAdminUser(ctx.db);

    const adminLogin = await request(ctx.app).post('/api/auth/login').send({
      email: admin.email,
      password: admin.password,
    });
    adminToken = adminLogin.body.token;

    const u1 = await request(ctx.app).post('/api/auth/register').send({
      name: 'User One',
      email: 'u1@stagepass.dev',
      password: 'Password123!',
    });
    userToken = u1.body.token;

    const u2 = await request(ctx.app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'u2@stagepass.dev',
      password: 'Password123!',
    });
    otherUserToken = u2.body.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores totalPrice snapshot, and decrements seatsAvailable', async () => {
      const event = await createEvent({ ticketPrice: 750, seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        eventId: event.id,
        tickets: 3,
        totalPrice: 2250,
        status: 'confirmed',
      });
      expect(bookRes.body.booking.bookedAt).toBeTypeOf('string');
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      // Even if admin updates ticketPrice later, booking retains totalPrice at time of booking
      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 1200 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(2250);
    });

    it('rejects invalid ticket counts (0, negative, decimal, > seatsAvailable) without changing seats', async () => {
      const event = await createEvent({ seatsAvailable: 5 });

      for (const badTickets of [0, -2, 1.5, 6]) {
        const res = await request(ctx.app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
        expect(res.body.error).toBeTruthy();
      }

      const eventCheck = await request(ctx.app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventCheck.body.event.seatsAvailable).toBe(5);
    });

    it('rejects booking an event whose dateTime has already passed', async () => {
      const pastEvent = await createEvent({ dateTime: pastIso(1), seatsAvailable: 20 });

      const res = await request(ctx.app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const e1 = await createEvent({ eventCode: 'ME-1', name: 'Concert A', ticketPrice: 400 });
      const e2 = await createEvent({ eventCode: 'ME-2', name: 'Concert B', ticketPrice: 600 });

      await request(ctx.app)
        .post(`/api/events/${e1.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${e2.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        eventCode: 'ME-1',
        eventName: 'Concert A',
        tickets: 2,
        totalPrice: 800,
        status: 'confirmed',
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seats, and rejects cancelling twice', async () => {
      const event = await createEvent({ seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.event.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect([400, 409]).toContain(secondCancel.status);

      const eventCheck = await request(ctx.app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventCheck.body.event.seatsAvailable).toBe(10);
    });

    it('forbids another user from cancelling someone else booking', async () => {
      const event = await createEvent({ seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      const otherCancel = await request(ctx.app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(otherCancel.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has started', async () => {
      const soonEvent = await createEvent({ dateTime: futureIso(2), seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${soonEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      // Simulate time passing / event start date now in the past
      ctx.db.prepare('UPDATE events SET date_time = ? WHERE id = ?').run(pastIso(1), soonEvent.id);

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
