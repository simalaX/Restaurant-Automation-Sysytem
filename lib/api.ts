import {
  sample,
  type Category,
  type Menu,
  type MenuItem,
  type Order,
  type OrderStatus,
  type Stats,
} from "./data";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

/** "live" when NEXT_PUBLIC_API_URL is set; otherwise the app runs on sample data. */
export const dataSource: "live" | "sample" = BASE_URL ? "live" : "sample";

export type NewOrder = {
  mode: string;
  table: string;
  notes: string;
  lines: { itemId: string; qty: number }[];
};

export type ItemInput = Omit<MenuItem, "id"> & { id?: string };

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type AssistantReply = { reply: string; itemIds: string[] };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed with status ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 250));

// Sample mode keeps data in memory, so edits persist until the page reloads.
let sampleOrders: Order[] = [...sample.orders];
let sampleMenu: Menu = structuredClone(sample.menu);

function createSampleOrder(body: NewOrder): Order {
  const lines = body.lines.map((l) => {
    const item = sampleMenu.items.find((i) => i.id === l.itemId);
    if (!item) throw new Error("This dish is no longer on the menu.");
    return { name: item.name, qty: l.qty, priceKes: item.priceKes };
  });
  const order: Order = {
    id: `LK-${1045 + sampleOrders.length - sample.orders.length}`,
    mode: body.mode as Order["mode"],
    table: body.table,
    notes: body.notes,
    lines,
    totalKes: lines.reduce((sum, l) => sum + l.qty * l.priceKes, 0),
    status: "new",
    placedAt: new Date().toISOString(),
  };
  sampleOrders = [order, ...sampleOrders];
  return order;
}

function upsertSampleItem(input: ItemInput): MenuItem {
  if (!sampleMenu.categories.some((c) => c.id === input.categoryId)) {
    throw new Error("Choose a category for this dish.");
  }
  const { id, ...fields } = input;
  if (id) {
    const existing = sampleMenu.items.find((i) => i.id === id);
    if (!existing) throw new Error("This dish no longer exists.");
    const updated: MenuItem = { ...existing, ...fields };
    sampleMenu = { ...sampleMenu, items: sampleMenu.items.map((i) => (i.id === id ? updated : i)) };
    return updated;
  }
  const created: MenuItem = { ...fields, id: `item-${Date.now().toString(36)}` };
  sampleMenu = { ...sampleMenu, items: [...sampleMenu.items, created] };
  return created;
}

function deleteSampleItem(id: string): void {
  if (!sampleMenu.items.some((i) => i.id === id)) throw new Error("This dish no longer exists.");
  sampleMenu = { ...sampleMenu, items: sampleMenu.items.filter((i) => i.id !== id) };
}

function createSampleCategory(name: string): Category {
  if (!name.trim()) throw new Error("Give the category a name.");
  const category: Category = {
    id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
    name: name.trim(),
  };
  sampleMenu = { ...sampleMenu, categories: [...sampleMenu.categories, category] };
  return category;
}

export const api = {
  getMenu: (slug: string): Promise<Menu> =>
    BASE_URL
      ? request<Menu>(`/api/menu/${slug}`)
      : delay().then(() => structuredClone(sampleMenu)),

  saveItem: (input: ItemInput): Promise<MenuItem> => {
    if (BASE_URL) {
      return input.id
        ? request<MenuItem>(`/api/menu/items/${input.id}`, { method: "PATCH", body: JSON.stringify(input) })
        : request<MenuItem>("/api/menu/items", { method: "POST", body: JSON.stringify(input) });
    }
    return delay().then(() => upsertSampleItem(input));
  },

  deleteItem: (id: string): Promise<void> =>
    BASE_URL
      ? request<void>(`/api/menu/items/${id}`, { method: "DELETE" })
      : delay().then(() => deleteSampleItem(id)),

  createCategory: (name: string): Promise<Category> =>
    BASE_URL
      ? request<Category>("/api/menu/categories", { method: "POST", body: JSON.stringify({ name }) })
      : delay().then(() => createSampleCategory(name)),

  createOrder: (slug: string, body: NewOrder): Promise<Order> =>
    BASE_URL
      ? request<Order>("/api/orders", { method: "POST", body: JSON.stringify({ restaurant: slug, ...body }) })
      : delay().then(() => createSampleOrder(body)),

  listOrders: (): Promise<Order[]> =>
    BASE_URL ? request<Order[]>("/api/orders") : delay().then(() => [...sampleOrders]),

  updateOrderStatus: (id: string, status: OrderStatus): Promise<Order> =>
    BASE_URL
      ? request<Order>(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) })
      : delay().then(() => {
          sampleOrders = sampleOrders.map((o) => (o.id === id ? { ...o, status } : o));
          const updated = sampleOrders.find((o) => o.id === id);
          if (!updated) throw new Error("Order not found.");
          return updated;
        }),

  getStats: (): Promise<Stats> =>
    BASE_URL ? request<Stats>("/api/analytics/overview") : delay().then(() => sample.stats),

  /**
   * Sends the question and the current menu to the assistant route, which asks the AI.
   * The menu comes from the backend in live mode, or from the in-memory sample menu otherwise.
   */
  askMenuAssistant: async (slug: string, messages: ChatMessage[]): Promise<AssistantReply> => {
    const menu = BASE_URL ? await request<Menu>(`/api/menu/${slug}`) : structuredClone(sampleMenu);
    const items = menu.items.map(({ id, name, description, priceKes, available, dietary, allergens }) => ({
      id,
      name,
      description,
      priceKes,
      available,
      dietary,
      allergens,
    }));

    const res = await fetch("/api/ai/menu-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantName: menu.restaurant.name, messages, items }),
    });
    const data = (await res.json().catch(() => ({}))) as Partial<AssistantReply> & { error?: string };
    if (!res.ok) {
      throw new Error(data.error ?? "The menu assistant could not answer. Try again.");
    }
    return { reply: data.reply ?? "", itemIds: data.itemIds ?? [] };
  },
};