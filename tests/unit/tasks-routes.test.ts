import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../electron/db', () => ({
  ensureDefaultCompany: vi.fn().mockReturnValue(1),
  getTasks: vi.fn().mockReturnValue([]),
  createTask: vi.fn().mockReturnValue({ id: 1, company_id: 1, goal_id: null, title: 'Test', description: '', assigned_agent: '', status: 'backlog', priority: 'medium', needs_approval: 0, approval_status: 'none', created_at: '', updated_at: '' }),
  updateTask: vi.fn().mockReturnValue({ id: 1, status: 'in_progress' }),
  deleteTask: vi.fn(),
  getTaskComments: vi.fn().mockReturnValue([]),
  addTaskComment: vi.fn().mockReturnValue({ id: 1, task_id: 1, author: 'human', is_agent: 0, body: 'hi', created_at: '' }),
}));

import { handleTaskRoutes } from '../../electron/api/routes/tasks';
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
  } as unknown as ServerResponse;
}

describe('handleTaskRoutes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('GET /api/tasks returns task list', async () => {
    expect(await handleTaskRoutes(makeReq('GET', '/api/tasks'), makeRes(), new URL('http://localhost/api/tasks'), {} as never)).toBe(true);
  });
  it('POST /api/tasks creates a task', async () => {
    expect(await handleTaskRoutes(makeReq('POST', '/api/tasks', { title: 'Do work' }), makeRes(), new URL('http://localhost/api/tasks'), {} as never)).toBe(true);
  });
  it('PUT /api/tasks/1 updates status', async () => {
    expect(await handleTaskRoutes(makeReq('PUT', '/api/tasks/1', { status: 'in_progress' }), makeRes(), new URL('http://localhost/api/tasks/1'), {} as never)).toBe(true);
  });
  it('DELETE /api/tasks/1 deletes task', async () => {
    expect(await handleTaskRoutes(makeReq('DELETE', '/api/tasks/1'), makeRes(), new URL('http://localhost/api/tasks/1'), {} as never)).toBe(true);
  });
  it('GET /api/tasks/1/comments returns comments', async () => {
    expect(await handleTaskRoutes(makeReq('GET', '/api/tasks/1/comments'), makeRes(), new URL('http://localhost/api/tasks/1/comments'), {} as never)).toBe(true);
  });
  it('POST /api/tasks/1/comments adds comment', async () => {
    expect(await handleTaskRoutes(makeReq('POST', '/api/tasks/1/comments', { author: 'human', body: 'hi' }), makeRes(), new URL('http://localhost/api/tasks/1/comments'), {} as never)).toBe(true);
  });
  it('returns false for unrelated paths', async () => {
    expect(await handleTaskRoutes(makeReq('GET', '/api/other'), makeRes(), new URL('http://localhost/api/other'), {} as never)).toBe(false);
  });
});
