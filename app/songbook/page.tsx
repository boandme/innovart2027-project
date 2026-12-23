import type { Metadata } from "next";
import Songbook from "./Songbook";
export const metadata: Metadata = { title: "Songbook · Intone" };
export default function Page() { return <Songbook />; }
