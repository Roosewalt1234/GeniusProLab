/**
 * SQLite Database
 * Single connection for GeniusProLabs Business Mode data.
 * Runs in the Electron main process only.
 */
import Database from 'better-sqlite3';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { app } from 'electron';
import { SCHEMA_SQL } from './schema';

let _db: Database.Database | null = null;

/**
 * Return the singleton SQLite connection, creating and migrating on first call.
 */
export function getDb(): Database.Database {
  if (_db) return _db;

  const userDataDir = app.getPath('userData');
  mkdirSync(userDataDir, { recursive: true });
  const dbPath = join(userDataDir, 'geniusprolabs.sqlite');

  _db = new Database(dbPath);
  try {
    _db.exec(SCHEMA_SQL);
  } catch (err) {
    _db.close();
    _db = null;
    throw err;
  }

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

// ── Company ───────────────────────────────────────────────────────────────────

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
  const ALLOWED = new Set<string>(['title', 'description', 'status', 'parent_id']);
  const fields = Object.keys(params).filter((k) => ALLOWED.has(k)).map((k) => `${k} = @${k}`).join(', ');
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
  if (filters?.status) { sql += ' AND status = @status'; params.status = filters.status; }
  if (filters?.goalId != null) { sql += ' AND goal_id = @goal_id'; params.goal_id = filters.goalId; }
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
  const ALLOWED = new Set<string>(['title', 'description', 'assigned_agent', 'status', 'priority', 'needs_approval', 'approval_status', 'goal_id']);
  const fields = Object.keys(params).filter((k) => ALLOWED.has(k)).map((k) => `${k} = @${k}`).join(', ');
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
