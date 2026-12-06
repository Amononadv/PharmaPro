import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
  type ChangeEvent,
} from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { fmt } from "../data";
import { apiFetch, parsePurchasePdf } from "../api";
import Modal from "../components/Modal";
import {
  Btn,
  Card,
  Inp,
  Sel,
  Lbl,
  Tbl,
  Th,
  Td,
  PageHead,
} from "../components/ui";

i18n.addResourceBundle(
  "en",
  "translation",
  {
    "جاري قراءة ملف PDF...": "Parsing PDF...",
    "تم استيراد الأصناف من PDF": "Items imported from PDF",
    "حدث خطأ ما": "Something went wrong",
  },
  true,
  true
);

type Row = {
  name: string;
  supplier: string;
  batch: string;
  exp: string;
  qty: number;
  price: number;
  profit: number;
  unit: string;
};

type PurchaseRecord = {
  id: number;
  invoiceNumber: string;
  totalAmount: number | string;
  paidAmount: number | string;
  currency: string;
  createdAt: string;
  supplier?: { id: number; name: string } | null;
  purchase_items?: {
    id: number;
    quantity: number;
    unitType: string;
    unitCost: number | string;
    subTotal: number | string;
    product?: { id: number; name: string; expiry?: string | null };
  }[];
};

const empty: Row = {
  name: "",
  supplier: "",
  batch: "B001",
  exp: "2027-11-25",
  qty: 10,
  price: 50,
  profit: 20,
  unit: "Box",
};

const UNIT_MAP: Record<string, string> = {
  box: "Box",
  bottle: "Bottle",
  pcs: "Pcs",
  pc: "Pcs",
  vial: "Vial",
  tube: "Tube",
  pack: "Box",
  unit: "Pcs",
};

function normalizePdfUnit(u?: string | null): string {
  if (!u) return "Box";
  const key = u.trim().toLowerCase();
  return UNIT_MAP[key] || "Box";
}

function normalizePdfDate(d?: string | null): string {
  if (!d) return empty.exp;
  const s = d.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const mon = dmy[2].padStart(2, "0");
    const yr = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${yr}-${mon}-${day}`;
  }
  const my = s.match(/^(\d{1,2})[/\-.](\d{2,4})$/);
  if (my) {
    const mon = my[1].padStart(2, "0");
    const yr = my[2].length === 2 ? `20${my[2]}` : my[2];
    return `${yr}-${mon}-01`;
  }
  return empty.exp;
}

const F = ({
  l,
  children,
  c = "min-w-[120px] flex-1",
}: {
  l: string;
  children: ReactNode;
  c?: string;
}) => (
  <div className={c}>
    <Lbl>{l}</Lbl>
    {children}
  </div>
);

export default function Purchases() {
  const { t } = useTranslation();
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [conf, setConf] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [f, setF] = useState<Row>(empty);
  const [maker, setMaker] = useState("");
  const [paid, setPaid] = useState("");
  const [edit, setEdit] = useState<number | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const loadPurchases = () => {
    apiFetch<{ success: boolean; data: PurchaseRecord[] }>("/purchases")
      .then((res) => {
        if (Array.isArray(res?.data)) setPurchases(res.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadPurchases();
  }, []);

  const total = rows.reduce((s, r) => s + r.qty * r.price, 0);
  const up = (k: keyof Row, v: string) =>
    setF({ ...f, [k]: ["qty", "price", "profit"].includes(k) ? +v : v });

  const addRow = () => {
    if (!f.name) return;
    edit === null
      ? setRows([...rows, f])
      : setRows(rows.map((r, i) => (i === edit ? f : r)));
    setEdit(null);
    setF({ ...empty, supplier: f.supplier, batch: f.batch });
  };

  const close = () => {
    if (pdfLoading) return;
    setOpen(false);
    setRows([]);
    setConf(false);
    setPdfError(null);
  };

  const handlePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPdfLoading(true);
    setPdfProgress(5);
    setPdfError(null);
    try {
      const res = await parsePurchasePdf(file, (pct) => setPdfProgress(pct));
      const parsedRows: Row[] = (res.items || []).map((item) => ({
        name: item.name || "",
        supplier: item.supplier || res.supplier || f.supplier || "",
        batch: f.batch || "B001",
        exp: normalizePdfDate(item.expiry_date),
        qty: Number(item.quantity) || 1,
        price: Number(item.unit_price) || 0,
        profit: f.profit || 20,
        unit: normalizePdfUnit(item.unit),
      }));

      if (parsedRows.length === 0) {
        setPdfError(t("حدث خطأ ما"));
        return;
      }

      setRows((prev) => [...prev, ...parsedRows]);
      if (res.supplier && !f.supplier) {
        setF((prev) => ({ ...prev, supplier: res.supplier || "" }));
      }
    } catch {
      setPdfError(t("حدث خطأ ما"));
    } finally {
      setPdfLoading(false);
      setPdfProgress(0);
    }
  };

  const confirmPurchase = async () => {
    if (!rows.length) return;
    setSaving(true);
    setPdfError(null);
    try {
      await apiFetch("/purchases", {
        method: "POST",
        body: JSON.stringify({
          supplierName: rows[0]?.supplier || "General",
          paidAmount: Number(paid) || 0,
          items: rows.map((r) => ({
            name: r.name,
            manufactory: maker || null,
            batchNumber: r.batch,
            expiry: r.exp,
            quantity: r.qty,
            unitCost: r.price,
            profitPercent: r.profit,
            unitType: r.unit,
          })),
        }),
      });
      setOpen(false);
      setRows([]);
      setConf(false);
      setPaid("");
      loadPurchases();
    } catch {
      setPdfError(t("حدث خطأ ما"));
      setConf(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHead title={t("المشتريات وأصناف المخزون")}>
        <div className="flex gap-2.5">
          <Btn v="light" onClick={loadPurchases}>
            {t("تحديث")}
          </Btn>
          <Btn onClick={() => setOpen(true)}>{t("+ عملية شراء جديدة")}</Btn>
        </div>
      </PageHead>

      <Card>
        <Tbl>
          <thead>
            <tr>
              {[
                "#",
                "رقم الفاتورة",
                "المورد",
                "عدد العناصر",
                "المبلغ الإجمالي",
                "المدفوع",
                "التاريخ",
              ].map((h) => (
                <Th key={h}>{h === "#" ? h : t(h)}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {purchases.map((p) => (
              <tr key={p.id}>
                <Td>{p.id}</Td>
                <Td className="font-bold">{p.invoiceNumber}</Td>
                <Td>{p.supplier?.name || "—"}</Td>
                <Td>{p.purchase_items?.length || 0}</Td>
                <Td>{fmt(Number(p.totalAmount))}</Td>
                <Td>{fmt(Number(p.paidAmount))}</Td>
                <Td>{new Date(p.createdAt).toLocaleDateString()}</Td>
              </tr>
            ))}
            {purchases.length === 0 && (
              <tr>
                <Td colSpan={7} className="py-8 text-center text-zinc-400">
                  {t("لا توجد بيانات.")}
                </Td>
              </tr>
            )}
          </tbody>
        </Tbl>
      </Card>

      {open && (
        <Modal w={820}>
          <h3 className="mb-3.5 text-lg font-bold">
            {t("مشتريات جديدة - إضافة أصناف للفاتورة")}
          </h3>
          {pdfError && (
            <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {pdfError}
            </div>
          )}
          <div className="flex flex-wrap items-end gap-3">
            <F l={t("اسم الدواء")} c="min-w-[140px] flex-[2]">
              <Inp
                placeholder="e.g. Panadol"
                value={f.name}
                onChange={(e) => up("name", e.target.value)}
              />
            </F>
            <F l={t("الشركة المصنعة")} c="min-w-[140px] flex-[2]">
              <Inp
                placeholder="e.g. GSK"
                value={maker}
                onChange={(e) => setMaker(e.target.value)}
              />
            </F>
            <F l={t("المورد")} c="min-w-[140px] flex-[2]">
              <Inp
                value={f.supplier}
                onChange={(e) => up("supplier", e.target.value)}
              />
            </F>
            <F l={t("رقم التشغيلة")}>
              <Inp
                value={f.batch}
                onChange={(e) => up("batch", e.target.value)}
              />
            </F>
          </div>
          <div className="mt-3.5 flex flex-wrap items-end gap-3">
            <F l={t("تاريخ الصلاحية")} c="min-w-[150px] flex-[1.5]">
              <Inp
                type="date"
                value={f.exp}
                onChange={(e) => up("exp", e.target.value)}
              />
            </F>
            <F l={t("الكمية")}>
              <Inp
                type="number"
                value={f.qty}
                onChange={(e) => up("qty", e.target.value)}
              />
            </F>
            <F l={t("السعر")}>
              <Inp
                type="number"
                value={f.price}
                onChange={(e) => up("price", e.target.value)}
              />
            </F>
            <F l={t("نسبة الربح %")}>
              <Inp
                type="number"
                value={f.profit}
                onChange={(e) => up("profit", e.target.value)}
              />
            </F>
            <F l={t("الوحدة")}>
              <Sel value={f.unit} onChange={(e) => up("unit", e.target.value)}>
                {["Box", "Bottle", "Pcs", "Vial", "Tube"].map((u) => (
                  <option key={u} value={u}>
                    {t(u)}
                  </option>
                ))}
              </Sel>
            </F>
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handlePdfUpload}
            />
            <Btn
              v="gray"
              disabled={pdfLoading}
              onClick={() => pdfInputRef.current?.click()}
            >
              {t("رفع ملف PDF")}
            </Btn>
            <Btn onClick={addRow}>{t("إضافة")}</Btn>
          </div>

          <Card className="mt-4 h-56 rounded-md p-0">
            <Tbl>
              <thead>
                <tr>
                  {[
                    "اسم الدواء",
                    "المورد",
                    "تشغيلة",
                    "صلاحية",
                    "كمية",
                    "السعر",
                    "سر البيع",
                    "Total",
                    "Action",
                  ].map((h) => (
                    <Th key={h}>{t(h)}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <Td>{r.name}</Td>
                    <Td>{r.supplier}</Td>
                    <Td>{r.batch}</Td>
                    <Td>{r.exp}</Td>
                    <Td>{r.qty}</Td>
                    <Td>{r.price.toFixed(2)}</Td>
                    <Td>{(r.price * (1 + r.profit / 100)).toFixed(2)}</Td>
                    <Td>{(r.qty * r.price).toFixed(2)}</Td>
                    <Td>
                      <div className="flex gap-1.5">
                        <Btn
                          sm
                          onClick={() => {
                            setF(r);
                            setEdit(i);
                          }}
                        >
                          {t("Edit")}
                        </Btn>
                        <Btn
                          v="red"
                          sm
                          onClick={() =>
                            setRows(rows.filter((_, j) => j !== i))
                          }
                        >
                          {t("Delete")}
                        </Btn>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Tbl>
          </Card>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <b className="text-base">
              {t("Total Invoice")}: {total.toFixed(2)} SDG
            </b>
            <div className="flex items-center gap-3.5">
              <Btn v="link" onClick={close}>
                {t("رجوع")}
              </Btn>
              <Btn onClick={() => rows.length && setConf(true)}>
                {t("حفظ المشتريات")}
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {conf && (
        <Modal w={400}>
          <h3 className="mb-3.5 text-lg font-bold">
            {t("تأكيد الشراء والدفع")}
          </h3>
          <Lbl>{t("اسم المورد")}</Lbl>
          <Inp value={rows[0]?.supplier || ""} readOnly />
          <div className="my-3.5 flex items-center justify-between rounded-lg bg-zinc-100 p-3.5">
            <b className="text-brand">{total.toFixed(2)}</b>
            <span className="text-zinc-600">{t("إجمالي الفاتورة")}</span>
          </div>
          <Lbl>{t("المبلغ المدفوع الآن")}</Lbl>
          <Inp
            type="number"
            placeholder="0"
            value={paid}
            onChange={(e) => setPaid(e.target.value)}
          />
          <div className="mt-4 flex items-center gap-3.5">
            <Btn onClick={confirmPurchase} disabled={saving}>
              {saving ? "..." : t("تأكيد وحفظ")}
            </Btn>
            <Btn v="link" onClick={() => setConf(false)}>
              {t("إلغاء")}
            </Btn>
          </div>
        </Modal>
      )}

      {/* Blocking small popup spinner with percentage during PDF upload/parse */}
      {pdfLoading && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4">
          <div className="flex w-72 flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center shadow-xl">
            <div className="size-10 animate-spin rounded-full border-4 border-zinc-200 border-t-brand" />
            <div className="text-sm font-bold text-zinc-800">
              {t("جاري قراءة ملف PDF...")}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full bg-brand transition-all duration-200"
                style={{ width: `${pdfProgress}%` }}
              />
            </div>
            <div className="font-mono text-xs font-bold text-brand">
              {pdfProgress}%
            </div>
          </div>
        </div>
      )}
    </>
  );
}
