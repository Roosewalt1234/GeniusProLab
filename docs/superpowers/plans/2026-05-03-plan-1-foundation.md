# GeniusProLabs Plan 1: Foundation + Progressive Unlock + Dashboard

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Progressive Unlock mode system (Solo/Business), SQLite database scaffold, a redesigned collapsible sidebar, and the Mission Control dashboard — making the app the new home screen.

**Architecture:** `appMode` ('solo'|'business') is stored in electron-store and exposed via a new `/api/app-mode` host-API route. The renderer reads it through a new Zustand store (`useAppModeStore`). The sidebar reads mode to show Solo or Business nav sections. The Dashboard replaces Chat as the `/` route, showing 4 live metric tiles (agents, tasks, spend, approvals) plus an active-agents panel and an activity feed. SQLite (better-sqlite3) is installed and the schema is created so Plan 2 can populate it without migrations.

**Tech Stack:** Electron 40, React 19, TypeScript, Zustand, Tailwind CSS, Radix UI, better-sqlite3, Vitest + Testing Library

---

## Task 1: Add `appMode` to AppSettings

**Files:**
- Modify: `electron/utils/store.ts`

- [ ] **Step 1: Add `appMode` field to the `AppSettings` interface**

In `electron/utils/store.ts`, add two fields to the `AppSettings` interface after `devModeUnlocked`:

```ts
// App Mode
appMode: 'solo' | 'business';
businessModeEverUnlocked: boolean;
```

- [ ] **Step 2: Add defaults in `createDefaultSettings()`**

In the `createDefaultSettings()` function in `electron/utils/store.ts`, add after `devModeUnlocked: false,`:

```ts
// App Mode
appMode: 'solo',
businessModeEverUnlocked: false,
```

- [ ] **Step 3: Run the unit test to confirm store shape is valid**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/stores.test.ts
```

Expected: all existing store tests PASS (we only added fields with defaults, nothing broke).

- [ ] **Step 4: Commit**

```bash
cd /d/ClawX
git add electron/utils/store.ts
git commit -m "feat: add appMode and businessModeEverUnlocked to AppSettings"
```

---

## Task 2: Install better-sqlite3 and create the DB module

**Files:**
- Modify: `package.json`
- Create: `electron/db/index.ts`
- Create: `electron/db/schema.ts`

- [ ] **Step 1: Install better-sqlite3**

```bash
cd /d/ClawX
pnpm add better-sqlite3
pnpm add -D @types/better-sqlite3
```

- [ ] **Step 2: Add better-sqlite3 to `onlyBuiltDependencies` in package.json**

In `package.json`, add `"better-sqlite3"` to the `pnpm.onlyBuiltDependencies` array:

```json
"onlyBuiltDependencies": [
  "@discordjs/opus",
  "@whiskeysockets/baileys",
  "better-sqlite3",
  "electron",
  "esbuild",
  "koffi",
  "node-llama-cpp",
  "protobufjs",
  "sharp"
]
```

- [ ] **Step 3: Create `electron/db/schema.ts`**

Create the file with all table DDL statements:

```ts
/**
 * SQLite Schema
 * Table definitions for GeniusProLabs Business Mode data.
 * All tables use INTEGER PRIMARY KEY (rowid alias) for performance.
 */

export const SCHEMA_SQL = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS companies (
    id          INTEGER PRIMARY KEY,
    name        TEXT    NOT NULL DEFAULT 'My AI Company',
    created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS goals (
    id          INTEGER PRIMARY KEY,
    company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    parent_id   INTEGER REFERENCES goals(id) ON DELETE SET NULL,
    title       TEXT    NOT NULL,
    description TEXT    NOT NULL DEFAULT '',
    status      TEXT    NOT NULL DEFAULT 'active' CHECK(status IN ('active','done','archived')),
    created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id              INTEGER PRIMARY KEY,
    company_id      INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    goal_id         INTEGER REFERENCES goals(id) ON DELETE SET NULL,
    title           TEXT    NOT NULL,
    description     TEXT    NOT NULL DEFAULT '',
    assigned_agent  TEXT    NOT NULL DEFAULT '',
    status          TEXT    NOT NULL DEFAULT 'backlog'
                            CHECK(status IN ('backlog','in_progress','review','done')),
    priority        TEXT    NOT NULL DEFAULT 'medium'
                            CHECK(priority IN ('low','medium','high','urgent')),
    needs_approval  INTEGER NOT NULL DEFAULT 0,
    approval_status TEXT    NOT NULL DEFAULT 'none'
                            CHECK(approval_status IN ('none','pending','approved','rejected')),
    created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS task_comments (
    id         INTEGER PRIMARY KEY,
    task_id    INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    author     TEXT    NOT NULL,
    is_agent   INTEGER NOT NULL DEFAULT 0,
    body       TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS org_nodes (
    id          INTEGER PRIMARY KEY,
    company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    parent_id   INTEGER REFERENCES org_nodes(id) ON DELETE SET NULL,
    agent_id    TEXT    NOT NULL,
    role        TEXT    NOT NULL DEFAULT 'employee',
    created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS budgets (
    id          INTEGER PRIMARY KEY,
    company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    agent_id    TEXT    NOT NULL,
    daily_cap   REAL    NOT NULL DEFAULT 0,
    monthly_cap REAL    NOT NULL DEFAULT 0,
    created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE(company_id, agent_id)
  );

  CREATE TABLE IF NOT EXISTS costs (
    id         INTEGER PRIMARY KEY,
    company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    agent_id   TEXT    NOT NULL,
    model      TEXT    NOT NULL DEFAULT '',
    tokens_in  INTEGER NOT NULL DEFAULT 0,
    tokens_out INTEGER NOT NULL DEFAULT 0,
    cost_usd   REAL    NOT NULL DEFAULT 0,
    recorded_at TEXT   NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS activity (
    id          INTEGER PRIMARY KEY,
    company_id  INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    event_type  TEXT    NOT NULL,
    agent_id    TEXT    NOT NULL DEFAULT '',
    task_id     INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
    summary     TEXT    NOT NULL,
    recorded_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS routines (
    id          INTEGER PRIMARY KEY,
    company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name        TEXT    NOT NULL,
    description TEXT    NOT NULL DEFAULT '',
    agent_id    TEXT    NOT NULL,
    prompt      TEXT    NOT NULL,
    cron_expr   TEXT    NOT NULL,
    enabled     INTEGER NOT NULL DEFAULT 1,
    last_run_at TEXT,
    created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
`;
```

- [ ] **Step 4: Create `electron/db/index.ts`**

```ts
/**
 * SQLite Database
 * Single connection for the GeniusProLabs Business Mode data store.
 * Runs in the Electron main process only.
 */
import Database from 'better-sqlite3';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { app } from 'electron';
import { SCHEMA_SQL } from './schema';

let _db: Database.Database | null = null;

/**
 * Return the singleton SQLite connection, creating and migrating it on first call.
 */
export function getDb(): Database.Database {
  if (_db) return _db;

  const userDataDir = app.getPath('userData');
  mkdirSync(userDataDir, { recursive: true });
  const dbPath = join(userDataDir, 'geniusprolabs.sqlite');

  _db = new Database(dbPath);
  _db.exec(SCHEMA_SQL);

  return _db;
}

/**
 * Close the connection (call on app quit).
 */
export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}

// ── Convenience query helpers ───────────────────────────────────────────────

/** Count of open tasks (status != 'done') across all companies. */
export function countOpenTasks(): number {
  const db = getDb();
  const row = db.prepare(
    `SELECT COUNT(*) as n FROM tasks WHERE status != 'done'`
  ).get() as { n: number };
  return row.n;
}

/** Total cost in USD recorded today (UTC) across all companies. */
export function todaySpendUsd(): number {
  const db = getDb();
  const row = db.prepare(`
    SELECT COALESCE(SUM(cost_usd), 0) as total
    FROM costs
    WHERE recorded_at >= strftime('%Y-%m-%dT00:00:00Z', 'now')
  `).get() as { total: number };
  return row.total;
}

/** Count of tasks awaiting approval. */
export function countPendingApprovals(): number {
  const db = getDb();
  const row = db.prepare(
    `SELECT COUNT(*) as n FROM tasks WHERE needs_approval = 1 AND approval_status = 'pending'`
  ).get() as { n: number };
  return row.n;
}

/** Last N activity events, newest first. */
export function getRecentActivity(limit = 50): Array<{
  id: number;
  event_type: string;
  agent_id: string;
  task_id: number | null;
  summary: string;
  recorded_at: string;
}> {
  const db = getDb();
  return db.prepare(`
    SELECT id, event_type, agent_id, task_id, summary, recorded_at
    FROM activity
    ORDER BY id DESC
    LIMIT ?
  `).all(limit) as ReturnType<typeof getRecentActivity>;
}

/** Insert an activity event. */
export function insertActivity(params: {
  company_id?: number | null;
  event_type: string;
  agent_id?: string;
  task_id?: number | null;
  summary: string;
}): void {
  getDb().prepare(`
    INSERT INTO activity (company_id, event_type, agent_id, task_id, summary)
    VALUES (@company_id, @event_type, @agent_id, @task_id, @summary)
  `).run({
    company_id: params.company_id ?? null,
    event_type: params.event_type,
    agent_id: params.agent_id ?? '',
    task_id: params.task_id ?? null,
    summary: params.summary,
  });
}
```

- [ ] **Step 5: Call `closeDb()` on app quit in `electron/main/index.ts`**

Open `electron/main/index.ts` and find the `app.on('before-quit', ...)` or `app.on('will-quit', ...)` handler. Add the db close call. If no such handler exists, add one before the existing `app.on('window-all-closed', ...)`:

```ts
import { closeDb } from '../db';

app.on('will-quit', () => {
  closeDb();
});
```

- [ ] **Step 6: Verify the app still starts (no compile errors)**

```bash
cd /d/ClawX
pnpm typecheck
```

Expected: exits 0 (no type errors).

- [ ] **Step 7: Commit**

```bash
cd /d/ClawX
git add electron/db/index.ts electron/db/schema.ts electron/main/index.ts package.json pnpm-lock.yaml
git commit -m "feat: add SQLite database module with business mode schema"
```

---

## Task 3: Create `/api/app-mode` route

**Files:**
- Create: `electron/api/routes/app-mode.ts`
- Modify: `electron/api/server.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/app-mode-route.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the store module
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
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/app-mode-route.test.ts
```

Expected: FAIL — `handleAppModeRoutes` does not exist yet.

- [ ] **Step 3: Create `electron/api/routes/app-mode.ts`**

```ts
/**
 * App Mode Route
 * GET  /api/app-mode  → { mode: 'solo' | 'business' }
 * PUT  /api/app-mode  → { mode: 'solo' | 'business' } body → { ok: true }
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
    const body = await parseJsonBody<{ mode: 'solo' | 'business' }>(req);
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
```

- [ ] **Step 4: Register the route in `electron/api/server.ts`**

Add the import at the top of `electron/api/server.ts` with the other route imports:

```ts
import { handleAppModeRoutes } from './routes/app-mode';
```

Add `handleAppModeRoutes` to the `coreRouteHandlers` array (after `handleAppRoutes`):

```ts
const coreRouteHandlers: RouteHandler[] = [
  handleAppRoutes,
  handleAppModeRoutes,   // ← add this line
  handleGatewayRoutes,
  // ... rest unchanged
];
```

- [ ] **Step 5: Run the test — confirm it passes**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/app-mode-route.test.ts
```

Expected: all 3 tests PASS.

- [ ] **Step 6: Commit**

```bash
cd /d/ClawX
git add electron/api/routes/app-mode.ts electron/api/server.ts tests/unit/app-mode-route.test.ts
git commit -m "feat: add /api/app-mode GET/PUT route"
```

---

## Task 4: Create `useAppModeStore` Zustand store

**Files:**
- Create: `src/stores/app-mode.ts`
- Create: `tests/unit/app-mode-store.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/app-mode-store.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock hostApiFetch used inside the store
vi.mock('@/lib/host-api', () => ({
  hostApiFetch: vi.fn(),
}));

import { hostApiFetch } from '@/lib/host-api';
import { useAppModeStore } from '@/stores/app-mode';

describe('useAppModeStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAppModeStore.setState({ mode: 'solo', loading: false });
  });

  it('starts in solo mode', () => {
    expect(useAppModeStore.getState().mode).toBe('solo');
    expect(useAppModeStore.getState().isBusinessMode).toBe(false);
  });

  it('init() fetches mode from API and sets it', async () => {
    vi.mocked(hostApiFetch).mockResolvedValueOnce({ ok: true, json: { mode: 'business' } });
    await useAppModeStore.getState().init();
    expect(useAppModeStore.getState().mode).toBe('business');
    expect(useAppModeStore.getState().isBusinessMode).toBe(true);
  });

  it('setMode() calls API and updates local state', async () => {
    vi.mocked(hostApiFetch).mockResolvedValueOnce({ ok: true, json: { ok: true, mode: 'business' } });
    await useAppModeStore.getState().setMode('business');
    expect(vi.mocked(hostApiFetch)).toHaveBeenCalledWith('/api/app-mode', {
      method: 'PUT',
      body: JSON.stringify({ mode: 'business' }),
    });
    expect(useAppModeStore.getState().mode).toBe('business');
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/app-mode-store.test.ts
```

Expected: FAIL — `useAppModeStore` does not exist yet.

- [ ] **Step 3: Create `src/stores/app-mode.ts`**

```ts
/**
 * App Mode Store
 * Tracks whether the app is in Solo or Business mode.
 * Syncs with the main process via /api/app-mode.
 */
import { create } from 'zustand';
import { hostApiFetch } from '@/lib/host-api';

type AppMode = 'solo' | 'business';

interface AppModeState {
  mode: AppMode;
  loading: boolean;
  /** Derived: true when mode === 'business' */
  isBusinessMode: boolean;

  /** Fetch current mode from main process on app start */
  init: () => Promise<void>;
  /** Persist a new mode to main process and update local state */
  setMode: (mode: AppMode) => Promise<void>;
}

export const useAppModeStore = create<AppModeState>((set, get) => ({
  mode: 'solo',
  loading: false,
  get isBusinessMode() {
    return get().mode === 'business';
  },

  async init() {
    set({ loading: true });
    try {
      const res = await hostApiFetch('/api/app-mode', { method: 'GET' });
      if (res.ok && res.json && typeof (res.json as { mode?: string }).mode === 'string') {
        const mode = (res.json as { mode: AppMode }).mode;
        set({ mode, loading: false });
      } else {
        set({ loading: false });
      }
    } catch {
      set({ loading: false });
    }
  },

  async setMode(mode: AppMode) {
    set({ loading: true });
    try {
      await hostApiFetch('/api/app-mode', {
        method: 'PUT',
        body: JSON.stringify({ mode }),
      });
      set({ mode, loading: false });
    } catch {
      set({ loading: false });
    }
  },
}));
```

- [ ] **Step 4: Run test — confirm it passes**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/app-mode-store.test.ts
```

Expected: all 3 tests PASS.

- [ ] **Step 5: Call `init()` in `src/App.tsx`**

In `src/App.tsx`, import the store and call `init()` on mount. Add after the existing `useEffect` calls:

```ts
import { useAppModeStore } from './stores/app-mode';

// Inside the App() function, with the other useEffect hooks:
const initAppMode = useAppModeStore((state) => state.init);
useEffect(() => {
  initAppMode();
}, [initAppMode]);
```

- [ ] **Step 6: Commit**

```bash
cd /d/ClawX
git add src/stores/app-mode.ts tests/unit/app-mode-store.test.ts src/App.tsx
git commit -m "feat: add useAppModeStore and wire init() into App"
```

---

## Task 5: Redesign the Sidebar

**Files:**
- Modify: `src/components/layout/Sidebar.tsx`

The sidebar becomes two panels side by side:
- **Icon rail** (44px, always visible): logo, nav icons, collapse toggle at bottom
- **Expanded panel** (130px, toggleable): section labels + nav item names

Mode-aware: Solo shows 8 items; Business shows 14 items in 3 groups.

- [ ] **Step 1: Write the failing test**

Create `tests/unit/sidebar-redesign.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useAppModeStore } from '@/stores/app-mode';
import { Sidebar } from '@/components/layout/Sidebar';

vi.mock('@/stores/app-mode', () => ({
  useAppModeStore: vi.fn(),
}));
vi.mock('@/stores/settings', () => ({
  useSettingsStore: vi.fn(() => ({
    sidebarCollapsed: false,
    setSidebarCollapsed: vi.fn(),
  })),
}));
vi.mock('@/stores/gateway', () => ({
  useGatewayStore: vi.fn(() => ({ status: { state: 'running' } })),
}));

describe('Sidebar', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders solo nav items when mode is solo', () => {
    vi.mocked(useAppModeStore).mockReturnValue({
      mode: 'solo',
      isBusinessMode: false,
      loading: false,
      init: vi.fn(),
      setMode: vi.fn(),
    });
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.getByTestId('nav-dashboard')).toBeInTheDocument();
    expect(screen.getByTestId('nav-chat')).toBeInTheDocument();
    expect(screen.getByTestId('nav-channels')).toBeInTheDocument();
    expect(screen.queryByTestId('nav-goals')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-tasks')).not.toBeInTheDocument();
  });

  it('renders business nav items when mode is business', () => {
    vi.mocked(useAppModeStore).mockReturnValue({
      mode: 'business',
      isBusinessMode: true,
      loading: false,
      init: vi.fn(),
      setMode: vi.fn(),
    });
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.getByTestId('nav-goals')).toBeInTheDocument();
    expect(screen.getByTestId('nav-tasks')).toBeInTheDocument();
    expect(screen.getByTestId('nav-org-chart')).toBeInTheDocument();
    expect(screen.getByTestId('nav-budget')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/sidebar-redesign.test.tsx
```

Expected: FAIL — `nav-dashboard`, `nav-goals`, etc. data-testids do not exist.

- [ ] **Step 3: Rewrite `src/components/layout/Sidebar.tsx`**

Replace the entire file with:

```tsx
/**
 * Sidebar — Collapsible Icon Rail + Expandable Panel
 * Icon rail (44px) is always visible.
 * Expanded panel (130px) toggles open/closed.
 * Nav items are mode-aware (Solo vs Business).
 */
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, MessageSquare, Network, Puzzle,
  Clock, Settings as SettingsIcon, Target, LayoutList,
  Building2, DollarSign, Bot, ChevronRight, ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppModeStore } from '@/stores/app-mode';
import { useSettingsStore } from '@/stores/settings';
import logoSvg from '@/assets/logo.svg';

// ── Types ───────────────────────────────────────────────────────────────────

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  testId: string;
  badge?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

// ── Nav definitions ─────────────────────────────────────────────────────────

const SOLO_NAV: NavGroup[] = [
  {
    label: '',
    items: [
      { to: '/',         icon: <LayoutDashboard size={16} />, label: 'Dashboard', testId: 'nav-dashboard' },
      { to: '/inbox',    icon: <Inbox size={16} />,           label: 'Inbox',     testId: 'nav-inbox' },
      { to: '/chat',     icon: <MessageSquare size={16} />,   label: 'Chat',      testId: 'nav-chat' },
    ],
  },
  {
    label: '',
    items: [
      { to: '/channels', icon: <Network size={16} />,  label: 'Channels', testId: 'nav-channels' },
      { to: '/skills',   icon: <Puzzle size={16} />,   label: 'Skills',   testId: 'nav-skills' },
      { to: '/cron',     icon: <Clock size={16} />,    label: 'Cron',     testId: 'nav-cron' },
    ],
  },
];

const BUSINESS_NAV: NavGroup[] = [
  {
    label: 'Command',
    items: [
      { to: '/',         icon: <LayoutDashboard size={16} />, label: 'Dashboard', testId: 'nav-dashboard' },
      { to: '/inbox',    icon: <Inbox size={16} />,           label: 'Inbox',     testId: 'nav-inbox' },
      { to: '/chat',     icon: <MessageSquare size={16} />,   label: 'Chat',      testId: 'nav-chat' },
    ],
  },
  {
    label: 'Company',
    items: [
      { to: '/goals',     icon: <Target size={16} />,      label: 'Goals',     testId: 'nav-goals' },
      { to: '/tasks',     icon: <LayoutList size={16} />,  label: 'Tasks',     testId: 'nav-tasks' },
      { to: '/org-chart', icon: <Building2 size={16} />,   label: 'Org Chart', testId: 'nav-org-chart' },
      { to: '/budget',    icon: <DollarSign size={16} />,  label: 'Budget',    testId: 'nav-budget' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/agents',   icon: <Bot size={16} />,      label: 'Agents',   testId: 'nav-agents' },
      { to: '/channels', icon: <Network size={16} />,  label: 'Channels', testId: 'nav-channels' },
      { to: '/skills',   icon: <Puzzle size={16} />,   label: 'Skills',   testId: 'nav-skills' },
      { to: '/cron',     icon: <Clock size={16} />,    label: 'Routines', testId: 'nav-cron' },
    ],
  },
];

// ── Sub-components ──────────────────────────────────────────────────────────

function IconRailItem({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      data-testid={item.testId}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
          'hover:bg-white/10 text-muted-foreground hover:text-foreground',
          isActive && 'bg-primary/20 text-primary',
        )
      }
    >
      {item.icon}
    </NavLink>
  );
}

function PanelNavItem({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      data-testid={`panel-${item.testId}`}
      className={({ isActive }) =>
        cn(
          'flex h-6 items-center gap-2 rounded px-2 text-xs font-medium transition-colors',
          'hover:bg-white/5 text-muted-foreground hover:text-foreground',
          isActive && 'bg-primary/10 text-primary font-semibold',
        )
      }
    >
      <span className="shrink-0">{item.icon}</span>
      <span className="truncate">{item.label}</span>
      {item.badge != null && item.badge > 0 && (
        <span className="ml-auto shrink-0 rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white">
          {item.badge}
        </span>
      )}
    </NavLink>
  );
}

// ── Main Sidebar ─────────────────────────────────────────────────────────────

export function Sidebar() {
  const { isBusinessMode } = useAppModeStore();
  const { sidebarCollapsed, setSidebarCollapsed } = useSettingsStore();

  const navGroups = isBusinessMode ? BUSINESS_NAV : SOLO_NAV;
  const allItems = navGroups.flatMap((g) => g.items);

  return (
    <aside className="flex h-full shrink-0 border-r border-border bg-background">
      {/* ── Icon rail ── */}
      <div className="flex w-11 flex-col items-center gap-1 border-r border-border px-1 py-2">
        {/* Logo */}
        <NavLink to="/" className="mb-2 flex h-7 w-7 items-center justify-center">
          <img src={logoSvg} alt="GeniusProLabs" className="h-5 w-5" />
        </NavLink>

        <div className="my-1 h-px w-6 bg-border" />

        {/* Nav icons */}
        {allItems.map((item) => (
          <IconRailItem key={item.to + item.testId} item={item} collapsed={!sidebarCollapsed} />
        ))}

        {/* Spacer + settings */}
        <div className="flex-1" />
        <IconRailItem
          item={{ to: '/settings', icon: <SettingsIcon size={16} />, label: 'Settings', testId: 'nav-settings' }}
          collapsed
        />

        {/* Expand/collapse toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors"
          title={sidebarCollapsed ? 'Collapse sidebar' : 'Expand sidebar'}
          data-testid="sidebar-toggle"
        >
          {sidebarCollapsed ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>

      {/* ── Expanded panel ── */}
      {sidebarCollapsed && (
        <div className="flex w-32 flex-col gap-0.5 overflow-y-auto py-2 px-1.5">
          {navGroups.map((group, gi) => (
            <div key={gi}>
              {group.label && (
                <p className="px-2 pb-0.5 pt-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => (
                <PanelNavItem key={item.to + item.testId} item={item} />
              ))}
              {gi < navGroups.length - 1 && <div className="my-1 h-px bg-border" />}
            </div>
          ))}

          <div className="flex-1" />
          <div className="my-1 h-px bg-border" />
          <PanelNavItem
            item={{ to: '/settings', icon: <SettingsIcon size={14} />, label: 'Settings', testId: 'nav-settings' }}
          />
        </div>
      )}
    </aside>
  );
}
```

- [ ] **Step 4: Run the test — confirm it passes**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/sidebar-redesign.test.tsx
```

Expected: all 2 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /d/ClawX
git add src/components/layout/Sidebar.tsx tests/unit/sidebar-redesign.test.tsx
git commit -m "feat: redesign sidebar as collapsible icon rail + expandable panel with mode-aware nav"
```

---

## Task 6: Create the Mission Control Dashboard

**Files:**
- Create: `src/pages/Dashboard/MetricTile.tsx`
- Create: `src/pages/Dashboard/ActiveAgentsPanel.tsx`
- Create: `src/pages/Dashboard/ActivityFeed.tsx`
- Create: `src/pages/Dashboard/useDashboardData.ts`
- Create: `src/pages/Dashboard/index.tsx`
- Create: `tests/unit/dashboard.test.tsx`

- [ ] **Step 1: Create `src/pages/Dashboard/MetricTile.tsx`**

```tsx
/**
 * MetricTile — single stat tile on the dashboard
 */
interface MetricTileProps {
  label: string;
  value: string | number;
  color: 'green' | 'purple' | 'amber' | 'red';
  onClick?: () => void;
  testId?: string;
}

const COLOR_MAP: Record<MetricTileProps['color'], string> = {
  green:  'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  purple: 'bg-violet-500/10  border-violet-500/20  text-violet-400',
  amber:  'bg-amber-500/10   border-amber-500/20   text-amber-400',
  red:    'bg-red-500/10     border-red-500/20     text-red-400',
};

export function MetricTile({ label, value, color, onClick, testId }: MetricTileProps) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      className={`flex flex-col gap-1 rounded-lg border p-3 text-left transition-opacity hover:opacity-80 ${COLOR_MAP[color]}`}
    >
      <span className="text-xl font-bold leading-none">{value}</span>
      <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">{label}</span>
    </button>
  );
}
```

- [ ] **Step 2: Create `src/pages/Dashboard/ActiveAgentsPanel.tsx`**

```tsx
/**
 * ActiveAgentsPanel — left panel showing live agent statuses
 */
import { cn } from '@/lib/utils';

export interface AgentStatus {
  id: string;
  name: string;
  status: 'running' | 'awaiting_approval' | 'idle' | 'error';
  activity: string;
}

const STATUS_DOT: Record<AgentStatus['status'], string> = {
  running:           'bg-emerald-500',
  awaiting_approval: 'bg-amber-500',
  idle:              'bg-slate-500',
  error:             'bg-red-500',
};

interface ActiveAgentsPanelProps {
  agents: AgentStatus[];
}

export function ActiveAgentsPanel({ agents }: ActiveAgentsPanelProps) {
  return (
    <div className="flex flex-col gap-1" data-testid="active-agents-panel">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Active Agents
      </p>
      {agents.length === 0 && (
        <p className="text-xs text-muted-foreground">No agents configured yet.</p>
      )}
      {agents.map((agent) => (
        <div
          key={agent.id}
          className="flex items-center gap-2 rounded-md bg-muted/30 px-2.5 py-1.5"
          data-testid={`agent-row-${agent.id}`}
        >
          <span className={cn('h-2 w-2 shrink-0 rounded-full', STATUS_DOT[agent.status])} />
          <span className="flex-1 truncate text-xs font-medium">{agent.name}</span>
          <span className="truncate text-[10px] text-muted-foreground">{agent.activity}</span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create `src/pages/Dashboard/ActivityFeed.tsx`**

```tsx
/**
 * ActivityFeed — right panel showing recent agent events
 */
export interface ActivityEvent {
  id: string;
  summary: string;
  agent_id: string;
  event_type: string;
  recorded_at: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

interface ActivityFeedProps {
  events: ActivityEvent[];
}

export function ActivityFeed({ events }: ActivityFeedProps) {
  return (
    <div className="flex flex-col gap-1" data-testid="activity-feed">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Live Activity
      </p>
      {events.length === 0 && (
        <p className="text-xs text-muted-foreground">No activity yet — start an agent to see events here.</p>
      )}
      {events.map((ev) => (
        <div
          key={ev.id}
          className="flex items-start gap-2 border-b border-border/40 py-1.5 last:border-0"
          data-testid={`activity-event-${ev.id}`}
        >
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
          <span className="flex-1 text-xs text-muted-foreground">{ev.summary}</span>
          <span className="shrink-0 text-[10px] text-muted-foreground/50">{timeAgo(ev.recorded_at)}</span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Create `src/pages/Dashboard/useDashboardData.ts`**

```ts
/**
 * useDashboardData — polls the host API for live dashboard metrics.
 * Returns agent list, metric counts, and activity events.
 * All counts fall back to 0 until Business Mode data is populated (Plan 2).
 */
import { useEffect, useState } from 'react';
import { hostApiFetch } from '@/lib/host-api';
import type { AgentStatus } from './ActiveAgentsPanel';
import type { ActivityEvent } from './ActivityFeed';

export interface DashboardData {
  agentsActive: number;
  openTasks: number;
  todaySpendUsd: number;
  pendingApprovals: number;
  agents: AgentStatus[];
  activity: ActivityEvent[];
}

const EMPTY: DashboardData = {
  agentsActive: 0,
  openTasks: 0,
  todaySpendUsd: 0,
  pendingApprovals: 0,
  agents: [],
  activity: [],
};

export function useDashboardData(pollMs = 10_000): DashboardData {
  const [data, setData] = useState<DashboardData>(EMPTY);

  useEffect(() => {
    let cancelled = false;

    async function fetch() {
      try {
        // Agents list from existing ClawX route
        const agentRes = await hostApiFetch('/api/agents', { method: 'GET' });
        const rawAgents: Array<{ id: string; name: string; status?: string; currentActivity?: string }> =
          Array.isArray(agentRes.json) ? (agentRes.json as typeof rawAgents) : [];

        const agents: AgentStatus[] = rawAgents.map((a) => ({
          id: a.id,
          name: a.name,
          status: (['running', 'awaiting_approval', 'idle', 'error'].includes(a.status ?? '')
            ? a.status as AgentStatus['status']
            : 'idle'),
          activity: a.currentActivity ?? 'idle',
        }));

        // Business Mode metrics from host API (returns 0 until Plan 2 populates DB)
        const metricsRes = await hostApiFetch('/api/dashboard/metrics', { method: 'GET' });
        const metrics = (metricsRes.json ?? {}) as {
          openTasks?: number;
          todaySpendUsd?: number;
          pendingApprovals?: number;
          activity?: ActivityEvent[];
        };

        if (!cancelled) {
          setData({
            agentsActive: agents.filter((a) => a.status === 'running').length,
            openTasks: metrics.openTasks ?? 0,
            todaySpendUsd: metrics.todaySpendUsd ?? 0,
            pendingApprovals: metrics.pendingApprovals ?? 0,
            agents,
            activity: metrics.activity ?? [],
          });
        }
      } catch {
        // Network errors during polling are silently ignored
      }
    }

    void fetch();
    const interval = setInterval(() => void fetch(), pollMs);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pollMs]);

  return data;
}
```

- [ ] **Step 5: Create the `/api/dashboard/metrics` route**

Create `electron/api/routes/dashboard.ts`:

```ts
/**
 * Dashboard Metrics Route
 * GET /api/dashboard/metrics
 * Returns counts consumed by the Mission Control dashboard.
 * Reads directly from SQLite so it is always up to date.
 */
import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { sendJson } from '../route-utils';
import {
  countOpenTasks,
  todaySpendUsd,
  countPendingApprovals,
  getRecentActivity,
} from '../../db';

export async function handleDashboardRoutes(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  _ctx: HostApiContext,
): Promise<boolean> {
  if (url.pathname === '/api/dashboard/metrics' && req.method === 'GET') {
    sendJson(res, 200, {
      openTasks: countOpenTasks(),
      todaySpendUsd: todaySpendUsd(),
      pendingApprovals: countPendingApprovals(),
      activity: getRecentActivity(50),
    });
    return true;
  }
  return false;
}
```

Register it in `electron/api/server.ts`:

```ts
import { handleDashboardRoutes } from './routes/dashboard';

// Add to coreRouteHandlers after handleAppModeRoutes:
handleDashboardRoutes,
```

- [ ] **Step 6: Create `src/pages/Dashboard/index.tsx`**

```tsx
/**
 * Dashboard — Mission Control
 * Home screen. Shows live metrics, active agents, and activity feed.
 */
import { useNavigate } from 'react-router-dom';
import { MetricTile } from './MetricTile';
import { ActiveAgentsPanel } from './ActiveAgentsPanel';
import { ActivityFeed } from './ActivityFeed';
import { useDashboardData } from './useDashboardData';
import { useAppModeStore } from '@/stores/app-mode';

export function Dashboard() {
  const navigate = useNavigate();
  const { isBusinessMode } = useAppModeStore();
  const data = useDashboardData();

  return (
    <div className="flex h-full flex-col gap-4" data-testid="dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">Mission Control</h1>
          <p className="text-xs text-muted-foreground">
            {data.agentsActive > 0
              ? `${data.agentsActive} agent${data.agentsActive === 1 ? '' : 's'} running`
              : 'No agents running'}
          </p>
        </div>
        {isBusinessMode && (
          <button
            onClick={() => navigate('/tasks')}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            + New Task
          </button>
        )}
      </div>

      {/* Metric tiles */}
      <div className="grid grid-cols-4 gap-3" data-testid="metric-tiles">
        <MetricTile
          label="Agents Active"
          value={data.agentsActive}
          color="green"
          onClick={() => navigate('/agents')}
          testId="metric-agents"
        />
        <MetricTile
          label="Open Tasks"
          value={data.openTasks}
          color="purple"
          onClick={() => isBusinessMode && navigate('/tasks')}
          testId="metric-tasks"
        />
        <MetricTile
          label="Today's Spend"
          value={`$${data.todaySpendUsd.toFixed(2)}`}
          color="amber"
          onClick={() => isBusinessMode && navigate('/budget')}
          testId="metric-spend"
        />
        <MetricTile
          label="Need Approval"
          value={data.pendingApprovals}
          color="red"
          onClick={() => navigate('/inbox')}
          testId="metric-approvals"
        />
      </div>

      {/* Two-column panels */}
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-4 overflow-hidden">
        <div className="overflow-y-auto rounded-lg border border-border bg-card p-4">
          <ActiveAgentsPanel agents={data.agents} />
        </div>
        <div className="overflow-y-auto rounded-lg border border-border bg-card p-4">
          <ActivityFeed events={data.activity} />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Write the dashboard test**

Create `tests/unit/dashboard.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MetricTile } from '@/pages/Dashboard/MetricTile';
import { ActiveAgentsPanel } from '@/pages/Dashboard/ActiveAgentsPanel';
import { ActivityFeed } from '@/pages/Dashboard/ActivityFeed';

describe('MetricTile', () => {
  it('renders value and label', () => {
    render(<MetricTile label="Agents Active" value={3} color="green" />);
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Agents Active')).toBeInTheDocument();
  });

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn();
    render(<MetricTile label="Tasks" value={12} color="purple" onClick={onClick} />);
    screen.getByText('12').closest('button')!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('ActiveAgentsPanel', () => {
  it('shows empty message when no agents', () => {
    render(<ActiveAgentsPanel agents={[]} />);
    expect(screen.getByText(/No agents configured/)).toBeInTheDocument();
  });

  it('renders agent rows', () => {
    const agents = [
      { id: 'a1', name: 'Marketing', status: 'running' as const, activity: 'writing…' },
      { id: 'a2', name: 'Support',   status: 'idle' as const,    activity: 'idle' },
    ];
    render(<ActiveAgentsPanel agents={agents} />);
    expect(screen.getByTestId('agent-row-a1')).toBeInTheDocument();
    expect(screen.getByTestId('agent-row-a2')).toBeInTheDocument();
    expect(screen.getByText('Marketing')).toBeInTheDocument();
  });
});

describe('ActivityFeed', () => {
  it('shows empty message when no events', () => {
    render(<ActivityFeed events={[]} />);
    expect(screen.getByText(/No activity yet/)).toBeInTheDocument();
  });

  it('renders events', () => {
    const events = [
      { id: 'e1', summary: 'Blog post done', agent_id: 'a1', event_type: 'task_done', recorded_at: new Date().toISOString() },
    ];
    render(<MemoryRouter><ActivityFeed events={events} /></MemoryRouter>);
    expect(screen.getByTestId('activity-event-e1')).toBeInTheDocument();
    expect(screen.getByText('Blog post done')).toBeInTheDocument();
  });
});
```

- [ ] **Step 8: Run dashboard tests**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/dashboard.test.tsx
```

Expected: all 5 tests PASS.

- [ ] **Step 9: Commit**

```bash
cd /d/ClawX
git add \
  src/pages/Dashboard/MetricTile.tsx \
  src/pages/Dashboard/ActiveAgentsPanel.tsx \
  src/pages/Dashboard/ActivityFeed.tsx \
  src/pages/Dashboard/useDashboardData.ts \
  src/pages/Dashboard/index.tsx \
  electron/api/routes/dashboard.ts \
  electron/api/server.ts \
  tests/unit/dashboard.test.tsx
git commit -m "feat: add Mission Control dashboard with metric tiles, agents panel, and activity feed"
```

---

## Task 7: Wire up routing — Dashboard as home screen

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/app-routing.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Stub heavy pages
vi.mock('@/pages/Dashboard', () => ({ Dashboard: () => <div data-testid="page-dashboard" /> }));
vi.mock('@/pages/Chat',      () => ({ Chat:      () => <div data-testid="page-chat" /> }));
vi.mock('@/stores/settings', () => ({ useSettingsStore: vi.fn(() => ({ setupComplete: true, init: vi.fn(), theme: 'dark', language: 'en' })) }));
vi.mock('@/stores/gateway',  () => ({ useGatewayStore:  vi.fn(() => ({ init: vi.fn() })) }));
vi.mock('@/stores/providers',() => ({ useProviderStore: vi.fn(() => ({ init: vi.fn() })) }));
vi.mock('@/stores/app-mode', () => ({ useAppModeStore:  vi.fn(() => ({ init: vi.fn(), mode: 'solo', isBusinessMode: false })) }));
vi.mock('@/extensions/registry', () => ({ rendererExtensionRegistry: { initializeAll: vi.fn(), teardownAll: vi.fn(), getExtraRoutes: () => [] } }));
vi.mock('@/extensions/_ext-bridge.generated', () => ({ loadExternalRendererExtensions: vi.fn() }));
vi.mock('@/lib/api-client', () => ({ applyGatewayTransportPreference: vi.fn(), invokeIpc: vi.fn() }));

import App from '@/App';

describe('App routing', () => {
  it('renders Dashboard at /', () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    expect(screen.getByTestId('page-dashboard')).toBeInTheDocument();
  });

  it('renders Chat at /chat', () => {
    render(<MemoryRouter initialEntries={['/chat']}><App /></MemoryRouter>);
    expect(screen.getByTestId('page-chat')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/app-routing.test.tsx
```

Expected: FAIL — `/` still renders `<Chat />`.

- [ ] **Step 3: Update `src/App.tsx`**

Add the Dashboard import at the top of `src/App.tsx` with the other page imports:

```ts
import { Dashboard } from './pages/Dashboard';
```

Change the `/` route from `<Chat />` to `<Dashboard />` and add `/chat` for the chat page:

```tsx
<Route element={<MainLayout />}>
  <Route path="/"        element={<Dashboard />} />   {/* ← was <Chat /> */}
  <Route path="/chat"    element={<Chat />} />          {/* ← new */}
  <Route path="/models"  element={<Models />} />
  <Route path="/agents"  element={<Agents />} />
  <Route path="/channels" element={<Channels />} />
  <Route path="/skills"  element={<Skills />} />
  <Route path="/cron"    element={<Cron />} />
  <Route path="/dreams"  element={devModeUnlocked ? <Dreams /> : <Navigate to="/" replace />} />
  <Route path="/settings/*" element={<Settings />} />
  {/* Business Mode routes — render placeholder until Plan 2 implements them */}
  <Route path="/inbox"    element={<Dashboard />} />
  <Route path="/goals"    element={<Dashboard />} />
  <Route path="/tasks"    element={<Dashboard />} />
  <Route path="/org-chart" element={<Dashboard />} />
  <Route path="/budget"   element={<Dashboard />} />
  {extraRoutes.map((r) => (
    <Route key={r.path} path={r.path} element={<r.component />} />
  ))}
</Route>
```

> Note: `/inbox`, `/goals`, `/tasks`, `/org-chart`, `/budget` all redirect to Dashboard as placeholders. Plan 2 replaces them with real pages.

- [ ] **Step 4: Run test — confirm it passes**

```bash
cd /d/ClawX
pnpm exec vitest run tests/unit/app-routing.test.tsx
```

Expected: both tests PASS.

- [ ] **Step 5: Run the full test suite — confirm nothing is broken**

```bash
cd /d/ClawX
pnpm test
```

Expected: all tests pass (or the same count of pre-existing failures — no new failures).

- [ ] **Step 6: Commit**

```bash
cd /d/ClawX
git add src/App.tsx tests/unit/app-routing.test.tsx
git commit -m "feat: make Dashboard the home screen at /, move Chat to /chat, stub business routes"
```

---

## Task 8: Add Business Mode toggle to Settings

**Files:**
- Modify: `src/pages/Settings/index.tsx`

- [ ] **Step 1: Add the mode toggle section**

Open `src/pages/Settings/index.tsx`. Find where the first `<Separator />` or major section begins. Add this block at the top of the returned JSX, before existing sections:

```tsx
import { useAppModeStore } from '@/stores/app-mode';

// Inside the Settings component, add:
const { mode, setMode, isBusinessMode } = useAppModeStore();
```

Then in the JSX, add this section (after the page heading):

```tsx
{/* App Mode */}
<div className="space-y-3">
  <h2 className="text-sm font-semibold">App Mode</h2>
  <div className="flex items-center justify-between rounded-lg border border-border p-4">
    <div>
      <p className="text-sm font-medium">
        {isBusinessMode ? '🟣 Business Mode' : '🟢 Solo Mode'}
      </p>
      <p className="text-xs text-muted-foreground">
        {isBusinessMode
          ? 'Full company orchestration: goals, tasks, org chart, budgets, approvals.'
          : 'Clean personal assistant. Unlock Business Mode to run your AI company.'}
      </p>
    </div>
    <button
      data-testid="mode-toggle"
      onClick={() => setMode(isBusinessMode ? 'solo' : 'business')}
      className={cn(
        'rounded-md px-4 py-2 text-xs font-bold transition-colors',
        isBusinessMode
          ? 'bg-muted text-muted-foreground hover:bg-muted/80'
          : 'bg-primary text-primary-foreground hover:opacity-90',
      )}
    >
      {isBusinessMode ? 'Switch to Solo Mode' : '⚡ Unlock Business Mode'}
    </button>
  </div>
</div>
<Separator />
```

- [ ] **Step 2: Verify typecheck passes**

```bash
cd /d/ClawX
pnpm typecheck
```

Expected: exits 0.

- [ ] **Step 3: Final full test run**

```bash
cd /d/ClawX
pnpm test
```

Expected: all tests pass.

- [ ] **Step 4: Final commit**

```bash
cd /d/ClawX
git add src/pages/Settings/index.tsx
git commit -m "feat: add Business Mode toggle to Settings page"
```

---

## Self-Review Checklist

**Spec coverage:**
- ✅ Progressive Unlock (Solo / Business) — Tasks 1, 4, 8
- ✅ SQLite schema for all Business Mode tables — Task 2
- ✅ Collapsible sidebar (icon rail + expandable panel) — Task 5
- ✅ Mode-aware sidebar sections (Command / Company / Operations) — Task 5
- ✅ Mission Control dashboard — Task 6
- ✅ 4 metric tiles (agents, tasks, spend, approvals) — Task 6
- ✅ Active agents panel — Task 6
- ✅ Live activity feed — Task 6
- ✅ Dashboard as home screen — Task 7
- ✅ Business Mode routes stubbed (ready for Plan 2) — Task 7
- ⬜ Backup & Restore — Plan 3
- ⬜ Goals / Tasks / Org Chart / Budget / Approvals — Plan 2

**Type consistency:** `AgentStatus`, `ActivityEvent`, `DashboardData` defined once in their source files and imported by consumers. `AppMode` type defined in `src/stores/app-mode.ts`.

**No placeholders:** All code steps contain complete, runnable code. No TBDs.
