import type { ReservationRepository } from '../../application/ports';
import { Reservation } from '../../domain/reservation';
import type { Reservation as ReservationRow } from '../../generated/prisma/client';
import type { Db } from './client';

const toDomain = (row: ReservationRow): Reservation =>
  Reservation.reconstruct({
    id: row.id,
    eventId: row.eventId,
    userId: row.userId,
    status: row.status,
    reservedAt: row.reservedAt,
    canceledAt: row.canceledAt,
  });

export class PrismaReservationRepository implements ReservationRepository {
  constructor(private readonly db: Db) {}

  async findById(id: string): Promise<Reservation | null> {
    const row = await this.db.reservation.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByEventAndUser(eventId: string, userId: string): Promise<Reservation | null> {
    const row = await this.db.reservation.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    return row ? toDomain(row) : null;
  }

  async findByUser(userId: string): Promise<Reservation[]> {
    const rows = await this.db.reservation.findMany({
      where: { userId },
      orderBy: { reservedAt: 'desc' },
    });
    return rows.map(toDomain);
  }

  async countActiveByEvent(eventId: string): Promise<number> {
    return this.db.reservation.count({ where: { eventId, status: 'RESERVED' } });
  }

  async countActiveByEvents(eventIds: readonly string[]): Promise<Map<string, number>> {
    if (eventIds.length === 0) return new Map();
    const groups = await this.db.reservation.groupBy({
      by: ['eventId'],
      where: { eventId: { in: [...eventIds] }, status: 'RESERVED' },
      _count: { _all: true },
    });
    return new Map(groups.map((g) => [g.eventId, g._count._all]));
  }

  async save(reservation: Reservation): Promise<void> {
    const { id, ...data } = reservation.toProps();
    await this.db.reservation.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  }
}
