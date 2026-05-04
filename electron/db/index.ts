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
