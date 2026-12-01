import { createRoute, z } from '@hono/zod-openapi';
import {
  ErrorSchema,
  MyReservationSchema,
  ReservationIdParamSchema,
  ReservationSchema,
  UserHeaderSchema,
} from '../schemas';

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { 'application/json': { schema } },
  description,
});

export const cancelReservationRoute = createRoute({
  method: 'post',
  path: '/reservations/{reservationId}/cancel',
  tags: ['Reservations'],
  summary: 'Cancel a reservation',
  request: { params: ReservationIdParamSchema, headers: UserHeaderSchema },
  responses: {
    200: json(ReservationSchema, 'Canceled'),
    400: json(ErrorSchema, 'Invalid request'),
    404: json(ErrorSchema, 'Reservation not found (or owned by another user)'),
    409: json(ErrorSchema, 'ALREADY_CANCELED / CANCELLATION_CLOSED'),
  },
});

export const listMyReservationsRoute = createRoute({
  method: 'get',
  path: '/me/reservations',
  tags: ['Reservations'],
  summary: 'List my reservations',
  request: { headers: UserHeaderSchema },
  responses: {
    200: json(z.array(MyReservationSchema), 'OK'),
    400: json(ErrorSchema, 'Invalid request'),
  },
});
