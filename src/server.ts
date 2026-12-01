import { serve } from '@hono/node-server';
import { buildContainer } from './container';
import { createApp } from './presentation/http/app';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set');
}
const port = Number(process.env.PORT ?? 3000);

const container = buildContainer({ databaseUrl });
const app = createApp(container.cradle);

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`);
  console.log(`API docs: http://localhost:${info.port}/docs`);
});

const shutdown = async () => {
  server.close();
  await container.cradle.prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
