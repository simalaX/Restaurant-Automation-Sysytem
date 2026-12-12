import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Sans, Newsreader } from "next/font/google";
import { ThemeToggle } from "@/components/theme";
import { OwnerShortcut } from "@/components/owner-shortcut";
// @ts-ignore - Next.js handles global CSS imports through its build pipeline.
import "./globals.css";

const serif = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Restaurant Platform",
  description: "Menus, orders and guest relationships for restaurants.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");document.documentElement.dataset.theme=t==="light"?"light":"dark"}catch(e){document.documentElement.dataset.theme="dark"}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-ivory font-sans text-base leading-relaxed text-ink antialiased">
        {children}
        <ThemeToggle className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6" />
        <OwnerShortcut />
      </body>
    </html>
  );
}