import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { DomainError, type DomainErrorCode } from '../../domain/errors';

/**
 * Domain error code -> HTTP status.
 * `Record<DomainErrorCode, ...>` makes a type error if a new code is added but not mapped here.
 */
const statusByCode: Record<DomainErrorCode, ContentfulStatusCode> = {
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
    return c.json({ code: err.code, message: err.message }, statusByCode[err.code]);
  }

  console.error(err);
  return c.json({ code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong' }, 500);
};
