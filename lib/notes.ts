const NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
export function noteName(f: number): string {
  const m = Math.round(69 + 12 * Math.log2(f / 440));
  return `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}
export const VOICE_PRESETS = [
  { label: "Low voice", base: 110 },
  { label: "Lower-middle", base: 131 },
  { label: "Middle", base: 147 },
  { label: "Higher", base: 175 },
  { label: "High voice", base: 220 },
];
