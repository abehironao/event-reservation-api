import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock } from '../../../test/support/fake-clock';
import { buildEventInput, DURING_RESERVATION } from '../../../test/support/factories';
import { createInMemoryDeps } from '../../../test/support/in-memory';
import {
  AlreadyReservedError,
  EventFullError,
  EventNotFoundError,
  ReservationClosedError,
} from '../../domain/errors';
import { Event } from '../../domain/event';
import { CancelReservationUseCase } from './cancel-reservation';
import { ReserveEventUseCase } from './reserve-event';

describe('ReserveEventUseCase', () => {
  let deps: ReturnType<typeof createInMemoryDeps>;
  let clock: FakeClock;
  let reserve: ReserveEventUseCase;
  let cancel: CancelReservationUseCase;
  let event: Event;

  beforeEach(async () => {
    deps = createInMemoryDeps();
    clock = new FakeClock(DURING_RESERVATION);
    reserve = new ReserveEventUseCase({ unitOfWork: deps.unitOfWork, clock });
    cancel = new CancelReservationUseCase({ unitOfWork: deps.unitOfWork, clock });
    event = Event.create(buildEventInput({ capacity: 2 }));
    await deps.eventRepository.save(event);
  });

  it('reserves a seat', async () => {
    const result = await reserve.execute({ eventId: event.id, userId: 'u1' });

    expect(result).toMatchObject({ eventId: event.id, userId: 'u1', status: 'RESERVED' });
    expect(await deps.reservationRepository.countActiveByEvent(event.id)).toBe(1);
  });

  it('throws EventNotFoundError for an unknown event', async () => {
    await expect(
      reserve.execute({ eventId: '00000000-0000-0000-0000-000000000000', userId: 'u1' }),
    ).rejects.toThrow(EventNotFoundError);
  });

  it('does not allow the same user to reserve twice', async () => {
    await reserve.execute({ eventId: event.id, userId: 'u1' });

    await expect(reserve.execute({ eventId: event.id, userId: 'u1' })).rejects.toThrow(
      AlreadyReservedError,
    );
  });

  it('throws EventFullError when the capacity is reached', async () => {
    await reserve.execute({ eventId: event.id, userId: 'u1' });
    await reserve.execute({ eventId: event.id, userId: 'u2' });

    await expect(reserve.execute({ eventId: event.id, userId: 'u3' })).rejects.toThrow(
      EventFullError,
    );
  });

  it('throws ReservationClosedError outside the reservation period', async () => {
    clock.set('2026-12-10T00:00:00Z');

    await expect(reserve.execute({ eventId: event.id, userId: 'u1' })).rejects.toThrow(
      ReservationClosedError,
    );
  });

  it('gives the seat back after cancel, and the same user can reserve again', async () => {
    const r1 = await reserve.execute({ eventId: event.id, userId: 'u1' });
    await reserve.execute({ eventId: event.id, userId: 'u2' });

    await cancel.execute({ reservationId: r1.id, userId: 'u1' });
    const again = await reserve.execute({ eventId: event.id, userId: 'u1' });

    // Same row is reactivated
    expect(again.id).toBe(r1.id);
    expect(again.status).toBe('RESERVED');
    expect(await deps.reservationRepository.countActiveByEvent(event.id)).toBe(2);
  });
});
