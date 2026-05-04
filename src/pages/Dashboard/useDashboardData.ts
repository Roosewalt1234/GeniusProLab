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

const EMPTY: DashboardData = { agentsActive: 0, openTasks: 0, todaySpendUsd: 0, pendingApprovals: 0, agents: [], activity: [] };

export function useDashboardData(pollMs = 10_000): DashboardData {
  const [data, setData] = useState<DashboardData>(EMPTY);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        const [agentRes, metricsRes] = await Promise.all([
          hostApiFetch('/api/agents', { method: 'GET' }),
          hostApiFetch('/api/dashboard/metrics', { method: 'GET' }),
        ]);

        const rawAgents = Array.isArray(agentRes.json)
          ? (agentRes.json as Array<{ id: string; name: string; status?: string; currentActivity?: string }>)
          : [];

        const agents: AgentStatus[] = rawAgents.map((a) => ({
          id: a.id,
          name: a.name,
          status: (['running', 'awaiting_approval', 'idle', 'error'].includes(a.status ?? '')
            ? (a.status as AgentStatus['status'])
            : 'idle'),
          activity: a.currentActivity ?? 'idle',
        }));

        const metrics = (metricsRes.json ?? {}) as {
          openTasks?: number; todaySpendUsd?: number; pendingApprovals?: number; activity?: ActivityEvent[];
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
      } catch { /* silent poll failure */ }
    }

    void fetchData();
    const interval = setInterval(() => void fetchData(), pollMs);
    return () => { cancelled = true; clearInterval(interval); };
  }, [pollMs]);

  return data;
}
