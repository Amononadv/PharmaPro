import { useTranslation } from "react-i18next";
import { CalendarClock } from "lucide-react";
import { meds, sales, fmt } from "../data";
import { Card, Tbl, Th, Td } from "../components/ui";
const expired = [
  ["Carbimazol 5mg Tab(Box of 5)", "2026-10-01", 55],
  ["Montair 10mg", "2026-10-01", 55],
  ["Pluminair 10mg", "2026-11-01", 24],
  ["Pluminiair 5mg", "2026-11-01", 24],
] as const;
const Stat = ({ a, b, c }: { a: string; b: string; c: string }) => (
  <Card className="flex flex-col gap-1.5">
    <span className="text-zinc-500">{a}</span>
    <b className="text-3xl">{b}</b>
    <small className="text-xs text-zinc-500">{c}</small>
  </Card>
);
export default function Dashboard() {
  const { t } = useTranslation();
  const low = meds.filter((m) => m.qty >= 4);
  return (
    <div className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-[1.2fr_1fr_1fr]">
        <Card className="flex flex-col gap-1.5 border-0 bg-brand text-white">
          <span>{t("ربح اليوم")}</span>
          <b className="text-3xl">SDG 0.00</b>
          <small className="text-xs">{t("إجمالي أرباح اليوم")}</small>
        </Card>
        <Stat a={t("إجمالي العملاء")} b="1" c={t("الحسابات المسجلة")} />
        <Stat a={t("إجمالي الطلبات")} b="2" c={t("جميع المعاملات")} />
      </div>
      <Card>
        <CalendarClock className="text-amber-500" size={18} />
        <Tbl>
          <thead>
            <tr>
              <Th>{t("الدواء")}</Th>
              <Th>{t("تاريخ الانتهاء")}</Th>
              <Th>{t("الحالة")}</Th>
              <Th>{t("الكمية")}</Th>
            </tr>
          </thead>
          <tbody>
            {expired.map((e) => (
              <tr key={e[0]}>
                <Td className="font-bold">{e[0]}</Td>
                <Td>{e[1]}</Td>
                <Td className="text-danger">{t("expiredAgo", { n: e[2] })}</Td>
                <Td>1</Td>
              </tr>
            ))}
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
          <button className="rounded-md bg-brand px-4 py-2 font-bold text-white">
            {t("تحديث لوحة التحكم")}
          </button>
        </Card>
        <Card>
          <h3 className="mb-3.5 text-base">{t("تنبيهات المخزون المنخفض")}</h3>
          {low.slice(0, 2).map((m) => (
            <div
              key={m.id}
              className="mb-3 flex items-center justify-between rounded-xl bg-zinc-50 p-3.5"
            >
              <div>
                <b>{m.name}</b>
                <br />
                <small className="text-zinc-500">General</small>
              </div>
              <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-danger">
                {t("left")} {m.qty}
              </span>
            </div>
          ))}
          <p className="text-xs text-zinc-400">
            {t("لا توجد أصناف منخفضة المخزون. مستويات المخزون ممتازة!")}
          </p>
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
              {[...sales].reverse().map((s) => (
                <tr key={s.id}>
                  <Td>{s.id}</Td>
                  <Td>{t("كاش")}</Td>
                  <Td />
                  <Td>{fmt(s.total)}</Td>
                  <Td>{s.date}</Td>
                </tr>
              ))}
            </tbody>
          </Tbl>
        </Card>
        <Card>
          <h3 className="mb-3.5 text-base">{t("ملخص الأكثر مبيعاً")}</h3>
          {[
            ["Azwine 500mg Tab", 6660],
            ["Diaformin Tab", 43930],
          ].map(([n, v]) => (
            <div key={n} className="flex items-center justify-between py-2">
              <b>{n}</b>
              <b className="text-brand">SDG {v}</b>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
