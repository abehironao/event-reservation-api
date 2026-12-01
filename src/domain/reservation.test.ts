import { describe, expect, it } from 'vitest';
import { AlreadyCanceledError, AlreadyReservedError } from './errors';
import { Reservation } from './reservation';

const now = new Date('2026-12-05T00:00:00Z');
const later = new Date('2026-12-06T00:00:00Z');

describe('Reservation', () => {
  it('is RESERVED when created', () => {
    const reservation = Reservation.create({ eventId: 'e1', userId: 'u1', now });

    expect(reservation.status).toBe('RESERVED');
    expect(reservation.isActive).toBe(true);
    expect(reservation.reservedAt).toEqual(now);
  });

  it('cancel returns a new CANCELED reservation and keeps the original', () => {
    const reservation = Reservation.create({ eventId: 'e1', userId: 'u1', now });
    const canceled = reservation.cancel(later);

    expect(canceled.status).toBe('CANCELED');
    expect(canceled.canceledAt).toEqual(later);
    expect(reservation.status).toBe('RESERVED');
  });

  it('cannot be canceled twice', () => {
    const canceled = Reservation.create({ eventId: 'e1', userId: 'u1', now }).cancel(later);

    expect(() => canceled.cancel(later)).toThrow(AlreadyCanceledError);
  });

  it('can be reactivated after cancel', () => {
    const reactivated = Reservation.create({ eventId: 'e1', userId: 'u1', now })
      .cancel(later)
      .reactivate(later);

    expect(reactivated.status).toBe('RESERVED');
    expect(reactivated.canceledAt).toBeNull();
  });

  it('cannot be reactivated while it is active', () => {
    const reservation = Reservation.create({ eventId: 'e1', userId: 'u1', now });

    expect(() => reservation.reactivate(later)).toThrow(AlreadyReservedError);
  });
});
