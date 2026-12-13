import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

const BCRYPT_COST = 12;

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env before seeding');
  }

  const adminPasswordHash = await bcrypt.hash(adminPassword, BCRYPT_COST);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: 'Admin User',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
    create: {
      name: 'Admin User',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const testUserPasswordHash = await bcrypt.hash('TestUserPass123!', BCRYPT_COST);

  await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {
      name: 'Standard User',
      passwordHash: testUserPasswordHash,
      role: 'USER',
    },
    create: {
      name: 'Standard User',
      email: 'user@example.com',
      passwordHash: testUserPasswordHash,
      role: 'USER',
    },
  });

  const seedEvents = [
    {
      eventCode: 'EVT-CON-01',
      name: 'Midnight Symphony Live',
      venue: 'Jio World Garden, Mumbai',
      category: 'CONCERT',
      startsAt: new Date('2027-04-18T19:30:00+05:30'),
      ticketPrice: '2499.00',
      seatsAvailable: 120,
    },
    {
      eventCode: 'EVT-CNF-02',
      name: 'Cloud Builders Summit 2027',
      venue: 'KTPO Convention Centre, Bengaluru',
      category: 'CONFERENCE',
      startsAt: new Date('2027-05-14T09:30:00+05:30'),
      ticketPrice: '4999.00',
      seatsAvailable: 1,
    },
    {
      eventCode: 'EVT-SPT-03',
      name: 'Mumbai vs Bengaluru Night Clash',
      venue: 'Wankhede Stadium, Mumbai',
      category: 'SPORTS',
      startsAt: new Date('2027-05-23T19:30:00+05:30'),
      ticketPrice: '3200.00',
      seatsAvailable: 250,
    },
    {
      eventCode: 'EVT-THT-04',
      name: 'The Last Monsoon',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'THEATRE',
      startsAt: new Date('2027-06-05T18:00:00+05:30'),
      ticketPrice: '850.00',
      seatsAvailable: 45,
    },
    {
      eventCode: 'EVT-OTH-05',
      name: 'Indie Makers Night Market',
      venue: 'Mehboob Studio, Mumbai',
      category: 'OTHER',
      startsAt: new Date('2027-06-19T17:00:00+05:30'),
      ticketPrice: '499.00',
      seatsAvailable: 80,
    },
    {
      eventCode: 'EVT-PST-06',
      name: 'Opening Gala Encore (Past)',
      venue: 'NCPA Tata Theatre, Mumbai',
      category: 'CONCERT',
      startsAt: new Date('2025-01-15T19:00:00+05:30'),
      ticketPrice: '1500.00',
      seatsAvailable: 30,
    },
  ];

  for (const ev of seedEvents) {
    await prisma.event.upsert({
      where: { eventCode: ev.eventCode },
      update: {
        name: ev.name,
        venue: ev.venue,
        category: ev.category,
        startsAt: ev.startsAt,
        ticketPrice: ev.ticketPrice,
        seatsAvailable: ev.seatsAvailable,
        deletedAt: null,
      },
      create: ev,
    });
  }

  console.log('Seed completed: admin, standard user, and 6 events upserted.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

