import { createRoute, z } from '@hono/zod-openapi';
import {
  domainErrorSchema,
  jsonContent,
  MyReservationSchema,
  ReservationIdParamSchema,
  ReservationSchema,
  UserHeaderSchema,
  ValidationErrorSchema,
} from '../schemas';

export const cancelReservationRoute = createRoute({
  method: 'post',
  path: '/reservations/{reservationId}/cancel',
  tags: ['Reservations'],
  summary: 'Cancel a reservation',
  request: { params: ReservationIdParamSchema, headers: UserHeaderSchema },
  responses: {
    200: jsonContent(ReservationSchema, 'Canceled'),
    400: jsonContent(ValidationErrorSchema, 'Invalid request'),
    404: jsonContent(
      domainErrorSchema(['RESERVATION_NOT_FOUND']),
      'Reservation not found (or owned by another user)',
    ),
    409: jsonContent(
      domainErrorSchema(['ALREADY_CANCELED', 'CANCELLATION_CLOSED']),
      [
        'The reservation cannot be canceled. Check `code`:',
        '- `ALREADY_CANCELED`: it is already canceled',
        '- `CANCELLATION_CLOSED`: the event has already started',
      ].join('\n'),
    ),
  },
});

export const listMyReservationsRoute = createRoute({
  method: 'get',
  path: '/me/reservations',
  tags: ['Reservations'],
  summary: 'List my reservations',
  request: { headers: UserHeaderSchema },
  responses: {
    200: jsonContent(z.array(MyReservationSchema), 'OK'),
    400: jsonContent(ValidationErrorSchema, 'Invalid request'),
  },
});
