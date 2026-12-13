import 'dotenv/config';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll } from 'vitest';
import { createApp } from '../src/app.js';
import { signToken } from '../src/lib/jwt.js';
import { prisma } from '../src/lib/prisma.js';

export const app = createApp();

export async function resetDatabase() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Booking", "Event", "User" RESTART IDENTITY CASCADE'
  );
}

export async function createTestUser({
  name = 'Test User',
  email = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`,
  password = 'Password123!',
  role = 'USER',
} = {}) {
  const passwordHash = await bcrypt.hash(password, 4);
  const user = await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
    },
  });
  const token = signToken(user.id);
  return { user, token, password };
}

export async function createTestEvent(overrides = {}) {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return prisma.event.create({
    data: {
      eventCode: `EVT-${suffix}`,
      name: 'Sample Concert',
      venue: 'Main Arena, Mumbai',
      category: 'CONCERT',
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: '1000.00',
      seatsAvailable: 20,
      ...overrides,
    },
  });
}

export function asBearer(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function apiRequest() {
  return request(app);
}

afterAll(async () => {
  await prisma.$disconnect();
});

