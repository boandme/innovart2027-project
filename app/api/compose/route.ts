import { NextResponse } from "next/server";
import { dictionary } from "cmu-pronouncing-dictionary";
import { analyzePhrase } from "@/lib/syllables";
import { compose } from "@/lib/compose";

const D = dictionary as Record<string, string>;

function build(text: string, sps: number, high?: number[]) {
  const clean = (text ?? "").toString().slice(0, 120);
  const { syllables, words } = analyzePhrase(clean, D, high);
  if (!syllables.length) return NextResponse.json({ error: "Type a word or short phrase with letters in it." }, { status: 400 });
  if (syllables.length > 14) return NextResponse.json({ error: "That phrase has more than 14 syllables. MIT phrases work best short: try splitting it." }, { status: 400 });
  return NextResponse.json({ text: clean, words, syllables, score: compose(syllables, sps) });
}

export async function POST(req: Request) {
  let body: { text?: string; sps?: number; high?: number[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Send JSON: { text, sps }" }, { status: 400 }); }
  const high = Array.isArray(body.high) ? body.high.filter((n) => Number.isInteger(n)).slice(0, 20) : undefined;
  return build(body.text ?? "", Number(body.sps) || 1, high);
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  return build(u.searchParams.get("text") ?? "", Number(u.searchParams.get("sps")) || 1);
}
