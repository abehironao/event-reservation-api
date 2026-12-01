import { toEventDto, type EventDto } from '../dto';
import type { EventRepository, ReservationRepository } from '../ports';

type Deps = { eventRepository: EventRepository; reservationRepository: ReservationRepository };

export class ListEventsUseCase {
  private readonly events: EventRepository;
  private readonly reservations: ReservationRepository;

  constructor({ eventRepository, reservationRepository }: Deps) {
    this.events = eventRepository;
    this.reservations = reservationRepository;
  }

  async execute(): Promise<EventDto[]> {
    const events = await this.events.findAll();
    const counts = await this.reservations.countActiveByEvents(events.map((e) => e.id));
    return events.map((event) => toEventDto(event, counts.get(event.id) ?? 0));
  }
}
