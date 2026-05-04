import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { GoalData } from './GoalItem';

interface NewGoalDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, description: string, parentId: number | null) => Promise<void>;
  editGoal?: GoalData | null;
  defaultParentId?: number | null;
  goals: GoalData[];
}

export function NewGoalDialog({ open, onClose, onSave, editGoal, defaultParentId, goals }: NewGoalDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(editGoal?.title ?? '');
      setDescription(editGoal?.description ?? '');
      setParentId(editGoal?.parent_id ?? defaultParentId ?? null);
      setError('');
    }
  }, [open, editGoal, defaultParentId]);

  async function handleSave() {
    if (!title.trim()) { setError('Title is required'); return; }
    setSaving(true);
    try { await onSave(title.trim(), description.trim(), parentId); onClose(); }
    catch { setError('Failed to save goal'); }
    finally { setSaving(false); }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl" data-testid="new-goal-dialog">
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-base font-semibold">{editGoal ? 'Edit Goal' : 'New Goal'}</Dialog.Title>
            <Dialog.Close asChild><button className="text-muted-foreground hover:text-foreground"><X size={16} /></button></Dialog.Close>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="goal-title">Title *</Label>
              <Input id="goal-title" data-testid="goal-title-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Reach $1M ARR" onKeyDown={(e) => e.key === 'Enter' && handleSave()} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="goal-desc">Description</Label>
              <Input id="goal-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional details…" />
            </div>
            {goals.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="goal-parent">Parent goal (optional)</Label>
                <select id="goal-parent" value={parentId ?? ''} onChange={(e) => setParentId(e.target.value ? Number(e.target.value) : null)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">— Top-level goal —</option>
                  {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                </select>
              </div>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} data-testid="goal-save-btn">{saving ? 'Saving…' : 'Save Goal'}</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
