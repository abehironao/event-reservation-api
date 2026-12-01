import type { EventRepository } from '../../application/ports';
import { Event } from '../../domain/event';
import type { Event as EventRow } from '../../generated/prisma/client';
import type { Db } from './client';

const toDomain = (row: EventRow): Event =>
  Event.reconstruct({
    id: row.id,
    title: row.title,
    description: row.description,
    capacity: row.capacity,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    reservationOpensAt: row.reservationOpensAt,
    reservationClosesAt: row.reservationClosesAt,
  });

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string): Promise<Event | null> {
    const row = await this.db.event.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByIdForUpdate(id: string): Promise<Event | null> {
    // Row lock. Other transactions that lock the same event wait until this one ends.
    const locked = await this.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM events WHERE id = ${id}::uuid FOR UPDATE
    `;
    if (locked.length === 0) return null;
    return this.findById(id);
  }

  async findByIds(ids: readonly string[]): Promise<Event[]> {
    if (ids.length === 0) return [];
    const rows = await this.db.event.findMany({ where: { id: { in: [...ids] } } });
    return rows.map(toDomain);
  }

  async findAll(): Promise<Event[]> {
    const rows = await this.db.event.findMany({ orderBy: { startsAt: 'asc' } });
    return rows.map(toDomain);
  }

  async save(event: Event): Promise<void> {
    const { id, ...data } = event.toProps();
    await this.db.event.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  }
}
