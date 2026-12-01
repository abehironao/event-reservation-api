import { describe, expect, it } from 'vitest';
import { buildEventInput } from '../../test/support/factories';
import { EventFullError, InvalidEventError, ReservationClosedError } from './errors';
import { Event } from './event';

describe('Event.create', () => {
  it('creates an event with an id', () => {
    const event = Event.create(buildEventInput({ title: '  Meetup  ' }));

    expect(event.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(event.title).toBe('Meetup');
  });

  it.each([
    ['empty title', { title: '   ' }],
    ['capacity 0', { capacity: 0 }],
    ['capacity is not an integer', { capacity: 1.5 }],
    ['endsAt is same as startsAt', { endsAt: new Date('2026-12-10T10:00:00Z') }],
    [
      'reservation closes before it opens',
      { reservationClosesAt: new Date('2026-11-30T00:00:00Z') },
    ],
    [
      'reservation closes after the event starts',
      { reservationClosesAt: new Date('2026-12-10T11:00:00Z') },
    ],
  ])('throws InvalidEventError: %s', (_, overrides) => {
    expect(() => Event.create(buildEventInput(overrides))).toThrow(InvalidEventError);
  });
});

describe('Event reservation period', () => {
  const event = Event.create(buildEventInput());

  it.each([
    ['1 ms before it opens', '2026-11-30T23:59:59.999Z', false],
    ['exactly when it opens', '2026-12-01T00:00:00.000Z', true],
    ['1 ms before it closes', '2026-12-09T23:59:59.999Z', true],
    ['exactly when it closes', '2026-12-10T00:00:00.000Z', false],
  ])('%s -> %s', (_, now, expected) => {
    expect(event.isAcceptingReservations(new Date(now))).toBe(expected);
  });
});

describe('Event.assertCanReserve', () => {
  const event = Event.create(buildEventInput({ capacity: 2 }));
  const open = new Date('2026-12-05T00:00:00Z');

  it('allows a reservation when seats are left', () => {
    expect(() => event.assertCanReserve(open, 1)).not.toThrow();
  });

  it('throws EventFullError when no seats are left', () => {
    expect(() => event.assertCanReserve(open, 2)).toThrow(EventFullError);
  });

  it('throws ReservationClosedError outside the period (checked before capacity)', () => {
    expect(() => event.assertCanReserve(new Date('2026-12-11T00:00:00Z'), 2)).toThrow(
      ReservationClosedError,
    );
  });

  it('never returns negative remaining seats', () => {
    expect(event.remainingSeats(5)).toBe(0);
  });
});
