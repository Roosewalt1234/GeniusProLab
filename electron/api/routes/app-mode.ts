/**
 * App Mode Route
 * GET  /api/app-mode  → { mode: 'solo' | 'business' }
 * PUT  /api/app-mode  body: { mode: 'solo' | 'business' } → { ok: true, mode }
 */
import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { parseJsonBody, sendJson } from '../route-utils';
import { getSetting, setSetting } from '../../utils/store';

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
    try {
      const body = await parseJsonBody<{ mode: 'solo' | 'business' }>(req);
      if (!body || typeof body !== 'object') {
        sendJson(res, 400, { success: false, error: 'Body must be a JSON object' });
        return true;
      }
      const mode = body.mode === 'business' ? 'business' : 'solo';
      await setSetting('appMode', mode);
      if (mode === 'business') {
        await setSetting('businessModeEverUnlocked', true);
      }
      sendJson(res, 200, { ok: true, mode });
    } catch (err) {
      sendJson(res, 500, { success: false, error: String(err) });
    }
    return true;
  }

  // Method not supported
  sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  return true;
}
