import type { IncomingMessage, ServerResponse } from 'http';
import type { HostApiContext } from '../context';
import { sendJson } from '../route-utils';
import { countOpenTasks, todaySpendUsd, countPendingApprovals, getRecentActivity } from '../../db';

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
