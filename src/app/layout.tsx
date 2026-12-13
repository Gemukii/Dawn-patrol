import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { FixtureBanner } from "@/components/FixtureBanner";
import "./globals.css";

// Archivo is a grotesque with a width axis: the normal width carries the
// interface, the condensed width the big readings and headings, in the
// spirit of mountain signage. IBM Plex Mono sets figures and meta.
const sans = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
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
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <FixtureBanner />
        {children}
      </body>
    </html>
  );
}
