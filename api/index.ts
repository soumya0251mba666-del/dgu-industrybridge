import type { Request, Response } from 'express';
import { createApiApp } from '../server/app.js';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  try {
    const rawUrl = req.url || '/api';
    const parsed = new URL(rawUrl, 'http://localhost');
    const rewrittenSubpath = parsed.searchParams.get('__vercel_path');

    if (rewrittenSubpath !== null) {
      parsed.searchParams.delete('__vercel_path');
      const cleanSubpath = rewrittenSubpath.replace(/^\/+/, '');
      const qs = parsed.searchParams.toString();
      req.url = `/api${cleanSubpath ? `/${cleanSubpath}` : ''}${qs ? `?${qs}` : ''}`;
    } else if (!parsed.pathname.startsWith('/api')) {
      const qs = parsed.searchParams.toString();
      req.url = `/api${parsed.pathname.startsWith('/') ? '' : '/'}${parsed.pathname}${qs ? `?${qs}` : ''}`;
    }

    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error. Please try again.' });
    }
  }
}
