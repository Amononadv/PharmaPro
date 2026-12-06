import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Printer, Download } from "lucide-react";
import i18n from "../i18n";
import { apiFetch } from "../api";
import { fmt } from "../data";
import {
  openInvoiceInNewWindow,
  printReportInNewWindow,
  type PrintableInvoice,
  type ReceiptSettings,
} from "../utils/invoicePrint";
import {
  Btn,
  Card,
  Inp,
  Sel,
  Tbl,
  Th,
  Td,
  PageHead,
  cx,
} from "../components/ui";

i18n.addResourceBundle(
  "en",
  "translation",
  {
    "تقرير الأدوية": "Medicines Report",
    "تقرير مستحضرات التجميل": "Cosmetics Report",
    "تقرير المستلزمات شبه الطبية": "Paramedical Report",
    "عرض وطباعة": "View & Print",
    "تصدير الفاتورة": "Export Invoice",
    "تصدير التقرير": "Export Report Invoice",
    "قيمة المخزون": "Stock Value",
    "الكمية المباعة": "Units Sold",
    "إيرادات المبيعات": "Sales Revenue",
    "صافي الربح التقديري": "Estimated Profit",
  },
  true,
  true
);

const Tint = ({
  a,
  b,
  c = "",
  sub,
}: {
  a: string;
  b: string;
  c?: string;
  sub?: string;
}) => (
  <div className="flex flex-col gap-1.5 rounded-xl bg-zinc-50 p-3.5">
    <small className="text-xs text-zinc-500">{a}</small>
    <b className={cx("text-2xl", c)}>{b}</b>
    {sub && <small className="text-xs text-zinc-400">{sub}</small>}
  </div>
);

const usdFmt = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type SalesInvoiceRow = {
  id: number;
  createdAt: string;
  saleType: string;
  bankType?: string | null;
  processId?: string | null;
  discount?: number;
  totalAmount: number | string;
  user?: { username: string; fullname?: string };
  invoiceItems?: {
    id: number;
    quantity: number;
    unitType?: string;
    unitPrice: number | string;
    subtotal: number | string;
    product?: { id: number; name: string };
  }[];
};

type SectionReportData = {
  section: { id: number; name: string; currency: "USD" | "SDG"; usdRate: number };
  summary: {
    totalProducts: number;
    totalStockQty: number;
    stockValueSdg: number;
    stockValueUsd: number | null;
    lowStockCount: number;
    totalUnitsSold: number;
    totalSalesRevenue: number;
    estimatedProfit: number;
  };
  data: {
    id: number;
    name: string;
    manufactory?: string | null;
    category?: string | null;
    batchNumber?: string | null;
    expiry?: string | null;
    unit: string;
    quantity: number;
    companyPrice: number;
    companyPriceUsd: number | null;
    sellingPrice: number;
    soldQty: number;
    soldRevenue: number;
    cosmeticDetails?: { skinType?: string; volume?: string; code?: string } | null;
    paramedicalDetails?: {
      material?: string;
      size?: string;
      usageType?: string;
    } | null;
  }[];
};

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { t, i18n: i18nHook } = useTranslation();
  const [tab, setTab] = useState(0);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [period, setPeriod] = useState("");
  const [search, setSearch] = useState("");
  const [invoiceLang, setInvoiceLang] = useState<"ar" | "en">(
    i18nHook.language === "en" ? "en" : "ar"
  );

  const [salesData, setSalesData] = useState<SalesInvoiceRow[]>([]);
  const [salesSummary, setSalesSummary] = useState({
    totalRevenue: 0,
    totalTransactions: 0,
    primarySaleType: "cash",
  });
  const [receiptSettings, setReceiptSettings] = useState<ReceiptSettings>({});
  const [sectionReport, setSectionReport] = useState<SectionReportData | null>(
    null
  );
  const [topProducts, setTopProducts] = useState<
    {
      productId: number;
      totalQuantity: number;
      totalRevenue: number;
      product: { name: string; unit: string };
    }[]
  >([]);
  const [purchases, setPurchases] = useState<
    {
      id: number;
      invoiceNumber: string;
      totalAmount: number;
      paidAmount: number;
      createdAt: string;
      supplier?: { name: string };
    }[]
  >([]);

  // Paramedical tab (tab 3) shows every amount in SDG with the USD value below it.
  const usdRate = sectionReport?.section?.usdRate || 1;
  const toUsd = (sdg: number) => usdFmt(Number(sdg || 0) / usdRate);

  const tabs = [
    "تقارير المبيعات",
    "تقرير الأدوية",
    "تقرير مستحضرات التجميل",
    "تقرير المستلزمات شبه الطبية",
    "الأدوية الأكثر مبيعاً",
    "المشتريات",
  ];

  const buildQuery = (
    ovPeriod = period,
    ovFrom = from,
    ovTo = to,
    ovSearch = search
  ) => {
    const p = new URLSearchParams();
    if (ovPeriod) p.set("period", ovPeriod);
    if (ovFrom) p.set("from", ovFrom);
    if (ovTo) p.set("to", ovTo);
    if (ovSearch && tab === 0) p.set("search", ovSearch);
    const qs = p.toString();
    return qs ? `?${qs}` : "";
  };

  const loadTab = (
    tIdx = tab,
    ovPeriod = period,
    ovFrom = from,
    ovTo = to,
    ovSearch = search
  ) => {
    const qs = buildQuery(ovPeriod, ovFrom, ovTo, ovSearch);
    if (tIdx === 0) {
      apiFetch<{
        success: boolean;
        summary: typeof salesSummary;
        receiptSettings: ReceiptSettings;
        data: SalesInvoiceRow[];
      }>(`/reports/sales${qs}`)
        .then((res) => {
          if (res?.data) setSalesData(res.data);
          if (res?.summary) setSalesSummary(res.summary);
          if (res?.receiptSettings) setReceiptSettings(res.receiptSettings);
        })
        .catch(() => {});
    } else if (tIdx === 1 || tIdx === 2 || tIdx === 3) {
      const secName =
        tIdx === 1 ? "medical" : tIdx === 2 ? "cosmetic" : "paramedical";
      apiFetch<{ success: boolean } & SectionReportData>(
        `/reports/section/${secName}${qs}`
      )
        .then((res) => setSectionReport(res))
        .catch(() => setSectionReport(null));
    } else if (tIdx === 4) {
      apiFetch<{ success: boolean; data: typeof topProducts }>(
        `/reports/top-products${qs}`
      )
        .then((res) => {
          if (Array.isArray(res?.data)) setTopProducts(res.data);
        })
        .catch(() => {});
    } else if (tIdx === 5) {
      apiFetch<{ success: boolean; data: typeof purchases }>(
        `/reports/purchases${qs}`
      )
        .then((res) => {
          if (Array.isArray(res?.data)) setPurchases(res.data);
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadTab(tab);
  }, [tab, period]);

  const toPrintable = (inv: SalesInvoiceRow): PrintableInvoice => ({
    id: inv.id,
    createdAt: inv.createdAt,
    saleType: inv.saleType,
    bankType: inv.bankType,
    processId: inv.processId,
    discount: Number(inv.discount || 0),
    totalAmount: Number(inv.totalAmount),
    cashier: inv.user?.fullname || inv.user?.username,
    items: (inv.invoiceItems || []).map((it) => ({
      name: it.product?.name || "Item",
      quantity: it.quantity,
      unitType: it.unitType,
      unitPrice: Number(it.unitPrice),
      subtotal: Number(it.subtotal),
    })),
  });

  // Print/Export invoice specifically for whichever tab is currently active
  const exportCurrentTabReport = () => {
    const title = t(tabs[tab]);
    if (tab === 0) {
      printReportInNewWindow(
        title,
        [
          { label: t("إجمالي إيرادات المبيعات"), value: fmt(salesSummary.totalRevenue) },
          { label: t("إجمالي المعاملات"), value: String(salesSummary.totalTransactions) },
          { label: t("نوع البيع الأساسي"), value: salesSummary.primarySaleType },
        ],
        ["#", t("التاريخ والوقت"), t("نوع البيع"), t("عدد العناصر"), t("المبلغ الإجمالي")],
        salesData.map((s) => [
          `#${s.id}`,
          new Date(s.createdAt).toLocaleString(),
          s.saleType,
          String(s.invoiceItems?.length || 0),
          fmt(Number(s.totalAmount)),
        ]),
        receiptSettings,
        invoiceLang
      );
    } else if ((tab === 1 || tab === 2 || tab === 3) && sectionReport) {
      printReportInNewWindow(
        title,
        [
          {
            label: t("قيمة المخزون"),
            value:
              sectionReport.summary.stockValueUsd !== null
                ? `${fmt(sectionReport.summary.stockValueSdg)} ($${sectionReport.summary.stockValueUsd})`
                : fmt(sectionReport.summary.stockValueSdg),
          },
          { label: t("الكمية المباعة"), value: String(sectionReport.summary.totalUnitsSold) },
          {
            label: t("إيرادات المبيعات"),
            value:
              tab === 3
                ? `${fmt(sectionReport.summary.totalSalesRevenue)} (${toUsd(sectionReport.summary.totalSalesRevenue)})`
                : fmt(sectionReport.summary.totalSalesRevenue),
          },
          {
            label: t("صافي الربح التقديري"),
            value:
              tab === 3
                ? `${fmt(sectionReport.summary.estimatedProfit)} (${toUsd(sectionReport.summary.estimatedProfit)})`
                : fmt(sectionReport.summary.estimatedProfit),
          },
        ],
        [
          t("اسم الصنف"),
          t("القسم"),
          t("الكمية"),
          t("سعر الشراء"),
          t("سعر البيع"),
          t("الكمية المباعة"),
          t("إيرادات المبيعات"),
        ],
        sectionReport.data.map((r) => [
          r.name,
          r.category || "—",
          `${r.quantity} ${r.unit}`,
          r.companyPriceUsd !== null
            ? `${fmt(r.companyPrice)} ($${r.companyPriceUsd})`
            : fmt(r.companyPrice),
          tab === 3 ? `${fmt(r.sellingPrice)} (${toUsd(r.sellingPrice)})` : fmt(r.sellingPrice),
          String(r.soldQty),
          tab === 3 ? `${fmt(r.soldRevenue)} (${toUsd(r.soldRevenue)})` : fmt(r.soldRevenue),
        ]),
        receiptSettings,
        invoiceLang
      );
    } else if (tab === 4) {
      printReportInNewWindow(
        title,
        [],
        [t("الصنف"), t("الكمية المباعة"), t("إيرادات المبيعات")],
        topProducts.map((tp) => [
          tp.product?.name || "",
          String(tp.totalQuantity),
          fmt(Number(tp.totalRevenue)),
        ]),
        receiptSettings,
        invoiceLang
      );
    } else if (tab === 5) {
      printReportInNewWindow(
        title,
        [],
        [t("رقم الفاتورة"), t("المورد"), t("المبلغ الإجمالي"), t("المدفوع"), t("التاريخ")],
        purchases.map((p) => [
          p.invoiceNumber,
          p.supplier?.name || "—",
          fmt(Number(p.totalAmount)),
          fmt(Number(p.paidAmount)),
          new Date(p.createdAt).toLocaleDateString(),
        ]),
        receiptSettings,
        invoiceLang
      );
    }
  };

  return (
    <>
      <PageHead
        title={t("تقارير النظام والتحليلات")}
        sub={t("سجلات مفصلة لأداء المبيعات، حالة الأدوية، وعمليات الشراء.")}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <Sel
            soft
            className="w-28"
            value={invoiceLang}
            onChange={(e) => setInvoiceLang(e.target.value as "ar" | "en")}
          >
            <option value="ar">فاتورة عربي</option>
            <option value="en">EN Invoice</option>
          </Sel>
          <Btn onClick={exportCurrentTabReport}>
            <span className="inline-flex items-center gap-1.5">
              <Printer size={15} />
              {t("تصدير التقرير")}
            </span>
          </Btn>
        </div>
      </PageHead>

      <Card className="mb-4 bg-zinc-50">
        <div className="mb-2.5 flex items-center gap-2">
          <CalendarDays size={16} className="text-brand" />
          <b className="font-medium">{t("فلتر التاريخ المخصص")}</b>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-zinc-500">{t("من")}</span>
          <Inp
            soft
            type="date"
            className="w-40"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <span className="text-zinc-500">{t("إلى (اختياري)")}</span>
          <Inp
            soft
            type="date"
            className="w-40"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <Btn onClick={() => loadTab(tab, period, from, to, search)}>
            {t("تطبيق")}
          </Btn>
          <Btn
            v="gray"
            onClick={() => {
              setFrom("");
              setTo("");
              setPeriod("");
              setSearch("");
              loadTab(tab, "", "", "", "");
            }}
          >
            {t("إعادة ضبط")}
          </Btn>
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

        {tab === 0 && (
          <>
            <div className="mb-3.5 flex flex-wrap gap-2.5">
              <Btn v="gray" onClick={() => setPeriod("week")}>
                {t("الأسبوع الماضي")}
              </Btn>
              <Btn v="gray" onClick={() => setPeriod("month")}>
                {t("الشهر الماضي")}
              </Btn>
              <Btn v="gray" onClick={() => setPeriod("year")}>
                {t("هذا العام")}
              </Btn>
              <Btn
                v="gray"
                onClick={() => {
                  setPeriod("");
                  setSearch("");
                  loadTab(0, "", from, to, "");
                }}
              >
                {t("إعادة ضبط")}
              </Btn>
              <Inp
                className="w-full md:ms-auto md:w-64"
                placeholder={t("البحث عن الفواتير...")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && loadTab(0, period, from, to, search)
                }
              />
            </div>

            <div className="mb-4 grid gap-4 md:grid-cols-[1.2fr_1fr_1fr]">
              <Tint
                a={t("إجمالي إيرادات المبيعات")}
                b={fmt(salesSummary.totalRevenue)}
                c="text-brand"
              />
              <Tint
                a={t("إجمالي المعاملات")}
                b={String(salesSummary.totalTransactions)}
              />
              <Tint
                a={t("نوع البيع الأساسي")}
                b={salesSummary.primarySaleType}
              />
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
                    "الإجراءات",
                  ].map((h) => (
                    <Th key={h}>{t(h)}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {salesData.map((s) => (
                  <tr key={s.id}>
                    <Td>#{s.id}</Td>
                    <Td>{new Date(s.createdAt).toLocaleString()}</Td>
                    <Td>{s.saleType}</Td>
                    <Td>{s.invoiceItems?.length || 0}</Td>
                    <Td>{fmt(Number(s.totalAmount))}</Td>
                    <Td>
                      <div className="flex gap-1.5">
                        <Btn
                          sm
                          onClick={() =>
                            openInvoiceInNewWindow(
                              toPrintable(s),
                              receiptSettings,
                              invoiceLang
                            )
                          }
                        >
                          <span className="inline-flex items-center gap-1">
                            <Printer size={13} />
                            {t("عرض وطباعة")}
                          </span>
                        </Btn>
                        <Btn
                          v="gray"
                          sm
                          onClick={() =>
                            downloadCsv(`invoice-${s.id}.csv`, [
                              ["Item", "Qty", "Unit Price", "Subtotal"],
                              ...(s.invoiceItems || []).map((it) => [
                                it.product?.name || "",
                                String(it.quantity),
                                String(it.unitPrice),
                                String(it.subtotal),
                              ]),
                            ])
                          }
                        >
                          <span className="inline-flex items-center gap-1">
                            <Download size={13} />
                            {t("تصدير الفاتورة")}
                          </span>
                        </Btn>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Tbl>
          </>
        )}

        {(tab === 1 || tab === 2 || tab === 3) && sectionReport && (
          <>
            <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Tint
                a={t("قيمة المخزون")}
                b={
                  tab === 3
                    ? fmt(sectionReport.summary.stockValueSdg)
                    : sectionReport.summary.stockValueUsd !== null
                    ? `${fmt(sectionReport.summary.stockValueSdg)} ($${sectionReport.summary.stockValueUsd})`
                    : fmt(sectionReport.summary.stockValueSdg)
                }
                sub={
                  tab === 3
                    ? usdFmt(
                        sectionReport.summary.stockValueUsd ??
                          sectionReport.summary.stockValueSdg / usdRate
                      )
                    : undefined
                }
              />
              <Tint
                a={t("الكمية المباعة")}
                b={String(sectionReport.summary.totalUnitsSold)}
              />
              <Tint
                a={t("إيرادات المبيعات")}
                b={fmt(sectionReport.summary.totalSalesRevenue)}
                sub={
                  tab === 3
                    ? toUsd(sectionReport.summary.totalSalesRevenue)
                    : undefined
                }
                c="text-brand"
              />
              <Tint
                a={t("صافي الربح التقديري")}
                b={fmt(sectionReport.summary.estimatedProfit)}
                sub={
                  tab === 3
                    ? toUsd(sectionReport.summary.estimatedProfit)
                    : undefined
                }
                c="text-green-600"
              />
            </div>

            <Tbl>
              <thead>
                <tr>
                  <Th>{t("اسم الصنف")}</Th>
                  <Th>{t("القسم")}</Th>
                  <Th>{t("التفاصيل")}</Th>
                  <Th>{t("الكمية")}</Th>
                  <Th>{t("سعر الشراء")}</Th>
                  <Th>{t("سعر البيع")}</Th>
                  <Th>{t("الكمية المباعة")}</Th>
                  <Th>{t("إيرادات المبيعات")}</Th>
                </tr>
              </thead>
              <tbody>
                {sectionReport.data.map((r) => (
                  <tr key={r.id}>
                    <Td className="font-bold">
                      {r.name}
                      {r.manufactory && (
                        <div className="text-xs font-normal text-zinc-400">
                          {r.manufactory}
                        </div>
                      )}
                    </Td>
                    <Td>{r.category || "—"}</Td>
                    <Td className="text-xs text-zinc-500">
                      {tab === 2 && r.cosmeticDetails
                        ? [
                            r.cosmeticDetails.skinType,
                            r.cosmeticDetails.volume,
                            r.cosmeticDetails.code,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "—"
                        : tab === 3 && r.paramedicalDetails
                        ? [
                            r.paramedicalDetails.size,
                            r.paramedicalDetails.material,
                            r.paramedicalDetails.usageType,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "—"
                        : r.batchNumber || "—"}
                    </Td>
                    <Td>
                      {r.quantity} {r.unit}
                    </Td>
                    <Td>
                      {fmt(r.companyPrice)}
                      {r.companyPriceUsd !== null && (
                        <div className="text-xs text-zinc-400">
                          {tab === 3 ? usdFmt(Number(r.companyPriceUsd)) : `$${r.companyPriceUsd}`}
                        </div>
                      )}
                    </Td>
                    <Td>
                      {fmt(r.sellingPrice)}
                      {tab === 3 && (
                        <div className="text-xs text-zinc-400">
                          {toUsd(r.sellingPrice)}
                        </div>
                      )}
                    </Td>
                    <Td>{r.soldQty}</Td>
                    <Td className="font-bold text-brand">
                      {fmt(r.soldRevenue)}
                      {tab === 3 && (
                        <div className="text-xs font-normal text-zinc-400">
                          {toUsd(r.soldRevenue)}
                        </div>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Tbl>
          </>
        )}

        {tab === 4 && (
          <Tbl>
            <thead>
              <tr>
                <Th>{t("الصنف")}</Th>
                <Th>{t("الكمية المباعة")}</Th>
                <Th>{t("إيرادات المبيعات")}</Th>
              </tr>
            </thead>
            <tbody>
              {topProducts.map((tp) => (
                <tr key={tp.productId}>
                  <Td className="font-bold">{tp.product?.name}</Td>
                  <Td>{tp.totalQuantity}</Td>
                  <Td className="text-brand">{fmt(Number(tp.totalRevenue))}</Td>
                </tr>
              ))}
            </tbody>
          </Tbl>
        )}

        {tab === 5 && (
          <Tbl>
            <thead>
              <tr>
                <Th>{t("رقم الفاتورة")}</Th>
                <Th>{t("المورد")}</Th>
                <Th>{t("المبلغ الإجمالي")}</Th>
                <Th>{t("المدفوع")}</Th>
                <Th>{t("التاريخ")}</Th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id}>
                  <Td>{p.invoiceNumber}</Td>
                  <Td>{p.supplier?.name || "—"}</Td>
                  <Td>{fmt(Number(p.totalAmount))}</Td>
                  <Td>{fmt(Number(p.paidAmount))}</Td>
                  <Td>{new Date(p.createdAt).toLocaleDateString()}</Td>
                </tr>
              ))}
            </tbody>
          </Tbl>
        )}
      </Card>
    </>
  );
}
