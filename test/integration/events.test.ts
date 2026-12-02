import { describe, expect, it } from 'vitest';
import { eventBody, readJson, setupTestApp, type ResponseBody, type Schemas } from './helpers';

describe('Events API', () => {
  const { request } = setupTestApp();

  it('POST /events creates an event', async () => {
    const res = await request('POST', '/events', { body: eventBody() });

    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      title: 'TypeScript Meetup',
      capacity: 3,
      remainingSeats: 3,
      startsAt: '2026-12-10T10:00:00.000Z',
    });
  });

  it('POST /events returns 400 for an invalid body', async () => {
    const res = await request('POST', '/events', { body: eventBody({ capacity: 0, title: '' }) });

    expect(res.status).toBe(400);
    const body = await readJson<ResponseBody<'/events', 'post', 400>>(res);
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.details.map((d) => d.path)).toEqual(expect.arrayContaining(['title', 'capacity']));
  });

  it('POST /events returns 422 when a business rule is broken', async () => {
    const res = await request('POST', '/events', {
      body: eventBody({ endsAt: '2026-12-10T09:00:00Z' }),
    });

    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ code: 'INVALID_EVENT' });
  });

  it('GET /events lists events with remaining seats', async () => {
    const created = await readJson<Schemas['Event']>(
      await request('POST', '/events', { body: eventBody() }),
    );
    await request('POST', `/events/${created.id}/reservations`, { userId: 'u1' });

    const res = await request('GET', '/events');

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([
      expect.objectContaining({ id: created.id, remainingSeats: 2 }),
    ]);
  });

  it('GET /events/{eventId} returns 404 for an unknown event', async () => {
    const res = await request('GET', '/events/00000000-0000-0000-0000-000000000000');

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: 'EVENT_NOT_FOUND' });
  });

  it('GET /events/{eventId} returns 400 when the id is not a UUID', async () => {
    const res = await request('GET', '/events/abc');

    expect(res.status).toBe(400);
  });

  it('GET /openapi.json returns the OpenAPI document', async () => {
    const res = await request('GET', '/openapi.json');
    const doc = await readJson<{ openapi: string; paths: Record<string, unknown> }>(res);

    expect(doc.openapi).toBe('3.1.0');
    expect(Object.keys(doc.paths)).toEqual(
      expect.arrayContaining(['/events', '/events/{eventId}/reservations', '/me/reservations']),
    );
  });

  it('GET /openapi.json lists the error codes that each 409 can return', async () => {
    type ErrorContent = {
      content: { 'application/json': { schema: { properties: { code: { enum: string[] } } } } };
    };
    type Doc = {
      paths: Record<string, { post: { responses: Record<string, ErrorContent> } }>;
    };
    const doc = await readJson<Doc>(await request('GET', '/openapi.json'));
    const codesOf409 = (path: string) =>
      doc.paths[path]?.post.responses['409']?.content['application/json'].schema.properties.code
        .enum;

    expect(codesOf409('/events/{eventId}/reservations')).toEqual([
      'EVENT_FULL',
      'ALREADY_RESERVED',
      'RESERVATION_CLOSED',
    ]);
    expect(codesOf409('/reservations/{reservationId}/cancel')).toEqual([
      'ALREADY_CANCELED',
      'CANCELLATION_CLOSED',
    ]);
  });
});
