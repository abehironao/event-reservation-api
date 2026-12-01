import { EventNotFoundError } from '../../domain/errors';
import { toEventDto, type EventDto } from '../dto';
import type { EventRepository, ReservationRepository } from '../ports';

type Deps = { eventRepository: EventRepository; reservationRepository: ReservationRepository };

export class GetEventUseCase {
  private readonly events: EventRepository;
  private readonly reservations: ReservationRepository;

  constructor({ eventRepository, reservationRepository }: Deps) {
    this.events = eventRepository;
    this.reservations = reservationRepository;
  }

  async execute(eventId: string): Promise<EventDto> {
    const event = await this.events.findById(eventId);
    if (!event) {
      throw new EventNotFoundError(eventId);
    }
    const count = await this.reservations.countActiveByEvent(eventId);
    return toEventDto(event, count);
  }
}
