import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "caltabled", template: "%s | caltabled" },
  description: "A short quiz that matches UC Berkeley students with tech and consulting clubs. Not affiliated with UC Berkeley.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111114" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="flex min-h-svh flex-col">
        <a href="#main" className="btn sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-2 focus:z-20 focus:inline-flex focus:min-h-11 focus:px-5">
          Skip to content
        </a>
        <header className="border-b border-line">
          <div className="page flex min-h-14 flex-wrap items-center justify-between gap-x-4">
            <Link href="/" className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight text-brand">
              caltabled
            </Link>
            <nav aria-label="Site" className="flex gap-1 text-[0.9375rem] sm:gap-4">
              <Link href="/about" className="inline-flex min-h-11 items-center px-2 text-ink-2 hover:text-ink">
                About
              </Link>
              <Link href="/saved" className="-mr-2 inline-flex min-h-11 items-center px-2 text-ink-2 hover:text-ink">
                Saved
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </main>
        <footer className="border-t border-line">
          <div className="page py-6 text-sm text-ink-2">
            <p>caltabled is an independent project. It isn&apos;t affiliated with UC Berkeley or any club.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
