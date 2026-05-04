import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { parseJsonBody, sendJson } from '../route-utils';
import { ensureDefaultCompany, getGoals, createGoal, updateGoal, deleteGoal, type GoalRow } from '../../db';

function extractId(pathname: string): number | null {
  const match = pathname.match(/^\/api\/goals\/(\d+)$/);
  return match ? Number(match[1]) : null;
}

export async function handleGoalRoutes(
  req: IncomingMessage, res: ServerResponse, url: URL, _ctx: HostApiContext,
): Promise<boolean> {
  const { pathname } = url;

  if (pathname === '/api/goals') {
    if (req.method === 'GET') {
      sendJson(res, 200, getGoals(ensureDefaultCompany()));
      return true;
    }
    if (req.method === 'POST') {
      try {
        const body = await parseJsonBody<{ title: string; description?: string; parent_id?: number | null }>(req);
        if (!body?.title?.trim()) { sendJson(res, 400, { success: false, error: 'title is required' }); return true; }
        sendJson(res, 201, createGoal({ company_id: ensureDefaultCompany(), parent_id: body.parent_id ?? null, title: body.title.trim(), description: body.description }));
      } catch (err) { sendJson(res, 500, { success: false, error: String(err) }); }
      return true;
    }
    sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return true;
  }

  const id = extractId(pathname);
  if (id === null) return false;

  if (req.method === 'PUT') {
    try {
      const body = await parseJsonBody<Partial<Pick<GoalRow, 'title' | 'description' | 'status' | 'parent_id'>>>(req);
      const updated = updateGoal(id, body ?? {});
      if (!updated) { sendJson(res, 404, { success: false, error: 'Goal not found' }); return true; }
      sendJson(res, 200, updated);
    } catch (err) { sendJson(res, 500, { success: false, error: String(err) }); }
    return true;
  }
  if (req.method === 'DELETE') { deleteGoal(id); sendJson(res, 200, { ok: true }); return true; }
  sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  return true;
}
