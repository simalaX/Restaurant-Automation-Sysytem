export type OrderMode = "dine-in" | "takeaway" | "delivery";
export type OrderStatus = "new" | "accepted" | "preparing" | "ready" | "completed" | "cancelled";

export type Restaurant = { slug: string; name: string; tagline: string; orderingModes: OrderMode[] };
export type Category = { id: string; name: string };
export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceKes: number;
  available: boolean;
  dietary: string[];
  allergens: string[];
};
export type Menu = { restaurant: Restaurant; categories: Category[]; items: MenuItem[] };
export type OrderLine = { name: string; qty: number; priceKes: number };
export type Order = {
  id: string;
  mode: OrderMode;
  table: string;
  notes: string;
  lines: OrderLine[];
  totalKes: number;
  status: OrderStatus;
  placedAt: string;
};
export type Stats = {
  salesTodayKes: number;
  ordersToday: number;
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  retentionRate: number;
  averageOrderKes: number;
};

const restaurant: Restaurant = {
  slug: "lakeside-kitchen",
  name: "Lakeside Kitchen",
  tagline: "Wood-fired dishes, made fresh every day.",
  orderingModes: ["dine-in", "takeaway"],
};

const categories: Category[] = [
  { id: "starters", name: "Starters" },
  { id: "mains", name: "Mains" },
  { id: "drinks", name: "Drinks" },
  { id: "desserts", name: "Desserts" },
];

const items: MenuItem[] = [
  { id: "samosa", categoryId: "starters", name: "Beef samosas", description: "Crisp pastry, spiced minced beef, mint chutney.", priceKes: 300, available: true, dietary: [], allergens: ["gluten"] },
  { id: "prawn-salad", categoryId: "starters", name: "Avocado and prawn salad", description: "Garden leaves, lime dressing, toasted seeds.", priceKes: 950, available: false, dietary: [], allergens: ["shellfish"] },
  { id: "lemon-chicken", categoryId: "mains", name: "Grilled lemon chicken", description: "Half chicken, herb butter, roasted potatoes.", priceKes: 850, available: true, dietary: ["gluten-free"], allergens: [] },
  { id: "nyama", categoryId: "mains", name: "Nyama choma platter", description: "Charcoal-grilled goat, kachumbari, ugali.", priceKes: 1400, available: true, dietary: [], allergens: [] },
  { id: "sweet-potato-curry", categoryId: "mains", name: "Sweet potato curry", description: "Coconut, tomato, black-eyed beans, rice.", priceKes: 780, available: true, dietary: ["vegan", "gluten-free"], allergens: [] },
  { id: "passion-juice", categoryId: "drinks", name: "Fresh passion juice", description: "Pressed to order, lightly sweetened.", priceKes: 350, available: true, dietary: ["vegan"], allergens: [] },
  { id: "mango-cheesecake", categoryId: "desserts", name: "Mango cheesecake", description: "Baked cheesecake, mango coulis.", priceKes: 550, available: true, dietary: ["vegetarian"], allergens: ["dairy", "egg", "gluten"] },
];

const orders: Order[] = [
  { id: "LK-1041", mode: "dine-in", table: "4", notes: "", lines: [{ name: "Grilled lemon chicken", qty: 2, priceKes: 850 }, { name: "Fresh passion juice", qty: 2, priceKes: 350 }], totalKes: 2400, status: "new", placedAt: "2026-12-06T12:10:00Z" },
  { id: "LK-1042", mode: "takeaway", table: "", notes: "Extra napkins please", lines: [{ name: "Nyama choma platter", qty: 1, priceKes: 1400 }], totalKes: 1400, status: "preparing", placedAt: "2026-12-06T11:40:00Z" },
  { id: "LK-1043", mode: "dine-in", table: "9", notes: "No chilli on the curry", lines: [{ name: "Sweet potato curry", qty: 1, priceKes: 780 }, { name: "Mango cheesecake", qty: 1, priceKes: 550 }], totalKes: 1330, status: "accepted", placedAt: "2026-12-06T12:02:00Z" },
  { id: "LK-1044", mode: "dine-in", table: "2", notes: "", lines: [{ name: "Beef samosas", qty: 3, priceKes: 300 }], totalKes: 900, status: "ready", placedAt: "2026-12-06T11:55:00Z" },
];

const stats: Stats = {
  salesTodayKes: 18450,
  ordersToday: 22,
  totalCustomers: 486,
  newCustomers: 9,
  returningCustomers: 13,
  retentionRate: 41,
  averageOrderKes: 1450,
};

export const sample = {
  menu: { restaurant, categories, items } as Menu,
  orders,
  stats,
};
