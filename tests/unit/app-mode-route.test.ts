import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@electron/utils/store', () => ({
  getSetting: vi.fn(),
  setSetting: vi.fn(),
}));

import { getSetting, setSetting } from '../../electron/utils/store';
import { handleAppModeRoutes } from '../../electron/api/routes/app-mode';
import type { IncomingMessage, ServerResponse } from 'http';

function makeReq(method: string, pathname: string, body?: object): IncomingMessage {
  const req = {
    method,
    url: `http://localhost${pathname}`,
    on: vi.fn((event: string, cb: (chunk?: unknown) => void) => {
      if (event === 'data' && body) cb(JSON.stringify(body));
      if (event === 'end') cb();
    }),
    headers: { 'content-type': 'application/json' },
  } as unknown as IncomingMessage;
  return req;
}

function makeRes() {
  const chunks: string[] = [];
  const res = {
    writeHead: vi.fn(),
    end: vi.fn((data: string) => chunks.push(data)),
    getHeader: vi.fn(),
    setHeader: vi.fn(),
    _body: () => JSON.parse(chunks.join('')),
  };
  return res as unknown as ServerResponse & { _body: () => unknown };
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
    vi.mocked(setSetting).mockResolvedValueOnce(undefined);
    const req = makeReq('PUT', '/api/app-mode', { mode: 'business' });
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
