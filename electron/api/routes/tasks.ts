import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { parseJsonBody, sendJson } from '../route-utils';
import { ensureDefaultCompany, getTasks, createTask, updateTask, deleteTask, getTaskComments, addTaskComment, type TaskRow } from '../../db';

function extractTaskId(pathname: string): number | null {
  const m = pathname.match(/^\/api\/tasks\/(\d+)(?:\/|$)/);
  return m ? Number(m[1]) : null;
}

function isCommentsPath(pathname: string): boolean {
  return /^\/api\/tasks\/\d+\/comments$/.test(pathname);
}

export async function handleTaskRoutes(
  req: IncomingMessage, res: ServerResponse, url: URL, _ctx: HostApiContext,
): Promise<boolean> {
  const { pathname } = url;

  if (isCommentsPath(pathname)) {
    const taskId = extractTaskId(pathname);
    if (taskId === null) return false;
    if (req.method === 'GET') { sendJson(res, 200, getTaskComments(taskId)); return true; }
    if (req.method === 'POST') {
      try {
        const body = await parseJsonBody<{ author: string; body: string; is_agent?: boolean }>(req);
        if (!body?.author || !body?.body) { sendJson(res, 400, { success: false, error: 'author and body are required' }); return true; }
        sendJson(res, 201, addTaskComment({ task_id: taskId, author: body.author, body: body.body, is_agent: body.is_agent }));
      } catch (err) { sendJson(res, 500, { success: false, error: String(err) }); }
      return true;
    }
    sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return true;
  }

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
        if (!body?.title?.trim()) { sendJson(res, 400, { success: false, error: 'title is required' }); return true; }
        sendJson(res, 201, createTask({ company_id: ensureDefaultCompany(), ...body, title: body.title.trim() }));
      } catch (err) { sendJson(res, 500, { success: false, error: String(err) }); }
      return true;
    }
    sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return true;
  }

  const taskId = extractTaskId(pathname);
  if (taskId === null || pathname !== `/api/tasks/${taskId}`) return false;

  if (req.method === 'PUT') {
    try {
      const body = await parseJsonBody<Partial<Pick<TaskRow, 'title' | 'description' | 'assigned_agent' | 'status' | 'priority' | 'needs_approval' | 'approval_status' | 'goal_id'>>>(req);
      const updated = updateTask(taskId, body ?? {});
      if (!updated) { sendJson(res, 404, { success: false, error: 'Task not found' }); return true; }
      sendJson(res, 200, updated);
    } catch (err) { sendJson(res, 500, { success: false, error: String(err) }); }
    return true;
  }
  if (req.method === 'DELETE') { deleteTask(taskId); sendJson(res, 200, { ok: true }); return true; }
  sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  return true;
}
