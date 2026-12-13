import { prisma } from '../../lib/prisma.js';
import { cache } from '../../lib/redis.js';
import { AppError } from '../../utils/AppError.js';
import { serializeEvent } from '../../utils/serialize.js';

const EVENTS_CACHE_TTL_SECONDS = 60;

function parseBoundaryDate(value, isEnd) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${isEnd ? '23:59:59.999Z' : '00:00:00.000Z'}`);
  }
  return new Date(value);
}

function filterUpcoming(events, now) {
  return events.filter((ev) => new Date(ev.startsAt).getTime() > now.getTime());
}

function buildSearchCacheKey(version, filters) {
  const sortedEntries = Object.entries(filters)
    .filter(([, value]) => value !== undefined && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  return `events:v${version}:search:${JSON.stringify(sortedEntries)}`;
}

export async function createEvent(input) {
  try {
    const event = await prisma.event.create({
      data: {
        eventCode: input.eventCode,
        name: input.name,
        venue: input.venue,
        category: input.category,
        startsAt: new Date(input.startsAt),
        ticketPrice: input.ticketPrice.toFixed(2),
        seatsAvailable: input.seatsAvailable,
      },
    });
    await cache.bumpVersion('events');
    return serializeEvent(event);
  } catch (err) {
    if (err?.code === 'P2002') {
      throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this code already exists');
    }
    throw err;
  }
}

export async function listUpcomingEvents() {
  const now = new Date();
  const version = await cache.getVersion('events');
  const cacheKey = `events:v${version}:upcoming`;
  const cached = await cache.get(cacheKey);
  if (Array.isArray(cached)) {
    return filterUpcoming(cached, now);
  }

  const events = await prisma.event.findMany({
    where: {
      deletedAt: null,
      startsAt: { gt: now },
    },
    orderBy: { startsAt: 'asc' },
  });
  const serialized = events.map(serializeEvent);
  await cache.set(cacheKey, serialized, EVENTS_CACHE_TTL_SECONDS);
  return serialized;
}

export async function searchEvents(filters) {
  const now = new Date();
  const version = await cache.getVersion('events');
  const cacheKey = buildSearchCacheKey(version, filters);
  const cached = await cache.get(cacheKey);
  if (Array.isArray(cached)) {
    return filterUpcoming(cached, now);
  }

  const andConditions = [{ deletedAt: null }, { startsAt: { gt: now } }];

  if (filters.name) {
    andConditions.push({
      name: { contains: filters.name, mode: 'insensitive' },
    });
  }

  if (filters.venue) {
    andConditions.push({
      venue: { contains: filters.venue, mode: 'insensitive' },
    });
  }

  if (filters.category) {
    andConditions.push({ category: filters.category });
  }

  if (filters.from) {
    andConditions.push({
      startsAt: { gte: parseBoundaryDate(filters.from, false) },
    });
  }

  if (filters.to) {
    andConditions.push({
      startsAt: { lte: parseBoundaryDate(filters.to, true) },
    });
  }

  if (filters.minPrice !== undefined) {
    andConditions.push({
      ticketPrice: { gte: filters.minPrice.toFixed(2) },
    });
  }

  if (filters.maxPrice !== undefined) {
    andConditions.push({
      ticketPrice: { lte: filters.maxPrice.toFixed(2) },
    });
  }

  const events = await prisma.event.findMany({
    where: { AND: andConditions },
    orderBy: { startsAt: 'asc' },
  });

  const serialized = events.map(serializeEvent);
  await cache.set(cacheKey, serialized, EVENTS_CACHE_TTL_SECONDS);
  return serialized;
}

export async function updateEvent(eventId, updates) {
  const data = {};
  if (updates.eventCode !== undefined) data.eventCode = updates.eventCode;
  if (updates.name !== undefined) data.name = updates.name;
  if (updates.venue !== undefined) data.venue = updates.venue;
  if (updates.category !== undefined) data.category = updates.category;
  if (updates.startsAt !== undefined) data.startsAt = new Date(updates.startsAt);
  if (updates.ticketPrice !== undefined) data.ticketPrice = updates.ticketPrice.toFixed(2);
  if (updates.seatsAvailable !== undefined) data.seatsAvailable = updates.seatsAvailable;

  try {
    const result = await prisma.event.updateMany({
      where: { id: eventId, deletedAt: null },
      data,
    });

    if (result.count === 0) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    const updated = await prisma.event.findUniqueOrThrow({
      where: { id: eventId },
    });
    await cache.bumpVersion('events');
    return serializeEvent(updated);
  } catch (err) {
    if (err?.code === 'P2002') {
      throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this code already exists');
    }
    throw err;
  }
}

export async function softDeleteEvent(eventId) {
  await prisma.$transaction(
    async (tx) => {
      const rows = await tx.$queryRaw`
        SELECT id, "startsAt", "deletedAt"
        FROM "Event"
        WHERE id = ${eventId}
        FOR UPDATE
      `;

      const event = rows[0];
      if (!event || event.deletedAt !== null) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
      }

      const now = new Date();
      if (new Date(event.startsAt) > now) {
        const confirmedCount = await tx.booking.count({
          where: { eventId, status: 'CONFIRMED' },
        });
        if (confirmedCount > 0) {
          throw new AppError(
            409,
            'EVENT_HAS_BOOKINGS',
            'Cannot delete an upcoming event with confirmed bookings'
          );
        }
      }

      await tx.event.update({
        where: { id: eventId },
        data: { deletedAt: now },
      });
    },
    { maxWait: 15000, timeout: 10000 }
  );

  await cache.bumpVersion('events');
}

export async function addSeatsToEvent(eventId, seats) {
  const result = await prisma.event.updateMany({
    where: { id: eventId, deletedAt: null },
    data: { seatsAvailable: { increment: seats } },
  });

  if (result.count === 0) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  }

  const updated = await prisma.event.findUniqueOrThrow({
    where: { id: eventId },
  });
  await cache.bumpVersion('events');
  return serializeEvent(updated);
}
