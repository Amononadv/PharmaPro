import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Printer, Receipt, Plus } from "lucide-react";
import i18n from "../i18n";
import {
  apiFetch,
  getAllowedSections,
  getStoredUser,
} from "../api";
import { fmt } from "../data";
import {
  printThermalReceipt,
  type PrintableInvoice,
  type ReceiptSettings,
} from "../utils/invoicePrint";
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
  cx,
} from "../components/ui";

i18n.addResourceBundle(
  "en",
  "translation",
  {
    "نقطة بيع المبيعات": "Point of Sale",
    الأدوية: "Medicines",
    "مستحضرات التجميل": "Cosmetics",
    "المستلزمات شبه الطبية": "Paramedical",
    "عرض آخر فاتورة": "Display Last Invoice",
    "البحث عن دواء (الاسم / العلامة التجارية)...":
      "Search product (Name / Brand)...",
    "ابدأ بالبحث لإظهار الأصناف...": "Start typing to search products...",
    "اسم الدواء": "Product Name",
    "الشركة المصنعة وتاريخ الصلاحية": "Manufacturer & Expiry",
    مخزون: "Stock",
    إجراء: "Action",
    "بيع نقدي": "Cash Sale",
    "بيع عبر تحويل بنكي": "Bank Transfer",
    "نوع البنك / Bank": "Bank Type",
    "رقم العملية / Process ID": "Process ID",
    "أدخل رقم العملية...": "Enter process ID...",
    الصنف: "Item",
    الكمية: "Qty",
    السعر: "Price",
    الإجمالي: "Total",
    "المجموع الفرعي": "Subtotal",
    الخصم: "Discount",
    "الإجمالي النهائي": "Final Total",
    "إتمام الدفع": "Complete Payment",
    "إدخال الكمية": "Enter Quantity",
    "المخزون المتاح": "Available Stock",
    "الكمية المطلوبة أكبر من المخزون المتاح":
      "Amount is bigger than available stock",
    موافق: "OK",
    إلغاء: "Cancel",
    "تطبيق الخصم": "Apply Discount",
    "مبلغ ثابت (SDG)": "Fixed Amount (SDG)",
    "نسبة مئوية (%)": "Percentage (%)",
    "قيمة الخصم المحسوبة": "Calculated Discount",
    تطبيق: "Apply",
    طباعة: "Print",
    إغلاق: "Close",
  },
  true,
  true
);

type PosProduct = {
  id: number;
  name: string;
  manufactory?: string | null;
  expiry?: string | null;
  sellingPrice: number | string;
  quantity: number;
  unit: string;
  barcode?: string | null;
  section?: { id: number; name: string; currency: "USD" | "SDG" } | null;
};

type CartItem = {
  product: PosProduct;
  quantity: number;
};

const SECTION_LABELS: Record<string, string> = {
  medical: "الأدوية",
  cosmetic: "مستحضرات التجميل",
  paramedical: "المستلزمات شبه الطبية",
};

export default function Sell() {
  const { t, i18n: i18nHook } = useTranslation();
  const user = getStoredUser();
  const allowedSections = getAllowedSections(user);

  const [activeSection, setActiveSection] = useState<string>(
    allowedSections[0] || "medical"
  );
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [allowNegativeStock, setAllowNegativeStock] = useState(false);
  const [receiptSettings, setReceiptSettings] = useState<ReceiptSettings>({});
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [saleType, setSaleType] = useState<"cash" | "bank">("cash");
  const [bankType, setBankType] = useState("bankak");
  const [processId, setProcessId] = useState("");
  const [discount, setDiscount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Quantity modal state
  const [qtyProduct, setQtyProduct] = useState<PosProduct | null>(null);
  const [qtyInput, setQtyInput] = useState<number>(1);

  // Discount modal state
  const [discOpen, setDiscOpen] = useState(false);
  const [discTab, setDiscTab] = useState<"fixed" | "percent">("fixed");
  const [discVal, setDiscVal] = useState<number>(0);

  // Last invoice preview modal state (opened manually by user)
  const [lastInvoice, setLastInvoice] = useState<PrintableInvoice | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptLang, setReceiptLang] = useState<"ar" | "en">(
    i18nHook.language === "en" ? "en" : "ar"
  );

  const loadPosData = () => {
    apiFetch<{
      success: boolean;
      allowNegativeStock?: boolean;
      data: PosProduct[];
    }>("/sales/products")
      .then((res) => {
        if (Array.isArray(res?.data)) setProducts(res.data);
        if (res?.allowNegativeStock !== undefined) {
          setAllowNegativeStock(Boolean(res.allowNegativeStock));
        }
      })
      .catch(() => {});

    apiFetch<{ success: boolean; data: ReceiptSettings }>("/settings")
      .then((res) => {
        if (res?.data) setReceiptSettings(res.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadPosData();
  }, []);

  // Only show products when the user types a search query
  const trimmedQ = q.trim().toLowerCase();
  const filteredProducts = trimmedQ
    ? products.filter((p) => {
        const secName = (p.section?.name || "medical").toLowerCase();
        if (!allowedSections.includes(secName)) return false;
        if (secName !== activeSection) return false;
        const text = `${p.name} ${p.manufactory || ""} ${p.barcode || ""}`.toLowerCase();
        return text.includes(trimmedQ);
      })
    : [];

  const openQtyModal = (product: PosProduct) => {
    setQtyProduct(product);
    setQtyInput(1);
  };

  const existingCartQty = qtyProduct
    ? cart.find((c) => c.product.id === qtyProduct.id)?.quantity || 0
    : 0;
  const maxAddable = qtyProduct
    ? Math.max(0, Number(qtyProduct.quantity) - existingCartQty)
    : 0;
  const qtyTooBig =
    !allowNegativeStock && qtyProduct !== null && qtyInput > maxAddable;
  const qtyInvalid = qtyInput <= 0 || Number.isNaN(qtyInput) || qtyTooBig;

  const confirmAddQty = () => {
    if (!qtyProduct || qtyInvalid) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === qtyProduct.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === qtyProduct.id
            ? { ...c, quantity: c.quantity + qtyInput }
            : c
        );
      }
      return [...prev, { product: qtyProduct, quantity: qtyInput }];
    });
    setQtyProduct(null);
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  };

  const rawTotal = cart.reduce(
    (sum, c) => sum + c.quantity * Number(c.product.sellingPrice),
    0
  );

  const previewDiscAmount =
    discTab === "percent"
      ? Number(((rawTotal * Math.max(0, Math.min(100, discVal))) / 100).toFixed(2))
      : Math.max(0, Number(discVal) || 0);

  const applyDiscountModal = () => {
    setDiscount(Math.min(rawTotal, previewDiscAmount));
    setDiscOpen(false);
  };

  const netTotal = Math.max(0, rawTotal - Number(discount || 0));
  const totalCartUnits = cart.reduce((s, c) => s + c.quantity, 0);

  const completeSale = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    setErr(null);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: {
          id: number;
          createdAt: string;
          saleType: string;
          bankType?: string;
          processId?: string;
          discount: number;
          totalAmount: number;
        };
      }>("/sales/invoices", {
        method: "POST",
        body: JSON.stringify({
          saleType,
          bankType: saleType === "bank" ? bankType : null,
          processId: saleType === "bank" ? processId : null,
          discount: Number(discount) || 0,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
            unitType: c.product.unit || "unit",
          })),
        }),
      });

      const printable: PrintableInvoice = {
        id: res.data.id,
        createdAt: res.data.createdAt,
        saleType: res.data.saleType,
        bankType: res.data.bankType,
        processId: res.data.processId,
        discount: Number(res.data.discount || 0),
        totalAmount: Number(res.data.totalAmount),
        items: cart.map((c) => ({
          name: c.product.name,
          quantity: c.quantity,
          unitType: c.product.unit,
          unitPrice: Number(c.product.sellingPrice),
          subtotal: c.quantity * Number(c.product.sellingPrice),
        })),
      };

      setLastInvoice(printable);
      setCart([]);
      setDiscount(0);
      setProcessId("");
      setQ("");
      loadPosData();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Sale failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Top Header: Title + 3 Section Nav Buttons + Display Last Invoice */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-zinc-900">
          {t("نقطة بيع المبيعات")}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {allowedSections.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setActiveSection(sec)}
              className={cx(
                "rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
                activeSection === sec
                  ? "text-white"
                  : "border border-line bg-white text-zinc-700 hover:bg-zinc-100"
              )}
              style={
                activeSection === sec
                  ? { backgroundColor: "#007a6a", color: "#ffffff" }
                  : undefined
              }
            >
              {t(SECTION_LABELS[sec] || sec)}
            </button>
          ))}

          <Sel
            soft
            className="w-28"
            value={receiptLang}
            onChange={(e) => setReceiptLang(e.target.value as "ar" | "en")}
          >
            <option value="ar">فاتورة عربي</option>
            <option value="en">EN Invoice</option>
          </Sel>

          <Btn
            v="light"
            disabled={!lastInvoice}
            onClick={() => lastInvoice && setShowReceipt(true)}
            className={!lastInvoice ? "opacity-50" : ""}
          >
            <span className="inline-flex items-center gap-1.5">
              <Receipt size={15} />
              {t("عرض آخر فاتورة")}
            </span>
          </Btn>
        </div>
      </div>

      {/* Main 2-Column Layout matching sell4.PNG */}
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_360px]">
        {/* Search + Searched Products Table */}
        <div className="grid gap-3">
          <Inp
            soft
            className="bg-white py-3 text-sm"
            placeholder={t("البحث عن دواء (الاسم / العلامة التجارية)...")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <Card className="min-h-[420px]">
            <Tbl>
              <thead>
                <tr>
                  <Th>{t("اسم الدواء")}</Th>
                  <Th>{t("الشركة المصنعة وتاريخ الصلاحية")}</Th>
                  <Th className="text-center">{t("مخزون")}</Th>
                  <Th className="text-center">{t("إجراء")}</Th>
                </tr>
              </thead>
              <tbody>
                {!trimmedQ ? (
                  <tr>
                    <Td colSpan={4} className="py-16 text-center text-zinc-400">
                      {t("ابدأ بالبحث لإظهار الأصناف...")}
                    </Td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <Td colSpan={4} className="py-16 text-center text-zinc-400">
                      {t("لا توجد أصناف.")}
                    </Td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => (
                    <tr key={p.id}>
                      <Td>
                        <div className="font-bold text-zinc-900">{p.name}</div>
                        <small className="text-zinc-400">
                          {p.manufactory || "General"}
                        </small>
                      </Td>
                      <Td>
                        <div>{p.manufactory || "General"}</div>
                        <small className="text-zinc-400">
                          {p.expiry ? `Exp: ${p.expiry}` : "—"}
                        </small>
                      </Td>
                      <Td className="text-center">
                        <span
                          className="inline-grid size-7 place-items-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: "#007a6a" }}
                        >
                          {p.quantity}
                        </span>
                      </Td>
                      <Td className="text-center">
                        <button
                          type="button"
                          onClick={() => openQtyModal(p)}
                          className="inline-grid size-7 place-items-center rounded bg-zinc-200 text-zinc-800 hover:bg-zinc-300"
                        >
                          <Plus size={14} />
                        </button>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Tbl>
          </Card>
        </div>

        {/* Left/Side Cart & Payment Card */}
        <Card className="flex flex-col gap-4">
          <div
            className="flex items-center justify-end rounded-lg px-4 py-2.5 text-sm font-bold text-white"
            style={{ backgroundColor: "#007a6a", color: "#ffffff" }}
          >
            {totalCartUnits}
          </div>

          {/* Payment Type Tabs */}
          <div className="flex gap-4 border-b border-line text-sm">
            <button
              type="button"
              onClick={() => setSaleType("cash")}
              className={cx(
                "pb-2 font-semibold",
                saleType === "cash"
                  ? "border-b-2 border-blue-600 text-zinc-900"
                  : "text-zinc-400"
              )}
            >
              {t("بيع نقدي")}
            </button>
            <button
              type="button"
              onClick={() => setSaleType("bank")}
              className={cx(
                "pb-2 font-semibold",
                saleType === "bank"
                  ? "border-b-2 border-blue-600 text-zinc-900"
                  : "text-zinc-400"
              )}
            >
              {t("بيع عبر تحويل بنكي")}
            </button>
          </div>

          {saleType === "bank" && (
            <div className="grid gap-3">
              <div>
                <Lbl>{t("نوع البنك / Bank")}</Lbl>
                <Sel
                  soft
                  value={bankType}
                  onChange={(e) => setBankType(e.target.value)}
                >
                  <option value="bankak">بنكك (Bankak)</option>
                  <option value="cashi">كاشي (Cashi)</option>
                  <option value="ocash">أوكاش (Ocash)</option>
                  <option value="fawry">فوري (Fawry)</option>
                </Sel>
              </div>
              <div>
                <Lbl>{t("رقم العملية / Process ID")}</Lbl>
                <Inp
                  soft
                  placeholder={t("أدخل رقم العملية...")}
                  value={processId}
                  onChange={(e) => setProcessId(e.target.value)}
                />
              </div>
            </div>
          )}

          {err && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {err}
            </div>
          )}

          {/* Cart Items Table */}
          <div className="max-h-56 overflow-auto border-b border-line pb-2">
            <Tbl>
              <thead>
                <tr>
                  <Th>{t("الصنف")}</Th>
                  <Th>{t("الكمية")}</Th>
                  <Th>{t("السعر")}</Th>
                  <Th>{t("الإجمالي")}</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {cart.map((c) => (
                  <tr key={c.product.id}>
                    <Td className="max-w-[110px] truncate text-xs font-semibold">
                      {c.product.name}
                    </Td>
                    <Td className="text-xs">{c.quantity}</Td>
                    <Td className="text-xs">
                      SDG {Number(c.product.sellingPrice).toFixed(0)}
                    </Td>
                    <Td className="text-xs font-bold">
                      {(c.quantity * Number(c.product.sellingPrice)).toFixed(0)}
                    </Td>
                    <Td>
                      <button
                        type="button"
                        onClick={() => removeFromCart(c.product.id)}
                        className="font-bold text-danger"
                      >
                        X
                      </button>
                    </Td>
                  </tr>
                ))}
                {cart.length === 0 && (
                  <tr>
                    <Td colSpan={5} className="py-6 text-center text-xs text-zinc-400">
                      —
                    </Td>
                  </tr>
                )}
              </tbody>
            </Tbl>
          </div>

          {/* Apply Discount Checkbox */}
          <label className="flex cursor-pointer items-center justify-between text-sm">
            <span>Apply Discount / تطبيق خصم</span>
            <input
              type="checkbox"
              className="size-4 accent-blue-600"
              checked={discount > 0}
              onChange={(e) => {
                if (e.target.checked) {
                  setDiscVal(0);
                  setDiscTab("fixed");
                  setDiscOpen(true);
                } else {
                  setDiscount(0);
                }
              }}
            />
          </label>

          {/* Totals Summary */}
          <div className="grid gap-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-600">{t("المجموع الفرعي")}</span>
              <span>{fmt(rawTotal)}</span>
            </div>
            <div className="flex justify-between text-danger">
              <span>{t("الخصم")}</span>
              <span>SDG {Number(discount).toFixed(2)}-</span>
            </div>
            <div className="flex justify-between text-base font-bold">
              <span>{t("الإجمالي النهائي")}</span>
              <span style={{ color: "#007a6a" }}>{fmt(netTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || submitting}
            onClick={completeSale}
            className="w-full rounded-lg py-3 text-sm font-bold text-white disabled:opacity-50"
            style={{ backgroundColor: "#007a6a", color: "#ffffff" }}
          >
            {submitting ? "..." : t("إتمام الدفع")}
          </button>
        </Card>
      </div>

      {/* Quantity Popup Modal when clicking + */}
      {qtyProduct && (
        <Modal w={360} onClose={() => setQtyProduct(null)}>
          <h3 className="mb-2 text-base font-bold">{t("إدخال الكمية")}</h3>
          <p className="mb-3 text-xs text-zinc-500">
            {qtyProduct.name} · {t("المخزون المتاح")}: <b>{maxAddable}</b>
          </p>
          <Inp
            soft
            type="number"
            min={1}
            value={qtyInput}
            onChange={(e) => setQtyInput(Number(e.target.value))}
            onKeyDown={(e) => e.key === "Enter" && !qtyInvalid && confirmAddQty()}
          />
          {qtyTooBig && (
            <p className="mt-2 text-xs font-semibold text-danger">
              {t("الكمية المطلوبة أكبر من المخزون المتاح")}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Btn v="link" onClick={() => setQtyProduct(null)}>
              {t("إلغاء")}
            </Btn>
            <Btn
              disabled={qtyInvalid}
              className={qtyInvalid ? "opacity-50" : ""}
              onClick={confirmAddQty}
            >
              {t("موافق")}
            </Btn>
          </div>
        </Modal>
      )}

      {/* Discount Popup Modal with 2 Tabs (Fixed Amount & Percentage) */}
      {discOpen && (
        <Modal w={380} onClose={() => setDiscOpen(false)}>
          <h3 className="mb-3 text-base font-bold">{t("تطبيق الخصم")}</h3>
          <div className="mb-4 flex gap-3 border-b border-line text-sm">
            <button
              type="button"
              onClick={() => {
                setDiscTab("fixed");
                setDiscVal(0);
              }}
              className={cx(
                "pb-2 font-semibold",
                discTab === "fixed"
                  ? "border-b-2 border-blue-600 text-zinc-900"
                  : "text-zinc-400"
              )}
            >
              {t("مبلغ ثابت (SDG)")}
            </button>
            <button
              type="button"
              onClick={() => {
                setDiscTab("percent");
                setDiscVal(0);
              }}
              className={cx(
                "pb-2 font-semibold",
                discTab === "percent"
                  ? "border-b-2 border-blue-600 text-zinc-900"
                  : "text-zinc-400"
              )}
            >
              {t("نسبة مئوية (%)")}
            </button>
          </div>

          <Lbl>
            {discTab === "fixed" ? t("مبلغ ثابت (SDG)") : t("نسبة مئوية (%)")}
          </Lbl>
          <Inp
            soft
            type="number"
            min={0}
            max={discTab === "percent" ? 100 : undefined}
            value={discVal}
            onChange={(e) => setDiscVal(Number(e.target.value))}
          />

          <div className="mt-3 flex justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs">
            <span>{t("قيمة الخصم المحسوبة")}:</span>
            <b className="text-danger">{fmt(previewDiscAmount)}</b>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Btn v="link" onClick={() => setDiscOpen(false)}>
              {t("إلغاء")}
            </Btn>
            <Btn onClick={applyDiscountModal}>{t("تطبيق")}</Btn>
          </div>
        </Modal>
      )}

      {/* Manual Last Invoice Preview Modal */}
      {showReceipt && lastInvoice && (
        <Modal w={380} onClose={() => setShowReceipt(false)}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">
              {receiptLang === "ar" ? "معاينة الفاتورة" : "Receipt Preview"} #
              {lastInvoice.id}
            </h3>
            <Sel
              soft
              className="w-24 text-xs"
              value={receiptLang}
              onChange={(e) => setReceiptLang(e.target.value as "ar" | "en")}
            >
              <option value="ar">عربي</option>
              <option value="en">EN</option>
            </Sel>
          </div>

          <div
            dir={receiptLang === "ar" ? "rtl" : "ltr"}
            className="rounded-xl border border-dashed border-zinc-400 bg-zinc-50 p-3 text-xs"
          >
            {receiptSettings.printPharmacyInfo !== false && (
              <div className="mb-2 text-center">
                <b className="text-sm">
                  {receiptSettings.pharmaName || "PharmaPro"}
                </b>
                {receiptSettings.address && (
                  <div className="text-zinc-500">{receiptSettings.address}</div>
                )}
                {receiptSettings.phone && (
                  <div className="text-zinc-500">{receiptSettings.phone}</div>
                )}
              </div>
            )}
            <div className="border-t border-dashed border-zinc-300 pt-2">
              {lastInvoice.items.map((it, idx) => (
                <div key={idx} className="flex justify-between py-0.5">
                  <span>
                    {it.name} × {it.quantity}
                  </span>
                  <span>{Number(it.subtotal).toFixed(2)}</span>
                </div>
              ))}
            </div>
            {Number(lastInvoice.discount || 0) > 0 && (
              <div className="mt-1 flex justify-between text-danger">
                <span>{receiptLang === "ar" ? "الخصم" : "Discount"}</span>
                <span>-{Number(lastInvoice.discount).toFixed(2)}</span>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t border-zinc-300 pt-2 font-bold">
              <span>{receiptLang === "ar" ? "الإجمالي" : "Total"}</span>
              <span>{fmt(lastInvoice.totalAmount)}</span>
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Btn v="link" onClick={() => setShowReceipt(false)}>
              {t("إغلاق")}
            </Btn>
            <Btn
              onClick={() =>
                printThermalReceipt(lastInvoice, receiptSettings, receiptLang)
              }
            >
              <span className="inline-flex items-center gap-1.5">
                <Printer size={14} />
                {t("طباعة")}
              </span>
            </Btn>
          </div>
        </Modal>
      )}
    </>
  );
}