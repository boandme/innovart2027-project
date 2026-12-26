"use client";
import type { Note } from "@/lib/compose";
import { fitLabelSize, type RibbonPoint } from "@/lib/ribbon";

type Props = {
  notes: Note[]; total: number; interval?: number; points?: RibbonPoint[]; taps?: number[];
  active?: number; statuses?: (boolean | null)[]; height?: number; labels?: boolean; title?: string; playhead?: number | null; labelSize?: number;
};

const PAD_X = 18;

export function Ribbon({ notes, total, interval = 3, points, taps, active = -1, statuses, height = 220, labels = true, title, playhead = null, labelSize }: Props) {
  const W = 1000, H = height;
  const fs = fitLabelSize(notes, total, labelSize ?? (notes.length > 9 ? 22 : 28), W, PAD_X);
  const top = 18, bottom = labels ? H - fs - 18 : H - 14;
  const stMin = -3.5, stMax = interval + 4;
  const y = (st: number) => bottom - ((st - stMin) / (stMax - stMin)) * (bottom - top);
  const x = (t: number) => PAD_X + (Math.max(-0.3, Math.min(total + 0.3, t)) / Math.max(0.1, total)) * (W - 2 * PAD_X);
  const barH = Math.max(14, (y(0) - y(interval)) * 0.62);
  // voice trace, broken where the voice was not heard
  const segs: string[] = [];
  let cur = "";
  for (const p of points ?? []) {
    if (p.st === null) { if (cur) segs.push(cur); cur = ""; continue; }
    const st = Math.max(stMin, Math.min(stMax, p.st));
    cur += `${cur ? "L" : "M"}${x(p.t).toFixed(1)},${y(st).toFixed(1)} `;
  }
  if (cur) segs.push(cur);
  const aria = title ?? `Melody for ${notes.map((n) => n.text).join(" ")}: ${notes.map((n) => (n.high ? "high" : "low")).join(", ")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="w-full h-auto select-none">
      {/* a five-line staff behind the melody */}
      {[0, 1, 2, 3, 4].map((k) => {
        const yy = y(stMin + 1) + ((y(stMax - 1) - y(stMin + 1)) * k) / 4;
        return <line key={`s${k}`} x1={PAD_X} x2={W - PAD_X} y1={yy} y2={yy} stroke="#c4c8d0" strokeWidth={1.5} />;
      })}
      <line x1={PAD_X} x2={PAD_X} y1={y(stMax - 1)} y2={y(stMin + 1)} stroke="#16181d" strokeWidth={2} />
      <line x1={W - PAD_X} x2={W - PAD_X} y1={y(stMax - 1)} y2={y(stMin + 1)} stroke="#16181d" strokeWidth={2} />
      {notes.map((n, k) => {
        const st = n.high ? interval : 0;
        const ok = statuses?.[k];
        const fill = n.high ? (k === active ? "#a3195b" : "#efb3cf") : (k === active ? "#23408e" : "#b7c4e6");
        return (
          <g key={k}>
            <rect x={x(n.start) + 3} y={y(st) - barH / 2} width={Math.max(6, x(n.start + n.dur) - x(n.start) - 6)} height={barH} rx={barH / 2}
              fill={fill} stroke={ok === true ? "#1b6e3f" : ok === false ? "#8a4b00" : "none"} strokeWidth={ok === null || ok === undefined ? 0 : 3} strokeDasharray={ok === false ? "7 5" : undefined} />
            {labels && (
              <text x={(x(n.start) + x(n.start + n.dur)) / 2} y={H - Math.max(12, fs * 0.32)} textAnchor="middle" fontSize={fs}
                fontWeight={n.high ? 700 : 400} fill={n.high ? "#a3195b" : "#23408e"} textDecoration={k === active ? "underline" : undefined} style={{ fontFamily: "var(--font-sans)" }}>
                {n.text}
              </text>
            )}
          </g>
        );
      })}
      {(taps ?? []).map((t, k) => (
        <circle key={`t${k}`} cx={x(t)} cy={bottom + 6} r={7} fill="#1b6e3f" />
      ))}
      {segs.map((d, k) => (
        <path key={k} d={d} fill="none" stroke="#16181d" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {playhead !== null && <line x1={x(playhead)} x2={x(playhead)} y1={top - 6} y2={bottom + 10} stroke="#16181d" strokeWidth={2} strokeDasharray="6 5" />}
    </svg>
  );
}
