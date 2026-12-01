import { randomUUID } from 'node:crypto';
import { AlreadyCanceledError, AlreadyReservedError } from './errors';

export type ReservationStatus = 'RESERVED' | 'CANCELED';

export type ReservationProps = {
  id: string;
  eventId: string;
  userId: string;
  status: ReservationStatus;
  reservedAt: Date;
  canceledAt: Date | null;
};

/**
 * Reservation of one user for one event.
 * There is only one row per (event, user). Canceling keeps the row,
 * and reserving again reactivates it. This keeps the history simple.
 * The object is immutable: state changes return a new instance.
 */
export class Reservation {
  private constructor(private readonly props: ReservationProps) {}

  static create(input: { eventId: string; userId: string; now: Date }): Reservation {
    return new Reservation({
      id: randomUUID(),
      eventId: input.eventId,
      userId: input.userId,
      status: 'RESERVED',
      reservedAt: input.now,
      canceledAt: null,
    });
  }

  static reconstruct(props: ReservationProps): Reservation {
    return new Reservation({ ...props });
  }

  get id(): string {
    return this.props.id;
  }
  get eventId(): string {
    return this.props.eventId;
  }
  get userId(): string {
    return this.props.userId;
  }
  get status(): ReservationStatus {
    return this.props.status;
  }
  get reservedAt(): Date {
    return this.props.reservedAt;
  }
  get canceledAt(): Date | null {
    return this.props.canceledAt;
  }

  get isActive(): boolean {
    return this.props.status === 'RESERVED';
  }

  isOwnedBy(userId: string): boolean {
    return this.props.userId === userId;
  }

  /** Reserves again after a cancel. */
  reactivate(now: Date): Reservation {
    if (this.isActive) {
      throw new AlreadyReservedError();
    }
    return new Reservation({
      ...this.props,
      status: 'RESERVED',
      reservedAt: now,
      canceledAt: null,
    });
  }

  cancel(now: Date): Reservation {
    if (!this.isActive) {
      throw new AlreadyCanceledError();
    }
    return new Reservation({ ...this.props, status: 'CANCELED', canceledAt: now });
  }

  toProps(): ReservationProps {
    return { ...this.props };
  }
}
