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
          <button onClick={() => navigate('/tasks')} className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90">
            + New Task
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-3" data-testid="metric-tiles">
        <MetricTile label="Agents Active" value={data.agentsActive} color="green"  onClick={() => navigate('/agents')} testId="metric-agents" />
        <MetricTile label="Open Tasks"    value={data.openTasks}    color="purple" onClick={() => { if (isBusinessMode) navigate('/tasks'); }}  testId="metric-tasks" />
        <MetricTile label="Today's Spend" value={`$${data.todaySpendUsd.toFixed(2)}`} color="amber" onClick={() => { if (isBusinessMode) navigate('/budget'); }} testId="metric-spend" />
        <MetricTile label="Need Approval" value={data.pendingApprovals} color="red" onClick={() => navigate('/inbox')} testId="metric-approvals" />
      </div>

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
