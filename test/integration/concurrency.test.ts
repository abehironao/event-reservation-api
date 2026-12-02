import { describe, expect, it } from 'vitest';
import { eventBody, readJson, setupTestApp, type ResponseBody, type Schemas } from './helpers';

type ReserveConflict = ResponseBody<'/events/{eventId}/reservations', 'post', 409>;

/**
 * The main point of this project:
 * even when many requests come at the same time, the capacity is never exceeded.
 */
describe('Concurrent reservations', () => {
  const { request, prisma } = setupTestApp();

  const createEvent = async (capacity: number): Promise<string> => {
    const res = await request('POST', '/events', { body: eventBody({ capacity }) });
    return (await readJson<Schemas['Event']>(res)).id;
  };

  const countReserved = (eventId: string) =>
    prisma.reservation.count({ where: { eventId, status: 'RESERVED' } });

  it('30 users reserve 5 seats at the same time -> exactly 5 succeed', async () => {
    const eventId = await createEvent(5);

    const responses = await Promise.all(
      Array.from({ length: 30 }, (_, i) =>
        request('POST', `/events/${eventId}/reservations`, { userId: `user-${i}` }),
      ),
    );
    const bodies = await Promise.all(responses.map((r) => readJson<ReserveConflict>(r)));

    const succeeded = responses.filter((r) => r.status === 201);
    const full = bodies.filter((b) => b.code === 'EVENT_FULL');
    expect(succeeded).toHaveLength(5);
    expect(full).toHaveLength(25);
    expect(await countReserved(eventId)).toBe(5);
  });

  it('the same user sends 10 requests at the same time -> only 1 succeeds', async () => {
    const eventId = await createEvent(5);

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request('POST', `/events/${eventId}/reservations`, { userId: 'same-user' }),
      ),
    );
    const bodies = await Promise.all(responses.map((r) => readJson<ReserveConflict>(r)));

    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    expect(bodies.filter((b) => b.code === 'ALREADY_RESERVED')).toHaveLength(9);
    expect(await countReserved(eventId)).toBe(1);
  });
});
