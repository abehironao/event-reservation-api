import { afterAll, beforeEach } from 'vitest';
import type { components, paths } from '../../openapi/schema';
import { buildContainer } from '../../src/container';
import { createApp } from '../../src/presentation/http/app';
import { FakeClock } from '../support/fake-clock';
import { DURING_RESERVATION } from '../support/factories';

/** Response types generated from the OpenAPI document (pnpm openapi:generate) */
export type Schemas = components['schemas'];

/** JSON body type of a response, e.g. ResponseBody<'/events', 'post', 201> */
export type ResponseBody<
  P extends keyof paths,
  M extends 'get' | 'post',
  S extends number,
> = paths[P][M] extends { responses: infer R }
  ? S extends keyof R
    ? R[S] extends { content: { 'application/json': infer B } }
      ? B
      : never
    : never
  : never;

export const readJson = async <T>(res: Response): Promise<T> => (await res.json()) as T;

/** Builds the real app (real Prisma + PostgreSQL) with a fake clock. */
export const setupTestApp = () => {
  const clock = new FakeClock(DURING_RESERVATION);
  const container = buildContainer({ databaseUrl: process.env.DATABASE_URL!, clock });
  const app = createApp(container.cradle);
  const { prisma } = container.cradle;

  beforeEach(async () => {
    clock.set(DURING_RESERVATION);
    await prisma.$executeRaw`TRUNCATE TABLE reservations, events`;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const request = (
    method: 'GET' | 'POST',
    path: string,
    options: { body?: unknown; userId?: string } = {},
  ) =>
    app.request(path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(options.userId ? { 'x-user-id': options.userId } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

  return { app, clock, prisma, request };
};

export const eventBody = (overrides: Record<string, unknown> = {}) => ({
  title: 'TypeScript Meetup',
  description: 'Monthly meetup',
  capacity: 3,
  reservationOpensAt: '2026-12-01T00:00:00Z',
  reservationClosesAt: '2026-12-10T00:00:00Z',
  startsAt: '2026-12-10T10:00:00Z',
  endsAt: '2026-12-10T12:00:00Z',
  ...overrides,
});
