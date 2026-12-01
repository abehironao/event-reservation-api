import type {
  EventRepository,
  ReservationRepository,
  TransactionalRepositories,
  UnitOfWork,
} from '../../src/application/ports';
import { Event } from '../../src/domain/event';
import type { Reservation } from '../../src/domain/reservation';

/**
 * In-memory implementations of the ports for fast unit tests.
 * They show that use cases do not depend on Prisma.
 */

export class InMemoryEventRepository implements EventRepository {
  readonly items = new Map<string, Event>();

  async findById(id: string) {
    const event = this.items.get(id);
    return event ? Event.reconstruct(event.toProps()) : null;
  }
  async findByIdForUpdate(id: string) {
    return this.findById(id);
  }
  async findByIds(ids: readonly string[]) {
    return ids.flatMap((id) => {
      const event = this.items.get(id);
      return event ? [event] : [];
    });
  }
  async findAll() {
    return [...this.items.values()].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }
  async save(event: Event) {
    this.items.set(event.id, event);
  }
}

export class InMemoryReservationRepository implements ReservationRepository {
  readonly items = new Map<string, Reservation>();

  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByEventAndUser(eventId: string, userId: string) {
    return (
      [...this.items.values()].find((r) => r.eventId === eventId && r.userId === userId) ?? null
    );
  }
  async findByUser(userId: string) {
    return [...this.items.values()].filter((r) => r.userId === userId);
  }
  async countActiveByEvent(eventId: string) {
    return [...this.items.values()].filter((r) => r.eventId === eventId && r.isActive).length;
  }
  async countActiveByEvents(eventIds: readonly string[]) {
    const counts = new Map<string, number>();
    for (const id of eventIds) {
      counts.set(id, await this.countActiveByEvent(id));
    }
    return counts;
  }
  async save(reservation: Reservation) {
    this.items.set(reservation.id, reservation);
  }
}

export class InMemoryUnitOfWork implements UnitOfWork {
  constructor(private readonly repositories: TransactionalRepositories) {}

  run<T>(work: (repositories: TransactionalRepositories) => Promise<T>): Promise<T> {
    return work(this.repositories);
  }
}

export const createInMemoryDeps = () => {
  const eventRepository = new InMemoryEventRepository();
  const reservationRepository = new InMemoryReservationRepository();
  const unitOfWork = new InMemoryUnitOfWork({
    events: eventRepository,
    reservations: reservationRepository,
  });
  return { eventRepository, reservationRepository, unitOfWork };
};
