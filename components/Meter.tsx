import { label } from "@/lib/score";

/** One measured quality of an attempt, as a short bar on a rule. */
export function Meter({ name, value, hint }: { name: string; value: number | null; hint: string }) {
  const pct = value === null ? 0 : Math.round(value * 100);
  const color = value === null ? "#8a909b" : value >= 0.85 ? "#1b6e3f" : value >= 0.6 ? "#16181d" : "#8a4b00";
  return (
    <div className="border-t-2 border-ink pt-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold">{name}</h3>
        <span className="font-semibold" style={{ color }}>{label(value)}</span>
      </div>
      <div className="mt-2 h-3 border border-ink bg-white" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={label(value)}>
        <div className="h-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <p className="mt-2 text-[15px] text-muted">{hint}</p>
    </div>
  );
}
