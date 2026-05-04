export interface ActivityEvent {
  id: string | number;
  summary: string;
  agent_id: string;
  event_type: string;
  recorded_at: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function ActivityFeed({ events }: { events: ActivityEvent[] }) {
  return (
    <div className="flex flex-col gap-1" data-testid="activity-feed">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Live Activity
      </p>
      {events.length === 0 && (
        <p className="text-xs text-muted-foreground">No activity yet — start an agent to see events here.</p>
      )}
      {events.map((ev) => (
        <div key={ev.id} className="flex items-start gap-2 border-b border-border/40 py-1.5 last:border-0" data-testid={`activity-event-${ev.id}`}>
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
          <span className="flex-1 text-xs text-muted-foreground">{ev.summary}</span>
          <span className="shrink-0 text-[10px] text-muted-foreground/50">{timeAgo(ev.recorded_at)}</span>
        </div>
      ))}
    </div>
  );
}
