import { useCallback, useEffect, useState } from 'react';
import { LayoutList, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hostApiFetch } from '@/lib/host-api';
import { KanbanColumn } from './KanbanColumn';
import { TaskDetail } from './TaskDetail';
import { NewTaskDialog } from './NewTaskDialog';
import { type Task, type TaskStatus } from './TaskCard';

type RawGoal = { id: number; title: string };
const COLUMNS: TaskStatus[] = ['backlog', 'in_progress', 'review', 'done'];

export function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<RawGoal[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [tasksRes, goalsRes] = await Promise.all([
        hostApiFetch('/api/tasks', { method: 'GET' }),
        hostApiFetch('/api/goals', { method: 'GET' }),
      ]);
      setTasks((tasksRes.json as Task[]) ?? []);
      setGoals((goalsRes.json as RawGoal[]) ?? []);
    } catch { setError('Failed to load tasks'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void fetchAll(); }, [fetchAll]);

  async function handleMove(task: Task, newStatus: TaskStatus) {
    const prevTasks = tasks;
    const prevSelected = selectedTask;
    // Optimistic update
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: newStatus } : t));
    if (selectedTask?.id === task.id) setSelectedTask({ ...task, status: newStatus });
    try {
      await hostApiFetch(`/api/tasks/${task.id}`, { method: 'PUT', body: JSON.stringify({ status: newStatus }) });
    } catch {
      // Revert on failure
      setTasks(prevTasks);
      setSelectedTask(prevSelected);
    }
  }

  async function handleCreate(data: { title: string; description: string; assigned_agent: string; priority: string; needs_approval: boolean; goal_id: number | null }) {
    try {
      const res = await hostApiFetch('/api/tasks', { method: 'POST', body: JSON.stringify(data) });
      if (res.ok && res.json) setTasks((prev) => [res.json as Task, ...prev]);
    } catch (err) {
      throw err; // re-throw so NewTaskDialog can show the error to the user
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm('Delete this task?')) return;
    await hostApiFetch(`/api/tasks/${id}`, { method: 'DELETE' });
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (selectedTask?.id === id) setSelectedTask(null);
  }

  return (
    <div className="flex h-full flex-col gap-4" data-testid="tasks-page">
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <LayoutList size={18} className="text-primary" />
          <h1 className="text-lg font-bold">Tasks</h1>
          <span className="text-xs text-muted-foreground">({tasks.length} total)</span>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)} data-testid="new-task-btn"><Plus size={14} className="mr-1" /> New Task</Button>
      </div>
      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden">
        <div className="grid min-h-0 flex-1 grid-cols-4 gap-3 overflow-hidden">
          {loading && <div className="col-span-4 flex items-center justify-center text-sm text-muted-foreground">Loading tasks…</div>}
          {!loading && error && <div className="col-span-4 flex items-center justify-center text-sm text-destructive">{error}</div>}
          {!loading && !error && COLUMNS.map((status) => (
            <KanbanColumn key={status} status={status} tasks={tasks.filter((t) => t.status === status)}
              onCardClick={(task) => setSelectedTask(selectedTask?.id === task.id ? null : task)}
              onMove={handleMove}
            />
          ))}
        </div>
        {selectedTask && <TaskDetail task={selectedTask} onClose={() => setSelectedTask(null)} onDelete={handleDelete} />}
      </div>
      <NewTaskDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={handleCreate} goals={goals} />
    </div>
  );
}
