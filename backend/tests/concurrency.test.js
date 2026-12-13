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

describe('Concurrency Guarantees', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('10 seats, 50 parallel requests for 1 ticket: exactly 10 succeed (201), 40 fail (409), 0 seats left', async () => {
    const { token } = await createTestUser();
    const ev = await createTestEvent({ seatsAvailable: 10 });

    const responses = await Promise.all(
      Array.from({ length: 50 }, () =>
        request(app)
          .post(`/api/events/${ev.id}/book`)
          .set(asBearer(token))
          .send({ tickets: 1 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(10);
    expect(conflicts).toHaveLength(40);

    const updatedEvent = await prisma.event.findUnique({ where: { id: ev.id } });
    expect(updatedEvent.seatsAvailable).toBe(0);

    const bookingCount = await prisma.booking.count({ where: { eventId: ev.id } });
    expect(bookingCount).toBe(10);
  });

  it('5 seats, 10 parallel requests for 2 tickets: exactly 2 succeed, 1 seat remains', async () => {
    const { token } = await createTestUser();
    const ev = await createTestEvent({ seatsAvailable: 5 });

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/events/${ev.id}/book`)
          .set(asBearer(token))
          .send({ tickets: 2 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(2);
    expect(conflicts).toHaveLength(8);

    const updatedEvent = await prisma.event.findUnique({ where: { id: ev.id } });
    expect(updatedEvent.seatsAvailable).toBe(1);
  });

  it('10 parallel cancels of one booking: exactly 1 succeeds, seats return once', async () => {
    const { token } = await createTestUser();
    const ev = await createTestEvent({ seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${ev.id}/book`)
      .set(asBearer(token))
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);

    const bookingId = bookRes.body.data.id;

    const cancelResponses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set(asBearer(token))
      )
    );

    const successes = cancelResponses.filter((r) => r.status === 200);
    const conflicts = cancelResponses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(9);

    const updatedEvent = await prisma.event.findUnique({ where: { id: ev.id } });
    expect(updatedEvent.seatsAvailable).toBe(10);
  });

  it('10 parallel creates with the same eventCode: exactly 1 succeeds', async () => {
    const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

    const responses = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        request(app)
          .post('/api/events')
          .set(asBearer(adminToken))
          .send({
            eventCode: idx % 2 === 0 ? 'RACE-CODE' : 'race-code',
            name: `Race Event ${idx}`,
            venue: 'Mumbai',
            category: 'CONCERT',
            startsAt: '2027-10-01T19:00:00Z',
            ticketPrice: 500,
            seatsAvailable: 100,
          })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(9);
  });
});

