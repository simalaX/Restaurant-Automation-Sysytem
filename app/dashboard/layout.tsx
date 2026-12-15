"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";

const links = [
  { href: "/dashboard", label: "Today" },
  { href: "/dashboard/menu", label: "Menu" },
  { href: "/dashboard/customers", label: "Customers" },
  { href: "/dashboard/reviews", label: "Reviews" },
  { href: "/dashboard/qr", label: "QR codes" },
  { href: "/dashboard/settings", label: "Login & security" },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    setLogoutError(null);
    try {
      const response = await fetch("/api/owner/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not sign out. Please try again.");
      router.replace("/dashboard/login");
      router.refresh();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Could not sign out. Please try again.");
      setSigningOut(false);
    }
  };

  if (pathname === "/dashboard/login") return <>{children}</>;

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

        <div className="mt-10 space-y-3">
          {logoutError && (
            <p role="alert" className="text-xs text-red-900">
              {logoutError}
            </p>
          )}
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="text-sm text-muted underline underline-offset-4 hover:text-ink disabled:opacity-60"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      <main className="px-6 py-8 md:px-10 md:py-10">{children}</main>
    </div>
  );
}