import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/app.ts';
import { ENV } from '../server/config/env.ts';
import { initDatabase } from '../server/db/store.ts';

const api = createApiApp();
api.use((_req, res) => res.status(404).json({ message: 'API route not found.' }));

let ready: ReturnType<typeof initDatabase> | undefined;

function restoreApiPath(req: IncomingMessage): void {
  const url = new URL(req.url || '/', 'http://localhost');
  const rewrittenPath = url.searchParams.get('__gea_api_path');
  url.searchParams.delete('__gea_api_path');
  const pathname = rewrittenPath !== null && (url.pathname === '/api/marketplace' || url.pathname === '/api/marketplace.ts')
    ? '/api/' + rewrittenPath
    : url.pathname;
  req.url = pathname + url.search;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    if (!ENV.databaseUrl || !ENV.hasConfiguredJwtSecret) {
      res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ message: 'The server needs DATABASE_URL and JWT_SECRET.' }));
      return;
    }
    ready ??= initDatabase({ hosted: true });
    await ready;
  } catch {
    ready = undefined;
    res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ message: 'The server could not initialize PostgreSQL. Check the Vercel database settings.' }));
    return;
  }

  restoreApiPath(req);
  api(req, res);
}
