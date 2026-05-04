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

export function ActiveAgentsPanel({ agents }: { agents: AgentStatus[] }) {
  return (
    <div className="flex flex-col gap-1" data-testid="active-agents-panel">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Active Agents
      </p>
      {agents.length === 0 && (
        <p className="text-xs text-muted-foreground">No agents configured yet.</p>
      )}
      {agents.map((agent) => (
        <div key={agent.id} className="flex items-center gap-2 rounded-md bg-muted/30 px-2.5 py-1.5" data-testid={`agent-row-${agent.id}`}>
          <span className={cn('h-2 w-2 shrink-0 rounded-full', STATUS_DOT[agent.status])} />
          <span className="flex-1 truncate text-xs font-medium">{agent.name}</span>
          <span className="truncate text-[10px] text-muted-foreground">{agent.activity}</span>
        </div>
      ))}
    </div>
  );
}
