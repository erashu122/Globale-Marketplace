import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { ENV } from './server/config/env.ts';
import { getDbMode, initDatabase } from './server/db/store.ts';

import { createApiApp } from './server/app.ts';
import { UPLOADS_DIR } from './server/routes/uploadRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ZIP_EXCLUDED = new Set([
  'node_modules',
  'dist',
  '.git',
  '.aistudio',
  '.env',
  '.env.local',
  '.DS_Store',
  'uploads',
]);

function addDirectoryToZip(zip: JSZip, dirPath: string, zipFolderPath = '') {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (ZIP_EXCLUDED.has(entry.name)) {
      continue;
    }
    const relPath = zipFolderPath ? `${zipFolderPath}/${entry.name}` : entry.name;
    if (relPath === 'server/data') {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      addDirectoryToZip(zip, fullPath, relPath);
    } else if (entry.isFile()) {
      const data = fs.readFileSync(fullPath);
      zip.file(relPath, data);
    }
  }
}

async function startServer() {
  const app = createApiApp();
  try {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch (err) {
    console.warn('Could not pre-create uploads directory:', err instanceof Error ? err.message : err);
  }
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      next();
    },
    express.static(UPLOADS_DIR)
  );

  app.get('/api/export-zip', async (_req, res) => {
    try {
      const zip = new JSZip();
      addDirectoryToZip(zip, __dirname);
      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="global-e-auction-marketplace-source.zip"'
      );
      res.send(buffer);
    } catch {
      res.status(500).json({ message: 'Unable to package source archive.' });
    }
  });

  if (!ENV.isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ message: 'API route not found.' });
        return;
      }
      if (!fs.existsSync(indexHtml)) {
        res.status(503).send('Frontend build not found.');
        return;
      }
      res.sendFile(indexHtml);
    });
  }

  const dbMode = await initDatabase();

  app.listen(ENV.port, '0.0.0.0', () => {
    console.log(
      `GLOBAL E-MARKETPLACE server listening on http://0.0.0.0:${ENV.port} (db: ${dbMode})`
    );
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
