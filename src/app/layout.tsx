import type { Metadata, Viewport } from "next";
import {
  Grenze_Gotisch,
  IBM_Plex_Mono,
  Instrument_Serif,
  Manrope,
  Press_Start_2P,
  Silkscreen,
} from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ThemeProvider } from "@/components/theme-provider";
import { THEME_BOOT_SCRIPT } from "@/lib/themes";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

const pressStart = Press_Start_2P({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-press-start",
  display: "swap",
});

const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  display: "swap",
});

const grenze = Grenze_Gotisch({
  subsets: ["latin"],
  variable: "--font-grenze",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://pawnstorm.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Pawnstorm — free chess, real analysis",
    template: "%s · Pawnstorm",
  },
  description:
    "Play chess against Stockfish, analyse every position, and keep a real Elo rating. Free, ad-free, and no account required.",
  keywords: ["chess", "play chess", "chess analysis", "stockfish", "free chess"],
  openGraph: {
    title: "Pawnstorm — free chess, real analysis",
    description:
      "A complete chess app with a strong engine and honest stats. No ads, no paywall, no account.",
    url: siteUrl,
    siteName: "Pawnstorm",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pawnstorm — free chess, real analysis",
    description:
      "Play, analyse, and track your rating. Free forever, no account needed.",
  },
};

export const viewport: Viewport = {
  themeColor: "#08130c",
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${instrument.variable} ${plexMono.variable} ${pressStart.variable} ${silkscreen.variable} ${grenze.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <ThemeProvider>
          <div className="ember-field" aria-hidden="true" />
          <div className="site-frame flex min-h-dvh flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
