"use client";

import { useEffect, useMemo, useState } from "react";
import { crm, type Customer, type Segment } from "@/lib/crm";
import { Notice, PageHeader, inputClass } from "@/components/ui";

const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

const filters: { value: Segment | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "vip", label: "VIP" },
  { value: "regular", label: "Regular" },
  { value: "new", label: "New" },
  { value: "lapsed", label: "Lapsed" },
];

const segmentLabel: Record<Segment, string> = {
  vip: "VIP",
  regular: "Regular",
  new: "New",
  lapsed: "Lapsed",
};

const segmentStyle: Record<Segment, string> = {
  vip: "bg-gold/15 text-ink",
  regular: "bg-forest/10 text-forest",
  new: "border border-line bg-ivory text-ink",
  lapsed: "bg-red-50 text-red-900",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });

const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<Segment | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAllCustomers, setShowAllCustomers] = useState(false);

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setCustomers([]);
    setError(null);
    crm
      .listCustomers(!showAllCustomers)
      .then((result) => {
        if (active) setCustomers(result);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [showAllCustomers]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return customers
      .filter(
        (c) =>
          (segment === "all" || c.segment === segment) &&
          (!q ||
            c.name.toLowerCase().includes(q) ||
            (digits.length > 0 && c.phone.replace(/\D/g, "").includes(digits))),
      )
      .sort((a, b) => b.spendKes - a.spendKes);
  }, [customers, query, segment]);

  const selected = customers.find((c) => c.id === selectedId) ?? null;
  const optedIn = customers.filter((c) => c.marketingConsent).length;
  const totalSpend = customers.reduce((sum, c) => sum + c.spendKes, 0);

  return (
    <div className="space-y-10">
      <PageHeader
        title="Customers"
        description={
          showAllCustomers
            ? "All guests who have ordered or joined your circle."
            : "Guests whose latest visit was today."
        }
      />

      {error && <Notice>{error}</Notice>}

      {!loaded ? (
        <p className="text-muted">Loading customers...</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
            <Figure label="Guests" value={String(customers.length)} />
            <Figure label="Opted in to offers" value={`${optedIn} of ${customers.length}`} />
            <Figure label="Total spend" value={kes(totalSpend)} />
          </dl>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div role="group" aria-label="Customer visit date" className="flex gap-2">
              <button
                type="button"
                aria-pressed={!showAllCustomers}
                onClick={() => setShowAllCustomers(false)}
                className={`rounded-full px-4 py-2 text-sm ${
                  !showAllCustomers ? "bg-forest text-paper" : "border border-line bg-paper"
                }`}
              >
                Today
              </button>
              <button
                type="button"
                aria-pressed={showAllCustomers}
                onClick={() => setShowAllCustomers(true)}
                className={`rounded-full px-4 py-2 text-sm ${
                  showAllCustomers ? "bg-forest text-paper" : "border border-line bg-paper"
                }`}
              >
                All customers
              </button>
            </div>
            <input
              aria-label="Search by name or phone"
              placeholder="Search by name or phone"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`${inputClass} lg:max-w-xs`}
            />
            <div role="group" aria-label="Filter by segment" className="flex flex-wrap gap-2">
              {filters.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={segment === f.value}
                  onClick={() => setSegment(f.value)}
                  className={`rounded-full px-4 py-2 text-sm ${
                    segment === f.value ? "bg-forest text-paper" : "border border-line bg-paper"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-8 xl:grid-cols-[1fr_340px]">
            <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b border-line text-muted">
                  <tr>
                    {["Guest", "Segment", "Visits", "Spend", "Last visit"].map((h) => (
                      <th key={h} scope=" col" className="px-5 py-3 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr
                      key={c.id}
                      className={`border-b border-line last:border-0 ${selectedId === c.id ? "bg-ivory" : ""}`}
                    >
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          aria-pressed={selectedId === c.id}
                          onClick={() => setSelectedId(c.id)}
                          className="text-left font-medium underline-offset-4 hover:underline"
                        >
                          {c.name}
                        </button>
                        <p className="text-xs text-muted">{c.phone}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs ${segmentStyle[c.segment]}`}>
                          {segmentLabel[c.segment]}
                        </span>
                      </td>
                      <td className="px-5 py-4">{c.visits}</td>
                      <td className="px-5 py-4">{kes(c.spendKes)}</td>
                      <td className="px-5 py-4 text-muted">{formatDate(c.lastVisit)}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-muted">
                        No guests match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <aside aria-label="Guest profile" className="xl:sticky xl:top-8 xl:self-start">
              {selected ? (
                <Profile customer={selected} />
              ) : (
                <div className="rounded-2xl border border-dashed border-line p-6 text-sm text-muted">
                  Select a guest to see their visits, favourite dishes and marketing consent.
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper p-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-2 font-serif text-2xl">{value}</dd>
    </div>
  );
}

function Profile({ customer: c }: { customer: Customer }) {
  const average = c.visits > 0 ? Math.round(c.spendKes / c.visits) : 0;
  const away = daysSince(c.lastVisit);

  return (
    <article className="space-y-6 rounded-2xl border border-line bg-paper p-6">
      <div>
        <span className={`rounded-full px-2.5 py-1 text-xs ${segmentStyle[c.segment]}`}>
          {segmentLabel[c.segment]}
        </span>
        <h2 className="mt-3 font-serif text-2xl">{c.name}</h2>
        <p className="mt-1 text-sm text-muted">
          {c.phone}
          {c.email ? ` · ${c.email}` : ""}
        </p>
        <p className="text-sm text-muted">
          {c.birthday ? `Birthday: ${formatDate(c.birthday)}` : "No birthday on file"}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-muted">Visits</dt>
          <dd className="mt-1 font-serif text-xl">{c.visits}</dd>
        </div>
        <div>
          <dt className="text-muted">Average order</dt>
          <dd className="mt-1 font-serif text-xl">{kes(average)}</dd>
        </div>
        <div>
          <dt className="text-muted">Total spend</dt>
          <dd className="mt-1 font-serif text-xl">{kes(c.spendKes)}</dd>
        </div>
        <div>
          <dt className="text-muted">Loyalty points</dt>
          <dd className="mt-1 font-serif text-xl">{c.points}</dd>
        </div>
      </dl>

      <div className="space-y-1 text-sm text-muted">
        <p>First visit: {formatDate(c.firstVisit)}</p>
        <p>
          Last visit: {formatDate(c.lastVisit)} · {away <= 0 ? "today" : `${away} days ago`}
        </p>
      </div>

      <div>
        <h3 className="text-sm font-medium">Favourite dishes</h3>
        {c.favourites.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {c.favourites.map((f) => (
              <li key={f} className="rounded-full border border-line px-3 py-1">
                {f}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No favorite dishes yet.</p>
        )}
      </div>

      <p className={`rounded-xl px-4 py-3 text-sm ${c.marketingConsent ? "bg-ivory" : "bg-red-50 text-red-900"}`}>
        {c.marketingConsent
          ? "Opted in to offers by WhatsApp or SMS."
          : "Not opted in. Do not send offers or campaign messages."}
      </p>
    </article>
  );
}