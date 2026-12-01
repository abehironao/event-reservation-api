import type { TransactionalRepositories, UnitOfWork } from '../../application/ports';
import type { PrismaClient } from './client';
import { PrismaEventRepository } from './prisma-event-repository';
import { PrismaReservationRepository } from './prisma-reservation-repository';

type Deps = { prisma: PrismaClient };

export class PrismaUnitOfWork implements UnitOfWork {
  private readonly prisma: PrismaClient;

  constructor({ prisma }: Deps) {
    this.prisma = prisma;
  }

  run<T>(work: (repositories: TransactionalRepositories) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      (tx) =>
        work({
          events: new PrismaEventRepository(tx),
          reservations: new PrismaReservationRepository(tx),
        }),
      // Requests for the same event wait for the row lock, so allow some waiting time.
      { maxWait: 10_000, timeout: 10_000 },
    );
  }
}
