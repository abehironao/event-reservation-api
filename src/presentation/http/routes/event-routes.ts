import { createRoute, z } from '@hono/zod-openapi';
import {
  CreateEventBodySchema,
  domainErrorSchema,
  EventIdParamSchema,
  EventSchema,
  jsonContent,
  ReservationSchema,
  UserHeaderSchema,
  ValidationErrorSchema,
} from '../schemas';

export const createEventRoute = createRoute({
  method: 'post',
  path: '/events',
  tags: ['Events'],
  summary: 'Create an event',
  request: { body: { content: { 'application/json': { schema: CreateEventBodySchema } } } },
  responses: {
    201: jsonContent(EventSchema, 'Created'),
    400: jsonContent(ValidationErrorSchema, 'Invalid request'),
    422: jsonContent(
      domainErrorSchema(['INVALID_EVENT']),
      'Business rule error (e.g. endsAt is before startsAt)',
    ),
  },
});

export const listEventsRoute = createRoute({
  method: 'get',
  path: '/events',
  tags: ['Events'],
  summary: 'List events',
  responses: {
    200: jsonContent(z.array(EventSchema), 'OK'),
  },
});

export const getEventRoute = createRoute({
  method: 'get',
  path: '/events/{eventId}',
  tags: ['Events'],
  summary: 'Get an event',
  request: { params: EventIdParamSchema },
  responses: {
    200: jsonContent(EventSchema, 'OK'),
    400: jsonContent(ValidationErrorSchema, 'Invalid request'),
    404: jsonContent(domainErrorSchema(['EVENT_NOT_FOUND']), 'Event not found'),
  },
});

export const reserveEventRoute = createRoute({
  method: 'post',
  path: '/events/{eventId}/reservations',
  tags: ['Reservations'],
  summary: 'Reserve a seat',
  description:
    'Safe for concurrent requests: the event row is locked, so the capacity is never exceeded.',
  request: { params: EventIdParamSchema, headers: UserHeaderSchema },
  responses: {
    201: jsonContent(ReservationSchema, 'Reserved'),
    400: jsonContent(ValidationErrorSchema, 'Invalid request'),
    404: jsonContent(domainErrorSchema(['EVENT_NOT_FOUND']), 'Event not found'),
    409: jsonContent(
      domainErrorSchema(['EVENT_FULL', 'ALREADY_RESERVED', 'RESERVATION_CLOSED']),
      [
        'The reservation cannot be made now. Check `code`:',
        '- `EVENT_FULL`: no seats are left',
        '- `ALREADY_RESERVED`: you have already reserved this event',
        '- `RESERVATION_CLOSED`: outside the reservation period',
      ].join('\n'),
    ),
  },
});
