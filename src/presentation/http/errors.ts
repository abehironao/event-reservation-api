import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { DomainError } from '../../domain/errors';

/** Domain error code -> HTTP status */
const statusByCode: Record<string, ContentfulStatusCode> = {
  INVALID_EVENT: 422,
  EVENT_NOT_FOUND: 404,
  RESERVATION_NOT_FOUND: 404,
  RESERVATION_CLOSED: 409,
  EVENT_FULL: 409,
  ALREADY_RESERVED: 409,
  ALREADY_CANCELED: 409,
  CANCELLATION_CLOSED: 409,
};

export const handleError = (err: Error, c: Context) => {
  if (err instanceof DomainError) {
    const status = statusByCode[err.code] ?? 400;
    return c.json({ code: err.code, message: err.message }, status);
  }

  console.error(err);
  return c.json({ code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong' }, 500);
};
