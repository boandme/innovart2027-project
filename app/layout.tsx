import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: "Intone: sing the words back",
  description: "A home practice studio for Melodic Intonation Therapy. Type the phrases that matter, hear them as two-note songs, sing and tap along, and see your voice drawn over the melody.",
};
export const viewport: Viewport = { themeColor: "#0f766e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 rounded z-50">Skip to content</a>
        <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-lg sm:text-xl font-semibold tracking-tight" style={{ fontFamily: "var(--font-serif)" }}><Logo />Intone</Link>
            <ul className="flex items-center gap-0.5 text-sm sm:gap-1 sm:text-[15px]">
              {[["/studio", "Studio", "Studio"], ["/songbook", "Songbook", "Songbook"], ["/setup", "For therapists", "Therapists"], ["/how", "How it works", "About"]].map(([h, l, short]) => (
                <li key={h}><Link className="whitespace-nowrap rounded-md px-1.5 py-1.5 hover:bg-brand-soft sm:px-3" href={h}><span className="hidden sm:inline">{l}</span><span className="sm:hidden">{short}</span></Link></li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted space-y-1">
            <p><strong className="text-ink">Educational practice prototype, not a medical device and not medical advice.</strong> Intone supports practice between sessions; it does not diagnose, treat or replace a speech-language pathologist.</p>
            <p>Your voice is analyzed on this device and never uploaded. Practice history stays in this browser.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
