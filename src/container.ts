import { asClass, asFunction, asValue, createContainer, InjectionMode } from 'awilix';
import type {
  Clock,
  EventRepository,
  ReservationRepository,
  UnitOfWork,
} from './application/ports';
import { CancelReservationUseCase } from './application/use-cases/cancel-reservation';
import { CreateEventUseCase } from './application/use-cases/create-event';
import { GetEventUseCase } from './application/use-cases/get-event';
import { ListEventsUseCase } from './application/use-cases/list-events';
import { ListMyReservationsUseCase } from './application/use-cases/list-my-reservations';
import { ReserveEventUseCase } from './application/use-cases/reserve-event';
import { createPrismaClient, type PrismaClient } from './infrastructure/prisma/client';
import { PrismaEventRepository } from './infrastructure/prisma/prisma-event-repository';
import { PrismaReservationRepository } from './infrastructure/prisma/prisma-reservation-repository';
import { PrismaUnitOfWork } from './infrastructure/prisma/prisma-unit-of-work';
import { SystemClock } from './infrastructure/system-clock';

export type Cradle = {
  prisma: PrismaClient;
  clock: Clock;
  unitOfWork: UnitOfWork;
  eventRepository: EventRepository;
  reservationRepository: ReservationRepository;
  createEventUseCase: CreateEventUseCase;
  listEventsUseCase: ListEventsUseCase;
  getEventUseCase: GetEventUseCase;
  reserveEventUseCase: ReserveEventUseCase;
  cancelReservationUseCase: CancelReservationUseCase;
  listMyReservationsUseCase: ListMyReservationsUseCase;
};

type Options = {
  databaseUrl: string;
  /** Replace the clock in tests */
  clock?: Clock;
};

/**
 * Composition root: the only place that knows which implementation is used.
 * Use cases only know the interfaces (ports).
 */
export const buildContainer = ({ databaseUrl, clock }: Options) => {
  const container = createContainer<Cradle>({ injectionMode: InjectionMode.PROXY, strict: true });

  container.register({
    prisma: asValue(createPrismaClient(databaseUrl)),
    clock: clock ? asValue(clock) : asClass(SystemClock).singleton(),
    unitOfWork: asClass(PrismaUnitOfWork).singleton(),
    eventRepository: asFunction(
      ({ prisma }: Cradle) => new PrismaEventRepository(prisma),
    ).singleton(),
    reservationRepository: asFunction(
      ({ prisma }: Cradle) => new PrismaReservationRepository(prisma),
    ).singleton(),
    createEventUseCase: asClass(CreateEventUseCase).singleton(),
    listEventsUseCase: asClass(ListEventsUseCase).singleton(),
    getEventUseCase: asClass(GetEventUseCase).singleton(),
    reserveEventUseCase: asClass(ReserveEventUseCase).singleton(),
    cancelReservationUseCase: asClass(CancelReservationUseCase).singleton(),
    listMyReservationsUseCase: asClass(ListMyReservationsUseCase).singleton(),
  });

  return container;
};
