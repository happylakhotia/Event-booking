export function serializeMoney(value) {
  if (value === null || value === undefined) return '0.00';
  if (typeof value === 'object' && typeof value.toFixed === 'function') {
    return value.toFixed(2);
  }
  return Number(value).toFixed(2);
}

export function serializeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt:
      user.createdAt instanceof Date
        ? user.createdAt.toISOString()
        : user.createdAt,
  };
}

export function serializeEvent(event) {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt:
      event.startsAt instanceof Date
        ? event.startsAt.toISOString()
        : event.startsAt,
    ticketPrice: serializeMoney(event.ticketPrice),
    seatsAvailable: event.seatsAvailable,
    createdAt:
      event.createdAt instanceof Date
        ? event.createdAt.toISOString()
        : event.createdAt,
    updatedAt:
      event.updatedAt instanceof Date
        ? event.updatedAt.toISOString()
        : event.updatedAt,
  };
}

export function serializeBooking(booking) {
  const result = {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPrice: serializeMoney(booking.unitPrice),
    totalPrice: serializeMoney(booking.totalPrice),
    status: booking.status,
    bookedAt:
      booking.bookedAt instanceof Date
        ? booking.bookedAt.toISOString()
        : booking.bookedAt,
    cancelledAt: booking.cancelledAt
      ? booking.cancelledAt instanceof Date
        ? booking.cancelledAt.toISOString()
        : booking.cancelledAt
      : null,
  };

  if (booking.event) {
    result.event = {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      venue: booking.event.venue,
      startsAt:
        booking.event.startsAt instanceof Date
          ? booking.event.startsAt.toISOString()
          : booking.event.startsAt,
    };
  }

  return result;
}

