import { AlreadyReservedError, EventNotFoundError } from '../../domain/errors';
import { Reservation } from '../../domain/reservation';
import { toReservationDto, type ReservationDto } from '../dto';
import type { Clock, UnitOfWork } from '../ports';

type Deps = { unitOfWork: UnitOfWork; clock: Clock };

export class ReserveEventUseCase {
  private readonly unitOfWork: UnitOfWork;
  private readonly clock: Clock;

  constructor({ unitOfWork, clock }: Deps) {
    this.unitOfWork = unitOfWork;
    this.clock = clock;
  }

  /**
   * Reserves a seat.
   *
   * To avoid overbooking when many requests come at the same time,
   * the event row is locked first (SELECT ... FOR UPDATE).
   * Requests for the same event wait here one by one, so
   * "count reservations -> check capacity -> insert" is safe.
   */
  async execute(input: { eventId: string; userId: string }): Promise<ReservationDto> {
    return this.unitOfWork.run(async ({ events, reservations }) => {
      const event = await events.findByIdForUpdate(input.eventId);
      if (!event) {
        throw new EventNotFoundError(input.eventId);
      }

      const now = this.clock.now();
      const existing = await reservations.findByEventAndUser(event.id, input.userId);
      if (existing?.isActive) {
        throw new AlreadyReservedError();
      }

      const activeCount = await reservations.countActiveByEvent(event.id);
      event.assertCanReserve(now, activeCount);

      const reservation = existing
        ? existing.reactivate(now)
        : Reservation.create({ eventId: event.id, userId: input.userId, now });
      await reservations.save(reservation);

      return toReservationDto(reservation);
    });
  }
}
