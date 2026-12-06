const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env;
export const API_BASE = metaEnv?.VITE_API_URL || "http://localhost:7000/api";

export const ALL_PERMISSIONS = [
  { key: "dashboard", labelAr: "لوحة القيادة", labelEn: "Dashboard" },
  { key: "sell", labelAr: "البيع / نقاط البيع", labelEn: "POS / Sell" },
  { key: "purchases", labelAr: "المشتريات", labelEn: "Purchases" },
  { key: "inventory", labelAr: "المخزون", labelEn: "Inventory" },
  { key: "medicines", labelAr: "الأدوية", labelEn: "Medicines" },
  { key: "cosmetics", labelAr: "مستحضرات التجميل", labelEn: "Cosmetics" },
  { key: "paramedical", labelAr: "المستلزمات شبه الطبية", labelEn: "Paramedical" },
  { key: "reports", labelAr: "التقارير", labelEn: "Reports" },
  { key: "accounts", labelAr: "الحسابات", labelEn: "Accounts" },
  { key: "users", labelAr: "إدارة المستخدمين", labelEn: "Users" },
  { key: "shifts", labelAr: "الورديات", labelEn: "Shifts" },
  { key: "settings", labelAr: "الإعدادات", labelEn: "Settings" },
] as const;

export type UserSectionInfo = {
  id: number;
  name: string;
  currency: "USD" | "SDG";
};

export type AuthUser = {
  id: number;
  username: string;
  fullname?: string;
  role: "admin" | "pharmacist" | "worker";
  permissions: string[];
  sections?: UserSectionInfo[];
  active?: boolean;
};

export type ActiveShift = {
  id: number;
  start: string;
  end?: string | null;
  period?: string | null;
  status: "open" | "closed";
  openingCash?: number;
  closingCash?: number | null;
};

export function normalizePermissions(perms: unknown): string[] {
  if (Array.isArray(perms)) return perms.map(String);
  if (typeof perms === "string") {
    try {
      const parsed = JSON.parse(perms);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return perms
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export function setAuthSession(
  token: string,
  user: AuthUser,
  activeShift?: ActiveShift | null
) {
  sessionStorage.setItem("auth", "1");
  localStorage.setItem("token", token);
  localStorage.setItem(
    "user",
    JSON.stringify({ ...user, permissions: normalizePermissions(user.permissions) })
  );
  if (activeShift && user.role !== "admin") {
    localStorage.setItem("activeShift", JSON.stringify(activeShift));
  } else {
    localStorage.removeItem("activeShift");
  }
}

export function clearAuthSession() {
  sessionStorage.setItem("auth", "0");
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("activeShift");
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function getStoredShift(): ActiveShift | null {
  try {
    const raw = localStorage.getItem("activeShift");
    return raw ? (JSON.parse(raw) as ActiveShift) : null;
  } catch {
    return null;
  }
}

export function hasPermission(user: AuthUser | null, perm: string): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  const perms = normalizePermissions(user.permissions);
  return perms.includes("*") || perms.includes(perm);
}

export function getAllowedSections(user: AuthUser | null): string[] {
  if (!user || user.role === "admin") {
    return ["medical", "cosmetic", "paramedical"];
  }
  const secs = (user.sections || []).map((s) => s.name.toLowerCase());
  return secs.length > 0 ? secs : ["medical", "cosmetic", "paramedical"];
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");

  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export type ParsedPdfItem = {
  name: string;
  quantity: number | null;
  unit_price: number | null;
  total: number | null;
  unit: string | null;
  expiry_date: string | null;
  page?: number;
  supplier?: string | null;
};

export function parsePurchasePdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{
  success: boolean;
  supplier: string | null;
  count: number;
  items: ParsedPdfItem[];
}> {
  return new Promise((resolve, reject) => {
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    const form = new FormData();
    form.append("pdf", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/purchases/parse-pdf`, true);
    xhr.withCredentials = true;
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    let parseTimer: ReturnType<typeof setInterval> | null = null;
    let currentPct = 5;
    onProgress?.(currentPct);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) {
        currentPct = Math.min(55, Math.max(5, Math.round((e.loaded / e.total) * 55)));
        onProgress?.(currentPct);
      }
    };

    xhr.upload.onload = () => {
      currentPct = Math.max(currentPct, 60);
      onProgress?.(currentPct);
      parseTimer = setInterval(() => {
        currentPct = Math.min(95, currentPct + 5);
        onProgress?.(currentPct);
      }, 350);
    };

    xhr.onload = () => {
      if (parseTimer) clearInterval(parseTimer);
      onProgress?.(100);
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data?.message || "Something went wrong"));
        }
      } catch {
        reject(new Error("Something went wrong"));
      }
    };

    xhr.onerror = () => {
      if (parseTimer) clearInterval(parseTimer);
      reject(new Error("Something went wrong"));
    };

    xhr.send(form);
  });
}
