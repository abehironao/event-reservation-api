import { beforeEach, describe, expect, it } from 'vitest';
import { eventBody, readJson, setupTestApp, type Schemas } from './helpers';

describe('Reservations API', () => {
  const { request, clock } = setupTestApp();
  let eventId: string;

  beforeEach(async () => {
    const res = await request('POST', '/events', { body: eventBody({ capacity: 2 }) });
    eventId = (await readJson<Schemas['Event']>(res)).id;
  });

  const reserve = (userId: string) =>
    request('POST', `/events/${eventId}/reservations`, { userId });

  it('reserves a seat', async () => {
    const res = await reserve('u1');

    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ eventId, userId: 'u1', status: 'RESERVED' });
  });

  it('returns 400 without the x-user-id header', async () => {
    const res = await request('POST', `/events/${eventId}/reservations`);

    expect(res.status).toBe(400);
  });

  it('returns 409 ALREADY_RESERVED for a second reservation by the same user', async () => {
    await reserve('u1');
    const res = await reserve('u1');

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'ALREADY_RESERVED' });
  });

  it('returns 409 EVENT_FULL when the capacity is reached', async () => {
    await reserve('u1');
    await reserve('u2');
    const res = await reserve('u3');

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'EVENT_FULL' });
  });

  it('returns 409 RESERVATION_CLOSED outside the period', async () => {
    clock.set('2026-12-10T00:00:00Z');
    const res = await reserve('u1');

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'RESERVATION_CLOSED' });
  });

  it('cancel gives the seat back', async () => {
    const r1 = await readJson<Schemas['Reservation']>(await reserve('u1'));
    await reserve('u2');

    const cancelRes = await request('POST', `/reservations/${r1.id}/cancel`, { userId: 'u1' });
    expect(cancelRes.status).toBe(200);
    expect(await cancelRes.json()).toMatchObject({ status: 'CANCELED' });

    const event = await readJson<Schemas['Event']>(await request('GET', `/events/${eventId}`));
    expect(event.remainingSeats).toBe(1);
    expect((await reserve('u3')).status).toBe(201);
  });

  it("returns 404 when canceling another user's reservation", async () => {
    const r1 = await readJson<Schemas['Reservation']>(await reserve('u1'));

    const res = await request('POST', `/reservations/${r1.id}/cancel`, { userId: 'u2' });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: 'RESERVATION_NOT_FOUND' });
  });

  it('GET /me/reservations returns only my reservations with event info', async () => {
    await reserve('u1');
    await reserve('u2');

    const res = await request('GET', '/me/reservations', { userId: 'u1' });

    expect(res.status).toBe(200);
    const body = await readJson<Schemas['MyReservation'][]>(res);
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({
      userId: 'u1',
      event: { id: eventId, title: 'TypeScript Meetup' },
    });
  });
});
