import { z } from '@hono/zod-openapi';
import type { EventDto, MyReservationDto, ReservationDto } from '../../application/dto';
import type { DomainErrorCode } from '../../domain/errors';

// ---------- Errors ----------

/** 400: the request does not match the schema */
export const ValidationErrorSchema = z
  .object({
    code: z.literal('VALIDATION_ERROR'),
    message: z.string().openapi({ example: 'Invalid request' }),
    details: z.array(z.object({ path: z.string(), message: z.string() })),
  })
  .openapi('ValidationError');

/**
 * Error body that lists only the codes this response can return.
 * Clients can use `code` in a switch statement, and the type checks that no case is missing.
 */
export const domainErrorSchema = <const T extends readonly [DomainErrorCode, ...DomainErrorCode[]]>(
  codes: T,
) =>
  z.object({
    code: z.enum(codes),
    message: z.string(),
  });

export const jsonContent = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { 'application/json': { schema } },
  description,
});

const DateTimeSchema = z.iso
  .datetime({ offset: true })
  .openapi({ example: '2026-12-01T10:00:00+09:00' });

export const UserHeaderSchema = z.object({
  'x-user-id': z
    .string()
    .min(1)
    .max(64)
    .openapi({
      param: { name: 'x-user-id', in: 'header' },
      description: 'Simple user id instead of real authentication',
      example: 'user-1',
    }),
});

// ---------- Event ----------

export const EventIdParamSchema = z.object({
  eventId: z.uuid().openapi({ param: { name: 'eventId', in: 'path' } }),
});

export const CreateEventBodySchema = z
  .object({
    title: z.string().min(1).max(100).openapi({ example: 'TypeScript Meetup #1' }),
    description: z.string().max(1000).nullable().optional().openapi({ example: 'Monthly meetup' }),
    capacity: z.int().min(1).max(10_000).openapi({ example: 30 }),
    startsAt: DateTimeSchema,
    endsAt: DateTimeSchema,
    reservationOpensAt: DateTimeSchema,
    reservationClosesAt: DateTimeSchema,
  })
  .openapi('CreateEventRequest');

export const EventSchema = z
  .object({
    id: z.uuid(),
    title: z.string(),
    description: z.string().nullable(),
    capacity: z.int(),
    remainingSeats: z.int().openapi({ example: 12 }),
    startsAt: DateTimeSchema,
    endsAt: DateTimeSchema,
    reservationOpensAt: DateTimeSchema,
    reservationClosesAt: DateTimeSchema,
  })
  .openapi('Event');

// ---------- Reservation ----------

export const ReservationIdParamSchema = z.object({
  reservationId: z.uuid().openapi({ param: { name: 'reservationId', in: 'path' } }),
});

export const ReservationSchema = z
  .object({
    id: z.uuid(),
    eventId: z.uuid(),
    userId: z.string(),
    status: z.enum(['RESERVED', 'CANCELED']),
    reservedAt: DateTimeSchema,
    canceledAt: DateTimeSchema.nullable(),
  })
  .openapi('Reservation');

export const MyReservationSchema = ReservationSchema.extend({
  event: z.object({
    id: z.uuid(),
    title: z.string(),
    startsAt: DateTimeSchema,
    endsAt: DateTimeSchema,
  }),
}).openapi('MyReservation');

// ---------- Serializers (Date -> ISO string) ----------

export const serializeEvent = (dto: EventDto): z.infer<typeof EventSchema> => ({
  ...dto,
  startsAt: dto.startsAt.toISOString(),
  endsAt: dto.endsAt.toISOString(),
  reservationOpensAt: dto.reservationOpensAt.toISOString(),
  reservationClosesAt: dto.reservationClosesAt.toISOString(),
});

export const serializeReservation = (dto: ReservationDto): z.infer<typeof ReservationSchema> => ({
  ...dto,
  reservedAt: dto.reservedAt.toISOString(),
  canceledAt: dto.canceledAt?.toISOString() ?? null,
});

export const serializeMyReservation = (
  dto: MyReservationDto,
): z.infer<typeof MyReservationSchema> => ({
  ...serializeReservation(dto),
  event: {
    ...dto.event,
    startsAt: dto.event.startsAt.toISOString(),
    endsAt: dto.event.endsAt.toISOString(),
  },
});
