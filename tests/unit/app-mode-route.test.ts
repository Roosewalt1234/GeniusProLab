import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@electron/utils/store', () => ({
  getSetting: vi.fn(),
  setSetting: vi.fn(),
}));

vi.mock('../../electron/api/route-utils', () => ({
  parseJsonBody: vi.fn(),
  sendJson: vi.fn(),
  setCorsHeaders: vi.fn(),
  requireJsonContentType: vi.fn(),
}));

import { getSetting, setSetting } from '../../electron/utils/store';
import { parseJsonBody, sendJson } from '../../electron/api/route-utils';
import { handleAppModeRoutes } from '../../electron/api/routes/app-mode';
import type { IncomingMessage, ServerResponse } from 'http';

function makeReq(method: string, pathname: string): IncomingMessage {
  return {
    method,
    url: `http://localhost${pathname}`,
    headers: { 'content-type': 'application/json' },
  } as unknown as IncomingMessage;
}

function makeRes(): ServerResponse {
  return {
    writeHead: vi.fn(),
    end: vi.fn(),
    getHeader: vi.fn(),
    setHeader: vi.fn(),
  } as unknown as ServerResponse;
}

describe('handleAppModeRoutes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('GET /api/app-mode returns current mode', async () => {
    vi.mocked(getSetting).mockResolvedValueOnce('solo');
    const req = makeReq('GET', '/api/app-mode');
    const res = makeRes();
    const handled = await handleAppModeRoutes(req, res, new URL('http://localhost/api/app-mode'), {} as never);
    expect(handled).toBe(true);
    expect(vi.mocked(getSetting)).toHaveBeenCalledWith('appMode');
  });

  it('PUT /api/app-mode updates mode to business', async () => {
    vi.mocked(parseJsonBody).mockResolvedValueOnce({ mode: 'business' });
    vi.mocked(setSetting).mockResolvedValue(undefined);
    const req = makeReq('PUT', '/api/app-mode');
    const res = makeRes();
    const handled = await handleAppModeRoutes(req, res, new URL('http://localhost/api/app-mode'), {} as never);
    expect(handled).toBe(true);
    expect(vi.mocked(setSetting)).toHaveBeenCalledWith('appMode', 'business');
  });

  it('returns false for unrecognised paths', async () => {
    const req = makeReq('GET', '/api/other');
    const res = makeRes();
    const handled = await handleAppModeRoutes(req, res, new URL('http://localhost/api/other'), {} as never);
    expect(handled).toBe(false);
  });
});
