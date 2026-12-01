import { mkdirSync, writeFileSync } from 'node:fs';
import { buildContainer } from '../src/container';
import { createApp, openApiInfo } from '../src/presentation/http/app';

/**
 * Writes the OpenAPI document to openapi/openapi.json.
 * No database connection is needed (Prisma connects only on the first query).
 */
const container = buildContainer({ databaseUrl: 'postgresql://unused' });
const app = createApp(container.cradle);
const doc = app.getOpenAPI31Document(openApiInfo);

mkdirSync('openapi', { recursive: true });
writeFileSync('openapi/openapi.json', `${JSON.stringify(doc, null, 2)}\n`);
console.log('Wrote openapi/openapi.json');
