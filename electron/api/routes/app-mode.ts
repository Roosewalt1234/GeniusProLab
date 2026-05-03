/**
 * App Mode Route
 * GET  /api/app-mode  → { mode: 'solo' | 'business' }
 * PUT  /api/app-mode  body: { mode: 'solo' | 'business' } → { ok: true, mode }
 */
import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { sendJson } from '../route-utils';
import { getSetting, setSetting } from '../../utils/store';

function readBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    const chunks: string[] = [];
    req.on('data', (chunk: unknown) => chunks.push(String(chunk)));
    req.on('end', () => {
      try {
        const raw = chunks.join('').trim();
        resolve(raw ? (JSON.parse(raw) as T) : ({} as T));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

export async function handleAppModeRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  _ctx: HostApiContext,
): Promise<boolean> {
  if (url.pathname !== '/api/app-mode') return false;

  if (req.method === 'GET') {
    const mode = await getSetting('appMode');
    sendJson(res, 200, { mode });
    return true;
  }

  if (req.method === 'PUT') {
    const body = await readBody<{ mode: 'solo' | 'business' }>(req);
    const mode = body.mode === 'business' ? 'business' : 'solo';
    await setSetting('appMode', mode);
    if (mode === 'business') {
      await setSetting('businessModeEverUnlocked', true);
    }
    sendJson(res, 200, { ok: true, mode });
    return true;
  }

  return false;
}
