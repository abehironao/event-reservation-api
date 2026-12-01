import type { CreateEventInput } from '../../src/domain/event';

/**
 * Default event used in tests:
 * - reservations: 12-01 00:00 to 12-10 00:00 (UTC)
 * - event: 12-10 10:00 to 12-10 12:00 (UTC)
 */
export const buildEventInput = (overrides: Partial<CreateEventInput> = {}): CreateEventInput => ({
  title: 'TypeScript Meetup',
  description: 'Monthly meetup',
  capacity: 3,
  reservationOpensAt: new Date('2026-12-01T00:00:00Z'),
  reservationClosesAt: new Date('2026-12-10T00:00:00Z'),
  startsAt: new Date('2026-12-10T10:00:00Z'),
  endsAt: new Date('2026-12-10T12:00:00Z'),
  ...overrides,
});

/** A time while reservations are open */
export const DURING_RESERVATION = new Date('2026-12-05T00:00:00Z');
