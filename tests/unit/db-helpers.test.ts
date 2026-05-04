import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('electron', () => ({
  app: {
    getPath: vi.fn().mockReturnValue('/tmp/geniusprolabs-test-db'),
    isPackaged: false,
  },
}));

import { mkdirSync, rmSync } from 'node:fs';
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
    closeDb();
    rmSync('/tmp/geniusprolabs-test-db/geniusprolabs.sqlite', { force: true });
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
