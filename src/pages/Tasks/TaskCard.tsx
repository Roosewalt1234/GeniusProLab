import { ChevronRight, ChevronLeft, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: number;
  title: string;
  description: string;
  assigned_agent: string;
  status: TaskStatus;
  priority: TaskPriority;
  needs_approval: number;
  approval_status: string;
  goal_id: number | null;
  created_at: string;
  updated_at: string;
}

const STATUS_ORDER: TaskStatus[] = ['backlog', 'in_progress', 'review', 'done'];

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low:    'bg-slate-500/20 text-slate-400',
  medium: 'bg-amber-500/20 text-amber-400',
  high:   'bg-orange-500/20 text-orange-400',
  urgent: 'bg-red-500/20 text-red-400',
};

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
  onMove: (task: Task, newStatus: TaskStatus) => void;
}

export function TaskCard({ task, onClick, onMove }: TaskCardProps) {
  const idx = STATUS_ORDER.indexOf(task.status);
  const canGoBack = idx > 0;
  const canGoForward = idx < STATUS_ORDER.length - 1;

  return (
    <div
      className="group rounded-lg border border-border bg-card p-3 shadow-sm hover:border-primary/30 cursor-pointer transition-colors"
      onClick={() => onClick(task)}
      data-testid={`task-card-${task.id}`}
    >
      <div className="flex items-start gap-1.5 mb-2">
        <span className="flex-1 text-sm font-medium leading-tight">{task.title}</span>
        {task.needs_approval === 1 && <Lock size={11} className="shrink-0 mt-0.5 text-amber-400" title="Requires approval" data-testid={`task-lock-${task.id}`} />}
      </div>
      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase', PRIORITY_BADGE[task.priority])}>{task.priority}</span>
        {task.assigned_agent && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground truncate max-w-[100px]">@{task.assigned_agent}</span>}
        {task.approval_status === 'pending' && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-400 font-semibold">⏳ approval</span>}
      </div>
      <div className="flex items-center justify-between mt-1">
        <button
          onClick={(e) => { e.stopPropagation(); if (canGoBack) onMove(task, STATUS_ORDER[idx - 1]); }}
          className={cn('flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted transition-colors', !canGoBack && 'invisible')}
          data-testid={`task-move-back-${task.id}`}
        >
          <ChevronLeft size={11} /> Back
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); if (canGoForward) onMove(task, STATUS_ORDER[idx + 1]); }}
          className={cn('flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted transition-colors', !canGoForward && 'invisible')}
          data-testid={`task-move-forward-${task.id}`}
        >
          Next <ChevronRight size={11} />
        </button>
      </div>
    </div>
  );
}
