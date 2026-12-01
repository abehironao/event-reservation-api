import { randomUUID } from 'node:crypto';
import { EventFullError, InvalidEventError, ReservationClosedError } from './errors';

export type EventProps = {
  id: string;
  title: string;
  description: string | null;
  capacity: number;
  startsAt: Date;
  endsAt: Date;
  reservationOpensAt: Date;
  reservationClosesAt: Date;
};

export type CreateEventInput = Omit<EventProps, 'id'>;

/**
 * Event aggregate. It owns the rules about "when" and "how many" people can reserve.
 */
export class Event {
  private constructor(private readonly props: EventProps) {}

  /** Creates a new event and checks the business rules. */
  static create(input: CreateEventInput): Event {
    const title = input.title.trim();
    if (title.length === 0) {
      throw new InvalidEventError('title must not be empty');
    }
    if (!Number.isInteger(input.capacity) || input.capacity < 1) {
      throw new InvalidEventError('capacity must be an integer of 1 or more');
    }
    if (input.endsAt <= input.startsAt) {
      throw new InvalidEventError('endsAt must be after startsAt');
    }
    if (input.reservationClosesAt <= input.reservationOpensAt) {
      throw new InvalidEventError('reservationClosesAt must be after reservationOpensAt');
    }
    if (input.reservationClosesAt > input.startsAt) {
      throw new InvalidEventError('reservationClosesAt must not be after startsAt');
    }

    return new Event({ ...input, title, id: randomUUID() });
  }

  /** Restores an event from storage. Rules are not checked again. */
  static reconstruct(props: EventProps): Event {
    return new Event({ ...props });
  }

  get id(): string {
    return this.props.id;
  }
  get title(): string {
    return this.props.title;
  }
  get description(): string | null {
    return this.props.description;
  }
  get capacity(): number {
    return this.props.capacity;
  }
  get startsAt(): Date {
    return this.props.startsAt;
  }
  get endsAt(): Date {
    return this.props.endsAt;
  }
  get reservationOpensAt(): Date {
    return this.props.reservationOpensAt;
  }
  get reservationClosesAt(): Date {
    return this.props.reservationClosesAt;
  }

  /** Reservations are accepted from `reservationOpensAt` (inclusive) to `reservationClosesAt` (exclusive). */
  isAcceptingReservations(now: Date): boolean {
    return this.props.reservationOpensAt <= now && now < this.props.reservationClosesAt;
  }

  hasStarted(now: Date): boolean {
    return this.props.startsAt <= now;
  }

  remainingSeats(activeReservationCount: number): number {
    return Math.max(this.props.capacity - activeReservationCount, 0);
  }

  /** Throws when one more reservation is not allowed. */
  assertCanReserve(now: Date, activeReservationCount: number): void {
    if (!this.isAcceptingReservations(now)) {
      throw new ReservationClosedError();
    }
    if (this.remainingSeats(activeReservationCount) === 0) {
      throw new EventFullError();
    }
  }

  toProps(): EventProps {
    return { ...this.props };
  }
}
