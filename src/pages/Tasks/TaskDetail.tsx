import { useEffect, useState } from 'react';
import { X, MessageSquare, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hostApiFetch } from '@/lib/host-api';
import type { Task } from './TaskCard';

interface Comment { id: number; author: string; is_agent: number; body: string; created_at: string; }

interface TaskDetailProps {
  task: Task | null;
  onClose: () => void;
  onDelete: (id: number) => void;
}

export function TaskDetail({ task, onClose, onDelete }: TaskDetailProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (!task) return;
    setComments([]);
    setNewComment('');
    hostApiFetch(`/api/tasks/${task.id}/comments`, { method: 'GET' })
      .then((r) => setComments((r.json as Comment[]) ?? []))
      .catch(() => { /* silent */ });
  }, [task?.id]);

  async function postComment() {
    if (!task || !newComment.trim()) return;
    setPosting(true);
    try {
      const res = await hostApiFetch(`/api/tasks/${task.id}/comments`, { method: 'POST', body: JSON.stringify({ author: 'you', body: newComment.trim() }) });
      if (res.ok && res.json) { setComments((prev) => [...prev, res.json as Comment]); setNewComment(''); }
    } finally { setPosting(false); }
  }

  if (!task) return null;

  return (
    <div className="flex h-full w-80 shrink-0 flex-col border-l border-border bg-background" data-testid="task-detail">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-semibold truncate flex-1 mr-2">{task.title}</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0" data-testid="task-detail-close"><X size={15} /></button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="space-y-2">
          {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded bg-muted px-2 py-0.5">Status: {task.status}</span>
            <span className="rounded bg-muted px-2 py-0.5">Priority: {task.priority}</span>
            {task.assigned_agent && <span className="rounded bg-muted px-2 py-0.5">@{task.assigned_agent}</span>}
            {task.needs_approval === 1 && <span className="rounded bg-amber-500/20 text-amber-400 px-2 py-0.5">Requires approval</span>}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <MessageSquare size={12} className="text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Comments</span>
          </div>
          {comments.length === 0 && <p className="text-xs text-muted-foreground/60">No comments yet.</p>}
          {comments.map((c) => (
            <div key={c.id} className="mb-2 rounded-lg bg-muted/30 px-3 py-2">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[11px] font-semibold">{c.is_agent ? '🤖' : '👤'} {c.author}</span>
                <span className="text-[10px] text-muted-foreground ml-auto">{new Date(c.created_at).toLocaleTimeString()}</span>
              </div>
              <p className="text-xs text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-border p-3 space-y-2">
        <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add a comment…" rows={2}
          className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          data-testid="comment-input"
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) postComment(); }}
        />
        <div className="flex items-center justify-between">
          <button onClick={() => onDelete(task.id)} className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive transition-colors" data-testid="task-delete-btn">
            <Trash2 size={11} /> Delete
          </button>
          <Button size="sm" onClick={postComment} disabled={posting || !newComment.trim()} data-testid="comment-post-btn">{posting ? '…' : 'Post'}</Button>
        </div>
      </div>
    </div>
  );
}
