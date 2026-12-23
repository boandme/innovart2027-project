import { Suspense } from "react";
import type { Metadata } from "next";
import Studio from "./Studio";

export const metadata: Metadata = { title: "Studio · Intone" };

export default function Page() {
  return <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-16 text-muted">Loading your studio…</div>}><Studio /></Suspense>;
}
