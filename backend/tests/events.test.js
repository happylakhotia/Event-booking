import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import {
  app,
  asBearer,
  createTestEvent,
  createTestUser,
  resetDatabase,
} from './setup.js';

describe('Events API', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('blocks non-admin users from admin event routes with 403', async () => {
    const { token: userToken } = await createTestUser({ role: 'USER' });
    const ev = await createTestEvent();

    const createRes = await request(app)
      .post('/api/events')
      .set(asBearer(userToken))
      .send({
        eventCode: 'EVT-99',
        name: 'Blocked',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: '2027-07-01T19:00:00+05:30',
        ticketPrice: 500,
        seatsAvailable: 10,
      });
    expect(createRes.status).toBe(403);

    const updateRes = await request(app)
      .put(`/api/events/${ev.id}`)
      .set(asBearer(userToken))
      .send({ name: 'New Name' });
    expect(updateRes.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/events/${ev.id}`)
      .set(asBearer(userToken));
    expect(delRes.status).toBe(403);

    const addSeatsRes = await request(app)
      .post(`/api/events/${ev.id}/add-seats`)
      .set(asBearer(userToken))
      .send({ seats: 10 });
    expect(addSeatsRes.status).toBe(403);
  });

  it('creates an event, normalizes eventCode, and rejects duplicate eventCode on create and update (409)', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

    const res1 = await request(app)
      .post('/api/events')
      .set(asBearer(adminToken))
      .send({
        eventCode: '  abc1 ',
        name: 'Rock Night',
        venue: 'Mumbai Arena',
        category: 'CONCERT',
        startsAt: '2027-07-15T19:00:00+05:30',
        ticketPrice: 1499.5,
        seatsAvailable: 100,
      });

    expect(res1.status).toBe(201);
    expect(res1.body.data.eventCode).toBe('ABC1');
    expect(res1.body.data.ticketPrice).toBe('1499.50');

    const dupCreate = await request(app)
      .post('/api/events')
      .set(asBearer(adminToken))
      .send({
        eventCode: 'ABC1',
        name: 'Other Event',
        venue: 'Delhi',
        category: 'SPORTS',
        startsAt: '2027-08-01T19:00:00Z',
        ticketPrice: 999,
        seatsAvailable: 50,
      });
    expect(dupCreate.status).toBe(409);
    expect(dupCreate.body.error.code).toBe('EVENT_CODE_EXISTS');

    const res2 = await request(app)
      .post('/api/events')
      .set(asBearer(adminToken))
      .send({
        eventCode: 'XYZ2',
        name: 'Second Event',
        venue: 'Pune',
        category: 'THEATRE',
        startsAt: '2027-08-05T19:00:00Z',
        ticketPrice: 500,
        seatsAvailable: 50,
      });
    expect(res2.status).toBe(201);

    const dupUpdate = await request(app)
      .put(`/api/events/${res2.body.data.id}`)
      .set(asBearer(adminToken))
      .send({ eventCode: 'abc1' });
    expect(dupUpdate.status).toBe(409);
    expect(dupUpdate.body.error.code).toBe('EVENT_CODE_EXISTS');
  });

  it('rejects startsAt without timezone and invalid prices', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

    const noTz = await request(app)
      .post('/api/events')
      .set(asBearer(adminToken))
      .send({
        eventCode: 'NOTZ-1',
        name: 'No TZ',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: '2027-07-15T19:00:00',
        ticketPrice: 100,
        seatsAvailable: 10,
      });
    expect(noTz.status).toBe(400);

    const badDecimals = await request(app)
      .post('/api/events')
      .set(asBearer(adminToken))
      .send({
        eventCode: 'DEC-1',
        name: 'Bad Price',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: '2027-07-15T19:00:00Z',
        ticketPrice: 10.123,
        seatsAvailable: 10,
      });
    expect(badDecimals.status).toBe(400);
  });

  it('partial PUT update preserves omitted fields like seatsAvailable', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
    const ev = await createTestEvent({ seatsAvailable: 77, name: 'Original' });

    const res = await request(app)
      .put(`/api/events/${ev.id}`)
      .set(asBearer(adminToken))
      .send({ name: 'Renamed Event' });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Renamed Event');
    expect(res.body.data.seatsAvailable).toBe(77);
  });

  it('lists upcoming non-deleted events sorted by startsAt ascending', async () => {
    const { token: userToken } = await createTestUser();

    await createTestEvent({
      eventCode: 'PAST-1',
      startsAt: new Date(Date.now() - 86400000),
    });
    await createTestEvent({
      eventCode: 'DEL-1',
      startsAt: new Date(Date.now() + 86400000),
      deletedAt: new Date(),
    });
    await createTestEvent({
      eventCode: 'LATER-1',
      startsAt: new Date('2027-09-01T18:00:00Z'),
    });
    await createTestEvent({
      eventCode: 'SOONER-1',
      startsAt: new Date('2027-06-01T18:00:00Z'),
    });

    const res = await request(app)
      .get('/api/events')
      .set(asBearer(userToken));

    expect(res.status).toBe(200);
    expect(res.body.data.map((e) => e.eventCode)).toEqual(['SOONER-1', 'LATER-1']);
  });

  it('searches by each filter, combinations, validates ranges, and returns [] on no matches', async () => {
    const { token: userToken } = await createTestUser();

    await createTestEvent({
      eventCode: 'SRCH-1',
      name: 'Midnight Symphony',
      venue: 'Jio World Garden, Mumbai',
      category: 'CONCERT',
      startsAt: new Date('2027-05-10T18:00:00Z'),
      ticketPrice: '2500.00',
    });
    await createTestEvent({
      eventCode: 'SRCH-2',
      name: 'Tech Conference',
      venue: 'KTPO, Bengaluru',
      category: 'CONFERENCE',
      startsAt: new Date('2027-06-20T10:00:00Z'),
      ticketPrice: '4500.00',
    });
    await createTestEvent({
      eventCode: 'SRCH-PAST',
      name: 'Midnight Past',
      venue: 'Mumbai',
      category: 'CONCERT',
      startsAt: new Date('2024-01-01T10:00:00Z'),
      ticketPrice: '500.00',
    });

    const byName = await request(app)
      .get('/api/events/search?name=midnight')
      .set(asBearer(userToken));
    expect(byName.status).toBe(200);
    expect(byName.body.data.map((e) => e.eventCode)).toEqual(['SRCH-1']);

    const byVenueCat = await request(app)
      .get('/api/events/search?venue=bengaluru&category=conference')
      .set(asBearer(userToken));
    expect(byVenueCat.status).toBe(200);
    expect(byVenueCat.body.data.map((e) => e.eventCode)).toEqual(['SRCH-2']);

    const byDateAndPrice = await request(app)
      .get('/api/events/search?from=2027-05-10&to=2027-05-10&minPrice=2000&maxPrice=3000')
      .set(asBearer(userToken));
    expect(byDateAndPrice.status).toBe(200);
    expect(byDateAndPrice.body.data.map((e) => e.eventCode)).toEqual(['SRCH-1']);

    const noMatch = await request(app)
      .get('/api/events/search?name=nonexistent')
      .set(asBearer(userToken));
    expect(noMatch.status).toBe(200);
    expect(noMatch.body.data).toEqual([]);

    const badDates = await request(app)
      .get('/api/events/search?from=2027-06-01&to=2027-05-01')
      .set(asBearer(userToken));
    expect(badDates.status).toBe(400);

    const badPrices = await request(app)
      .get('/api/events/search?minPrice=5000&maxPrice=1000')
      .set(asBearer(userToken));
    expect(badPrices.status).toBe(400);
  });

  it('blocks soft delete when upcoming event has confirmed bookings, allows after cancellation, and keeps eventCode reserved', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
    const { token: userToken } = await createTestUser({ role: 'USER' });

    const ev = await createTestEvent({
      eventCode: 'LOCK-1',
      seatsAvailable: 10,
    });

    const bookRes = await request(app)
      .post(`/api/events/${ev.id}/book`)
      .set(asBearer(userToken))
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    const blockedDel = await request(app)
      .delete(`/api/events/${ev.id}`)
      .set(asBearer(adminToken));
    expect(blockedDel.status).toBe(409);
    expect(blockedDel.body.error.code).toBe('EVENT_HAS_BOOKINGS');

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.data.id}/cancel`)
      .set(asBearer(userToken));
    expect(cancelRes.status).toBe(200);

    const okDel = await request(app)
      .delete(`/api/events/${ev.id}`)
      .set(asBearer(adminToken));
    expect(okDel.status).toBe(204);

    // Deleted event returns 404 on update, add-seats, book
    const updDeleted = await request(app)
      .put(`/api/events/${ev.id}`)
      .set(asBearer(adminToken))
      .send({ name: 'Ghost' });
    expect(updDeleted.status).toBe(404);

    const seatsDeleted = await request(app)
      .post(`/api/events/${ev.id}/add-seats`)
      .set(asBearer(adminToken))
      .send({ seats: 10 });
    expect(seatsDeleted.status).toBe(404);

    const bookDeleted = await request(app)
      .post(`/api/events/${ev.id}/book`)
      .set(asBearer(userToken))
      .send({ tickets: 1 });
    expect(bookDeleted.status).toBe(404);

    // Booking history remains intact and eventCode stays reserved
    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set(asBearer(userToken));
    expect(myBookings.body.data).toHaveLength(1);
    expect(myBookings.body.data[0].event.eventCode).toBe('LOCK-1');

    const reuseCode = await request(app)
      .post('/api/events')
      .set(asBearer(adminToken))
      .send({
        eventCode: 'LOCK-1',
        name: 'Reuse',
        venue: 'Arena',
        category: 'CONCERT',
        startsAt: '2027-09-01T19:00:00Z',
        ticketPrice: 100,
        seatsAvailable: 10,
      });
    expect(reuseCode.status).toBe(409);

    const dbEvent = await prisma.event.findUnique({ where: { id: ev.id } });
    expect(dbEvent.deletedAt).not.toBeNull();
  });

  it('adds seats atomically and rejects invalid seat counts', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
    const ev = await createTestEvent({ seatsAvailable: 5 });

    const invalid = await request(app)
      .post(`/api/events/${ev.id}/add-seats`)
      .set(asBearer(adminToken))
      .send({ seats: 0 });
    expect(invalid.status).toBe(400);

    const ok = await request(app)
      .post(`/api/events/${ev.id}/add-seats`)
      .set(asBearer(adminToken))
      .send({ seats: 25 });
    expect(ok.status).toBe(200);
    expect(ok.body.data.seatsAvailable).toBe(30);
  });
});

