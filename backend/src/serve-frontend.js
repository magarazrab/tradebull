import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function serveFrontend(app) {
  // Docker: /app/frontend/dist
  // Local monorepo: ../../frontend/dist from src/
  const candidates = [
    path.join(__dirname, '../../frontend/dist'),
    path.join(process.cwd(), 'frontend/dist'),
    path.join(__dirname, '../frontend/dist'),
  ];

  let distPath = null;
  for (const p of candidates) {
    if (fs.existsSync(path.join(p, 'index.html'))) {
      distPath = p;
      break;
    }
  }

  if (!distPath) {
    console.log('Frontend dist not found — API-only mode');
    return;
  }

  console.log('Serving frontend from', distPath);
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') return next();
    res.sendFile(path.join(distPath, 'index.html'), (err) => {
      if (err) next();
    });
  });
}
