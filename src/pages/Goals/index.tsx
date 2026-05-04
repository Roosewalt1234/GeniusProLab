import { useCallback, useEffect, useState } from 'react';
import { Target, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hostApiFetch } from '@/lib/host-api';
import { GoalItem, type GoalData } from './GoalItem';
import { NewGoalDialog } from './NewGoalDialog';

type RawGoal = { id: number; parent_id: number | null; title: string; description: string; status: string; created_at: string; updated_at: string };
type RawTask = { id: number; goal_id: number | null; status: string };

function computeGoalData(raw: RawGoal[], tasks: RawTask[]): GoalData[] {
  return raw.map((g) => {
    const linked = tasks.filter((t) => t.goal_id === g.id);
    const doneCount = linked.filter((t) => t.status === 'done').length;
    const taskCount = linked.length;
    return { ...g, progress: taskCount > 0 ? Math.round((doneCount / taskCount) * 100) : 0, taskCount, doneCount };
  });
}

export function Goals() {
  const [goals, setGoals] = useState<GoalData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<GoalData | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const fetchGoals = useCallback(async () => {
    try {
      const [goalsRes, tasksRes] = await Promise.all([
        hostApiFetch('/api/goals', { method: 'GET' }),
        hostApiFetch('/api/tasks', { method: 'GET' }),
      ]);
      setGoals(computeGoalData((goalsRes.json as RawGoal[]) ?? [], (tasksRes.json as RawTask[]) ?? []));
    } catch { setError('Failed to load goals'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void fetchGoals(); }, [fetchGoals]);

  async function handleSave(title: string, description: string, parentId: number | null) {
    if (editGoal) {
      await hostApiFetch(`/api/goals/${editGoal.id}`, { method: 'PUT', body: JSON.stringify({ title, description, parent_id: parentId }) });
    } else {
      await hostApiFetch('/api/goals', { method: 'POST', body: JSON.stringify({ title, description, parent_id: parentId }) });
    }
    setEditGoal(null);
    await fetchGoals();
  }

  async function handleDelete(id: number) {
    if (!window.confirm('Delete this goal and all its sub-goals?')) return;
    await hostApiFetch(`/api/goals/${id}`, { method: 'DELETE' });
    await fetchGoals();
  }

  const rootGoals = goals.filter((g) => g.parent_id === null);
  const childGoals = (parentId: number) => goals.filter((g) => g.parent_id === parentId);

  return (
    <div className="flex h-full flex-col gap-4" data-testid="goals-page">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target size={18} className="text-primary" />
          <h1 className="text-lg font-bold">Goals</h1>
          <span className="text-xs text-muted-foreground">({goals.length})</span>
        </div>
        <Button size="sm" onClick={() => { setEditGoal(null); setDefaultParentId(null); setDialogOpen(true); }} data-testid="new-goal-btn">
          <Plus size={14} className="mr-1" /> New Goal
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto rounded-lg border border-border bg-card">
        {loading && <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading goals…</div>}
        {!loading && error && <div className="flex items-center justify-center py-16 text-sm text-destructive">{error}</div>}
        {!loading && !error && goals.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3" data-testid="goals-empty">
            <Target size={32} className="text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No goals yet.</p>
            <Button size="sm" variant="outline" onClick={() => { setEditGoal(null); setDefaultParentId(null); setDialogOpen(true); }}>Create your first goal</Button>
          </div>
        )}
        {!loading && !error && rootGoals.length > 0 && (
          <div className="py-2">
            {rootGoals.map((goal) => (
              <GoalItem key={goal.id} goal={goal} children={childGoals(goal.id)}
                onAddChild={(parentId) => { setEditGoal(null); setDefaultParentId(parentId); setDialogOpen(true); }}
                onEdit={(g) => { setEditGoal(g); setDefaultParentId(null); setDialogOpen(true); }}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
      <NewGoalDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditGoal(null); }}
        onSave={handleSave}
        editGoal={editGoal}
        defaultParentId={defaultParentId}
        goals={goals}
      />
    </div>
  );
}
