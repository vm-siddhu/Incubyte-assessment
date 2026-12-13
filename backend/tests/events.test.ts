import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, seedAdminUser, TestContext } from './helpers/testApp';

describe('Events & Search API (TDD)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  const futureIso = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

  const pastIso = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = seedAdminUser(ctx.db);

    const adminLogin = await request(ctx.app).post('/api/auth/login').send({
      email: admin.email,
      password: admin.password,
    });
    adminToken = adminLogin.body.token;

    const userReg = await request(ctx.app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@stagepass.dev',
      password: 'UserPass123!',
    });
    userToken = userReg.body.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events', () => {
    it('allows an admin to create a new event', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2027-01',
          name: 'Software Craft Summit',
          venue: 'Pune Convention Center',
          category: 'conference',
          dateTime: futureIso(10),
          ticketPrice: 1499,
          seatsAvailable: 120,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2027-01',
        name: 'Software Craft Summit',
        venue: 'Pune Convention Center',
        category: 'conference',
        ticketPrice: 1499,
        seatsAvailable: 120,
      });
      expect(res.body.event.id).toBeTypeOf('string');
    });

    it('rejects non-admin users with 403 Forbidden', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONC-01',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 500,
          seatsAvailable: 50,
        });

      expect(res.status).toBe(403);
    });

    it('rejects duplicate event codes with 409 Conflict', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DUP-100',
          name: 'First Event',
          venue: 'Hall A',
          category: 'conference',
          dateTime: futureIso(5),
          ticketPrice: 100,
          seatsAvailable: 20,
        });

      const dupRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'dup-100',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'sports',
          dateTime: futureIso(8),
          ticketPrice: 200,
          seatsAvailable: 40,
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code/i);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted by dateTime ascending', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Concert',
          venue: 'Old Stadium',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 300,
          seatsAvailable: 10,
        });

      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UP-LATER',
          name: 'Later Theatre',
          venue: 'Grand Theatre',
          category: 'theatre',
          dateTime: futureIso(15),
          ticketPrice: 800,
          seatsAvailable: 60,
        });

      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UP-SOON',
          name: 'Soon Sports',
          venue: 'City Arena',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: 450,
          seatsAvailable: 100,
        });

      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('UP-SOON');
      expect(res.body.events[1].eventCode).toBe('UP-LATER');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const seedEvents = [
        {
          eventCode: 'CONC-MUM',
          name: 'Indie Acoustic Night',
          venue: 'Mumbai Dome',
          category: 'concert',
          dateTime: futureIso(4),
          ticketPrice: 600,
          seatsAvailable: 80,
        },
        {
          eventCode: 'CONF-PUN',
          name: 'TypeScript & TDD Conf',
          venue: 'Pune Tech Park',
          category: 'conference',
          dateTime: futureIso(12),
          ticketPrice: 2500,
          seatsAvailable: 150,
        },
        {
          eventCode: 'SPRT-BLR',
          name: 'Premier Cricket Finals',
          venue: 'Bengaluru Stadium',
          category: 'sports',
          dateTime: futureIso(25),
          ticketPrice: 1200,
          seatsAvailable: 300,
        },
      ];

      for (const evt of seedEvents) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name, venue, and category', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search')
        .query({ name: 'Acoustic' })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('CONC-MUM');

      const byVenue = await request(ctx.app)
        .get('/api/events/search')
        .query({ venue: 'Pune' })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('CONF-PUN');

      const byCategory = await request(ctx.app)
        .get('/api/events/search')
        .query({ category: 'sports' })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('SPRT-BLR');
    });

    it('filters by price range and date range', async () => {
      const byPrice = await request(ctx.app)
        .get('/api/events/search')
        .query({ minPrice: 700, maxPrice: 1500 })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('SPRT-BLR');

      const byDate = await request(ctx.app)
        .get('/api/events/search')
        .query({ startDate: futureIso(1), endDate: futureIso(15) })
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.events).toHaveLength(2);
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    it('allows admin to update an event while enforcing unique eventCode', async () => {
      const e1 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Event One',
          venue: 'Venue One',
          category: 'theatre',
          dateTime: futureIso(6),
          ticketPrice: 400,
          seatsAvailable: 40,
        });

      const e2 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2',
          name: 'Event Two',
          venue: 'Venue Two',
          category: 'concert',
          dateTime: futureIso(7),
          ticketPrice: 500,
          seatsAvailable: 50,
        });

      const conflictUpdate = await request(ctx.app)
        .put(`/api/events/${e2.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1' });
      expect(conflictUpdate.status).toBe(409);

      const okUpdate = await request(ctx.app)
        .put(`/api/events/${e1.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1', name: 'Event One Updated', ticketPrice: 450 });
      expect(okUpdate.status).toBe(200);
      expect(okUpdate.body.event.name).toBe('Event One Updated');
      expect(okUpdate.body.event.ticketPrice).toBe(450);
    });

    it('allows admin to add seats and rejects invalid seat counts or non-admin users', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SEAT-01',
          name: 'Seat Test Event',
          venue: 'Hall',
          category: 'conference',
          dateTime: futureIso(10),
          ticketPrice: 100,
          seatsAvailable: 20,
        });
      const eventId = created.body.event.id;

      const userAttempt = await request(ctx.app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(userAttempt.status).toBe(403);

      const invalidAttempt = await request(ctx.app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: -5 });
      expect(invalidAttempt.status).toBe(400);

      const addRes = await request(ctx.app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(addRes.status).toBe(200);
      expect(addRes.body.event.seatsAvailable).toBe(70);
    });

    it('allows admin to delete an event and blocks non-admin', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-01',
          name: 'Delete Me',
          venue: 'Hall',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 250,
          seatsAvailable: 30,
        });
      const eventId = created.body.event.id;

      const userDel = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      const adminDel = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDel.status).toBe(200);

      const missingDel = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingDel.status).toBe(404);
    });
  });
});
