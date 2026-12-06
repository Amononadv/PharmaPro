import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays } from "lucide-react";
import { sales, fmt } from "../data";
import { Btn, Card, Inp, Tbl, Th, Td, PageHead, cx } from "../components/ui";
const Tint = ({ a, b, c = "" }: { a: string; b: string; c?: string }) => (
  <div className="flex flex-col gap-1.5 rounded-xl bg-zinc-50 p-3.5">
    <small className="text-xs text-zinc-500">{a}</small>
    <b className={cx("text-2xl", c)}>{b}</b>
  </div>
);
export default function Reports() {
  const { t } = useTranslation();
  const [tab, setTab] = useState(0);
  const tabs = ["تقارير المبيعات", "الأدوية الأكثر مبيعاً", "المشتريات"];
  return (
    <>
      <PageHead
        title={t("تقارير النظام والتحليلات")}
        sub={t("سجلات مفصلة لأداء المبيعات، حالة الأدوية، وعمليات الشراء.")}
      >
        <div className="flex gap-2.5">
          <Btn v="gray" className="bg-green-100 font-bold text-green-800">
            {t("تصدير إكسل")}
          </Btn>
          <Btn v="gray">{t("تصدير PDF")}</Btn>
        </div>
      </PageHead>
      <Card className="mb-4 bg-zinc-50">
        <div className="mb-2.5 flex items-center gap-2">
          <CalendarDays size={16} className="text-brand" />
          <b className="font-medium">{t("فلتر التاريخ المخصص")}</b>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-zinc-500">{t("من")}</span>
          <Inp soft type="month" className="w-40" />
          <span className="text-zinc-500">{t("إلى (اختياري)")}</span>
          <Inp soft type="month" className="w-40" />
          <Btn>{t("تطبيق")}</Btn>
          <Btn v="gray">{t("إعادة ضبط")}</Btn>
        </div>
      </Card>
      <Card className="p-4 md:p-8">
        <div className="mb-3.5 flex gap-5 overflow-x-auto border-b border-line">
          {tabs.map((x, i) => (
            <button
              key={x}
              className={cx(
                "whitespace-nowrap border-b-2 px-0.5 py-2 font-semibold",
                tab === i
                  ? "border-blue-600 text-zinc-900"
                  : "border-transparent text-zinc-500"
              )}
              onClick={() => setTab(i)}
            >
              {t(x)}
            </button>
          ))}
        </div>
        {tab !== 0 ? (
          <p className="p-10 text-center text-zinc-400">
            {t("لا توجد بيانات.")}
          </p>
        ) : (
          <>
            <div className="mb-3.5 flex flex-wrap gap-2.5">
              <Btn v="gray">{t("الأسبوع الماضي")}</Btn>
              <Btn v="gray">{t("الشهر الماضي")}</Btn>
              <Btn v="gray">{t("هذا العام")}</Btn>
              <Btn v="gray">{t("إعادة ضبط")}</Btn>
              <Inp
                className="w-full md:ms-auto md:w-64"
                placeholder={t("البحث عن الفواتير...")}
              />
            </div>
            <div className="mb-4 grid gap-4 md:grid-cols-[1.2fr_1fr_1fr]">
              <Tint
                a={t("إجمالي إيرادات المبيعات")}
                b={fmt(sales.reduce((s, x) => s + x.total, 0))}
                c="text-brand"
              />
              <Tint a={t("إجمالي المعاملات")} b={String(sales.length)} />
              <Tint a={t("نوع البيع الأساسي")} b="Cash" />
            </div>
            <Tbl>
              <thead>
                <tr>
                  {[
                    "رقم الفاتورة",
                    "التاريخ والوقت",
                    "نوع البيع",
                    "عدد العناصر",
                    "المبلغ الإجمالي",
                  ].map((h) => (
                    <Th key={h}>{t(h)}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <Td>{s.id}</Td>
                    <Td>{s.date}</Td>
                    <Td>{t(s.type)}</Td>
                    <Td>{s.items}</Td>
                    <Td>{fmt(s.total)}</Td>
                  </tr>
                ))}
              </tbody>
            </Tbl>
          </>
        )}
      </Card>
    </>
  );
}
