import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { CalendarClock } from "lucide-react";
import i18n from "../i18n";
import { apiFetch } from "../api";
import { fmt } from "../data";
import { Card, Tbl, Th, Td } from "../components/ui";

i18n.addResourceBundle(
  "en",
  "translation",
  {
    "إجمالي الموردين": "Total Suppliers",
    "منتهي الصلاحية": "Expired / Expiring Soon",
    "تحديث لوحة التحكم": "Refresh Dashboard",
  },
  true,
  true
);

const Stat = ({ a, b, c }: { a: string; b: string; c: string }) => (
  <Card className="flex flex-col gap-1.5">
    <span className="text-zinc-500">{a}</span>
    <b className="text-3xl">{b}</b>
    <small className="text-xs text-zinc-500">{c}</small>
  </Card>
);

type SummaryData = {
  todayRevenue: number;
  todayProfits: number;
  totalInvoices: number;
  totalSuppliers: number;
  totalUsers: number;
  expiredProducts: { id: number; name: string; expiry: string; quantity: number }[];
  lowStockProducts: {
    id: number;
    name: string;
    manufactory?: string;
    quantity: number;
  }[];
  recentTransactions: {
    id: number;
    saleType: string;
    processId?: string | null;
    totalAmount: number | string;
    createdAt: string;
  }[];
  topSales: {
    productId: number;
    totalSold: number;
    totalRevenue: number;
    product?: { name: string };
  }[];
};

export default function Dashboard() {
  const { t } = useTranslation();
  const [data, setData] = useState<SummaryData>({
    todayRevenue: 0,
    todayProfits: 0,
    totalInvoices: 0,
    totalSuppliers: 0,
    totalUsers: 0,
    expiredProducts: [],
    lowStockProducts: [],
    recentTransactions: [],
    topSales: [],
  });
  const [loading, setLoading] = useState(false);

  const loadDashboard = () => {
    setLoading(true);
    Promise.all([
      apiFetch<{ success: boolean; data: SummaryData }>("/dashboard/summary"),
      apiFetch<{ success: boolean; todayProfits: number; totalRevenue: number }>(
        "/dashboard/today-profits"
      ),
    ])
      .then(([sumRes, profRes]) => {
        if (sumRes?.data) {
          setData({
            ...sumRes.data,
            todayProfits:
              profRes?.todayProfits ?? sumRes.data.todayProfits ?? 0,
            todayRevenue:
              profRes?.totalRevenue ?? sumRes.data.todayRevenue ?? 0,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-[1.2fr_1fr_1fr]">
        <div
          className="flex flex-col gap-1.5 rounded-2xl p-4 text-white"
          style={{ backgroundColor: "#007a6a", color: "#ffffff" }}
        >
          <span>{t("ربح اليوم")}</span>
          <b className="text-3xl">{fmt(data.todayProfits)}</b>
          <small className="text-xs text-white/90">
            {t("إجمالي أرباح اليوم")} · {fmt(data.todayRevenue)}
          </small>
        </div>
        <Stat
          a={t("إجمالي الموردين")}
          b={String(data.totalSuppliers)}
          c={t("الحسابات المسجلة")}
        />
        <Stat
          a={t("إجمالي الطلبات")}
          b={String(data.totalInvoices)}
          c={t("جميع المعاملات")}
        />
      </div>

      <Card>
        <div className="mb-2 flex items-center gap-2">
          <CalendarClock className="text-amber-500" size={18} />
          <h3 className="text-base font-bold">{t("منتهي الصلاحية")}</h3>
        </div>
        <Tbl>
          <thead>
            <tr>
              <Th>{t("الدواء")}</Th>
              <Th>{t("تاريخ الانتهاء")}</Th>
              <Th>{t("الكمية")}</Th>
            </tr>
          </thead>
          <tbody>
            {data.expiredProducts.map((e) => (
              <tr key={e.id}>
                <Td className="font-bold">{e.name}</Td>
                <Td className="text-danger">{e.expiry}</Td>
                <Td>{e.quantity}</Td>
              </tr>
            ))}
            {data.expiredProducts.length === 0 && (
              <tr>
                <Td colSpan={3} className="py-4 text-center text-zinc-400">
                  {t("لا توجد بيانات.")}
                </Td>
              </tr>
            )}
          </tbody>
        </Tbl>
      </Card>

      <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
        <Card>
          <h3 className="mb-3.5 text-base">{t("نظام إدارة الصيدليات")}</h3>
          <p className="mb-3.5 text-zinc-500">
            {t(
              "مرحباً بك! لوحة التحكم نشطة وتتابع المخزون ومعاملات البيع وسجلات العملاء في الوقت الفعلي."
            )}
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={loadDashboard}
            className="rounded-md bg-brand px-4 py-2 font-bold text-white"
          >
            {loading ? "..." : t("تحديث لوحة التحكم")}
          </button>
        </Card>
        <Card>
          <h3 className="mb-3.5 text-base">{t("تنبيهات المخزون المنخفض")}</h3>
          {data.lowStockProducts.slice(0, 4).map((m) => (
            <div
              key={m.id}
              className="mb-3 flex items-center justify-between rounded-xl bg-zinc-50 p-3.5"
            >
              <div>
                <b>{m.name}</b>
                <br />
                <small className="text-zinc-500">
                  {m.manufactory || "General"}
                </small>
              </div>
              <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-danger">
                {t("left")} {m.quantity}
              </span>
            </div>
          ))}
          {data.lowStockProducts.length === 0 && (
            <p className="text-xs text-zinc-400">
              {t("لا توجد أصناف منخفضة المخزون. مستويات المخزون ممتازة!")}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
        <Card>
          <h3 className="mb-3.5 text-base">
            {t("أحدث الفواتير (سجلات النقدي والتحويل البنكي)")}
          </h3>
          <Tbl>
            <thead>
              <tr>
                <Th>{t("معرّف")}</Th>
                <Th>{t("النوع")}</Th>
                <Th>{t("رقم العملية")}</Th>
                <Th>{t("الإجمالي")}</Th>
                <Th>{t("التاريخ")}</Th>
              </tr>
            </thead>
            <tbody>
              {data.recentTransactions.map((s) => (
                <tr key={s.id}>
                  <Td>#{s.id}</Td>
                  <Td>{s.saleType}</Td>
                  <Td>{s.processId || "—"}</Td>
                  <Td>{fmt(Number(s.totalAmount))}</Td>
                  <Td>{new Date(s.createdAt).toLocaleString()}</Td>
                </tr>
              ))}
              {data.recentTransactions.length === 0 && (
                <tr>
                  <Td colSpan={5} className="py-4 text-center text-zinc-400">
                    {t("لا توجد بيانات.")}
                  </Td>
                </tr>
              )}
            </tbody>
          </Tbl>
        </Card>
        <Card>
          <h3 className="mb-3.5 text-base">{t("ملخص الأكثر مبيعاً")}</h3>
          {data.topSales.map((item) => (
            <div
              key={item.productId}
              className="flex items-center justify-between py-2"
            >
              <b>{item.product?.name || `#${item.productId}`}</b>
              <b className="text-brand">{fmt(Number(item.totalRevenue))}</b>
            </div>
          ))}
          {data.topSales.length === 0 && (
            <p className="text-xs text-zinc-400">{t("لا توجد بيانات.")}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
