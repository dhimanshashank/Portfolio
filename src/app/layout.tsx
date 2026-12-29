import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/motion/motion-provider";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { CursorHalo } from "@/components/motion/cursor-halo";
import { Archivo, Figtree, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { TerminalMount } from "@/components/terminal/terminal-mount";
import { AvatarDockMount } from "@/components/avatar-dock/avatar-dock-mount";
import { WorldWayMount } from "@/components/world-way/world-way-mount";
import { JsonLd } from "@/components/seo/json-ld";
import { siteGraph, BASE_URL } from "@/lib/seo";

// ─── Fonts ──────────────────────────────────────────────────────────────
// A Discord-style pairing from free fonts: Archivo stretched to its widest
// and set heavy for headings (in the spirit of a wide display grotesk), and
// Figtree, a friendly round geometric sans, for reading. IBM Plex Mono stays
// for receipts, code and figures.

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500"],
});

// ─── SEO ────────────────────────────────────────────────────────────────

const TITLE = "Shashank Dhiman — Backend & AI Engineer";
const DESCRIPTION =
  "Backend and AI engineer (Node.js, PostgreSQL, Redis, React / Next.js) with 2 years in production. Rebuilt an online exam system to handle 200+ students at once, shipped three AI features people use daily, and made a chat system reply 70% faster.";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: { default: TITLE, template: "%s · Shashank Dhiman" },
  description: DESCRIPTION,
  keywords: [
    "Shashank Dhiman",
    "backend engineer",
    "full-stack engineer",
    "AI engineer",
    "software engineer",
    "Node.js developer",
    "TypeScript",
    "PostgreSQL",
    "Redis",
    "React",
    "Next.js",
    "LLM integration",
    "WebRTC",
    "system design",
    "AWS",
    "India",
  ],
  authors: [{ name: "Shashank Dhiman", url: BASE_URL }],
  creator: "Shashank Dhiman",
  openGraph: {
    type: "website",
    url: BASE_URL,
    siteName: "Shashank Dhiman",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: {
    icon: [{ url: "/icon-512.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/apple-icon.png" }],
    other: [{ rel: "manifest", url: "/manifest.json" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F1E8",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${figtree.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <JsonLd data={siteGraph()} />
        {/* Machine-readable versions of the site, for AI assistants and agents. */}
        <link rel="alternate" type="text/markdown" title="Summary for AI assistants" href="/llms.txt" />
        <link rel="alternate" type="text/markdown" title="Full portfolio as markdown" href="/llms-full.txt" />
        <link rel="alternate" type="application/json" title="JSON Resume" href="/resume.json" />
      </head>
      <body className="min-h-screen text-ink" suppressHydrationWarning>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[200] focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Skip to content
        </a>
        <MotionProvider>
          <ScrollProgress />
          <SiteHeader />
          <main id="content">{children}</main>
          <SiteFooter />
          <CursorHalo />
        </MotionProvider>

        <Analytics />
        <SpeedInsights />

        {/* ⌘K command terminal: overlay loads on first open. */}
        <TerminalMount />

        {/* Waving avatar that invites desktop visitors into the 3D version.
            Phones get the header link and an in-page invite instead. */}
        <AvatarDockMount />

        {/* Links to the 3D version open through a pencil drawing of the gate. */}
        <WorldWayMount />
      </body>
    </html>
  );
}
