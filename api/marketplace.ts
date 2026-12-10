import type { IncomingMessage, ServerResponse } from 'node:http';
async function initializeApi() {
  const { createApiApp } = await import('../server/app.ts');
  const { initDatabase } = await import('../server/db/store.ts');
  await initDatabase({ hosted: true });

  const api = createApiApp();
  api.use((_req, res) => res.status(404).json({ message: 'API route not found.' }));
  return api;
}

let ready: ReturnType<typeof initializeApi> | undefined;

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
  let api: Awaited<ReturnType<typeof initializeApi>>;
  try {
    if (!process.env.DATABASE_URL?.trim() || !process.env.JWT_SECRET?.trim()) {
      res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ message: 'The server needs DATABASE_URL and JWT_SECRET.' }));
      return;
    }
    ready ??= initializeApi();
    api = await ready;
  } catch (error) {
    ready = undefined;
    const code = (error as NodeJS.ErrnoException)?.code;
    console.error('Marketplace API initialization failed:', code || (error as Error)?.name);
    res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    let message = 'The server could not initialize the marketplace API. Check the Vercel database settings.';
    if (code === 'LOCAL_DATABASE_URL') {
      message = 'DATABASE_URL uses localhost. Set a hosted PostgreSQL connection URL in Vercel and redeploy.';
    } else if (code === '28P01') {
      message = 'PostgreSQL rejected the database credentials. Check DATABASE_URL in Vercel and redeploy.';
    } else if (code === 'ERR_MODULE_NOT_FOUND' || code === 'MODULE_NOT_FOUND') {
      message = 'The server could not load the marketplace API.';
    }
    res.end(JSON.stringify({ message }));
    return;
  }

  restoreApiPath(req);
  api(req, res);
}
