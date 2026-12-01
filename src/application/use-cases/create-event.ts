import { Event, type CreateEventInput } from '../../domain/event';
import { toEventDto, type EventDto } from '../dto';
import type { EventRepository } from '../ports';

type Deps = { eventRepository: EventRepository };

export class CreateEventUseCase {
  private readonly events: EventRepository;

  constructor({ eventRepository }: Deps) {
    this.events = eventRepository;
  }

  async execute(input: CreateEventInput): Promise<EventDto> {
    const event = Event.create(input);
    await this.events.save(event);
    return toEventDto(event, 0);
  }
}
