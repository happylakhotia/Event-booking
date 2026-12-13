import { prisma } from '../../lib/prisma.js';
import { cache } from '../../lib/redis.js';
import { AppError } from '../../utils/AppError.js';
import { serializeBooking } from '../../utils/serialize.js';

export async function createBooking({ userId, eventId, tickets }) {
  const booking = await prisma.$transaction(
    async (tx) => {
      const now = new Date();

      const result = await tx.event.updateMany({
        where: {
          id: eventId,
          deletedAt: null,
          startsAt: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: { seatsAvailable: { decrement: tickets } },
      });

      if (result.count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event || event.deletedAt) {
          throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
        }
        if (event.startsAt <= now) {
          throw new AppError(409, 'EVENT_ALREADY_STARTED', 'Cannot book a past event');
        }
        throw new AppError(409, 'NOT_ENOUGH_SEATS', 'Not enough seats available');
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          unitPrice: event.ticketPrice,
          totalPrice: event.ticketPrice.mul(tickets),
        },
        include: { event: true },
      });
    },
    { maxWait: 40000, timeout: 15000 }
  );

  await cache.bumpVersion('events');
  return serializeBooking(booking);
}

export async function listMyBookings(userId) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });

  return bookings.map(serializeBooking);
}

export async function cancelUserBooking({ bookingId, userId }) {
  const updatedBooking = await prisma.$transaction(
    async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
      });

      if (!booking) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }

      if (booking.userId !== userId) {
        throw new AppError(403, 'FORBIDDEN', 'You cannot cancel another user’s booking');
      }

      await tx.$queryRaw`
        SELECT id FROM "Event" WHERE id = ${booking.eventId} FOR UPDATE
      `;

      const event = await tx.event.findUniqueOrThrow({
        where: { id: booking.eventId },
      });

      const now = new Date();
      if (event.startsAt <= now) {
        throw new AppError(
          409,
          'EVENT_ALREADY_STARTED',
          'Cannot cancel a booking after the event has started'
        );
      }

      const updated = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', cancelledAt: now },
      });

      if (updated.count === 0) {
        throw new AppError(409, 'ALREADY_CANCELLED', 'Booking is already cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    },
    { maxWait: 40000, timeout: 15000 }
  );

  await cache.bumpVersion('events');
  return serializeBooking(updatedBooking);
}

