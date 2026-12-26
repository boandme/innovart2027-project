import { ledgers, type Sheet } from "@/lib/sheet";

const SP = 12; // space between staff lines
const H = SP / 2;

/** Hand-drawn clefs: bass clef curls around the F line, treble clef around the G line. */
function Clef({ clef, x, yAt }: { clef: Sheet["clef"]; x: number; yAt: (s: number) => number }) {
  if (clef === "bass") {
    const y = yAt(6);
    return (
      <g aria-hidden="true">
        <circle cx={x + 5} cy={y} r={3.6} fill="#16181d" />
        <path d={`M${x + 5} ${y} C${x + 4} ${y - 15} ${x + 24} ${y - 17} ${x + 26} ${y - 4} C${x + 28} ${y + 11} ${x + 15} ${y + 23} ${x + 2} ${y + 29}`} fill="none" stroke="#16181d" strokeWidth={2.6} strokeLinecap="round" />
        <circle cx={x + 33} cy={y - 5} r={2.2} fill="#16181d" />
        <circle cx={x + 33} cy={y + 5} r={2.2} fill="#16181d" />
      </g>
    );
  }
  const y = yAt(2);
  return (
    <path aria-hidden="true" fill="none" stroke="#16181d" strokeWidth={2.4} strokeLinecap="round"
      d={`M${x + 16} ${y + 3} C${x + 8} ${y + 3} ${x + 8} ${y - 9} ${x + 16} ${y - 9} C${x + 27} ${y - 9} ${x + 27} ${y + 8} ${x + 14} ${y + 9} C${x + 1} ${y + 9} ${x - 1} ${y - 12} ${x + 14} ${y - 27} C${x + 23} ${y - 36} ${x + 22} ${y - 50} ${x + 16} ${y - 50} C${x + 9} ${y - 50} ${x + 9} ${y - 36} ${x + 14} ${y - 20} L${x + 19} ${y + 24} C${x + 20} ${y + 32} ${x + 10} ${y + 34} ${x + 8} ${y + 27}`} />
  );
}

/** One phrase on a five-line staff, with the syllables under their notes and a tap mark for each. */
export function Staff({ sheet, title }: { sheet: Sheet; title: string }) {
  const top = 46; // y of the top line (step 8)
  const yAt = (s: number) => top + (8 - s) * H;
  const left = 96;
  const col = 78;
  const W = left + sheet.notes.length * col + 24;
  const bottom = Math.max(yAt(0), ...sheet.notes.map((n) => yAt(n.step) + (n.step < 4 ? 8 : 40)));
  const lyricY = bottom + 30;
  const Hh = lyricY + 34;
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} width={W * 1.25} height={Hh * 1.25} className="block h-auto max-w-full" role="img"
      aria-label={`${title}: ${sheet.notes.map((n) => `${n.text} on ${n.pitch.name}`).join(", ")}. ${sheet.clef} clef, ${sheet.bpm} beats a minute.`}>
      {[0, 2, 4, 6, 8].map((s) => <line key={s} x1={8} x2={W - 8} y1={yAt(s)} y2={yAt(s)} stroke="#16181d" strokeWidth={1} />)}
      <line x1={8} x2={8} y1={yAt(8)} y2={yAt(0)} stroke="#16181d" />
      <line x1={W - 12} x2={W - 12} y1={yAt(8)} y2={yAt(0)} stroke="#16181d" strokeWidth={1} />
      <line x1={W - 8} x2={W - 8} y1={yAt(8)} y2={yAt(0)} stroke="#16181d" strokeWidth={4} />
      <Clef clef={sheet.clef} x={18} yAt={yAt} />
      <text x={18} y={20} fontSize={17} fill="#16181d" fontWeight={600}>♩ = {sheet.bpm}</text>
      {sheet.notes.map((n, i) => {
        const cx = left + i * col + col / 2 - 10;
        const cy = yAt(n.step);
        const up = n.step < 4;
        const color = n.high ? "#a3195b" : "#23408e";
        return (
          <g key={i}>
            {ledgers(n.step).map((s) => <line key={s} x1={cx - 13} x2={cx + 13} y1={yAt(s)} y2={yAt(s)} stroke="#16181d" />)}
            {n.pitch.acc !== 0 && <text x={cx - 22} y={cy + 6} fontSize={20} fill={color} textAnchor="middle">{n.pitch.acc < 0 ? "♭" : "♯"}</text>}
            <ellipse cx={cx} cy={cy} rx={7.6} ry={5.4} transform={`rotate(-22 ${cx} ${cy})`} fill={n.kind === "half" ? "#fff" : color} stroke={color} strokeWidth={2.2} />
            <line x1={up ? cx + 6.8 : cx - 6.8} x2={up ? cx + 6.8 : cx - 6.8} y1={cy + (up ? -2 : 2)} y2={cy + (up ? -38 : 38)} stroke={color} strokeWidth={1.8} />
            <text x={cx} y={lyricY} textAnchor="middle" fontSize={n.high ? 22 : 20} fontWeight={n.high ? 700 : 400} fill={color}>{n.text}</text>
            <circle cx={cx} cy={lyricY + 20} r={5} fill="#1b6e3f" />
          </g>
        );
      })}
    </svg>
  );
}
