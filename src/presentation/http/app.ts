import { OpenAPIHono } from '@hono/zod-openapi';
import { swaggerUI } from '@hono/swagger-ui';
import type { Cradle } from '../../container';
import { handleError } from './errors';
import { registerEventHandlers } from './handlers/event-handlers';
import { registerReservationHandlers } from './handlers/reservation-handlers';

export const openApiInfo = {
  openapi: '3.1.0',
  info: {
    title: 'Event Reservation API',
    version: '0.1.0',
    description: 'Sample API for event reservations (Hono + OpenAPI + Prisma, Clean Architecture)',
  },
};

export const createApp = (cradle: Cradle) => {
  const app = new OpenAPIHono({
    // Same error shape for request validation errors
    defaultHook: (result, c) => {
      if (!result.success) {
        return c.json(
          {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request',
            details: result.error.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message,
            })),
          },
          400,
        );
      }
    },
  });

  app.onError(handleError);
  app.notFound((c) => c.json({ code: 'NOT_FOUND', message: 'Route not found' }, 404));

  app.get('/health', (c) => c.json({ status: 'ok' }));

  registerEventHandlers(app, cradle);
  registerReservationHandlers(app, cradle);

  app.doc31('/openapi.json', openApiInfo);
  app.get('/docs', swaggerUI({ url: '/openapi.json' }));
  app.get('/', (c) => c.redirect('/docs'));

  return app;
};
