"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Order, OrderStatus, Stats } from "@/lib/data";

// Each column has its own accent bar, heading colour and surface, so the board can be scanned at a glance.
const columns: { status: OrderStatus; label: string; bar: string; heading: string; surface: string }[] = [
  { status: "new", label: "New", bar: "bg-champagne", heading: "text-champagne", surface: "bg-paper" },
  { status: "accepted", label: "Accepted", bar: "bg-line", heading: "text-ink", surface: "bg-paper" },
  { status: "preparing", label: "Preparing", bar: "bg-bronze", heading: "text-gold", surface: "bg-paper" },
  { status: "ready", label: "Ready", bar: "bg-champagne", heading: "text-champagne", surface: "bg-emerald" },
];

const nextAction: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  new: { to: "accepted", label: "Accept order" },
  accepted: { to: "preparing", label: "Start preparing" },
  preparing: { to: "ready", label: "Mark ready" },
  ready: { to: "completed", label: "Mark completed" },
};

const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

export default function TodayPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([api.getStats(), api.listOrders(true)])
      .then(([s, o]) => {
        setStats(s);
        setOrders(o);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const move = (order: Order, to: OrderStatus) => {
    api.updateOrderStatus(order.id, to).then(load).catch((e: Error) => setError(e.message));
  };

  const figures: [string, string][] | null = stats
    ? [
        ["Today's sales", kes(stats.salesTodayKes)],
        ["Orders today", String(stats.ordersToday)],
        ["Customers total", String(stats.totalCustomers)],
        ["New / returning", `${stats.newCustomers} / ${stats.returningCustomers}`],
        ["Retention", `${stats.retentionRate}%`],
        ["Average order", kes(stats.averageOrderKes)],
      ]
    : null;

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-serif text-4xl">Today</h1>
        <p className="mt-1 text-muted">Live orders and guest activity.</p>
      </header>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </p>
      )}

      {figures ? (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3 xl:grid-cols-6">
          {figures.map(([label, value], i) => {
            // The sales figure leads the strip, so it gets the emerald panel and champagne type.
            const lead = i === 0;
            return (
              <div key={label} className={`p-5 ${lead ? "bg-emerald" : "bg-paper"}`}>
                <dt className={`text-sm ${lead ? "text-champagne/80" : "text-muted"}`}>{label}</dt>
                <dd className={`mt-2 font-serif text-2xl ${lead ? "text-champagne" : "text-ink"}`}>{value}</dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="text-muted">Loading today&apos;s figures...</p>
      )}

      <section aria-labelledby="board-title">
        <h2 id="board-title" className="font-serif text-2xl">
          Order board
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-4">
          {columns.map((col) => {
            const list = orders.filter((o) => o.status === col.status);
            return (
              <div key={col.status} className={`min-h-40 rounded-2xl p-4 ${col.surface}`}>
                <div className={`mb-4 h-0.5 rounded-full ${col.bar}`} aria-hidden="true" />
                <h3 className={`flex items-center justify-between text-sm font-medium ${col.heading}`}>
                  {col.label}
                  <span className="rounded-full bg-ivory px-2 py-0.5 text-xs text-muted">{list.length}</span>
                </h3>
                <ul className="mt-4 space-y-3">
                  {list.map((o) => {
                    const action = nextAction[o.status];
                    return (
                      <li key={o.id} className="rounded-xl border border-line bg-paper p-4">
                        <div className="flex justify-between gap-2 text-sm">
                          <span className="font-medium">{o.id}</span>
                          <span className="text-muted">
                            {o.mode}
                            {o.table ? ` · table ${o.table}` : ""}
                          </span>
                        </div>
                        <ul className="mt-2 space-y-1 text-sm text-muted">
                          {o.lines.map((l) => (
                            <li key={l.name}>
                              {l.qty} × {l.name}
                            </li>
                          ))}
                        </ul>
                        {o.notes && <p className="mt-2 text-sm italic text-muted">“{o.notes}”</p>}
                        <p className="mt-3 font-serif text-gold">{kes(o.totalKes)}</p>
                        <div className="mt-3 flex gap-2">
                          {action && (
                            <button
                              type="button"
                              onClick={() => move(o, action.to)}
                              className="flex-1 rounded-full bg-forest px-3 py-2 text-sm text-paper"
                            >
                              {action.label}
                            </button>
                          )}
                          {(o.status === "new" || o.status === "accepted") && (
                            <button
                              type="button"
                              onClick={() => move(o, "cancelled")}
                              className="rounded-full border border-line px-3 py-2 text-sm"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                  {list.length === 0 && <li className="text-sm text-muted">No orders here.</li>}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-muted">Completed and cancelled orders leave the board.</p>
      </section>
    </div>
  );
}