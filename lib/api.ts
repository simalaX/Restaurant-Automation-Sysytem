import {
  initialData,
  menuCategoryPresets,
  type Category,
  type Menu,
  type MenuItem,
  type MenuCategoryPreset,
  type Order,
  type OrderStatus,
  type Stats,
} from "./data";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

/** "live" when NEXT_PUBLIC_API_URL is set; otherwise changes are held in local memory. */
export const dataSource: "live" | "local" = BASE_URL ? "live" : "local";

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
  const res = await fetch(`/api/backend${path}`, {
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

// Local mode keeps changes in memory until the server restarts.
let localOrders: Order[] = [...initialData.orders];
let localMenu: Menu = structuredClone(initialData.menu);

function createLocalOrder(body: NewOrder): Order {
  const lines = body.lines.map((l) => {
    const item = localMenu.items.find((i) => i.id === l.itemId);
    if (!item) throw new Error("This dish is no longer on the menu.");
    return { name: item.name, qty: l.qty, priceKes: item.priceKes };
  });
  const order: Order = {
    id: `LK-${1045 + localOrders.length}`,
    mode: body.mode as Order["mode"],
    table: body.table,
    notes: body.notes,
    lines,
    totalKes: lines.reduce((sum, l) => sum + l.qty * l.priceKes, 0),
    status: "new",
    placedAt: new Date().toISOString(),
  };
  localOrders = [order, ...localOrders];
  return order;
}

function upsertLocalItem(input: ItemInput): MenuItem {
  if (!localMenu.categories.some((c) => c.id === input.categoryId)) {
    throw new Error("Choose a category for this dish.");
  }
  const { id, ...fields } = input;
  if (id) {
    const existing = localMenu.items.find((i) => i.id === id);
    if (!existing) throw new Error("This dish no longer exists.");
    const updated: MenuItem = { ...existing, ...fields };
    localMenu = { ...localMenu, items: localMenu.items.map((i) => (i.id === id ? updated : i)) };
    return updated;
  }
  const created: MenuItem = { ...fields, id: `item-${Date.now().toString(36)}` };
  localMenu = { ...localMenu, items: [...localMenu.items, created] };
  return created;
}

function deleteLocalItem(id: string): void {
  if (!localMenu.items.some((i) => i.id === id)) throw new Error("This dish no longer exists.");
  localMenu = { ...localMenu, items: localMenu.items.filter((i) => i.id !== id) };
}

function createLocalCategory(name: string): Category {
  if (!name.trim()) throw new Error("Give the category a name.");
  const category: Category = {
    id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
    name: name.trim(),
  };
  localMenu = { ...localMenu, categories: [...localMenu.categories, category] };
  return category;
}

function updateLocalCategory(id: string, name: string): Category {
  const cleanedName = name.trim();
  if (!cleanedName) throw new Error("Give the category a name.");
  if (
    localMenu.categories.some(
      (category) =>
        category.id !== id && category.name.toLowerCase() === cleanedName.toLowerCase(),
    )
  ) {
    throw new Error("That category already exists.");
  }
  const existing = localMenu.categories.find((category) => category.id === id);
  if (!existing) throw new Error("This category no longer exists.");
  const updated = { ...existing, name: cleanedName };
  localMenu = {
    ...localMenu,
    categories: localMenu.categories.map((category) => (category.id === id ? updated : category)),
  };
  return updated;
}

function addLocalCategories(names: string[]): number {
  const existing = new Set(localMenu.categories.map((category) => category.name.trim().toLocaleLowerCase()));
  const additionsByName = new Map<string, Category>();
  for (const name of names) {
    const cleanedName = name.trim();
    if (!cleanedName || cleanedName.length > 100) {
      throw new Error("Category names must be between 1 and 100 characters.");
    } 
    const normalizedName = cleanedName.toLocaleLowerCase();
    if (existing.has(normalizedName) || additionsByName.has(normalizedName)) continue;
    additionsByName.set(normalizedName, {
      id: `${cleanedName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanedName,
    });
  }
  const additions = [...additionsByName.values()];
  localMenu = { ...localMenu, categories: [...localMenu.categories, ...additions] };
  return additions.length;
}

function addLocalRecommendedCategories(preset: MenuCategoryPreset): number {
  const existing = new Set(localMenu.categories.map((category) => category.name.trim().toLocaleLowerCase()));
  const added = menuCategoryPresets[preset].categories
    .filter((name) => !existing.has(name.toLocaleLowerCase()))
    .map((name) => ({
      id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name,
    }));
  localMenu = { ...localMenu, categories: [...localMenu.categories, ...added] };
  return added.length;
}

export const api = {
  getMenu: (slug: string): Promise<Menu> =>
    BASE_URL
      ? request<Menu>(`/api/menu/${slug}`)
      : delay().then(() => structuredClone(localMenu)),

  saveItem: (input: ItemInput): Promise<MenuItem> => {
    if (BASE_URL) {
      return input.id
        ? request<MenuItem>(`/api/menu/items/${input.id}`, { method: "PATCH", body: JSON.stringify(input) })
        : request<MenuItem>("/api/menu/items", { method: "POST", body: JSON.stringify(input) });
    }
    return delay().then(() => upsertLocalItem(input));
  },

  deleteItem: (id: string): Promise<void> =>
    BASE_URL
      ? request<void>(`/api/menu/items/${id}`, { method: "DELETE" })
      : delay().then(() => deleteLocalItem(id)),

  createCategory: (name: string): Promise<Category> =>
    BASE_URL
      ? request<Category>("/api/menu/categories", { method: "POST", body: JSON.stringify({ name }) })
      : delay().then(() => createLocalCategory(name)),

  updateCategory: (id: string, name: string): Promise<Category> =>
    BASE_URL
      ? request<Category>(`/api/menu/categories/${id}`, { method: "PATCH", body: JSON.stringify({ name }) })
      : delay().then(() => updateLocalCategory(id, name)),

  addCategories: (names: string[]): Promise<{ added: number }> =>
    BASE_URL
      ? request<{ added: number }>("/api/menu/categories/select", {
          method: "POST",
          body: JSON.stringify({ names }),
        })
      : delay().then(() => ({ added: addLocalCategories(names) })),

  addRecommendedCategories: (preset: MenuCategoryPreset): Promise<{ added: number }> =>
    BASE_URL
      ? request<{ added: number }>("/api/menu/categories/recommended", {
          method: "POST",
          body: JSON.stringify({ preset }),
        })
      : delay().then(() => ({ added: addLocalRecommendedCategories(preset) })),

  createOrder: (slug: string, body: NewOrder): Promise<Order> =>
    BASE_URL
      ? request<Order>("/api/orders", { method: "POST", body: JSON.stringify({ restaurant: slug, ...body }) })
      : delay().then(() => createLocalOrder(body)),

  listOrders: (todayOnly = false): Promise<Order[]> =>
    BASE_URL
      ? request<Order[]>(`/api/orders${todayOnly ? "?today=true" : ""}`)
      : delay().then(() =>
          todayOnly
            ? localOrders.filter((order) => new Date(order.placedAt).toDateString() === new Date().toDateString())
            : [...localOrders],
        ),

  updateOrderStatus: (id: string, status: OrderStatus): Promise<Order> =>
    BASE_URL
      ? request<Order>(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) })
      : delay().then(() => {
          localOrders = localOrders.map((o) => (o.id === id ? { ...o, status } : o));
          const updated = localOrders.find((o) => o.id === id);
          if (!updated) throw new Error("Order not found.");
          return updated;
        }),

  getStats: (): Promise<Stats> =>
    BASE_URL ? request<Stats>("/api/analytics/overview") : delay().then(() => initialData.stats),

  /**
   * Sends the question and the current menu to the assistant route, which asks the AI.
   * The menu comes from the backend in live mode, or from the local in-memory menu otherwise.
   */
  askMenuAssistant: async (slug: string, messages: ChatMessage[]): Promise<AssistantReply> => {
    const menu = BASE_URL ? await request<Menu>(`/api/menu/${slug}`) : structuredClone(localMenu);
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