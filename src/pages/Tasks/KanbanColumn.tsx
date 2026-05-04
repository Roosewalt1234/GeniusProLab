import { TaskCard, type Task, type TaskStatus } from './TaskCard';

const COLUMN_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog', in_progress: 'In Progress', review: 'Review', done: 'Done',
};
const COLUMN_DOT: Record<TaskStatus, string> = {
  backlog: 'bg-slate-500', in_progress: 'bg-blue-500', review: 'bg-amber-500', done: 'bg-emerald-500',
};

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onCardClick: (task: Task) => void;
  onMove: (task: Task, newStatus: TaskStatus) => void;
}

export function KanbanColumn({ status, tasks, onCardClick, onMove }: KanbanColumnProps) {
  return (
    <div className="flex min-h-0 flex-col gap-2" data-testid={`kanban-col-${status}`}>
      <div className="flex items-center gap-2 px-1">
        <span className={`h-2 w-2 rounded-full ${COLUMN_DOT[status]}`} />
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{COLUMN_LABELS[status]}</span>
        <span className="ml-auto text-xs text-muted-foreground">{tasks.length}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto rounded-lg bg-muted/20 p-2 min-h-[120px]">
        {tasks.length === 0 && <div className="flex flex-1 items-center justify-center py-4 text-xs text-muted-foreground/50">Empty</div>}
        {tasks.map((task) => <TaskCard key={task.id} task={task} onClick={onCardClick} onMove={onMove} />)}
      </div>
    </div>
  );
}
