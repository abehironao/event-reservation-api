import { Event } from '../src/domain/event';
import { PrismaEventRepository } from '../src/infrastructure/prisma/prisma-event-repository';
import { createPrismaClient } from '../src/infrastructure/prisma/client';

/** Sample events whose reservations are open now. */
const main = async () => {
  const prisma = createPrismaClient(process.env.DATABASE_URL!);
  const events = new PrismaEventRepository(prisma);
  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const at = (days: number, hours = 0) => new Date(now + days * day + hours * 60 * 60 * 1000);

  const samples = [
    { title: 'TypeScript Meetup #1', capacity: 30, startDay: 14 },
    { title: 'Hono Hands-on Workshop', capacity: 10, startDay: 7 },
    { title: 'Small Study Group', capacity: 3, startDay: 3 },
  ];

  for (const s of samples) {
    await events.save(
      Event.create({
        title: s.title,
        description: null,
        capacity: s.capacity,
        reservationOpensAt: at(-1),
        reservationClosesAt: at(s.startDay - 1),
        startsAt: at(s.startDay, 1),
        endsAt: at(s.startDay, 3),
      }),
    );
  }

  console.log(`Created ${samples.length} events`);
  await prisma.$disconnect();
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
