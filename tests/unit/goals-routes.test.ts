import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../electron/db', () => ({
  ensureDefaultCompany: vi.fn().mockReturnValue(1),
  getGoals: vi.fn().mockReturnValue([]),
  createGoal: vi.fn().mockReturnValue({ id: 1, company_id: 1, parent_id: null, title: 'Test', description: '', status: 'active', created_at: '', updated_at: '' }),
  updateGoal: vi.fn().mockReturnValue({ id: 1, company_id: 1, parent_id: null, title: 'Updated', description: '', status: 'active', created_at: '', updated_at: '' }),
  deleteGoal: vi.fn(),
}));

import { handleGoalRoutes } from '../../electron/api/routes/goals';
import type { IncomingMessage, ServerResponse } from 'http';

function makeReq(method: string, pathname: string, body?: object): IncomingMessage {
  return {
    method, url: `http://localhost${pathname}`,
    on: vi.fn((event: string, cb: (chunk?: unknown) => void) => {
      if (event === 'data' && body) cb(JSON.stringify(body));
      if (event === 'end') cb();
    }),
    headers: { 'content-type': 'application/json' },
  } as unknown as IncomingMessage;
}

function makeRes() {
  const chunks: string[] = [];
  return {
    writeHead: vi.fn(), end: vi.fn((d: string) => chunks.push(d)),
    setHeader: vi.fn(), getHeader: vi.fn(),
    _body: () => JSON.parse(chunks.join('')),
  } as unknown as ServerResponse & { _body: () => unknown };
}

describe('handleGoalRoutes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('GET /api/goals returns goal list', async () => {
    expect(await handleGoalRoutes(makeReq('GET', '/api/goals'), makeRes(), new URL('http://localhost/api/goals'), {} as never)).toBe(true);
  });
  it('POST /api/goals creates a goal', async () => {
    expect(await handleGoalRoutes(makeReq('POST', '/api/goals', { title: 'New goal' }), makeRes(), new URL('http://localhost/api/goals'), {} as never)).toBe(true);
  });
  it('PUT /api/goals/1 updates a goal', async () => {
    expect(await handleGoalRoutes(makeReq('PUT', '/api/goals/1', { title: 'Updated' }), makeRes(), new URL('http://localhost/api/goals/1'), {} as never)).toBe(true);
  });
  it('DELETE /api/goals/1 deletes a goal', async () => {
    expect(await handleGoalRoutes(makeReq('DELETE', '/api/goals/1'), makeRes(), new URL('http://localhost/api/goals/1'), {} as never)).toBe(true);
  });
  it('returns false for unrelated paths', async () => {
    expect(await handleGoalRoutes(makeReq('GET', '/api/other'), makeRes(), new URL('http://localhost/api/other'), {} as never)).toBe(false);
  });
});
