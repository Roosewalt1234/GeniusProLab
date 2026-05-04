interface MetricTileProps {
  label: string;
  value: string | number;
  color: 'green' | 'purple' | 'amber' | 'red';
  onClick?: () => void;
  testId?: string;
}

const COLOR_MAP: Record<MetricTileProps['color'], string> = {
  green:  'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  purple: 'bg-violet-500/10  border-violet-500/20  text-violet-400',
  amber:  'bg-amber-500/10   border-amber-500/20   text-amber-400',
  red:    'bg-red-500/10     border-red-500/20     text-red-400',
};

export function MetricTile({ label, value, color, onClick, testId }: MetricTileProps) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      className={`flex flex-col gap-1 rounded-lg border p-3 text-left transition-opacity hover:opacity-80 w-full ${COLOR_MAP[color]}`}
    >
      <span className="text-xl font-bold leading-none">{value}</span>
      <span className="text-[11px] font-semibold uppercase tracking-wider opacity-70">{label}</span>
    </button>
  );
}
