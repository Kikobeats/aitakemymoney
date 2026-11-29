type BarProps = { label: string; value: string; fraction: number; color: string; slot: string };

export function Bar({ label, value, fraction, color, slot }: BarProps) {
  return (
    <div className="grid grid-cols-[4.25rem_minmax(0,1fr)_3.25rem] items-center gap-3 text-caption">
      <span className="text-muted-foreground">{label}</span>
      <span
        data-slot={slot}
        className={`h-2.5 min-w-0.5 rounded-full ${color}`}
        style={{ width: `${fraction * 100}%` }}
      />
      <strong className="text-right tabular-nums">{value}</strong>
    </div>
  );
}
