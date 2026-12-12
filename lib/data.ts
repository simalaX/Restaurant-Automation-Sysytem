export type OrderMode = "dine-in" | "takeaway" | "delivery";
export type OrderStatus = "new" | "accepted" | "preparing" | "ready" | "completed" | "cancelled";

export type Restaurant = { slug: string; name: string; tagline: string; orderingModes: OrderMode[] };
export type Category = { id: string; name: string };
export type MenuItemKind = "dish" | "offer";
export type OfferServes = "2" | "3" | "4+";
export type MenuItem = {
  id: string;
  categoryId: string;
  kind: MenuItemKind;
  serves: OfferServes | null;
  name: string;
  description: string;
  priceKes: number;
  imageUrl?: string;
  available: boolean;
  dietary: string[];
  allergens: string[];
};
export type Menu = { restaurant: Restaurant; categories: Category[]; items: MenuItem[] };
export const menuCategoryPresets = {
  cafe: {
    label: "Cafe & all-day dining",
    categories: [
      "Breakfast & Brunch",
      "Starters & Soups",
      "Salads",
      "Burgers & Sandwiches",
      "Pizza & Pasta",
      "Desserts & Bakery",
      "Coffee & Tea",
      "Fresh Juices & Soft Drinks",
    ],
  },
  kenyan: {
    label: "Kenyan kitchen",
    categories: [
      "Breakfast & Brunch",
      "Kenyan Favourites",
      "Swahili & Coastal",
      "Grills & Nyama Choma",
      "Sides",
      "Fresh Juices & Soft Drinks",
      "Offers & Sharing Platters",
    ],
  },
  grill: {
    label: "Grill & fast-casual",
    categories: [
      "Starters & Soups",
      "Grills & Nyama Choma",
      "Burgers & Sandwiches",
      "Sides",
      "Offers & Sharing Platters",
      "Fresh Juices & Soft Drinks",
    ],
  },
  "full-service": {
    label: "Full-service restaurant",
    categories: [
      "Breakfast & Brunch",
      "Starters & Soups",
      "Salads",
      "Kenyan Favourites",
      "Swahili & Coastal",
      "Grills & Nyama Choma",
      "Mains",
      "Burgers & Sandwiches",
      "Pizza & Pasta",
      "Sides",
      "Kids Menu",
      "Desserts & Bakery",
      "Coffee & Tea",
      "Fresh Juices & Soft Drinks",
      "Cocktails & Bar",
      "Offers & Sharing Platters",
    ],
  },
} as const;
export type MenuCategoryPreset = keyof typeof menuCategoryPresets;
export const menuCategoryLibrary = [
  {
    label: "Breakfast & bakery",
    categories: ["Breakfast & Brunch", "Kenyan Breakfast", "Pancakes & Waffles", "Bakery & Pastries"],
  },
  {
    label: "Kenyan & East African",
    categories: [
      "Kenyan Favourites",
      "Swahili & Coastal",
      "Nyama Choma & Grills",
      "Traditional Stews & Wet Fry",
      "Ugali & Traditional Staples",
      "Rice, Pilau & Biryani",
      "Chapati & Flatbreads",
      "Githeri, Beans & Ndengu",
      "Mukimo & Matoke",
      "Local Vegetables",
      "Fish & Seafood",
      "East African Specials",
    ],
  },
  {
    label: "Mains & cuisines",
    categories: [
      "Starters & Soups",
      "Salads",
      "Mains",
      "Chicken",
      "Beef",
      "Goat & Lamb",
      "Pork",
      "Burgers & Sandwiches",
      "Pizza",
      "Pasta",
      "Indian Cuisine",
      "Chinese & Asian",
      "Continental",
      "Vegetarian & Vegan",
      "Kids Menu",
    ],
  },
  {
    label: "Sides, snacks & offers",
    categories: [
      "Sides",
      "Snacks & Street Food",
      "Grilled & Roasted",
      "Sharing Platters",
      "Table Offers",
      "Family Meals",
      "Combos & Meal Deals",
      "Lunch Specials",
      "Happy Hour",
      "Catering & Events",
    ],
  },
  {
    label: "Drinks",
    categories: [
      "Coffee & Tea",
      "Hot Beverages",
      "Fresh Juices & Smoothies",
      "Soft Drinks & Water",
      "Milkshakes",
      "Mocktails",
      "Cocktails & Bar",
      "Beer & Cider",
      "Wine & Spirits",
    ],
  },
  {
    label: "Desserts",
    categories: ["Desserts & Bakery", "Ice Cream & Frozen Treats"],
  },
] as const;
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
  customersToday: number;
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

const categories: Category[] = [];
const items: MenuItem[] = [];
const orders: Order[] = [];

const stats: Stats = {
  salesTodayKes: 0,
  ordersToday: 0,
  totalCustomers: 0,
  customersToday: 0,
  newCustomers: 0,
  returningCustomers: 0,
  retentionRate: 0,
  averageOrderKes: 0,
};

export const initialData = {
  menu: { restaurant, categories, items } as Menu,
  orders,
  stats,
};
