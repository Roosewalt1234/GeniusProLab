import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface GoalData {
  id: number;
  parent_id: number | null;
  title: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
  progress: number;
  taskCount: number;
  doneCount: number;
}

interface GoalItemProps {
  goal: GoalData;
  allGoals: GoalData[];
  depth?: number;
  onAddChild: (parentId: number) => void;
  onEdit: (goal: GoalData) => void;
  onDelete: (id: number) => void;
}

export function GoalItem({ goal, allGoals, depth = 0, onAddChild, onEdit, onDelete }: GoalItemProps) {
  const [expanded, setExpanded] = useState(true);
  const children = allGoals.filter((g) => g.parent_id === goal.id);
  const hasChildren = children.length > 0;

  return (
    <div>
      <div
        className={cn('group flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted/50 transition-colors', goal.status === 'done' && 'opacity-60')}
        style={{ paddingLeft: `${12 + (depth ?? 0) * 20}px` }}
        data-testid={`goal-item-${goal.id}`}
      >
        <button onClick={() => setExpanded(!expanded)} className="flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground">
          {hasChildren ? (expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />) : <span className="h-1.5 w-1.5 rounded-full bg-border" />}
        </button>
        <span className={cn('flex-1 text-sm font-medium', goal.status === 'done' && 'line-through')}>{goal.title}</span>
        {goal.taskCount > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] text-muted-foreground">{goal.doneCount}/{goal.taskCount}</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${goal.progress}%` }} data-testid={`goal-progress-${goal.id}`} />
            </div>
            <span className="text-[10px] text-muted-foreground w-8 text-right">{goal.progress}%</span>
          </div>
        )}
        <div className="hidden group-hover:flex items-center gap-1 shrink-0">
          <button onClick={() => onAddChild(goal.id)} className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground" title="Add sub-goal" data-testid={`goal-add-child-${goal.id}`}><Plus size={12} /></button>
          <button onClick={() => onEdit(goal)} className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground" title="Edit" data-testid={`goal-edit-${goal.id}`}><Pencil size={12} /></button>
          <button onClick={() => onDelete(goal.id)} className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="Delete" data-testid={`goal-delete-${goal.id}`}><Trash2 size={12} /></button>
        </div>
      </div>
      {expanded && hasChildren && (
        <div>
          {children.map((child) => (
            <GoalItem key={child.id} goal={child} allGoals={allGoals} depth={(depth ?? 0) + 1} onAddChild={onAddChild} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
