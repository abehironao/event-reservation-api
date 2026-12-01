import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Cradle } from '../../../container';
import {
  createEventRoute,
  getEventRoute,
  listEventsRoute,
  reserveEventRoute,
} from '../routes/event-routes';
import { serializeEvent, serializeReservation } from '../schemas';

/** Handlers only convert HTTP <-> use case input/output. No business rules here. */
export const registerEventHandlers = (app: OpenAPIHono, cradle: Cradle) => {
  app.openapi(createEventRoute, async (c) => {
    const body = c.req.valid('json');
    const event = await cradle.createEventUseCase.execute({
      title: body.title,
      description: body.description ?? null,
      capacity: body.capacity,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
      reservationOpensAt: new Date(body.reservationOpensAt),
      reservationClosesAt: new Date(body.reservationClosesAt),
    });
    return c.json(serializeEvent(event), 201);
  });

  app.openapi(listEventsRoute, async (c) => {
    const events = await cradle.listEventsUseCase.execute();
    return c.json(events.map(serializeEvent), 200);
  });

  app.openapi(getEventRoute, async (c) => {
    const { eventId } = c.req.valid('param');
    const event = await cradle.getEventUseCase.execute(eventId);
    return c.json(serializeEvent(event), 200);
  });

  app.openapi(reserveEventRoute, async (c) => {
    const { eventId } = c.req.valid('param');
    const { 'x-user-id': userId } = c.req.valid('header');
    const reservation = await cradle.reserveEventUseCase.execute({ eventId, userId });
    return c.json(serializeReservation(reservation), 201);
  });
};
