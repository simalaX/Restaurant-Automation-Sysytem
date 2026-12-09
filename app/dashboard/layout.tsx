"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const links = [
  { href: "/dashboard", label: "Today" },
  { href: "/dashboard/menu", label: "Menu" },
  { href: "/dashboard/customers", label: "Customers" },
  { href: "/dashboard/qr", label: "QR codes" },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-paper px-6 py-5 md:sticky md:top-0 md:h-screen md:border-b-0 md:border-r md:py-8">
        <div className="pb-5 md:pb-6">
          <Link href="/" className="font-serif text-2xl text-champagne">
            Lakeside Kitchen
          </Link>
          <div className="mt-4 h-px w-12 bg-bronze" aria-hidden="true" />
        </div>

        <nav aria-label="Owner dashboard" className="flex gap-2 overflow-x-auto md:flex-col">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative whitespace-nowrap rounded-xl py-2 pl-5 pr-3 text-sm transition-colors duration-200 ${
                  active ? "bg-emerald text-champagne" : "text-muted hover:bg-ivory hover:text-ink"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-2 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-gold"
                  />
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>

        <p className="mt-10 hidden text-xs text-muted md:block">Demo data. Owner sign-in is not built yet.</p>
      </aside>

      <main className="px-6 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}