import { getSiteUrl } from "@/config/brand";
import { defaultLocale, getLanguageCapability } from "@/i18n/languageCapabilities";
import type { Metadata } from "next";
import { Bricolage_Grotesque, Playfair_Display } from "next/font/google";
import { headers } from "next/headers";
import Script from "next/script";
import type { ReactNode } from "react";
import "./globals.css";

const themeBootstrapScript = `(() => {
  try {
    const stored = localStorage.getItem('app-theme');
    const preference = stored === 'dark' || stored === 'system' ? stored : 'light';
    const resolved = preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : preference === 'dark' ? 'dark' : 'light';
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
  } catch {}
})();`;


// Headings: Playfair Display for calm events, Bricolage Grotesque for lively ones (src/lib/eventThemes.ts).
const playfair = Playfair_Display({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], display: "swap", variable: "--font-playfair" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], weight: ["600", "700", "800"], display: "swap", variable: "--font-bricolage" });

export const metadata: Metadata = { metadataBase: new URL(getSiteUrl()) };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const requested = requestHeaders.get("x-app-locale");
  const capability = getLanguageCapability(requested);
  const locale = capability?.publicRouting ? capability.locale : defaultLocale;
  const direction = capability?.publicRouting ? capability.direction : "ltr";

  return (
    <html lang={locale} dir={direction} data-theme="light" className={`${playfair.variable} ${bricolage.variable}`} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <Script id="theme-bootstrap" strategy="beforeInteractive">{themeBootstrapScript}</Script>
      </head>
      <body className="min-h-screen antialiased" style={{ background: "var(--background)", color: "var(--text-primary)" }}>{children}</body>
    </html>
  );
}
