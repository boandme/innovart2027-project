import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

const lexend = localFont({ src: "./fonts/lexend.woff2", weight: "100 900", variable: "--font-lexend", display: "swap" });

const TITLE = "Intone: sing the words back";
const DESCRIPTION = "A home practice studio for Melodic Intonation Therapy. Type the phrases that matter, hear them as two-note songs, sing and tap along, and see your voice drawn over the melody.";
// absolute links for link previews (chat apps and email show the title, the description and a picture of the landing page)
export const metadata: Metadata = {
  metadataBase: new URL("https://boandme.github.io/intone/"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "./", images: [{ url: "og.png", width: 1200, height: 630, alt: "The Intone home page" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["og.png"] },
};
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lexend.variable}>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only bg-white px-4 py-2 font-semibold focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50">Skip to content</a>
        <header className="border-b border-ink bg-paper">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-semibold hover:underline"><Logo />Intone</Link>
            <ul className="flex flex-wrap items-center gap-x-5 text-base sm:gap-x-6 sm:text-[17px]">
              {[["/studio", "Studio", "Studio"], ["/songbook", "Songbook", "Songbook"], ["/sheet", "Phrase sheet", "Sheet"], ["/setup", "For therapists", "Therapists"], ["/how", "How it works", "About"]].map(([h, l, short]) => (
                <li key={h}><Link className="inline-block whitespace-nowrap py-2 underline-offset-4 hover:underline" href={h}><span className="hidden sm:inline">{l}</span><span className="sm:hidden">{short}</span></Link></li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t-[5px] border-double border-ink bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 space-y-1 text-[15px] text-muted">
            <p><strong className="text-ink">Educational practice prototype, not a medical device and not medical advice.</strong> Intone supports practice between sessions; it does not diagnose, treat or replace a speech-language pathologist.</p>
            <p>Your voice is analyzed on this device and never uploaded. Practice history stays in this browser.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
