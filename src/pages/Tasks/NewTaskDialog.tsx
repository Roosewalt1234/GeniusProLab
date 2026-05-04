import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface NewTaskDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: { title: string; description: string; assigned_agent: string; priority: string; needs_approval: boolean; goal_id: number | null }) => Promise<void>;
  goals: Array<{ id: number; title: string }>;
}

export function NewTaskDialog({ open, onClose, onSave, goals }: NewTaskDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedAgent, setAssignedAgent] = useState('');
  const [priority, setPriority] = useState('medium');
  const [needsApproval, setNeedsApproval] = useState(false);
  const [goalId, setGoalId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setTitle(''); setDescription(''); setAssignedAgent(''); setPriority('medium'); setNeedsApproval(false); setGoalId(null); setError(''); }
  }, [open]);

  async function handleSave() {
    if (!title.trim()) { setError('Title is required'); return; }
    setSaving(true);
    try { await onSave({ title: title.trim(), description: description.trim(), assigned_agent: assignedAgent.trim(), priority, needs_approval: needsApproval, goal_id: goalId }); onClose(); }
    catch { setError('Failed to save task'); }
    finally { setSaving(false); }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-xl" data-testid="new-task-dialog">
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-base font-semibold">New Task</Dialog.Title>
            <Dialog.Close asChild><button className="text-muted-foreground hover:text-foreground"><X size={16} /></button></Dialog.Close>
          </div>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Title *</Label><Input data-testid="task-title-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?" onKeyDown={(e) => e.key === 'Enter' && handleSave()} /></div>
            <div className="space-y-1"><Label>Description</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional details…" /></div>
            <div className="space-y-1"><Label>Assign to agent</Label><Input value={assignedAgent} onChange={(e) => setAssignedAgent(e.target.value)} placeholder="e.g. marketing-agent" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Priority</Label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
                </select>
              </div>
              {goals.length > 0 && (
                <div className="space-y-1">
                  <Label>Link to goal</Label>
                  <select value={goalId ?? ''} onChange={(e) => setGoalId(e.target.value ? Number(e.target.value) : null)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="">None</option>
                    {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="needs-approval" checked={needsApproval} onChange={(e) => setNeedsApproval(e.target.checked)} className="h-4 w-4 rounded" />
              <Label htmlFor="needs-approval" className="font-normal cursor-pointer">Require approval before completing</Label>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} data-testid="task-save-btn">{saving ? 'Saving…' : 'Create Task'}</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
