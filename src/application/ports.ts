import type { Event } from '../domain/event';
import type { Reservation } from '../domain/reservation';

/**
 * Ports (interfaces) that the application layer depends on.
 * The infrastructure layer implements them (Prisma, in-memory for tests, ...).
 */

export interface EventRepository {
  findById(id: string): Promise<Event | null>;
  /** Finds an event and locks it until the transaction ends. */
  findByIdForUpdate(id: string): Promise<Event | null>;
  findByIds(ids: readonly string[]): Promise<Event[]>;
  findAll(): Promise<Event[]>;
  save(event: Event): Promise<void>;
}

export interface ReservationRepository {
  findById(id: string): Promise<Reservation | null>;
  findByEventAndUser(eventId: string, userId: string): Promise<Reservation | null>;
  findByUser(userId: string): Promise<Reservation[]>;
  countActiveByEvent(eventId: string): Promise<number>;
  countActiveByEvents(eventIds: readonly string[]): Promise<Map<string, number>>;
  /** Inserts or updates the reservation. */
  save(reservation: Reservation): Promise<void>;
}

export type TransactionalRepositories = {
  events: EventRepository;
  reservations: ReservationRepository;
};

/** Runs the work in one database transaction. */
export interface UnitOfWork {
  run<T>(work: (repositories: TransactionalRepositories) => Promise<T>): Promise<T>;
}

export interface Clock {
  now(): Date;
}
