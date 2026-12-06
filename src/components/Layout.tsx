import { useState, useEffect } from "react";
import { NavLink, Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Pill,
  BarChart3,
  Banknote,
  Users,
  Clock,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { FaCashRegister } from "react-icons/fa";
import {
  apiFetch,
  getStoredShift,
  hasPermission,
  type ActiveShift,
  type AuthUser,
} from "../api";
import LangSwitch from "./LangSwitch";
import { Btn, cx } from "./ui";

const items = [
  ["/", "dashboard", "لوحة القيادة", LayoutDashboard],
  ["/sell", "sell", "البيع / نقاط البيع", FaCashRegister],
  ["/purchases", "purchases", "المشتريات", ShoppingCart],
  ["/inventory", "inventory", "المخزون", Package],
  ["/medicines", "medicines", "الادوية", Pill],
  ["/cosmetics", "cosmetics", "مستحضرات التجميل", Sparkles],
  ["/paramedical", "paramedical", "المستلزمات شبه الطبية", Stethoscope],
  ["/reports", "reports", "التقارير", BarChart3],
  ["/accounts", "accounts", "الحسابات", Banknote],
  ["/users", "users", "ادارة المستخدمين", Users],
  ["/shifts", "shifts", "الورديات", Clock],
  ["/settings", "settings", "الاعدادات", Settings],
] as const;

function formatElapsed(startIso: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(startIso).getTime()) / 1000)
  );
  const h = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const s = String(diffSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function Layout({
  user,
  onLogout,
}: {
  user: AuthUser | null;
  onLogout: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const isAdmin = user?.role === "admin";
  const [shift, setShift] = useState<ActiveShift | null>(() =>
    isAdmin ? null : getStoredShift()
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (isAdmin) {
      setShift(null);
      return;
    }
    apiFetch<{ success: boolean; data: ActiveShift | null }>("/shifts/current")
      .then((res) => {
        if (res?.data) {
          setShift(res.data);
          localStorage.setItem("activeShift", JSON.stringify(res.data));
        }
      })
      .catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin || !shift?.start) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isAdmin, shift?.start]);

  const visibleItems = items.filter(([, perm]) => hasPermission(user, perm));

  return (
    <div className="flex min-h-screen flex-col md:h-screen md:flex-row">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-3.5 py-2.5 md:hidden">
        <Btn v="light" sm aria-label="menu" onClick={() => setOpen(true)}>
          <Menu size={18} />
        </Btn>
        <b>{t("فارماسي برو")}</b>
        <LangSwitch />
      </header>
      {open && (
        <div
          className="fixed inset-0 z-10 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={cx(
          open ? "flex" : "hidden",
          "fixed inset-y-0 start-0 z-20 w-64 shrink-0 flex-col gap-1.5 overflow-auto bg-white p-3 pt-5 md:static md:flex md:w-56"
        )}
      >
        <Btn
          v="light"
          sm
          className="self-end md:hidden"
          onClick={() => setOpen(false)}
        >
          <X size={16} />
        </Btn>
        <div className="my-2 mb-3 text-center text-xl font-bold">
          {t("فارماسي برو")}
        </div>

        {user && (
          <div className="mb-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs">
            <div className="font-bold text-zinc-800">
              {user.fullname || user.username}
            </div>
            <div className="text-zinc-500">{user.role}</div>
            {!isAdmin && shift?.start && (
              <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-700">
                <Clock size={13} />
                <span>{formatElapsed(shift.start, nowMs)}</span>
              </div>
            )}
          </div>
        )}

        {visibleItems.map(([to, , label, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cx(
                "flex items-center gap-2.5 rounded-lg px-3.5 py-2.5",
                isActive
                  ? "bg-dk font-bold text-white"
                  : "text-zinc-900 hover:bg-zinc-100"
              )
            }
          >
            <Icon size={17} />
            <span>{t(label)}</span>
          </NavLink>
        ))}

        <div className="mt-2 hidden md:block">
          <LangSwitch />
        </div>
        <button
          className="mt-3.5 flex items-center justify-center gap-2 rounded-md bg-zinc-300 p-2.5 text-danger"
          onClick={onLogout}
        >
          <LogOut size={16} />
          <span>{t("تسجيل الخروج")}</span>
        </button>
      </aside>
      <main className="min-w-0 flex-1 p-3 md:overflow-auto md:p-5">
        <Outlet />
      </main>
    </div>
  );
}
