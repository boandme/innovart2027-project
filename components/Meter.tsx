import { label } from "@/lib/score";

export function Meter({ name, value, hint }: { name: string; value: number | null; hint: string }) {
  const pct = value === null ? 0 : Math.round(value * 100);
  const color = value === null ? "#9aa5b1" : value >= 0.85 ? "#15803d" : value >= 0.6 ? "#0f766e" : "#b45309";
  return (
    <div className="card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold" style={{ fontFamily: "var(--font-sans)" }}>{name}</h3>
        <span className="text-sm font-semibold" style={{ color }}>{label(value)}</span>
      </div>
      <div className="mt-2 h-2.5 rounded-full bg-line/70" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={label(value)}>
        <div className="h-2.5 rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <p className="mt-2 text-sm text-muted">{hint}</p>
    </div>
  );
}
