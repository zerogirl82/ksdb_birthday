// Local development / traditional-hosting entry point (NOT used by Vercel —
// Vercel uses api/index.ts instead, per vercel.json's rewrites). This file
// runs the same Express app but adds an always-on HTTP server plus the
// Vite dev middleware (or static file serving) that only make sense outside
// of Vercel's serverless model.
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

import { createApp } from './api/_lib/app.js';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Birthday Management Server running on port ${PORT}`);
  });
}

startServer();
