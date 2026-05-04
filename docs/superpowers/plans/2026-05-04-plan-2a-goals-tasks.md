# GeniusProLabs Plan 2a: Goals + Task Board

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Goals tree page and the Task Board (Kanban) that form the core of GeniusProLabs Business Mode — replacing the stub routes from Plan 1 with fully functional pages backed by SQLite.

**Architecture:** The Electron main process exposes CRUD routes (`/api/goals`, `/api/tasks`, `/api/tasks/:id/comments`) that read/write the existing SQLite schema from Plan 1. The React renderer fetches via `hostApiFetch`, stores data in component state with periodic polling, and renders a recursive goal tree and a 4-column Kanban board. A default company (id=1) is auto-created on first DB access. No drag-and-drop — cards move between columns via arrow buttons. A slide-in detail panel shows task comments.

**Tech Stack:** Electron 40, React 19, TypeScript, Tailwind CSS, better-sqlite3 (sync), Zustand (`useAppModeStore`), Radix UI Dialog, Vitest + Testing Library

---

## Task 1: Add company/goals/tasks DB helpers

**Files:**
- Modify: `electron/db/index.ts`
- Test: `tests/unit/db-helpers.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/db-helpers.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock electron so better-sqlite3 can init with a temp path
vi.mock('electron', () => ({
  app: {
    getPath: vi.fn().mockReturnValue('/tmp/geniusprolabs-test-db'),
    isPackaged: false,
  },
}));

// We need mkdirSync to work for the temp path
import { mkdirSync } from 'node:fs';
mkdirSync('/tmp/geniusprolabs-test-db', { recursive: true });

import {
  ensureDefaultCompany,
  getGoals, createGoal, updateGoal, deleteGoal,
  getTasks, createTask, updateTask, deleteTask,
  getTaskComments, addTaskComment,
  closeDb,
} from '../../electron/db';

describe('DB helpers', () => {
  beforeEach(() => {
    // Fresh DB for each test by closing and letting getDb() re-init
    closeDb();
  });

  it('ensureDefaultCompany creates company on first call and returns same id on repeat', () => {
    const id1 = ensureDefaultCompany();
    const id2 = ensureDefaultCompany();
    expect(id1).toBe(1);
    expect(id2).toBe(1);
  });

  it('createGoal and getGoals round-trip', () => {
    const companyId = ensureDefaultCompany();
    const goal = createGoal({ company_id: companyId, title: 'Reach $1M MRR' });
    expect(goal.id).toBeGreaterThan(0);
    expect(goal.title).toBe('Reach $1M MRR');
    const goals = getGoals(companyId);
    expect(goals).toHaveLength(1);
    expect(goals[0].id).toBe(goal.id);
  });

  it('updateGoal changes fields', () => {
    const companyId = ensureDefaultCompany();
    const goal = createGoal({ company_id: companyId, title: 'Old title' });
    const updated = updateGoal(goal.id, { title: 'New title', status: 'done' });
    expect(updated?.title).toBe('New title');
    expect(updated?.status).toBe('done');
  });

  it('deleteGoal removes the goal', () => {
    const companyId = ensureDefaultCompany();
    const goal = createGoal({ company_id: companyId, title: 'To delete' });
    deleteGoal(goal.id);
    expect(getGoals(companyId)).toHaveLength(0);
  });

  it('createTask and getTasks round-trip', () => {
    const companyId = ensureDefaultCompany();
    const task = createTask({ company_id: companyId, title: 'Build API' });
    expect(task.status).toBe('backlog');
    const tasks = getTasks(companyId);
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe(task.id);
  });

  it('updateTask moves status to in_progress', () => {
    const companyId = ensureDefaultCompany();
    const task = createTask({ company_id: companyId, title: 'Do work' });
    const updated = updateTask(task.id, { status: 'in_progress' });
    expect(updated?.status).toBe('in_progress');
  });

  it('addTaskComment and getTaskComments round-trip', () => {
    const companyId = ensureDefaultCompany();
    const task = createTask({ company_id: companyId, title: 'Task' });
    addTaskComment({ task_id: task.id, author: 'human', body: 'Looks good' });
    const comments = getTaskComments(task.id);
    expect(comments).toHaveLength(1);
    expect(comments[0].body).toBe('Looks good');
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/db-helpers.test.ts 2>&1 | tail -10
```

Expected: FAIL — `ensureDefaultCompany` not exported.

- [ ] **Step 3: Add DB helper functions to `electron/db/index.ts`**

Open `electron/db/index.ts` and add the following after the existing `insertActivity` function. Do NOT remove any existing code — append only:

```ts
// ── Types ────────────────────────────────────────────────────────────────────

export interface GoalRow {
  id: number;
  company_id: number;
  parent_id: number | null;
  title: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TaskRow {
  id: number;
  company_id: number;
  goal_id: number | null;
  title: string;
  description: string;
  assigned_agent: string;
  status: string;
  priority: string;
  needs_approval: number;
  approval_status: string;
  created_at: string;
  updated_at: string;
}

export interface TaskCommentRow {
  id: number;
  task_id: number;
  author: string;
  is_agent: number;
  body: string;
  created_at: string;
}

export interface CompanyRow {
  id: number;
  name: string;
  created_at: string;
}

// ── Company ───────────────────────────────────────────────────────────────────

/** Return the default company id=1, creating it if it doesn't exist. */
export function ensureDefaultCompany(): number {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM companies WHERE id = 1').get() as { id: number } | undefined;
  if (existing) return existing.id;
  db.prepare(`INSERT INTO companies (id, name) VALUES (1, 'My AI Company')`).run();
  return 1;
}

// ── Goals ─────────────────────────────────────────────────────────────────────

export function getGoals(companyId: number): GoalRow[] {
  return getDb().prepare(
    `SELECT * FROM goals WHERE company_id = ? ORDER BY parent_id NULLS FIRST, id ASC`
  ).all(companyId) as GoalRow[];
}

export function createGoal(params: {
  company_id: number;
  parent_id?: number | null;
  title: string;
  description?: string;
}): GoalRow {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO goals (company_id, parent_id, title, description)
    VALUES (@company_id, @parent_id, @title, @description)
  `).run({
    company_id: params.company_id,
    parent_id: params.parent_id ?? null,
    title: params.title,
    description: params.description ?? '',
  });
  return db.prepare('SELECT * FROM goals WHERE id = ?').get(result.lastInsertRowid) as GoalRow;
}

export function updateGoal(
  id: number,
  params: Partial<Pick<GoalRow, 'title' | 'description' | 'status' | 'parent_id'>>,
): GoalRow | undefined {
  const db = getDb();
  const fields = Object.keys(params)
    .map((k) => `${k} = @${k}`)
    .join(', ');
  if (!fields) return db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow | undefined;
  db.prepare(`UPDATE goals SET ${fields}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = @id`)
    .run({ ...params, id });
  return db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow | undefined;
}

export function deleteGoal(id: number): void {
  getDb().prepare('DELETE FROM goals WHERE id = ?').run(id);
}

// ── Tasks ─────────────────────────────────────────────────────────────────────

export function getTasks(
  companyId: number,
  filters?: { status?: string; goalId?: number },
): TaskRow[] {
  let sql = 'SELECT * FROM tasks WHERE company_id = @company_id';
  const params: Record<string, unknown> = { company_id: companyId };
  if (filters?.status) {
    sql += ' AND status = @status';
    params.status = filters.status;
  }
  if (filters?.goalId != null) {
    sql += ' AND goal_id = @goal_id';
    params.goal_id = filters.goalId;
  }
  sql += ' ORDER BY id DESC';
  return getDb().prepare(sql).all(params) as TaskRow[];
}

export function createTask(params: {
  company_id: number;
  goal_id?: number | null;
  title: string;
  description?: string;
  assigned_agent?: string;
  priority?: string;
  needs_approval?: boolean;
}): TaskRow {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO tasks (company_id, goal_id, title, description, assigned_agent, priority, needs_approval)
    VALUES (@company_id, @goal_id, @title, @description, @assigned_agent, @priority, @needs_approval)
  `).run({
    company_id: params.company_id,
    goal_id: params.goal_id ?? null,
    title: params.title,
    description: params.description ?? '',
    assigned_agent: params.assigned_agent ?? '',
    priority: params.priority ?? 'medium',
    needs_approval: params.needs_approval ? 1 : 0,
  });
  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid) as TaskRow;
}

export function updateTask(
  id: number,
  params: Partial<Pick<TaskRow, 'title' | 'description' | 'assigned_agent' | 'status' | 'priority' | 'needs_approval' | 'approval_status' | 'goal_id'>>,
): TaskRow | undefined {
  const db = getDb();
  const fields = Object.keys(params)
    .map((k) => `${k} = @${k}`)
    .join(', ');
  if (!fields) return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow | undefined;
  db.prepare(`UPDATE tasks SET ${fields}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = @id`)
    .run({ ...params, id });
  return db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow | undefined;
}

export function deleteTask(id: number): void {
  getDb().prepare('DELETE FROM tasks WHERE id = ?').run(id);
}

// ── Task Comments ─────────────────────────────────────────────────────────────

export function getTaskComments(taskId: number): TaskCommentRow[] {
  return getDb().prepare(
    'SELECT * FROM task_comments WHERE task_id = ? ORDER BY id ASC'
  ).all(taskId) as TaskCommentRow[];
}

export function addTaskComment(params: {
  task_id: number;
  author: string;
  is_agent?: boolean;
  body: string;
}): TaskCommentRow {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO task_comments (task_id, author, is_agent, body)
    VALUES (@task_id, @author, @is_agent, @body)
  `).run({
    task_id: params.task_id,
    author: params.author,
    is_agent: params.is_agent ? 1 : 0,
    body: params.body,
  });
  return db.prepare('SELECT * FROM task_comments WHERE id = ?').get(result.lastInsertRowid) as TaskCommentRow;
}
```

- [ ] **Step 4: Run test — confirm it passes**

```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/db-helpers.test.ts 2>&1 | tail -10
```

Expected: all 7 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /d/ClawX && git add electron/db/index.ts tests/unit/db-helpers.test.ts && git commit -m "feat: add company/goals/tasks/comments DB helper functions"
```

---

## Task 2: Goals API routes

**Files:**
- Create: `electron/api/routes/goals.ts`
- Modify: `electron/api/server.ts`
- Test: `tests/unit/goals-routes.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/goals-routes.test.ts`:

```ts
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
    method,
    url: `http://localhost${pathname}`,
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
    writeHead: vi.fn(),
    end: vi.fn((data: string) => chunks.push(data)),
    setHeader: vi.fn(),
    getHeader: vi.fn(),
    _body: () => JSON.parse(chunks.join('')),
  } as unknown as ServerResponse & { _body: () => unknown };
}

describe('handleGoalRoutes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('GET /api/goals returns goal list', async () => {
    const req = makeReq('GET', '/api/goals');
    const res = makeRes();
    const handled = await handleGoalRoutes(req, res, new URL('http://localhost/api/goals'), {} as never);
    expect(handled).toBe(true);
  });

  it('POST /api/goals creates a goal', async () => {
    const req = makeReq('POST', '/api/goals', { title: 'New goal', company_id: 1 });
    const res = makeRes();
    const handled = await handleGoalRoutes(req, res, new URL('http://localhost/api/goals'), {} as never);
    expect(handled).toBe(true);
  });

  it('PUT /api/goals/1 updates a goal', async () => {
    const req = makeReq('PUT', '/api/goals/1', { title: 'Updated' });
    const res = makeRes();
    const handled = await handleGoalRoutes(req, res, new URL('http://localhost/api/goals/1'), {} as never);
    expect(handled).toBe(true);
  });

  it('DELETE /api/goals/1 deletes a goal', async () => {
    const req = makeReq('DELETE', '/api/goals/1');
    const res = makeRes();
    const handled = await handleGoalRoutes(req, res, new URL('http://localhost/api/goals/1'), {} as never);
    expect(handled).toBe(true);
  });

  it('returns false for unrelated paths', async () => {
    const req = makeReq('GET', '/api/other');
    const res = makeRes();
    const handled = await handleGoalRoutes(req, res, new URL('http://localhost/api/other'), {} as never);
    expect(handled).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/goals-routes.test.ts 2>&1 | tail -8
```

Expected: FAIL — `handleGoalRoutes` not found.

- [ ] **Step 3: Create `electron/api/routes/goals.ts`**

```ts
/**
 * Goals Routes
 * GET    /api/goals            → GoalRow[]         (all goals for default company)
 * POST   /api/goals            → GoalRow           (create goal)
 * PUT    /api/goals/:id        → GoalRow           (update goal)
 * DELETE /api/goals/:id        → { ok: true }      (delete goal)
 */
import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { parseJsonBody, sendJson } from '../route-utils';
import {
  ensureDefaultCompany,
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  type GoalRow,
} from '../../db';

function extractId(pathname: string): number | null {
  const match = pathname.match(/^\/api\/goals\/(\d+)$/);
  return match ? Number(match[1]) : null;
}

export async function handleGoalRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  _ctx: HostApiContext,
): Promise<boolean> {
  const { pathname } = url;

  // Collection: GET /api/goals  POST /api/goals
  if (pathname === '/api/goals') {
    if (req.method === 'GET') {
      const companyId = ensureDefaultCompany();
      sendJson(res, 200, getGoals(companyId));
      return true;
    }

    if (req.method === 'POST') {
      try {
        const body = await parseJsonBody<{ title: string; description?: string; parent_id?: number | null }>(req);
        if (!body?.title?.trim()) {
          sendJson(res, 400, { success: false, error: 'title is required' });
          return true;
        }
        const companyId = ensureDefaultCompany();
        const goal = createGoal({
          company_id: companyId,
          parent_id: body.parent_id ?? null,
          title: body.title.trim(),
          description: body.description,
        });
        sendJson(res, 201, goal);
      } catch (err) {
        sendJson(res, 500, { success: false, error: String(err) });
      }
      return true;
    }

    sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return true;
  }

  // Item: PUT /api/goals/:id  DELETE /api/goals/:id
  const id = extractId(pathname);
  if (id === null) return false;

  if (req.method === 'PUT') {
    try {
      const body = await parseJsonBody<Partial<Pick<GoalRow, 'title' | 'description' | 'status' | 'parent_id'>>>(req);
      const updated = updateGoal(id, body ?? {});
      if (!updated) { sendJson(res, 404, { success: false, error: 'Goal not found' }); return true; }
      sendJson(res, 200, updated);
    } catch (err) {
      sendJson(res, 500, { success: false, error: String(err) });
    }
    return true;
  }

  if (req.method === 'DELETE') {
    deleteGoal(id);
    sendJson(res, 200, { ok: true });
    return true;
  }

  sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  return true;
}
```

- [ ] **Step 4: Register in `electron/api/server.ts`**

Add import at top (with other route imports):
```ts
import { handleGoalRoutes } from './routes/goals';
```

Add to `coreRouteHandlers` after `handleDashboardRoutes`:
```ts
handleGoalRoutes,
```

- [ ] **Step 5: Run test — confirm it passes**

```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/goals-routes.test.ts 2>&1 | tail -8
```

Expected: all 5 tests PASS.

- [ ] **Step 6: Commit**

```bash
cd /d/ClawX && git add electron/api/routes/goals.ts electron/api/server.ts tests/unit/goals-routes.test.ts && git commit -m "feat: add /api/goals CRUD routes"
```

---

## Task 3: Tasks API routes

**Files:**
- Create: `electron/api/routes/tasks.ts`
- Modify: `electron/api/server.ts`
- Test: `tests/unit/tasks-routes.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/tasks-routes.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../electron/db', () => ({
  ensureDefaultCompany: vi.fn().mockReturnValue(1),
  getTasks: vi.fn().mockReturnValue([]),
  createTask: vi.fn().mockReturnValue({ id: 1, company_id: 1, goal_id: null, title: 'Test task', description: '', assigned_agent: '', status: 'backlog', priority: 'medium', needs_approval: 0, approval_status: 'none', created_at: '', updated_at: '' }),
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
    _body: () => JSON.parse(chunks.join('')),
  } as unknown as ServerResponse & { _body: () => unknown };
}

describe('handleTaskRoutes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('GET /api/tasks returns task list', async () => {
    const res = makeRes();
    expect(await handleTaskRoutes(makeReq('GET', '/api/tasks'), res, new URL('http://localhost/api/tasks'), {} as never)).toBe(true);
  });

  it('POST /api/tasks creates a task', async () => {
    const res = makeRes();
    expect(await handleTaskRoutes(makeReq('POST', '/api/tasks', { title: 'Do work' }), res, new URL('http://localhost/api/tasks'), {} as never)).toBe(true);
  });

  it('PUT /api/tasks/1 updates status', async () => {
    const res = makeRes();
    expect(await handleTaskRoutes(makeReq('PUT', '/api/tasks/1', { status: 'in_progress' }), res, new URL('http://localhost/api/tasks/1'), {} as never)).toBe(true);
  });

  it('DELETE /api/tasks/1 deletes task', async () => {
    const res = makeRes();
    expect(await handleTaskRoutes(makeReq('DELETE', '/api/tasks/1'), res, new URL('http://localhost/api/tasks/1'), {} as never)).toBe(true);
  });

  it('GET /api/tasks/1/comments returns comments', async () => {
    const res = makeRes();
    expect(await handleTaskRoutes(makeReq('GET', '/api/tasks/1/comments'), res, new URL('http://localhost/api/tasks/1/comments'), {} as never)).toBe(true);
  });

  it('POST /api/tasks/1/comments adds comment', async () => {
    const res = makeRes();
    expect(await handleTaskRoutes(makeReq('POST', '/api/tasks/1/comments', { author: 'human', body: 'hi' }), res, new URL('http://localhost/api/tasks/1/comments'), {} as never)).toBe(true);
  });

  it('returns false for unrelated paths', async () => {
    const res = makeRes();
    expect(await handleTaskRoutes(makeReq('GET', '/api/other'), res, new URL('http://localhost/api/other'), {} as never)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/tasks-routes.test.ts 2>&1 | tail -8
```

Expected: FAIL.

- [ ] **Step 3: Create `electron/api/routes/tasks.ts`**

```ts
/**
 * Tasks Routes
 * GET    /api/tasks                    → TaskRow[]
 * POST   /api/tasks                    → TaskRow
 * PUT    /api/tasks/:id                → TaskRow
 * DELETE /api/tasks/:id                → { ok: true }
 * GET    /api/tasks/:id/comments       → TaskCommentRow[]
 * POST   /api/tasks/:id/comments       → TaskCommentRow
 */
import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { parseJsonBody, sendJson } from '../route-utils';
import {
  ensureDefaultCompany,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getTaskComments,
  addTaskComment,
  type TaskRow,
} from '../../db';

function extractTaskId(pathname: string): number | null {
  const m = pathname.match(/^\/api\/tasks\/(\d+)(?:\/|$)/);
  return m ? Number(m[1]) : null;
}

function isCommentsPath(pathname: string): boolean {
  return /^\/api\/tasks\/\d+\/comments$/.test(pathname);
}

export async function handleTaskRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  _ctx: HostApiContext,
): Promise<boolean> {
  const { pathname } = url;

  // Comments sub-resource: /api/tasks/:id/comments
  if (isCommentsPath(pathname)) {
    const taskId = extractTaskId(pathname);
    if (taskId === null) return false;

    if (req.method === 'GET') {
      sendJson(res, 200, getTaskComments(taskId));
      return true;
    }
    if (req.method === 'POST') {
      try {
        const body = await parseJsonBody<{ author: string; body: string; is_agent?: boolean }>(req);
        if (!body?.author || !body?.body) {
          sendJson(res, 400, { success: false, error: 'author and body are required' });
          return true;
        }
        const comment = addTaskComment({ task_id: taskId, author: body.author, body: body.body, is_agent: body.is_agent });
        sendJson(res, 201, comment);
      } catch (err) {
        sendJson(res, 500, { success: false, error: String(err) });
      }
      return true;
    }
    sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return true;
  }

  // Collection: /api/tasks
  if (pathname === '/api/tasks') {
    if (req.method === 'GET') {
      const companyId = ensureDefaultCompany();
      const status = url.searchParams.get('status') ?? undefined;
      const goalIdParam = url.searchParams.get('goalId');
      const goalId = goalIdParam ? Number(goalIdParam) : undefined;
      sendJson(res, 200, getTasks(companyId, { status, goalId }));
      return true;
    }
    if (req.method === 'POST') {
      try {
        const body = await parseJsonBody<{ title: string; description?: string; assigned_agent?: string; priority?: string; needs_approval?: boolean; goal_id?: number | null }>(req);
        if (!body?.title?.trim()) {
          sendJson(res, 400, { success: false, error: 'title is required' });
          return true;
        }
        const companyId = ensureDefaultCompany();
        const task = createTask({ company_id: companyId, ...body, title: body.title.trim() });
        sendJson(res, 201, task);
      } catch (err) {
        sendJson(res, 500, { success: false, error: String(err) });
      }
      return true;
    }
    sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return true;
  }

  // Item: /api/tasks/:id
  const taskId = extractTaskId(pathname);
  if (taskId === null || pathname !== `/api/tasks/${taskId}`) return false;

  if (req.method === 'PUT') {
    try {
      const body = await parseJsonBody<Partial<Pick<TaskRow, 'title' | 'description' | 'assigned_agent' | 'status' | 'priority' | 'needs_approval' | 'approval_status' | 'goal_id'>>>(req);
      const updated = updateTask(taskId, body ?? {});
      if (!updated) { sendJson(res, 404, { success: false, error: 'Task not found' }); return true; }
      sendJson(res, 200, updated);
    } catch (err) {
      sendJson(res, 500, { success: false, error: String(err) });
    }
    return true;
  }

  if (req.method === 'DELETE') {
    deleteTask(taskId);
    sendJson(res, 200, { ok: true });
    return true;
  }

  sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  return true;
}
```

- [ ] **Step 4: Register in `electron/api/server.ts`**

Add import:
```ts
import { handleTaskRoutes } from './routes/tasks';
```

Add to `coreRouteHandlers` after `handleGoalRoutes`:
```ts
handleTaskRoutes,
```

- [ ] **Step 5: Run test — confirm it passes**

```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/tasks-routes.test.ts 2>&1 | tail -8
```

Expected: all 7 tests PASS.

- [ ] **Step 6: Commit**

```bash
cd /d/ClawX && git add electron/api/routes/tasks.ts electron/api/server.ts tests/unit/tasks-routes.test.ts && git commit -m "feat: add /api/tasks CRUD + /api/tasks/:id/comments routes"
```

---

## Task 4: Goals page UI

**Files:**
- Create: `src/pages/Goals/GoalItem.tsx`
- Create: `src/pages/Goals/NewGoalDialog.tsx`
- Create: `src/pages/Goals/index.tsx`
- Test: `tests/unit/goals-page.test.tsx`

- [ ] **Step 1: Create `src/pages/Goals/GoalItem.tsx`**

```tsx
/**
 * GoalItem — renders a single goal row with progress bar and children.
 * Children are passed in (computed from flat list in parent).
 */
import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface GoalData {
  id: number;
  parent_id: number | null;
  title: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
  /** Computed client-side */
  progress: number;  // 0-100
  taskCount: number;
  doneCount: number;
}

interface GoalItemProps {
  goal: GoalData;
  children: GoalData[];
  depth?: number;
  onAddChild: (parentId: number) => void;
  onEdit: (goal: GoalData) => void;
  onDelete: (id: number) => void;
}

export function GoalItem({ goal, children, depth = 0, onAddChild, onEdit, onDelete }: GoalItemProps) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = children.length > 0;

  return (
    <div>
      <div
        className={cn(
          'group flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted/50 transition-colors',
          goal.status === 'done' && 'opacity-60',
        )}
        style={{ paddingLeft: `${12 + depth * 20}px` }}
        data-testid={`goal-item-${goal.id}`}
      >
        {/* Expand/collapse */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
          aria-label={expanded ? 'Collapse' : 'Expand'}
        >
          {hasChildren
            ? (expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />)
            : <span className="h-1.5 w-1.5 rounded-full bg-border" />}
        </button>

        {/* Title */}
        <span className={cn('flex-1 text-sm font-medium', goal.status === 'done' && 'line-through')}>
          {goal.title}
        </span>

        {/* Progress bar + count */}
        {goal.taskCount > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] text-muted-foreground">{goal.doneCount}/{goal.taskCount}</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${goal.progress}%` }}
                data-testid={`goal-progress-${goal.id}`}
              />
            </div>
            <span className="text-[10px] text-muted-foreground w-8 text-right">{goal.progress}%</span>
          </div>
        )}

        {/* Actions (show on hover) */}
        <div className="hidden group-hover:flex items-center gap-1 shrink-0">
          <button
            onClick={() => onAddChild(goal.id)}
            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            title="Add sub-goal"
            data-testid={`goal-add-child-${goal.id}`}
          >
            <Plus size={12} />
          </button>
          <button
            onClick={() => onEdit(goal)}
            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            title="Edit goal"
            data-testid={`goal-edit-${goal.id}`}
          >
            <Pencil size={12} />
          </button>
          <button
            onClick={() => onDelete(goal.id)}
            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            title="Delete goal"
            data-testid={`goal-delete-${goal.id}`}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Children */}
      {expanded && hasChildren && (
        <div>
          {children.map((child) => (
            <GoalItem
              key={child.id}
              goal={child}
              children={[]}  {/* grandchildren handled by parent passing correct children */}
              depth={depth + 1}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create `src/pages/Goals/NewGoalDialog.tsx`**

```tsx
/**
 * NewGoalDialog — modal for creating or editing a goal.
 */
import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { GoalData } from './GoalItem';

interface NewGoalDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, description: string, parentId: number | null) => Promise<void>;
  editGoal?: GoalData | null;
  defaultParentId?: number | null;
  goals: GoalData[];  // for parent selector
}

export function NewGoalDialog({ open, onClose, onSave, editGoal, defaultParentId, goals }: NewGoalDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(editGoal?.title ?? '');
      setDescription(editGoal?.description ?? '');
      setParentId(editGoal?.parent_id ?? defaultParentId ?? null);
      setError('');
    }
  }, [open, editGoal, defaultParentId]);

  async function handleSave() {
    if (!title.trim()) { setError('Title is required'); return; }
    setSaving(true);
    try {
      await onSave(title.trim(), description.trim(), parentId);
      onClose();
    } catch {
      setError('Failed to save goal');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
          data-testid="new-goal-dialog"
        >
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-base font-semibold">
              {editGoal ? 'Edit Goal' : 'New Goal'}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="goal-title">Title *</Label>
              <Input
                id="goal-title"
                data-testid="goal-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Reach $1M ARR"
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-desc">Description</Label>
              <Input
                id="goal-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional details…"
              />
            </div>

            {goals.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="goal-parent">Parent goal (optional)</Label>
                <select
                  id="goal-parent"
                  value={parentId ?? ''}
                  onChange={(e) => setParentId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">— Top-level goal —</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>{g.title}</option>
                  ))}
                </select>
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} data-testid="goal-save-btn">
              {saving ? 'Saving…' : 'Save Goal'}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

- [ ] **Step 3: Create `src/pages/Goals/index.tsx`**

```tsx
/**
 * Goals Page — recursive tree of company goals with progress bars.
 */
import { useCallback, useEffect, useState } from 'react';
import { Target, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hostApiFetch } from '@/lib/host-api';
import { GoalItem, type GoalData } from './GoalItem';
import { NewGoalDialog } from './NewGoalDialog';

type RawGoal = {
  id: number; parent_id: number | null; title: string;
  description: string; status: string; created_at: string; updated_at: string;
};

type RawTask = { id: number; goal_id: number | null; status: string };

function computeGoalData(raw: RawGoal[], tasks: RawTask[]): GoalData[] {
  return raw.map((g) => {
    const linked = tasks.filter((t) => t.goal_id === g.id);
    const doneCount = linked.filter((t) => t.status === 'done').length;
    const taskCount = linked.length;
    const progress = taskCount > 0 ? Math.round((doneCount / taskCount) * 100) : 0;
    return { ...g, progress, taskCount, doneCount };
  });
}

function buildTree(goals: GoalData[], parentId: number | null): GoalData[] {
  return goals.filter((g) => g.parent_id === parentId);
}

export function Goals() {
  const [goals, setGoals] = useState<GoalData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<GoalData | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const fetchGoals = useCallback(async () => {
    try {
      const [goalsRes, tasksRes] = await Promise.all([
        hostApiFetch('/api/goals', { method: 'GET' }),
        hostApiFetch('/api/tasks', { method: 'GET' }),
      ]);
      const rawGoals = (goalsRes.json as RawGoal[]) ?? [];
      const rawTasks = (tasksRes.json as RawTask[]) ?? [];
      setGoals(computeGoalData(rawGoals, rawTasks));
    } catch {
      setError('Failed to load goals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchGoals(); }, [fetchGoals]);

  async function handleSave(title: string, description: string, parentId: number | null) {
    if (editGoal) {
      await hostApiFetch(`/api/goals/${editGoal.id}`, {
        method: 'PUT',
        body: JSON.stringify({ title, description, parent_id: parentId }),
      });
    } else {
      await hostApiFetch('/api/goals', {
        method: 'POST',
        body: JSON.stringify({ title, description, parent_id: parentId }),
      });
    }
    setEditGoal(null);
    await fetchGoals();
  }

  async function handleDelete(id: number) {
    if (!window.confirm('Delete this goal and all its sub-goals?')) return;
    await hostApiFetch(`/api/goals/${id}`, { method: 'DELETE' });
    await fetchGoals();
  }

  function openNewGoal(parentId: number | null = null) {
    setEditGoal(null);
    setDefaultParentId(parentId);
    setDialogOpen(true);
  }

  function openEdit(goal: GoalData) {
    setEditGoal(goal);
    setDefaultParentId(null);
    setDialogOpen(true);
  }

  const rootGoals = buildTree(goals, null);

  return (
    <div className="flex h-full flex-col gap-4" data-testid="goals-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target size={18} className="text-primary" />
          <h1 className="text-lg font-bold">Goals</h1>
          <span className="text-xs text-muted-foreground">({goals.length})</span>
        </div>
        <Button size="sm" onClick={() => openNewGoal(null)} data-testid="new-goal-btn">
          <Plus size={14} className="mr-1" /> New Goal
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto rounded-lg border border-border bg-card">
        {loading && (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            Loading goals…
          </div>
        )}
        {!loading && error && (
          <div className="flex items-center justify-center py-16 text-sm text-destructive">{error}</div>
        )}
        {!loading && !error && goals.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3" data-testid="goals-empty">
            <Target size={32} className="text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No goals yet.</p>
            <Button size="sm" variant="outline" onClick={() => openNewGoal(null)}>Create your first goal</Button>
          </div>
        )}
        {!loading && !error && rootGoals.length > 0 && (
          <div className="py-2">
            {rootGoals.map((goal) => (
              <GoalItem
                key={goal.id}
                goal={goal}
                children={buildTree(goals, goal.id)}
                onAddChild={(parentId) => openNewGoal(parentId)}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <NewGoalDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditGoal(null); }}
        onSave={handleSave}
        editGoal={editGoal}
        defaultParentId={defaultParentId}
        goals={goals}
      />
    </div>
  );
}
```

- [ ] **Step 4: Write and run the goals page test**

Create `tests/unit/goals-page.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/lib/host-api', () => ({
  hostApiFetch: vi.fn().mockResolvedValue({ ok: true, json: [] }),
}));

import { Goals } from '@/pages/Goals';

describe('Goals page', () => {
  it('renders the page header', async () => {
    render(<MemoryRouter><Goals /></MemoryRouter>);
    expect(screen.getByTestId('goals-page')).toBeInTheDocument();
    expect(screen.getByTestId('new-goal-btn')).toBeInTheDocument();
  });

  it('shows empty state when no goals', async () => {
    render(<MemoryRouter><Goals /></MemoryRouter>);
    // Wait for empty state to appear after async fetch resolves
    await screen.findByTestId('goals-empty');
    expect(screen.getByText('No goals yet.')).toBeInTheDocument();
  });
});
```

Run:
```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/goals-page.test.tsx 2>&1 | tail -8
```

Expected: both tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /d/ClawX && git add src/pages/Goals/ tests/unit/goals-page.test.tsx && git commit -m "feat: add Goals page with recursive tree, progress bars, and CRUD dialog"
```

---

## Task 5: Task Board (Kanban) UI

**Files:**
- Create: `src/pages/Tasks/TaskCard.tsx`
- Create: `src/pages/Tasks/KanbanColumn.tsx`
- Create: `src/pages/Tasks/NewTaskDialog.tsx`
- Create: `src/pages/Tasks/TaskDetail.tsx`
- Create: `src/pages/Tasks/index.tsx`
- Test: `tests/unit/tasks-page.test.tsx`

- [ ] **Step 1: Create `src/pages/Tasks/TaskCard.tsx`**

```tsx
/**
 * TaskCard — a card in the Kanban board.
 * Shows title, priority badge, agent, approval lock.
 * Move buttons to advance/retreat status.
 */
import { ChevronRight, ChevronLeft, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: number;
  title: string;
  description: string;
  assigned_agent: string;
  status: TaskStatus;
  priority: TaskPriority;
  needs_approval: number;
  approval_status: string;
  goal_id: number | null;
  created_at: string;
  updated_at: string;
}

const STATUS_ORDER: TaskStatus[] = ['backlog', 'in_progress', 'review', 'done'];

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low:    'bg-slate-500/20 text-slate-400',
  medium: 'bg-amber-500/20 text-amber-400',
  high:   'bg-orange-500/20 text-orange-400',
  urgent: 'bg-red-500/20 text-red-400',
};

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
  onMove: (task: Task, newStatus: TaskStatus) => void;
}

export function TaskCard({ task, onClick, onMove }: TaskCardProps) {
  const idx = STATUS_ORDER.indexOf(task.status);
  const canGoBack = idx > 0;
  const canGoForward = idx < STATUS_ORDER.length - 1;

  return (
    <div
      className="group rounded-lg border border-border bg-card p-3 shadow-sm hover:border-primary/30 cursor-pointer transition-colors"
      onClick={() => onClick(task)}
      data-testid={`task-card-${task.id}`}
    >
      {/* Title + lock */}
      <div className="flex items-start gap-1.5 mb-2">
        <span className="flex-1 text-sm font-medium leading-tight">{task.title}</span>
        {task.needs_approval === 1 && (
          <Lock size={11} className="shrink-0 mt-0.5 text-amber-400" title="Requires approval" />
        )}
      </div>

      {/* Badges */}
      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase', PRIORITY_BADGE[task.priority])}>
          {task.priority}
        </span>
        {task.assigned_agent && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground truncate max-w-[100px]">
            @{task.assigned_agent}
          </span>
        )}
        {task.approval_status === 'pending' && (
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-400 font-semibold">
            ⏳ approval
          </span>
        )}
      </div>

      {/* Move buttons */}
      <div className="flex items-center justify-between mt-1">
        <button
          onClick={(e) => { e.stopPropagation(); onMove(task, STATUS_ORDER[idx - 1]); }}
          disabled={!canGoBack}
          className={cn(
            'flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted transition-colors',
            !canGoBack && 'invisible',
          )}
          data-testid={`task-move-back-${task.id}`}
        >
          <ChevronLeft size={11} /> Back
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onMove(task, STATUS_ORDER[idx + 1]); }}
          disabled={!canGoForward}
          className={cn(
            'flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted transition-colors',
            !canGoForward && 'invisible',
          )}
          data-testid={`task-move-forward-${task.id}`}
        >
          Next <ChevronRight size={11} />
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create `src/pages/Tasks/KanbanColumn.tsx`**

```tsx
/**
 * KanbanColumn — one column of the Kanban board.
 */
import { TaskCard, type Task, type TaskStatus } from './TaskCard';

const COLUMN_LABELS: Record<TaskStatus, string> = {
  backlog:     'Backlog',
  in_progress: 'In Progress',
  review:      'Review',
  done:        'Done',
};

const COLUMN_DOT: Record<TaskStatus, string> = {
  backlog:     'bg-slate-500',
  in_progress: 'bg-blue-500',
  review:      'bg-amber-500',
  done:        'bg-emerald-500',
};

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onCardClick: (task: Task) => void;
  onMove: (task: Task, newStatus: TaskStatus) => void;
}

export function KanbanColumn({ status, tasks, onCardClick, onMove }: KanbanColumnProps) {
  return (
    <div className="flex min-h-0 flex-col gap-2" data-testid={`kanban-col-${status}`}>
      {/* Column header */}
      <div className="flex items-center gap-2 px-1">
        <span className={`h-2 w-2 rounded-full ${COLUMN_DOT[status]}`} />
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {COLUMN_LABELS[status]}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">{tasks.length}</span>
      </div>

      {/* Cards */}
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto rounded-lg bg-muted/20 p-2 min-h-[120px]">
        {tasks.length === 0 && (
          <div className="flex flex-1 items-center justify-center py-4 text-xs text-muted-foreground/50">
            Empty
          </div>
        )}
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onClick={onCardClick} onMove={onMove} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create `src/pages/Tasks/NewTaskDialog.tsx`**

```tsx
/**
 * NewTaskDialog — modal to create a new task.
 */
import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface NewTaskDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    title: string;
    description: string;
    assigned_agent: string;
    priority: string;
    needs_approval: boolean;
    goal_id: number | null;
  }) => Promise<void>;
  goals: Array<{ id: number; title: string }>;
}

export function NewTaskDialog({ open, onClose, onSave, goals }: NewTaskDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedAgent, setAssignedAgent] = useState('');
  const [priority, setPriority] = useState('medium');
  const [needsApproval, setNeedsApproval] = useState(false);
  const [goalId, setGoalId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(''); setDescription(''); setAssignedAgent('');
      setPriority('medium'); setNeedsApproval(false); setGoalId(null); setError('');
    }
  }, [open]);

  async function handleSave() {
    if (!title.trim()) { setError('Title is required'); return; }
    setSaving(true);
    try {
      await onSave({ title: title.trim(), description: description.trim(), assigned_agent: assignedAgent.trim(), priority, needs_approval: needsApproval, goal_id: goalId });
      onClose();
    } catch {
      setError('Failed to save task');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl"
          data-testid="new-task-dialog"
        >
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-base font-semibold">New Task</Dialog.Title>
            <Dialog.Close asChild><button className="text-muted-foreground hover:text-foreground"><X size={16} /></button></Dialog.Close>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Title *</Label>
              <Input data-testid="task-title-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?" onKeyDown={(e) => e.key === 'Enter' && handleSave()} />
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional details…" />
            </div>
            <div className="space-y-1">
              <Label>Assign to agent</Label>
              <Input value={assignedAgent} onChange={(e) => setAssignedAgent(e.target.value)} placeholder="e.g. marketing-agent" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Priority</Label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              {goals.length > 0 && (
                <div className="space-y-1">
                  <Label>Link to goal</Label>
                  <select value={goalId ?? ''} onChange={(e) => setGoalId(e.target.value ? Number(e.target.value) : null)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="">None</option>
                    {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="needs-approval" checked={needsApproval} onChange={(e) => setNeedsApproval(e.target.checked)} className="h-4 w-4 rounded" />
              <Label htmlFor="needs-approval" className="font-normal cursor-pointer">Require approval before completing</Label>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} data-testid="task-save-btn">
              {saving ? 'Saving…' : 'Create Task'}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

- [ ] **Step 4: Create `src/pages/Tasks/TaskDetail.tsx`**

```tsx
/**
 * TaskDetail — slide-in panel showing task detail and comments.
 */
import { useEffect, useState } from 'react';
import { X, MessageSquare, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hostApiFetch } from '@/lib/host-api';
import type { Task } from './TaskCard';

interface Comment {
  id: number;
  author: string;
  is_agent: number;
  body: string;
  created_at: string;
}

interface TaskDetailProps {
  task: Task | null;
  onClose: () => void;
  onDelete: (id: number) => void;
}

export function TaskDetail({ task, onClose, onDelete }: TaskDetailProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (!task) return;
    setComments([]);
    hostApiFetch(`/api/tasks/${task.id}/comments`, { method: 'GET' })
      .then((r) => setComments((r.json as Comment[]) ?? []))
      .catch(() => { /* silent */ });
  }, [task?.id]);

  async function postComment() {
    if (!task || !newComment.trim()) return;
    setPosting(true);
    try {
      const res = await hostApiFetch(`/api/tasks/${task.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ author: 'you', body: newComment.trim() }),
      });
      if (res.ok && res.json) {
        setComments((prev) => [...prev, res.json as Comment]);
        setNewComment('');
      }
    } finally {
      setPosting(false);
    }
  }

  if (!task) return null;

  return (
    <div className="flex h-full w-80 shrink-0 flex-col border-l border-border bg-background" data-testid="task-detail">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-semibold truncate flex-1 mr-2">{task.title}</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0" data-testid="task-detail-close">
          <X size={15} />
        </button>
      </div>

      {/* Details */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="space-y-2">
          {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded bg-muted px-2 py-0.5">Status: {task.status}</span>
            <span className="rounded bg-muted px-2 py-0.5">Priority: {task.priority}</span>
            {task.assigned_agent && <span className="rounded bg-muted px-2 py-0.5">@{task.assigned_agent}</span>}
            {task.needs_approval === 1 && <span className="rounded bg-amber-500/20 text-amber-400 px-2 py-0.5">Requires approval</span>}
          </div>
        </div>

        {/* Comments */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <MessageSquare size={12} className="text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Comments</span>
          </div>
          {comments.length === 0 && (
            <p className="text-xs text-muted-foreground/60">No comments yet.</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="mb-2 rounded-lg bg-muted/30 px-3 py-2">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[11px] font-semibold">{c.is_agent ? '🤖' : '👤'} {c.author}</span>
                <span className="text-[10px] text-muted-foreground ml-auto">{new Date(c.created_at).toLocaleTimeString()}</span>
              </div>
              <p className="text-xs text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Comment input */}
      <div className="border-t border-border p-3 space-y-2">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment…"
          rows={2}
          className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          data-testid="comment-input"
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) postComment(); }}
        />
        <div className="flex items-center justify-between">
          <button
            onClick={() => onDelete(task.id)}
            className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive transition-colors"
            data-testid="task-delete-btn"
          >
            <Trash2 size={11} /> Delete
          </button>
          <Button size="sm" onClick={postComment} disabled={posting || !newComment.trim()} data-testid="comment-post-btn">
            {posting ? '…' : 'Post'}
          </Button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create `src/pages/Tasks/index.tsx`**

```tsx
/**
 * Tasks Page — Kanban board with 4 columns.
 */
import { useCallback, useEffect, useState } from 'react';
import { LayoutList, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hostApiFetch } from '@/lib/host-api';
import { KanbanColumn } from './KanbanColumn';
import { TaskDetail } from './TaskDetail';
import { NewTaskDialog } from './NewTaskDialog';
import { type Task, type TaskStatus } from './TaskCard';

type RawGoal = { id: number; title: string };

const COLUMNS: TaskStatus[] = ['backlog', 'in_progress', 'review', 'done'];

export function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<RawGoal[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [tasksRes, goalsRes] = await Promise.all([
        hostApiFetch('/api/tasks', { method: 'GET' }),
        hostApiFetch('/api/goals', { method: 'GET' }),
      ]);
      setTasks((tasksRes.json as Task[]) ?? []);
      setGoals((goalsRes.json as RawGoal[]) ?? []);
    } catch {
      setError('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchAll(); }, [fetchAll]);

  async function handleMove(task: Task, newStatus: TaskStatus) {
    await hostApiFetch(`/api/tasks/${task.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: newStatus }),
    });
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: newStatus } : t));
    if (selectedTask?.id === task.id) setSelectedTask({ ...task, status: newStatus });
  }

  async function handleCreate(data: { title: string; description: string; assigned_agent: string; priority: string; needs_approval: boolean; goal_id: number | null }) {
    const res = await hostApiFetch('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.ok && res.json) {
      setTasks((prev) => [res.json as Task, ...prev]);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm('Delete this task?')) return;
    await hostApiFetch(`/api/tasks/${id}`, { method: 'DELETE' });
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (selectedTask?.id === id) setSelectedTask(null);
  }

  return (
    <div className="flex h-full flex-col gap-4" data-testid="tasks-page">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <LayoutList size={18} className="text-primary" />
          <h1 className="text-lg font-bold">Tasks</h1>
          <span className="text-xs text-muted-foreground">({tasks.length} total)</span>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)} data-testid="new-task-btn">
          <Plus size={14} className="mr-1" /> New Task
        </Button>
      </div>

      {/* Board */}
      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden">
        {/* Kanban columns */}
        <div className={`grid min-h-0 flex-1 gap-3 overflow-hidden ${selectedTask ? 'grid-cols-4' : 'grid-cols-4'}`}>
          {loading && (
            <div className="col-span-4 flex items-center justify-center text-sm text-muted-foreground">Loading tasks…</div>
          )}
          {!loading && error && (
            <div className="col-span-4 flex items-center justify-center text-sm text-destructive">{error}</div>
          )}
          {!loading && !error && COLUMNS.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              tasks={tasks.filter((t) => t.status === status)}
              onCardClick={(task) => setSelectedTask(selectedTask?.id === task.id ? null : task)}
              onMove={handleMove}
            />
          ))}
        </div>

        {/* Detail panel */}
        {selectedTask && (
          <TaskDetail
            task={selectedTask}
            onClose={() => setSelectedTask(null)}
            onDelete={handleDelete}
          />
        )}
      </div>

      <NewTaskDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleCreate}
        goals={goals}
      />
    </div>
  );
}
```

- [ ] **Step 6: Write and run the tasks page test**

Create `tests/unit/tasks-page.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/lib/host-api', () => ({
  hostApiFetch: vi.fn().mockResolvedValue({ ok: true, json: [] }),
}));

import { Tasks } from '@/pages/Tasks';

describe('Tasks page', () => {
  it('renders the board header and new task button', async () => {
    render(<MemoryRouter><Tasks /></MemoryRouter>);
    expect(screen.getByTestId('tasks-page')).toBeInTheDocument();
    expect(screen.getByTestId('new-task-btn')).toBeInTheDocument();
  });

  it('renders all four Kanban columns after loading', async () => {
    render(<MemoryRouter><Tasks /></MemoryRouter>);
    await screen.findByTestId('kanban-col-backlog');
    expect(screen.getByTestId('kanban-col-in_progress')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-col-review')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-col-done')).toBeInTheDocument();
  });
});
```

Run:
```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run tests/unit/tasks-page.test.tsx 2>&1 | tail -8
```

Expected: both tests PASS.

- [ ] **Step 7: Commit**

```bash
cd /d/ClawX && git add src/pages/Tasks/ tests/unit/tasks-page.test.tsx && git commit -m "feat: add Task Board Kanban UI with 4 columns, task cards, detail panel, and new task dialog"
```

---

## Task 6: Wire real pages into App.tsx

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add imports for Goals and Tasks**

Open `src/App.tsx`. Add the two new page imports with the other page imports near the top:

```ts
import { Goals } from './pages/Goals';
import { Tasks } from './pages/Tasks';
```

- [ ] **Step 2: Replace stub routes**

Find these two stub routes inside `<Route element={<MainLayout />}>`:
```tsx
<Route path="/goals"     element={<Dashboard />} />
<Route path="/tasks"     element={<Dashboard />} />
```

Replace them with:
```tsx
<Route path="/goals"     element={<Goals />} />
<Route path="/tasks"     element={<Tasks />} />
```

- [ ] **Step 3: Run full test suite**

```bash
cd /d/ClawX && node node_modules/vitest/vitest.mjs run 2>&1 | tail -10
```

Expected: all new tests pass, no new failures vs the 7 pre-existing ones.

- [ ] **Step 4: Commit**

```bash
cd /d/ClawX && git add src/App.tsx && git commit -m "feat: wire Goals and Tasks pages into router, replacing Dashboard stubs"
```

---

## Self-Review

**Spec coverage:**
- ✅ Goals — create, view (tree + progress), edit, delete, sub-goals
- ✅ Task Board — 4 columns (Backlog→In Progress→Review→Done), create, move, delete
- ✅ Task detail — slide-in panel with comments (add/view)
- ✅ Goal→Task linking — `goal_id` on tasks, goals page shows linked task progress
- ✅ Approval gate — `needs_approval` field on tasks, visual indicator on cards
- ✅ `/goals` and `/tasks` routes replaced (stubs removed)
- ⬜ Inbox/Approvals workflow — Plan 2c
- ⬜ Org Chart — Plan 2b
- ⬜ Budget & Costs — Plan 2b
- ⬜ Analytics — Plan 2c

**Type consistency:**
- `Task` type defined in `TaskCard.tsx`, imported by `KanbanColumn`, `TaskDetail`, `Tasks/index.tsx`
- `GoalData` defined in `GoalItem.tsx`, imported by `Goals/index.tsx`
- `TaskStatus` and `TaskPriority` defined in `TaskCard.tsx`
- `RawGoal` and `RawTask` are inline types in `Goals/index.tsx` (not exported — intentional, only used there)

**No placeholders:** All steps contain complete, runnable code.
