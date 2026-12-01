import { toReservationDto, type MyReservationDto } from '../dto';
import type { EventRepository, ReservationRepository } from '../ports';

type Deps = { eventRepository: EventRepository; reservationRepository: ReservationRepository };

export class ListMyReservationsUseCase {
  private readonly events: EventRepository;
  private readonly reservations: ReservationRepository;

  constructor({ eventRepository, reservationRepository }: Deps) {
    this.events = eventRepository;
    this.reservations = reservationRepository;
  }

  async execute(userId: string): Promise<MyReservationDto[]> {
    const reservations = await this.reservations.findByUser(userId);
    const events = await this.events.findByIds([...new Set(reservations.map((r) => r.eventId))]);
    const eventById = new Map(events.map((e) => [e.id, e]));

    return reservations.flatMap((reservation) => {
      const event = eventById.get(reservation.eventId);
      if (!event) return [];
      return [
        {
          ...toReservationDto(reservation),
          event: {
            id: event.id,
            title: event.title,
            startsAt: event.startsAt,
            endsAt: event.endsAt,
          },
        },
      ];
    });
  }
}
