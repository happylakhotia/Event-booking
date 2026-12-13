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

describe('Bookings & Cancellation API', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('rejects all invalid ticket values without changing seatsAvailable', async () => {
    const { token } = await createTestUser();
    const ev = await createTestEvent({ seatsAvailable: 10 });

    const invalidPayloads = [
      { tickets: 0 },
      { tickets: -1 },
      { tickets: 1.5 },
      { tickets: '2' },
      { tickets: null },
      {},
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app)
        .post(`/api/events/${ev.id}/book`)
        .set(asBearer(token))
        .send(payload);
      expect(res.status).toBe(400);
    }

    const after = await prisma.event.findUnique({ where: { id: ev.id } });
    expect(after.seatsAvailable).toBe(10);
  });

  it('fails to book a past event with 409', async () => {
    const { token } = await createTestUser();
    const pastEvent = await createTestEvent({
      startsAt: new Date(Date.now() - 60 * 60 * 1000),
      seatsAvailable: 10,
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set(asBearer(token))
      .send({ tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('snapshots unitPrice and totalPrice at booking time even if ticketPrice is updated later', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
    const { token: userToken } = await createTestUser({ role: 'USER' });

    const ev = await createTestEvent({
      ticketPrice: '499.00',
      seatsAvailable: 10,
    });

    const bookRes = await request(app)
      .post(`/api/events/${ev.id}/book`)
      .set(asBearer(userToken))
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.unitPrice).toBe('499.00');
    expect(bookRes.body.data.totalPrice).toBe('1497.00');

    const updRes = await request(app)
      .put(`/api/events/${ev.id}`)
      .set(asBearer(adminToken))
      .send({ ticketPrice: 999 });
    expect(updRes.status).toBe(200);

    const myRes = await request(app)
      .get('/api/bookings/me')
      .set(asBearer(userToken));
    expect(myRes.status).toBe(200);
    expect(myRes.body.data[0].unitPrice).toBe('499.00');
    expect(myRes.body.data[0].totalPrice).toBe('1497.00');
  });

  it('lists only caller bookings newest first and enforces cancellation ownership (even for admin) & idempotency', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
    const { token: user1Token } = await createTestUser({ role: 'USER' });
    const { token: user2Token } = await createTestUser({ role: 'USER' });

    const ev1 = await createTestEvent({ eventCode: 'BKG-1', seatsAvailable: 10 });
    const ev2 = await createTestEvent({ eventCode: 'BKG-2', seatsAvailable: 10 });

    const b1 = await request(app)
      .post(`/api/events/${ev1.id}/book`)
      .set(asBearer(user1Token))
      .send({ tickets: 2 });
    const b2 = await request(app)
      .post(`/api/events/${ev2.id}/book`)
      .set(asBearer(user1Token))
      .send({ tickets: 1 });
    await request(app)
      .post(`/api/events/${ev2.id}/book`)
      .set(asBearer(user2Token))
      .send({ tickets: 3 });

    const meRes = await request(app)
      .get('/api/bookings/me')
      .set(asBearer(user1Token));
    expect(meRes.status).toBe(200);
    expect(meRes.body.data).toHaveLength(2);
    expect(meRes.body.data[0].id).toBe(b2.body.data.id);
    expect(meRes.body.data[1].id).toBe(b1.body.data.id);
    expect(meRes.body.data[0].event.eventCode).toBe('BKG-2');

    // Another user and even admin cannot cancel user1's booking
    const otherCancel = await request(app)
      .post(`/api/bookings/${b1.body.data.id}/cancel`)
      .set(asBearer(user2Token));
    expect(otherCancel.status).toBe(403);

    const adminCancel = await request(app)
      .post(`/api/bookings/${b1.body.data.id}/cancel`)
      .set(asBearer(adminToken));
    expect(adminCancel.status).toBe(403);

    // Owner cancels -> returns 2 seats
    const okCancel = await request(app)
      .post(`/api/bookings/${b1.body.data.id}/cancel`)
      .set(asBearer(user1Token));
    expect(okCancel.status).toBe(200);
    expect(okCancel.body.data.status).toBe('CANCELLED');
    expect(okCancel.body.data.cancelledAt).not.toBeNull();

    const ev1After = await prisma.event.findUnique({ where: { id: ev1.id } });
    expect(ev1After.seatsAvailable).toBe(10);

    // Second cancel fails with 409
    const secondCancel = await request(app)
      .post(`/api/bookings/${b1.body.data.id}/cancel`)
      .set(asBearer(user1Token));
    expect(secondCancel.status).toBe(409);
    expect(secondCancel.body.error.code).toBe('ALREADY_CANCELLED');
  });

  it('prevents cancelling a booking once the event has started', async () => {
    const { user } = await createTestUser();
    const { token } = await createTestUser();
    const pastEvent = await createTestEvent({
      startsAt: new Date(Date.now() - 10000),
      seatsAvailable: 5,
    });

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: pastEvent.id,
        tickets: 1,
        unitPrice: pastEvent.ticketPrice,
        totalPrice: pastEvent.ticketPrice,
      },
    });

    // Ensure the owner token is used
    const { signToken } = await import('../src/lib/jwt.js');
    const ownerToken = signToken(user.id);

    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set(asBearer(ownerToken));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect(token).toBeTruthy();
  });
});

