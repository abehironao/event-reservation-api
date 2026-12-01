import { CancellationClosedError, ReservationNotFoundError } from '../../domain/errors';
import { toReservationDto, type ReservationDto } from '../dto';
import type { Clock, UnitOfWork } from '../ports';

type Deps = { unitOfWork: UnitOfWork; clock: Clock };

export class CancelReservationUseCase {
  private readonly unitOfWork: UnitOfWork;
  private readonly clock: Clock;

  constructor({ unitOfWork, clock }: Deps) {
    this.unitOfWork = unitOfWork;
    this.clock = clock;
  }

  async execute(input: { reservationId: string; userId: string }): Promise<ReservationDto> {
    return this.unitOfWork.run(async ({ events, reservations }) => {
      const reservation = await reservations.findById(input.reservationId);
      // Other users' reservations are treated as "not found" so we don't leak that they exist.
      if (!reservation || !reservation.isOwnedBy(input.userId)) {
        throw new ReservationNotFoundError(input.reservationId);
      }

      const event = await events.findById(reservation.eventId);
      if (!event) {
        throw new ReservationNotFoundError(input.reservationId);
      }

      const now = this.clock.now();
      if (event.hasStarted(now)) {
        throw new CancellationClosedError();
      }

      const canceled = reservation.cancel(now);
      await reservations.save(canceled);
      return toReservationDto(canceled);
    });
  }
}
