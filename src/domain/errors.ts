export type DomainErrorCode =
  | 'INVALID_EVENT'
  | 'EVENT_NOT_FOUND'
  | 'RESERVATION_NOT_FOUND'
  | 'RESERVATION_CLOSED'
  | 'EVENT_FULL'
  | 'ALREADY_RESERVED'
  | 'ALREADY_CANCELED'
  | 'CANCELLATION_CLOSED';

/**
 * Errors that represent a broken business rule.
 * The presentation layer maps each `code` to an HTTP status.
 */
export abstract class DomainError extends Error {
  abstract readonly code: DomainErrorCode;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidEventError extends DomainError {
  readonly code = 'INVALID_EVENT';
}

export class EventNotFoundError extends DomainError {
  readonly code = 'EVENT_NOT_FOUND';

  constructor(eventId: string) {
    super(`Event not found: ${eventId}`);
  }
}

export class ReservationNotFoundError extends DomainError {
  readonly code = 'RESERVATION_NOT_FOUND';

  constructor(reservationId: string) {
    super(`Reservation not found: ${reservationId}`);
  }
}

export class ReservationClosedError extends DomainError {
  readonly code = 'RESERVATION_CLOSED';

  constructor() {
    super('This event is not accepting reservations now');
  }
}

export class EventFullError extends DomainError {
  readonly code = 'EVENT_FULL';

  constructor() {
    super('This event is full');
  }
}

export class AlreadyReservedError extends DomainError {
  readonly code = 'ALREADY_RESERVED';

  constructor() {
    super('You have already reserved this event');
  }
}

export class AlreadyCanceledError extends DomainError {
  readonly code = 'ALREADY_CANCELED';

  constructor() {
    super('This reservation is already canceled');
  }
}

export class CancellationClosedError extends DomainError {
  readonly code = 'CANCELLATION_CLOSED';

  constructor() {
    super('The event has already started, so the reservation cannot be canceled');
  }
}
