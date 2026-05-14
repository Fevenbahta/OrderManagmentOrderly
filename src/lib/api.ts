const API_BASE = "http://localhost:5000";

export type AuthSession = {
  token: string;
  userId: string;
  email: string;
  fullName: string;
  roles: string[];
  expiry: string;
};

const STORAGE_KEY = "oms_session";

export const sessionStore = {
  get(): AuthSession | null {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      const s = JSON.parse(raw) as AuthSession;
      if (new Date(s.expiry).getTime() < Date.now()) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  },
  set(s: AuthSession) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  },
  clear() {
    localStorage.removeItem(STORAGE_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const { method = "GET", body, auth = true } = opts;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const s = sessionStore.get();
    if (s) headers.Authorization = `Bearer ${s.token}`;
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach server. Please check your connection.", 0);
  }
  if (res.status === 401) {
    sessionStore.clear();
    throw new ApiError("Your session expired. Please sign in again.", 401);
  }
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      msg = data.message || data.title || data.error || msg;
    } catch { /* noop */ }
    throw new ApiError(msg, res.status);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

// Domain types
export type Product = {
  id: number;
  productName: string;
  code: string;
  price: number;
  description: string;
  unit: string;
  isActive: boolean;
  createdAt: string;
};

export type OrderSummary = {
  id: number;
  orderNumber: string;
  customerName: string;
  orderDate: string;
  totalAmount: number;
  status: string | number;
  userEmail: string;
};

export type OrderItem = {
  id?: number;
  productId: number;
  productName?: string;
  productCode?: string;
  productUnit?: string;
  quantity: number;
  unitPrice?: number;
  subtotal?: number;
  vat?: number;
  total?: number;
};

export type Order = {
  id: number;
  userId: string;
  userEmail: string;
  userFullName: string;
  orderDate: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  status: string | number;
  createdAt: string;
  items: OrderItem[];
};

export const ORDER_STATUS = ["Pending", "Processing", "Completed", "Cancelled"] as const;
export function statusLabel(s: string | number): string {
  if (typeof s === "number") return ORDER_STATUS[s] ?? String(s);
  return s;
}
