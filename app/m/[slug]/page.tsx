"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { Bell, Check, Minus, Plus, ShoppingBag, Sparkles } from "lucide-react";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import { api, dataSource, type ChatMessage } from "@/lib/api";
import { crm } from "@/lib/crm";
import { CartProvider, useCart } from "@/lib/cart";
import type { Menu, MenuItem, Order, OrderMode, OrderStatus } from "@/lib/data";
import { GuestHelp, GuestReviews } from "@/components/support";
const SEND_DELAY = 4; // seconds of quiet before the order goes to the kitchen

const kes = (n: number) => `KES ${n.toLocaleString("en-US")}`;

// Dishes can be flagged as featured in the menu data. This reads the flag without changing the type.
const isFeatured = (item: MenuItem) => Boolean((item as MenuItem & { featured?: boolean }).featured);

const modeLabel: Record<OrderMode, string> = {
  "dine-in": "Dine-in",
  takeaway: "Takeaway",
  delivery: "Delivery",
};

type Pickup = "asap" | "15" | "27";
const pickupOptions: Pickup[] = ["asap", "15", "27"];
const pickupLabel: Record<Pickup, string> = {
  asap: "As soon as possible",
  "15": "In 15 minutes",
  "27": "In 27 minutes",
};

type Placed = { order: Order; mode: OrderMode };

const stepIndex: Record<OrderStatus, number> = {
  new: 0,
  accepted: 1,
  preparing: 2,
  ready: 3,
  completed: 4,
  cancelled: -1,
};

const stepLabels = (mode: OrderMode) => [
  "Sent",
  "Confirmed",
  "Preparing",
  mode === "dine-in" ? "On its way" : "Ready to collect",
  "Done",
];

/** What the guest reads and hears for each status. Wording depends on how they are ordering. */
function customerMessage(status: OrderStatus, mode: OrderMode): { title: string; detail: string } {
  const dineIn = mode === "dine-in";
  switch (status) {
    case "new":
      return dineIn
        ? { title: "On its way to your table", detail: "Your order has been sent to the kitchen." }
        : { title: "Order sent", detail: "We are preparing it for your pickup." };
    case "accepted":
      return { title: "Order confirmed", detail: "The kitchen has accepted your order." };
    case "preparing":
      return { title: "Being prepared", detail: "Your food is being made now." };
    case "ready":
      return dineIn
        ? { title: "On its way to your table", detail: "Enjoy your meal." }
        : { title: "Ready to collect", detail: "Please collect it at the counter." };
    case "completed":
      return dineIn
        ? { title: "Enjoy your meal", detail: "We hope you loved it." }
        : { title: "Thank you", detail: "Your order has been collected." };
    case "cancelled":
      return { title: "Order cancelled", detail: "Please ask our team what happened." };
  }
}

/** Vibrates the phone and shows a browser notification, if the guest has allowed it. */
function alertCustomer(title: string, body: string) {
  if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]);
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

function buildNotes(mode: OrderMode, name: string, pickup: Pickup, notes: string): string {
  const parts: string[] = [];
  if (name.trim()) parts.push(`Name: ${name.trim()}`);
  if (mode === "takeaway") parts.push(`Pickup: ${pickupLabel[pickup]}`);
  if (notes.trim()) parts.push(`Note: ${notes.trim()}`);
  return parts.join(" · ");
}

export default function GuestMenuPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  // A table QR code adds ?table=4 to the link. Keep only letters, numbers and dashes.
  const tableFromQr = searchParams.get("table")?.replace(/[^\w-]/g, "").slice(0, 10) || null;
  return (
    <CartProvider>
      <GuestMenu slug={params.slug} tableFromQr={tableFromQr} />
    </CartProvider>
  );
}

function GuestMenu({ slug, tableFromQr }: { slug: string; tableFromQr: string | null }) {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [bannerOpen, setBannerOpen] = useState(true);
  const [orderOpen, setOrderOpen] = useState(false);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [askedAlerts, setAskedAlerts] = useState(false);
  const cart = useCart();

  useEffect(() => {
    api.getMenu(slug).then(setMenu).catch((e: Error) => setError(e.message));
  }, [slug]);

  const items = useMemo(() => {
    if (!menu) return [];
    const q = query.trim().toLowerCase();
    return menu.items.filter(
      (i) =>
        (category === "all" || i.categoryId === category) &&
        (!q ||
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.kind === "offer" && `table for ${i.serves}`.includes(q))),
    );
  }, [menu, category, query]);

  if (error) return <Status title="The menu did not load" body={error} />;
  if (!menu) return <MenuSkeleton />;

  const { restaurant, categories } = menu;
  const visibleCategories = categories.filter((itemCategory) =>
    menu.items.some((item) => item.categoryId === itemCategory.id),
  );

  // Starters the guest has not added yet, offered before the order goes.
  const starterIds = new Set(categories.filter((c) => c.name.toLowerCase().includes("starter")).map((c) => c.id));
  const starters = menu.items.filter(
    (i) => i.available && starterIds.has(i.categoryId) && !cart.lines.some((l) => l.itemId === i.id),
  );

  // Chef's choice: dishes flagged as featured, or the first three available dishes if none are flagged.
  const available = menu.items.filter((i) => i.available);
  const flagged = available.filter(isFeatured);
  const chefPicks = (flagged.length > 0 ? flagged : available).slice(0, 3);

  // Adding a dish opens the order sheet at once. On the first add, ask for alerts while the tap is fresh.
  const addAndOpen = (item: MenuItem) => {
    cart.add(item);
    setOrderOpen(true);
    if (!askedAlerts && "Notification" in window && Notification.permission === "default") {
      setAskedAlerts(true);
      Notification.requestPermission().catch(() => {});
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-xl px-5 pb-44 pt-10">
      <GuestHelp slug={slug} tableNumber={tableFromQr} />
      <header>
        <h1 className="font-serif text-4xl leading-tight">{restaurant.name}</h1>
        <p className="mt-2 text-muted">{restaurant.tagline}</p>
      </header>

      {bannerOpen && (
        <div className="mt-6 flex items-start justify-between gap-4 rounded-2xl bg-forest px-5 py-4 text-paper">
          <p className="text-sm leading-relaxed">
            {tableFromQr
              ? `You are at table ${tableFromQr}. Order from your seat.`
              : "Earn rewards on every order and get birthday treats. After you order, just add your phone number."}
          </p>
          <button
            type="button"
            onClick={() => setBannerOpen(false)}
            className="shrink-0 text-sm underline underline-offset-4"
          >
            Hide
          </button>
        </div>
      )}

      <MenuAssistant slug={slug} items={menu.items} onAdd={addAndOpen} />

      {chefPicks.length > 0 && (
        <section aria-labelledby="chef-title" className="mt-8 rounded-2xl border border-bronze bg-emerald p-5">
          <h2 id="chef-title" className="font-serif text-xl text-champagne">
            Chef&apos;s choice
          </h2>
          <ul className="mt-4 space-y-4">
            {chefPicks.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-serif text-lg text-ink">{item.name}</p>
                  <p className="truncate text-sm text-muted">{item.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-serif text-gold">{kes(item.priceKes)}</span>
                  <button
                    type="button"
                    onClick={() => addAndOpen(item)}
                    className="rounded-full border border-champagne px-4 py-1.5 text-sm text-champagne transition-colors duration-200 hover:bg-emerald-soft"
                  >
                    Add
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <label className="mt-8 block">
        <span className="sr-only">Search the menu</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dishes"
          className="w-full rounded-full border border-line bg-paper px-5 py-3 outline-none focus:border-forest"
        />
      </label>

      <nav aria-label="Menu categories" className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {[{ id: "all", name: "All" }, ...visibleCategories].map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={category === c.id}
            onClick={() => setCategory(c.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm ${
              category === c.id ? "bg-forest text-paper" : "border border-line bg-paper"
            }`}
          >
            {c.name}
          </button>
        ))}
      </nav>

      <ul className="mt-6 divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li
            key={item.id}
            className="-mx-3 flex items-start justify-between gap-4 rounded-xl px-3 py-5 transition-colors duration-200 hover:bg-paper"
          >
            {item.imageUrl && (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
            )}
            <div className="min-w-0">
              <h2 className="font-serif text-xl">{item.name}</h2>
              {item.kind === "offer" && item.serves && (
                <span className="mt-1 inline-flex rounded-full bg-gold/15 px-2.5 py-1 text-xs font-medium text-ink">
                  Table for {item.serves}
                </span>
              )}
              <p className="mt-1 text-sm text-muted">{item.description}</p>
              {(item.dietary.length > 0 || item.allergens.length > 0) && (
                <p className="mt-2 text-xs text-muted">
                  {item.dietary.length > 0 && <>Dietary: {item.dietary.join(", ")}. </>}
                  {item.allergens.length > 0 && <>Contains: {item.allergens.join(", ")}.</>}
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-3">
              <span className="font-serif text-lg text-gold">{kes(item.priceKes)}</span>
              {item.available ? (
                <button
                  type="button"
                  onClick={() => addAndOpen(item)}
                  className="rounded-full border border-forest px-4 py-1.5 text-sm text-forest"
                >
                  Add
                </button>
              ) : (
                <span className="text-sm text-muted">Sold out</span>
              )}
            </div>
          </li>
        ))}
        {items.length === 0 && (
          <li className="py-10 text-center text-muted">No dishes match. Try another search or category.</li>
        )}
      </ul>

      <GuestReviews slug={slug} />

      {(cart.count > 0 || placed) && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper shadow-[0_-8px_24px_rgba(28,27,24,0.06)]">
          <div className="mx-auto max-w-xl">
            {placed ? (
              <OrderTracker
                placed={placed}
                slug={slug}
                starters={starters}
                onDone={() => {
                  setPlaced(null);
                  setOrderOpen(false);
                }}
              />
            ) : (
              <>
                {orderOpen && (
                  <OrderPanel
                    slug={slug}
                    modes={restaurant.orderingModes}
                    tableFromQr={tableFromQr}
                    starters={starters}
                    onPlaced={setPlaced}
                  />
                )}
                <button
                  type="button"
                  aria-expanded={orderOpen}
                  onClick={() => setOrderOpen((open) => !open)}
                  className="flex w-full items-center justify-between px-5 py-4"
                >
                  <span className="flex items-center gap-2">
                    <ShoppingBag size={18} aria-hidden="true" />
                    {cart.count} {cart.count === 1 ? "item" : "items"}
                  </span>
                  <span className="font-medium">
                    {orderOpen ? "Hide order" : `View order · ${kes(cart.total)}`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

type ChatEntry = { role: "user" | "assistant"; content: string; itemIds?: string[] };

const starterQuestions = [
  "Something without gluten",
  "What goes well with grilled chicken?",
  "Is the passion juice available?",
];

function MenuAssistant({
  slug,
  items,
  onAdd,
}: {
  slug: string;
  items: MenuItem[];
  onAdd: (item: MenuItem) => void;
}) {
  const [open, setOpen] = useState(true);
  const [history, setHistory] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lookup from dish id to dish, so answers can show the dishes the assistant mentions.
  const byId = useMemo(
    () => new Map<string, MenuItem>(items.map((i): [string, MenuItem] => [i.id, i])),
    [items],
  );

  const send = (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const next: ChatEntry[] = [...history, { role: "user", content }];
    const messages: ChatMessage[] = next
      .slice(-10)
      .map((entry) => ({ role: entry.role, content: entry.content }));
    setHistory(next);
    setDraft("");
    setBusy(true);
    setError(null);
    api
      .askMenuAssistant(slug, messages)
      .then((res) =>
        setHistory([...next, { role: "assistant", content: res.reply, itemIds: res.itemIds }]),
      )
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };

  return (
    <section
      aria-labelledby="assistant-title"
      className="mt-8 overflow-hidden rounded-2xl border border-bronze bg-paper"
    >
      <div className="flex items-center justify-between gap-4 bg-emerald px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <Image
            src="/menu-assistant.svg"
            alt=""
            width={52}
            height={52}
            aria-hidden="true"
            className="h-12 w-12 shrink-0 rounded-full"
          />
          <div className="min-w-0">
            <h2 id="assistant-title" className="font-serif text-xl text-champagne">
              Menu assistant
            </h2>
            <p className="text-sm text-muted">Ask about dishes, prices and what is available.</p>
          </div>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="shrink-0 rounded-full border border-champagne px-4 py-1.5 text-sm text-champagne"
        >
          {open ? "Hide" : "Open"}
        </button>
      </div>

      {open && (
        <div className="space-y-4 p-5">
          {history.length === 0 && (
            <div>
              <p className="mb-3 text-sm text-muted">Try asking:</p>
              <div className="flex flex-wrap gap-2">
                {starterQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-full border border-line px-3 py-1.5 text-left text-sm"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div aria-live="polite" className="space-y-4">
            {history.map((m, idx) =>
              m.role === "user" ? (
                <p
                  key={idx}
                  className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-forest px-4 py-2.5 text-sm text-paper"
                >
                  {m.content}
                </p>
              ) : (
                <div key={idx} className="max-w-[92%] space-y-3">
                  <p className="rounded-2xl rounded-bl-sm bg-ivory px-4 py-2.5 text-sm">{m.content}</p>
                  {(m.itemIds ?? [])
                    .map((id) => byId.get(id))
                    .filter((item): item is MenuItem => item !== undefined)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-gold">{kes(item.priceKes)}</p>
                        </div>
                        {item.available ? (
                          <button
                            type="button"
                            onClick={() => onAdd(item)}
                            className="shrink-0 rounded-full border border-forest px-3.5 py-1 text-forest"
                          >
                            Add
                          </button>
                        ) : (
                          <span className="shrink-0 text-muted">Sold out</span>
                        )}
                      </div>
                    ))}
                </div>
              ),
            )}
            {busy && <p className="text-sm text-muted">Checking the menu...</p>}
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-900">
              {error}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
            className="flex gap-2"
          >
            <input
              aria-label="Ask about the menu"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="For example, something without gluten"
              className="min-w-0 flex-1 rounded-full border border-line bg-ivory px-4 py-2.5 text-sm outline-none focus:border-forest"
            />
            <button
              type="submit"
              disabled={busy || !(draft.trim)}
              className="shrink-0 rounded-full bg-forest px-5 py-2.5 text-sm text-paper disabled:opacity-50"
            >
              Send
            </button>
          </form>

          <p className="text-xs leading-relaxed text-muted">
            The assistant answers from this restaurant&apos;s menu. It cannot confirm that a dish is safe for an
            allergy. Check the allergens listed on each dish and ask our team before you order.
          </p>
        </div>
      )}
    </section>
  );
}

function OrderPanel({
  slug,
  modes,
  tableFromQr,
  starters,
  onPlaced,
}: {
  slug: string;
  modes: OrderMode[];
  tableFromQr: string | null;
  starters: MenuItem[];
  onPlaced: (placed: Placed) => void;
}) {
  const cart = useCart();
  // If the guest scanned a table code, start on dine-in. Otherwise use the restaurant's first option.
  const [mode, setMode] = useState<OrderMode>(
    tableFromQr && modes.includes("dine-in") ? "dine-in" : modes[0],
  );
  const [table, setTable] = useState("");
  const [name, setName] = useState("");
  const [pickup, setPickup] = useState<Pickup>("asap");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SEND_DELAY);

  const tableNumber = tableFromQr ?? table.trim();
  const missing =
    mode === "dine-in" && !tableNumber
      ? "Enter your table number so the team can find you."
      : mode === "takeaway" && !name.trim()
        ? "Enter a name so we can call out your order."
        : null;

  const send = () => {
    if (busy || cart.count === 0) return;
    if (missing) {
      setMessage(missing);
      return;
    }
    setBusy(true);
    setMessage(null);
    api
      .createOrder(slug, {
        mode,
        table: mode === "dine-in" ? tableNumber : "",
        notes: buildNotes(mode, name, pickup, notes),
        lines: cart.lines.map((l) => ({ itemId: l.itemId, qty: l.qty })),
      })
      .then((order) => {
        cart.clear();
        onPlaced({ order, mode });
      })
      .catch((e: Error) => setMessage(e.message))
      .finally(() => setBusy(false));
  };

  // Every change restarts the countdown, so the guest can keep adding dishes before it sends.
  useEffect(() => {
    if (paused || busy || cart.count === 0 || missing) {
      setSecondsLeft(SEND_DELAY);
      return;
    }
    let left = SEND_DELAY;
    setSecondsLeft(left);
    const timer = setInterval(() => {
      left -= 1;
      setSecondsLeft(left);
      if (left <= 0) {
        clearInterval(timer);
        send();
      }
    }, 1000);
    return () => clearInterval(timer);
    // send() reads the latest values from this render, so the listed values are the only triggers needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.count, cart.total, mode, tableNumber, name, pickup, notes, paused, busy, missing]);

  return (
    <div className="max-h-[60vh] overflow-y-auto px-5 pb-2 pt-5">
      <ul className="space-y-3">
        {cart.lines.map((l) => (
          <li key={l.itemId} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate">{l.name}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Remove one ${l.name}`}
                onClick={() => cart.setQty(l.itemId, l.qty - 1)}
                className="grid h-8 w-8 place-items-center rounded-full border border-line"
              >
                <Minus size={14} aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-sm">{l.qty}</span>
              <button
                type="button"
                aria-label={`Add one ${l.name}`}
                onClick={() => cart.setQty(l.itemId, l.qty + 1)}
                className="grid h-8 w-8 place-items-center rounded-full border border-line"
              >
                <Plus size={14}aria-hidden ="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {starters.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-medium">Start with a starter?</h3>
          <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {starters.slice(0, 6).map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => cart.add(s)}
                  className="whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-sm"
                >
                  {s.name} · {kes(s.priceKes)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-medium">How will you receive it?</legend>
        <div className="flex flex-wrap gap-2">
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-full px-4 py-2 text-sm ${
                mode === m ? "bg-forest text-paper" : "border border-line"
              }`}
            >
              {modeLabel[m]}
            </button>
          ))}
        </div>
      </fieldset>

      {mode === "dine-in" &&
        (tableFromQr ? (
          <p className="mt-4 rounded-xl bg-ivory px-4 py-3 text-sm">
            Table <span className="font-medium">{tableFromQr}</span>, taken from your QR code.
          </p>
        ) : (
          <div className="mt-4">
            <Field label="Table number" value={table} onChange={(e) => setTable(e.target.value)} />
          </div>
        ))}

      {mode === "takeaway" && (
        <div className="mt-4 space-y-4">
          <Field
            label="Name for pickup"
            autoComplete="given-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <fieldset>
            <legend className="mb-2 text-sm font-medium">When will you collect?</legend>
            <div className="flex flex-wrap gap-2">
              {pickupOptions.map((p) => (
                <button inputMode="none"
                  key={p}
                  type="button"
                  aria-pressed={pickup === p}
                  onClick={() => setPickup(p)}
                  className={`rounded-full px-4 py-2 text-sm ${
                    pickup === p ? "bg-forest text-paper" : "border border-line"
                  }`}
                >
                  {pickupLabel[p]}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      <label className="mt-4 block text-sm">
        <span className="mb-1.5 block font-medium">Special instructions</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-forest"
        />
      </label>

      <div className="mb-4 mt-5 space-y-3">
        {missing && cart.count > 0 && (
          <p role="alert" className="text-sm text-red-900">
            {missing}
          </p>
        )}
        {!paused && !missing && cart.count > 0 && (
          <p aria-live="polite" className="text-center text-sm text-muted">
            Sending to the kitchen in {secondsLeft}s. Add more dishes any time.
          </p>
        )}
        {message && (
          <p role="alert" className="text-sm text-red-900">
            {message}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy || cart.count === 0}
            onClick={send}
            className="flex-1 rounded-full bg-forest py-3.5 text-paper disabled:opacity-60"
          >
            {busy ? "Sending..." : `Send to kitchen · ${kes(cart.total)}`}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="shrink-0 rounded-full border border-line px-4 text-sm"
          >
            {paused ? "Auto-send on" : "Pause"}
          </button>
        </div>
      </div>
    </div>
  );
}

function OrderTracker({
  placed,
  slug,
  starters,
  onDone,
}: {
  placed: Placed;
  slug: string;
  starters: MenuItem[];
  onDone: () => void;
}) {
  const { order, mode } = placed;
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [permission, setPermission] = useState("unknown");
  const [offline, setOffline] = useState(false);
  const [starterOpen, setStarterOpen] = useState(starters.length > 0);
  const [starterNote, setStarterNote] = useState<string | null>(null);
  const lastStatus = useRef<OrderStatus>(order.status);

  useEffect(() => {
    setPermission("Notification" in window ? Notification.permission : "unsupported");
    // Tell the guest straight away that the order is on its way.
    const first = customerMessage(order.status, mode);
    alertCustomer(first.title, first.detail);
    // Runs once, when the order is placed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Check the order every 5 seconds. Alert the guest when the status changes.
  useEffect(() => {
    let active = true;
    const check = () => {
      api
        .listOrders()
        .then((orders) => {
          if (!active) return;
          setOffline(false);
          const latest = orders.find((o) => o.id === order.id);
          if (!latest || latest.status === lastStatus.current) return;
          lastStatus.current = latest.status;
          setStatus(latest.status);
          const msg = customerMessage(latest.status, mode);
          alertCustomer(msg.title, msg.detail);
        })
        .catch(() => {
          if (active) setOffline(true);
        });
    };
    const timer = setInterval(check, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [order.id, mode]);

  const enableAlerts = () => {
    Notification.requestPermission().then((p) => setPermission(p));
  };

  const msg = customerMessage(status, mode);
  const current = stepIndex[status];
  const labels = stepLabels(mode);
  const isReady = status === "ready";

  return (
    <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5">
      {starterOpen && (
        <StarterPrompt
          slug={slug}
          order={order}
          mode={mode}
          starters={starters}
          onClose={() => setStarterOpen(false)}
          onAdded={(name) => {
            setStarterNote(name);
            setStarterOpen(false);
          }}
        />
      )}

      <p className="text-xs uppercase tracking-[0.16em] text-muted">
        Order {order.id} · {modeLabel[mode]}
        {order.table ? ` · Table ${order.table}` : ""}
      </p>

      {starterNote && (
        <p className="rounded-xl bg-emerald px-4 py-3 text-sm text-champagne">{starterNote} is on its way too.</p>
      )}

      <div
        role="status"
        aria-live="polite"
        className={`rounded-2xl border p-5 transition-colors duration-200 ${
          isReady ? "border-champagne bg-emerald" : "border-bronze bg-ivory"
        }`}
      >
        <div className="flex items-center gap-3">
          {isReady && <Bell size={20} aria-hidden="true" className="text-champagne" />}
          <h2 className={`font-serif text-2xl ${isReady ? "text-champagne" : "text-ink"}`}>{msg.title}</h2>
        </div>
        <p className={`mt-1 text-sm ${isReady ? "text-champagne/80" : "text-muted"}`}>{msg.detail}</p>
      </div>

      {current >= 0 && (
        <ol className="space-y-4">
          {labels.map((label, i) => {
            const done = i < current || status === "completed";
            const now = i === current && status !== "completed";
            const readyStep = i === stepIndex.ready;

            // The ready step gets the largest type once it has been reached, so it stands out.
            const labelClass =
              readyStep && (now || done)
                ? "font-serif text-lg text-champagne"
                : now
                  ? "font-medium text-champagne"
                  : done
                    ? "text-ink"
                    : "text-muted";

            return (
              <li key={label} className="flex items-center gap-4">
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors duration-200 ${
                    done
                      ? "border-champagne/50 bg-emerald text-champagne"
                      : now
                        ? "border-champagne bg-champagne text-emerald"
                        : "border-line text-muted"
                  }`}
                >
                  {done ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <span className={`h-2 w-2 rounded-full ${now ? "bg-emerald" : "bg-line"}`} />
                  )}
                </span>
                <span className={`text-sm transition-colors duration-200 ${labelClass}`}>{label}</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="space-y-2 text-sm">
        {permission === "default" && (
          <button
            type="button"
            onClick={enableAlerts}
            className="flex items-center gap-2 rounded-full border border-champagne px-4 py-2 text-champagne"
          >
            <Bell size={16} aria-hidden="true" />
            Turn on order alerts
          </button>
        )}
        {permission === "granted" && (
          <p className="text-muted">Alerts are on. We will tell you when your order moves on.</p>
        )}
        {permission === "denied" && (
          <p className="text-muted">Alerts are blocked in your browser. Keep this page open to see updates.</p>
        )}
        {offline && (
          <p role="alert" className="text-red-900">
            We cannot reach the kitchen right now. Retrying...
          </p>
        )}
      </div>

      <SaveDetails starters={starters} />

      <button type="button" onClick={onDone} className="w-full rounded-full bg-forest py-3 text-paper">
        Back to the menu
      </button>
    </div>
  );
}

function StarterPrompt({
  slug,
  order,
  mode,
  starters,
  onClose,
  onAdded,
}: {
  slug: string;
  order: Order;
  mode: OrderMode;
  starters: MenuItem[];
  onClose: () => void;
  onAdded: (name: string) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The details the guest already gave, so they never have to type them again.
  const details = [modeLabel[mode], order.table ? `Table ${order.table}` : "", order.notes]
    .filter(Boolean)
    .join(" · ");

  const addStarter = (item: MenuItem) => {
    setBusyId(item.id);
    setError(null);
    api
      .createOrder(slug, {
        mode,
        table: order.table,
        notes: order.notes,
        lines: [{ itemId: item.id, qty: 1 }],
      })
      .then(() => {
        alertCustomer("Starter on its way", `${item.name} has been added to your order.`);
        onAdded(item.name);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusyId(null));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="starter-title" 
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-6"
    >
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-bronze bg-emerald p-6 sm:rounded-3xl sm:border">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-champagne text-emerald"
          >
            <Sparkles size={18} />
          </span>
          <h2 id="starter-title" className="font-serif text-2xl text-champagne">
            Start with a starter?
          </h2>
        </div>

        <p className="mt-4 text-sm text-muted">
          Your order {order.id} is with the kitchen. Add a starter now and it will go with the same details.
        </p>

        <div className="mt-4 rounded-xl border border-bronze bg-ivory px-4 py-3 text-sm text-ink">
          {details || `Order ${order.id}`}
        </div>

        <ul className="mt-5 space-y-2">
          {starters.slice(0, 6).map((s) => (
            <li key={s.id}>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => addStarter(s)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-champagne/40 px-4 py-3 text-left text-ink transition-colors duration-200 hover:bg-emerald-soft disabled:opacity-60"
              >
                <span className="font-medium">{busyId === s.id ? "Adding..." : s.name}</span>
                <span className="shrink-0 font-serif text-gold">{kes(s.priceKes)}</span>
              </button>
            </li>
          ))}
        </ul>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-900">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-full border border-line py-3 text-sm text-muted"
        >
          No thanks
        </button>
      </div>
    </div>
  );
}

function SaveDetails({ starters }: { starters: MenuItem[] }) {
  const [phone, setPhone] = useState("");
  const [birthday, setBirthday] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // The welcome starter is the first starter the guest has not added yet.
  const welcomeStarter = starters[0]?.name ?? null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (phone.replace(/\D/g, "").length < 9) {
      setMessage("Enter a phone number so we can save your starter.");
      return;
    }
    setMessage(null);
    setSaving(true);
    try {
      await crm.saveGuestDetails({ phone, birthday, marketingConsent: marketing });
      setSaved(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-champagne/30 bg-gradient-to-br from-emerald via-[#0B2F26] to-ivory p-6 shadow-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gold/10 blur-2xl"
        />
        <div className="relative space-y-5">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-champagne text-emerald shadow-soft"
            >
              <Sparkles size={20} />
            </span>
            <p className="font-serif text-2xl leading-snug text-champagne">Your starter is waiting for you.</p>
          </div>

          {welcomeStarter && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-ivory/60 px-4 py-3">
              <span className="font-serif text-lg text-ink">{welcomeStarter}</span>
              <span className="shrink-0 rounded-full bg-champagne px-3 py-1 text-xs font-medium text-emerald">
                On us
              </span>
            </div>
          )}

          <div className="h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" aria-hidden="true" />

          <div className="space-y-2 text-sm leading-relaxed">
            <p className="text-champagne/85">
              {welcomeStarter
                ? `Next time you visit, ${welcomeStarter} is on us.`
                : "Next time you visit, your welcome starter is on us."}
            </p>
            <p className="text-muted">Give this number at the counter or when you sit down, and we will find you.</p>
            <p className="text-muted">
              {marketing
                ? "You are also opted in to offers and birthday treats. You can opt out in any message."
                : "You will not receive offers unless you opt in."}
            </p>
          </div>

          {dataSource === "local" && (
            <p className="text-xs leading-relaxed text-muted">
              Local mode: this information is not saved. Connect the restaurant backend to store guest details.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={save}
      className="relative overflow-hidden rounded-3xl border border-champagne/30 bg-gradient-to-br from-emerald via-[#0B2F26] to-ivory p-6 shadow-card"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gold/10 blur-2xl"
      />

      <div className="relative space-y-5">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-champagne text-emerald shadow-soft"
          >
            <Sparkles size={20} />
          </span>
          <div>
            <h3 className="font-serif text-2xl leading-snug text-champagne">
              Come back, and your next starter is on us
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-champagne/75">
              Save your number and we will recognise you on your next visit
              {welcomeStarter ? `, with ${welcomeStarter} waiting for you` : ""}. It takes a few seconds.
            </p>
          </div>
        </div>

        {welcomeStarter && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-ivory/60 px-4 py-3">
            <span className="font-serif text-lg text-ink">{welcomeStarter}</span>
            <span className="shrink-0 rounded-full bg-champagne px-3 py-1 text-xs font-medium text-emerald">
              On us
            </span>
          </div>
        )}

        <div className="h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" aria-hidden="true" />

        <Field
          label="Phone number"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="07XX XXX XXX"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <Field
          label="Birthday"
          type="date"
          autoComplete="bday"
          max={new Date().toISOString().slice(0, 10)}
          value={birthday}
          onChange={(e) => setBirthday(e.target.value)}
        />

        <label className="flex gap-3 text-sm text-champagne/85">
          <input
            type="checkbox"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
            className="mt-1 h-4 w-4 accent-gold"
          />
          <span>Also send me offers and birthday treats by WhatsApp or SMS.</span>
        </label>
        <p className="text-xs leading-relaxed text-muted">
          Your starter does not need this box. The box only controls marketing messages.
        </p>

        {message && (
          <p role="alert" className="text-sm text-blush">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-champagne py-3.5 font-medium text-emerald shadow-soft transition-colors duration-200 hover:bg-champagne/90"
        >
          {saving ? "Saving..." : "Save and claim my starter"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-forest"
      />
    </label>
  );
}

function Status({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <h1 className="font-serif text-3xl">{title}</h1>
        <p className="mt-3 text-muted">{body}</p>
      </div>
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div className="mx-auto min-h-screen max-w-xl px-5 pb-10 pt-10">
      <span role="status" className="sr-only">
        Loading the menu. This takes a moment.
      </span>
      <div className="h-10 w-3/4 animate-pulse rounded-lg bg-paper" aria-hidden="true" />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-paper" aria-hidden="true" />
      <div className="mt-8 h-40 animate-pulse rounded-2xl bg-paper" aria-hidden="true" />
      <div className="mt-8 h-12 animate-pulse rounded-full bg-paper" aria-hidden="true" />
      <ul className="mt-8 divide-y divide-line border-y border-line" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="flex items-start justify-between gap-4 py-6">
            <div className="flex-1 space-y-3">
              <div className="h-5 w-2/5 animate-pulse rounded bg-paper" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-paper" />
            </div>
            <div className="h-6 w-20 animate-pulse rounded bg-paper" />
          </li>
        ))}
      </ul>
    </div>
  );
}