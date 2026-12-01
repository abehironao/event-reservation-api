import { createRoute, z } from '@hono/zod-openapi';
import {
  CreateEventBodySchema,
  ErrorSchema,
  EventIdParamSchema,
  EventSchema,
  ReservationSchema,
  UserHeaderSchema,
} from '../schemas';

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { 'application/json': { schema } },
  description,
});

export const createEventRoute = createRoute({
  method: 'post',
  path: '/events',
  tags: ['Events'],
  summary: 'Create an event',
  request: { body: { content: { 'application/json': { schema: CreateEventBodySchema } } } },
  responses: {
    201: json(EventSchema, 'Created'),
    400: json(ErrorSchema, 'Invalid request'),
    422: json(ErrorSchema, 'Business rule error (e.g. endsAt is before startsAt)'),
  },
});

export const listEventsRoute = createRoute({
  method: 'get',
  path: '/events',
  tags: ['Events'],
  summary: 'List events',
  responses: {
    200: json(z.array(EventSchema), 'OK'),
  },
});

export const getEventRoute = createRoute({
  method: 'get',
  path: '/events/{eventId}',
  tags: ['Events'],
  summary: 'Get an event',
  request: { params: EventIdParamSchema },
  responses: {
    200: json(EventSchema, 'OK'),
    400: json(ErrorSchema, 'Invalid request'),
    404: json(ErrorSchema, 'Event not found'),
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
    201: json(ReservationSchema, 'Reserved'),
    400: json(ErrorSchema, 'Invalid request'),
    404: json(ErrorSchema, 'Event not found'),
    409: json(ErrorSchema, 'EVENT_FULL / ALREADY_RESERVED / RESERVATION_CLOSED'),
  },
});
