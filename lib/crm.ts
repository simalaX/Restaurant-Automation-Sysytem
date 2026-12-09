export type Segment = "vip" | "regular" | "new" | "lapsed";

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  birthday: string; // ISO date, or "" if not given
  firstVisit: string; // ISO date
  lastVisit: string; // ISO date
  visits: number;
  spendKes: number;
  favourites: string[];
  points: number;
  marketingConsent: boolean;
  segment: Segment;
};

export type CodeType = "restaurant" | "table" | "campaign";

export type QrCode = {
  id: string;
  label: string;
  type: CodeType;
  path: string; // link on the site, for example /m/lakeside-kitchen?table=4
  createdAt: string;
};

export type NewQrCode = Omit<QrCode, "id" | "createdAt">;

const BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 250));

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

// Sample mode keeps data in memory until the page reloads.
const sampleCustomers: Customer[] = [
  {
    id: "c1",
    name: "Amina Otieno",
    phone: "+254 712 000 111",
    email: "amina@example.com",
    birthday: "1990-12-14",
    firstVisit: "2025-03-02",
    lastVisit: "2026-12-03",
    visits: 14,
    spendKes: 21400,
    favourites: ["Grilled lemon chicken", "Fresh passion juice"],
    points: 420,
    marketingConsent: true,
    segment: "vip",
  },
  {
    id: "c2",
    name: "David Kamau",
    phone: "+254 722 000 222",
    email: "",
    birthday: "",
    firstVisit: "2026-06-18",
    lastVisit: "2026-11-28",
    visits: 3,
    spendKes: 4150,
    favourites: ["Nyama choma platter"],
    points: 80,
    marketingConsent: true,
    segment: "regular",
  },
  {
    id: "c3",
    name: "Grace Wambui",
    phone: "+254 733 000 333",
    email: "",
    birthday: "1996-12-11",
    firstVisit: "2026-12-05",
    lastVisit: "2026-12-05",
    visits: 1,
    spendKes: 1330,
    favourites: ["Sweet potato curry"],
    points: 10,
    marketingConsent: false,
    segment: "new",
  },
  {
    id: "c4",
    name: "Peter Mwangi",
    phone: "+254 701 000 444",
    email: "peter@example.com",
    birthday: "1984-05-02",
    firstVisit: "2025-09-10",
    lastVisit: "2026-10-02",
    visits: 6,
    spendKes: 8900,
    favourites: ["Mango cheesecake", "Avocado and prawn salad"],
    points: 150,
    marketingConsent: true,
    segment: "lapsed",
  },
  {
    id: "c5",
    name: "Lydia Achieng",
    phone: "+254 790 000 555",
    email: "",
    birthday: "",
    firstVisit: "2026-02-11",
    lastVisit: "2026-11-15",
    visits: 2,
    spendKes: 2600,
    favourites: ["Beef samosas"],
    points: 40,
    marketingConsent: false,
    segment: "regular",
  },
];

let sampleCodes: QrCode[] = [
  { id: "q1", label: "Restaurant entrance", type: "restaurant", path: "/m/lakeside-kitchen", createdAt: "2026-11-01T09:00:00Z" },
  { id: "q2", label: "Table 1", type: "table", path: "/m/lakeside-kitchen?table=1", createdAt: "2026-11-01T09:00:00Z" },
  { id: "q3", label: "Table 2", type: "table", path: "/m/lakeside-kitchen?table=2", createdAt: "2026-11-01T09:00:00Z" },
  { id: "q4", label: "Table 3", type: "table", path: "/m/lakeside-kitchen?table=3", createdAt: "2026-11-01T09:00:00Z" },
];

export const crm = {
  listCustomers: (): Promise<Customer[]> =>
    BASE_URL ? request<Customer[]>("/api/customers") : delay().then(() => [...sampleCustomers]),

  listQrCodes: (): Promise<QrCode[]> =>
    BASE_URL ? request<QrCode[]>("/api/qr-codes") : delay().then(() => [...sampleCodes]),

  createQrCode: (input: NewQrCode): Promise<QrCode> => {
    if (BASE_URL) {
      return request<QrCode>("/api/qr-codes", { method: "POST", body: JSON.stringify(input) });
    }
    return delay().then(() => {
      if (!input.label.trim()) throw new Error("Give the code a name.");
      const code: QrCode = {
        ...input,
        id: `q-${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
      };
      sampleCodes = [...sampleCodes, code];
      return code;
    });
  },

  deleteQrCode: (id: string): Promise<void> =>
    BASE_URL
      ? request<void>(`/api/qr-codes/${id}`, { method: "DELETE" })
      : delay().then(() => {
          sampleCodes = sampleCodes.filter((c) => c.id !== id);
        }),
};