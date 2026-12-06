import { useState } from "react";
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
  Stethoscope
} from "lucide-react";
import { FaCashRegister } from "react-icons/fa";
import LangSwitch from "./LangSwitch";
import { Btn, cx } from "./ui";
const items = [
  ["/", "لوحة القيادة", LayoutDashboard],
  ["/sell", "البيع / نقاط البيع", FaCashRegister],
  ["/purchases", "المشتريات", ShoppingCart],
  ["/inventory", "المخزون", Package],
  ["/medicines", "الادوية", Pill],
  ["/cosmetics", "مستحضرات التجميل", Sparkles],
  ["/paramedical", "المستلزمات شبه الطبية", Stethoscope],
  ["/reports", "التقارير", BarChart3],
  ["/accounts", "الحسابات", Banknote],
  ["/users", "ادارة المستخدمين", Users],
  ["/shifts", "الورديات", Clock],
  ["/settings", "الاعدادات", Settings],
] as const;
export default function Layout({ onLogout }: { onLogout: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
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
          "fixed inset-y-0 start-0 z-20 w-64 shrink-0 flex-col gap-1.5 overflow-auto bg-white p-3 pt-5 md:static md:flex md:w-52"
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
        <div className="my-2.5 mb-6 text-center text-xl font-bold">
          {t("فارماسي برو")}
        </div>
        {items.map(([to, label, Icon]) => (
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
