import type { Metadata, Viewport } from "next";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/manrope";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Life Index — Where do you stand in the story of us?",
    template: "%s · Life Index",
  },
  description:
    "See your live rank among everyone alive, down to the minute you were born. Built on UN World Population Prospects 2024, with honest precision and a nanosecond age clock.",
  applicationName: "Life Index",
  keywords: [
    "life expectancy",
    "population rank",
    "world population live",
    "how many people are older than me",
    "age calculator",
    "UN WPP 2024",
  ],
  openGraph: {
    title: "Life Index — your place among everyone alive",
    description:
      "Enter your birth date, time and time zone. See your live rank among the 8.3 billion people on Earth.",
    type: "website",
    siteName: "Life Index",
  },
  twitter: {
    card: "summary_large_image",
    title: "Life Index — your place among everyone alive",
    description: "Enter your birth date, time and time zone. See your live rank among the 8.3 billion.",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* Ambient background: aurora glows, fine grid, film grain */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink">
          <div className="absolute -top-64 -left-52 h-[52rem] w-[52rem] rounded-full bg-[radial-gradient(circle,rgba(99,230,195,0.16),transparent_62%)]" />
          <div className="absolute -top-40 -right-52 h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgba(243,186,99,0.14),transparent_62%)]" />
          <div className="absolute bottom-[-24rem] left-1/3 h-[50rem] w-[50rem] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.12),transparent_65%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.022)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.022)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_at_top,black_10%,transparent_72%)]" />
          <div
            className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
          />
        </div>
        {children}
      </body>
    </html>
  );
}
