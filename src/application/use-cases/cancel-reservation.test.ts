import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock } from '../../../test/support/fake-clock';
import { buildEventInput, DURING_RESERVATION } from '../../../test/support/factories';
import { createInMemoryDeps } from '../../../test/support/in-memory';
import {
  AlreadyCanceledError,
  CancellationClosedError,
  ReservationNotFoundError,
} from '../../domain/errors';
import { Event } from '../../domain/event';
import { CancelReservationUseCase } from './cancel-reservation';
import { ReserveEventUseCase } from './reserve-event';

describe('CancelReservationUseCase', () => {
  let deps: ReturnType<typeof createInMemoryDeps>;
  let clock: FakeClock;
  let cancel: CancelReservationUseCase;
  let reservationId: string;

  beforeEach(async () => {
    deps = createInMemoryDeps();
    clock = new FakeClock(DURING_RESERVATION);
    cancel = new CancelReservationUseCase({ unitOfWork: deps.unitOfWork, clock });

    const event = Event.create(buildEventInput());
    await deps.eventRepository.save(event);
    const reserve = new ReserveEventUseCase({ unitOfWork: deps.unitOfWork, clock });
    reservationId = (await reserve.execute({ eventId: event.id, userId: 'u1' })).id;
  });

  it('cancels the reservation', async () => {
    const result = await cancel.execute({ reservationId, userId: 'u1' });

    expect(result.status).toBe('CANCELED');
    expect(result.canceledAt).toEqual(DURING_RESERVATION);
  });

  it("treats another user's reservation as not found", async () => {
    await expect(cancel.execute({ reservationId, userId: 'u2' })).rejects.toThrow(
      ReservationNotFoundError,
    );
  });

  it('cannot cancel twice', async () => {
    await cancel.execute({ reservationId, userId: 'u1' });

    await expect(cancel.execute({ reservationId, userId: 'u1' })).rejects.toThrow(
      AlreadyCanceledError,
    );
  });

  it('can cancel after reservations close, but before the event starts', async () => {
    clock.set('2026-12-10T09:59:59Z');

    await expect(cancel.execute({ reservationId, userId: 'u1' })).resolves.toMatchObject({
      status: 'CANCELED',
    });
  });

  it('cannot cancel after the event starts', async () => {
    clock.set('2026-12-10T10:00:00Z');

    await expect(cancel.execute({ reservationId, userId: 'u1' })).rejects.toThrow(
      CancellationClosedError,
    );
  });
});
