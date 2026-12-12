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

const localCustomers: Customer[] = [];
let localCodes: QrCode[] = [];

export type GuestDetails = {
  name?: string;
  phone: string;
  email?: string;
  birthday?: string;
  marketingConsent: boolean;
};

export const crm = {
  listCustomers: (todayOnly = false): Promise<Customer[]> =>
    BASE_URL
      ? request<Customer[]>(`/api/customers${todayOnly ? "?today=true" : ""}`)
      : delay().then(() =>
          todayOnly
            ? localCustomers.filter(
                (customer) => new Date(customer.lastVisit).toDateString() === new Date().toDateString(),
              )
            : [...localCustomers],
        ),

  saveGuestDetails: (input: GuestDetails): Promise<Customer> =>
    BASE_URL
      ? request<Customer>("/api/customers", { method: "POST", body: JSON.stringify(input) })
      : delay().then(() => {
          const phone = input.phone.trim();
          const existing = localCustomers.find((customer) => customer.phone === phone);
          if (existing) {
            Object.assign(existing, {
              name: input.name ?? existing.name,
              email: input.email ?? existing.email,
              birthday: input.birthday || existing.birthday,
              marketingConsent: input.marketingConsent,
            });
            return { ...existing };
          }
          const today = new Date().toISOString().slice(0, 10);
          const customer: Customer = {
            id: `guest-${Date.now().toString(36)}`,
            name: input.name ?? "",
            phone,
            email: input.email ?? "",
            birthday: input.birthday ?? "",
            firstVisit: today,
            lastVisit: today,
            visits: 0,
            spendKes: 0,
            favourites: [],
            points: 0,
            marketingConsent: input.marketingConsent,
            segment: "new",
          };
          localCustomers.push(customer);
          return customer;
        }),

  listQrCodes: (): Promise<QrCode[]> =>
    BASE_URL ? request<QrCode[]>("/api/qr-codes") : delay().then(() => [...localCodes]),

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
      localCodes = [...localCodes, code];
      return code;
    });
  },

  deleteQrCode: (id: string): Promise<void> =>
    BASE_URL
      ? request<void>(`/api/qr-codes/${id}`, { method: "DELETE" })
      : delay().then(() => {
          localCodes = localCodes.filter((c) => c.id !== id);
        }),
};