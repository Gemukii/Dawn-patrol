import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { FixtureBanner } from "@/components/FixtureBanner";
import "./globals.css";

const serif = Instrument_Serif({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const sans = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Avalanche bulletin (Météo-France BERA) and multi-model mountain weather for your ski resort, at first light. A decision-support tool, not a replacement for the official bulletin.";

// TODO: set `metadataBase: new URL("https://<production-domain>")` once the
// production URL is known, then add Open Graph images. Without it, keep all
// metadata URLs absolute or omit them.
export const metadata: Metadata = {
  title: {
    default: "Dawn Patrol",
    template: "%s · Dawn Patrol",
  },
  description,
  applicationName: "Dawn Patrol",
  openGraph: {
    type: "website",
    siteName: "Dawn Patrol",
    title: "Dawn Patrol",
    description,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1730",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <FixtureBanner />
        {children}
      </body>
    </html>
  );
}
