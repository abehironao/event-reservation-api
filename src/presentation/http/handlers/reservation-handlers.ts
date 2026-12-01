import type { OpenAPIHono } from '@hono/zod-openapi';
import type { Cradle } from '../../../container';
import { cancelReservationRoute, listMyReservationsRoute } from '../routes/reservation-routes';
import { serializeMyReservation, serializeReservation } from '../schemas';

export const registerReservationHandlers = (app: OpenAPIHono, cradle: Cradle) => {
  app.openapi(cancelReservationRoute, async (c) => {
    const { reservationId } = c.req.valid('param');
    const { 'x-user-id': userId } = c.req.valid('header');
    const reservation = await cradle.cancelReservationUseCase.execute({ reservationId, userId });
    return c.json(serializeReservation(reservation), 200);
  });

  app.openapi(listMyReservationsRoute, async (c) => {
    const { 'x-user-id': userId } = c.req.valid('header');
    const reservations = await cradle.listMyReservationsUseCase.execute(userId);
    return c.json(reservations.map(serializeMyReservation), 200);
  });
};
