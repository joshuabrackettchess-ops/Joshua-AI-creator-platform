import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { LibraryProvider } from "@/components/library-provider";
import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Lantern Arcade",
    template: "%s · Lantern Arcade",
  },
  description:
    "Play original browser games in a quiet night arcade. No account required.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta property="og:title" content="Lantern Arcade" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className={`${outfit.variable} ${fraunces.variable} antialiased`}>
        <LibraryProvider>
          <div className="site-shell">
            <a className="skip-link" href="#content">
              Skip to games
            </a>
            <SiteHeader />
            <main id="content" className="site-main">
              {children}
            </main>
            <SiteFooter />
            <MobileNav />
          </div>
        </LibraryProvider>
      </body>
    </html>
  );
}
