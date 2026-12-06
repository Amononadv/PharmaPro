import { useState, useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { apiFetch } from "../api";
import { fmt } from "../data";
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
  cx,
} from "../components/ui";

i18n.addResourceBundle(
  "en",
  "translation",
  {
    "المستلزمات شبه الطبية": "Paramedical supplies",
    "إدارة المستلزمات شبه الطبية والأجهزة والمستهلكات":
      "Manage paramedical supplies, devices and consumables",
    "+ إضافة صنف": "+ Add item",
    "بحث بالاسم أو الشركة المصنعة...": "Search by name or manufacturer...",
    "كل الأقسام": "All categories",
    "إجمالي الأصناف": "Total items",
    "قيمة المخزون": "Stock value",
    "مخزون منخفض": "Low stock",
    "اسم الصنف": "Item name",
    "الشركة المصنعة": "Manufacturer",
    "المقاس / الموديل": "Size / model",
    اختياري: "optional",
    "سعر الشراء بالدولار ($)": "Purchase price in USD ($)",
    القسم: "Category",
    "رقم التشغيلة": "Batch no.",
    "تاريخ الصلاحية": "Expiry date",
    الكمية: "Quantity",
    "سعر الشراء": "Purchase price",
    "سعر البيع": "Selling price",
    الإجراءات: "Actions",
    تعديل: "Edit",
    حذف: "Delete",
    منتهي: "Expired",
    "لا توجد أصناف.": "No items found.",
    "حذف هذا الصنف؟": "Delete this item?",
    "إضافة أصناف جديدة": "Add new items",
    "تعديل الصنف": "Edit item",
    "نسبة الربح %": "Profit %",
    الوحدة: "Unit",
    إضافة: "Add",
    الإجمالي: "Total",
    رجوع: "Back",
    حفظ: "Save",
    "إجمالي التكلفة": "Total cost",
  },
  true,
  true
);

type CategoryRow = { id: number; name: string };
type ParaItem = {
  id: number;
  name: string;
  manufactory?: string | null;
  categoryId?: number | null;
  category?: { id: number; name: string } | null;
  batchNumber?: string | null;
  expiry?: string | null;
  quantity: number;
  companyPrice: number;
  companyPriceUsd?: number | null;
  sellingPrice: number;
  profitPercent: number;
  unit: string;
  paramedical_detail?: { size?: string | null; material?: string | null } | null;
};

type FormRow = {
  id: number;
  name: string;
  brand: string;
  size: string;
  categoryId: string;
  batch: string;
  exp: string;
  qty: number;
  buy: number;
  profit: number;
  unit: string;
};

const UNITS = ["Pcs", "Bottle", "Tube", "Box", "Pack"];
const blank: FormRow = {
  id: 0,
  name: "",
  brand: "",
  size: "",
  categoryId: "",
  batch: "",
  exp: "",
  qty: 1,
  buy: 0,
  profit: 25,
  unit: "Pcs",
};

const usdFmt = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const today = () => new Date().toISOString().slice(0, 10);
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
const Stat = ({ a, b, c = "" }: { a: string; b: string; c?: string }) => (
  <Card className="flex flex-col gap-1.5">
    <span className="text-zinc-500">{a}</span>
    <b className={cx("text-2xl", c)}>{b}</b>
  </Card>
);

export default function Paramedical() {
  const { t } = useTranslation();
  const [items, setItems] = useState<ParaItem[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [usdRate, setUsdRate] = useState(2500);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<FormRow[]>([]);
  const [f, setF] = useState<FormRow>(blank);
  const [rowEdit, setRowEdit] = useState<number | null>(null);
  const [editId, setEditId] = useState<number | null>(null);

  const loadData = () => {
    apiFetch<{ success: boolean; usdRate: number; data: ParaItem[] }>(
      "/products?section=paramedical"
    )
      .then((res) => {
        if (Array.isArray(res?.data)) setItems(res.data);
        if (res?.usdRate) setUsdRate(res.usdRate);
      })
      .catch(() => {});

    apiFetch<{ success: boolean; data: CategoryRow[] }>(
      "/categories?section=paramedical"
    )
      .then((res) => {
        if (Array.isArray(res?.data)) setCategories(res.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const up = (k: keyof FormRow, v: string) =>
    setF({ ...f, [k]: ["qty", "buy", "profit"].includes(k) ? +v : v });

  const close = () => {
    setOpen(false);
    setRows([]);
    setF(blank);
    setRowEdit(null);
    setEditId(null);
  };

  const addRow = () => {
    if (!f.name.trim() || f.qty <= 0) return;
    rowEdit === null
      ? setRows([...rows, f])
      : setRows(rows.map((r, i) => (i === rowEdit ? f : r)));
    setRowEdit(null);
    setF({ ...blank, categoryId: f.categoryId, unit: f.unit, profit: f.profit });
  };

  const openEdit = (i: ParaItem) => {
    setRows([
      {
        id: i.id,
        name: i.name,
        brand: i.manufactory || "",
        size: i.paramedical_detail?.size || "",
        categoryId: i.categoryId ? String(i.categoryId) : "",
        batch: i.batchNumber || "",
        exp: i.expiry || "",
        qty: i.quantity,
        buy:
          i.companyPriceUsd !== null && i.companyPriceUsd !== undefined
            ? Number(i.companyPriceUsd)
            : Number(i.companyPrice),
        profit: Number(i.profitPercent || 25),
        unit: i.unit || "Pcs",
      },
    ]);
    setF(blank);
    setEditId(i.id);
    setOpen(true);
  };

  const commit = async () => {
    if (!rows.length) return;
    try {
      if (editId !== null) {
        const [first, ...rest] = rows;
        await apiFetch(`/products/${editId}`, {
          method: "PUT",
          body: JSON.stringify({
            section: "paramedical",
            name: first.name,
            manufactory: first.brand || null,
            size: first.size || null,
            categoryId: first.categoryId ? Number(first.categoryId) : null,
            batchNumber: first.batch || null,
            expiry: first.exp || null,
            quantity: first.qty,
            companyPrice: first.buy,
            profitPercent: first.profit,
            unit: first.unit,
          }),
        });
        if (rest.length > 0) {
          await apiFetch("/products/bulk", {
            method: "POST",
            body: JSON.stringify({
              section: "paramedical",
              items: rest.map((r) => ({
                name: r.name,
                manufactory: r.brand || null,
                size: r.size || null,
                categoryId: r.categoryId ? Number(r.categoryId) : null,
                batchNumber: r.batch || null,
                expiry: r.exp || null,
                quantity: r.qty,
                companyPrice: r.buy,
                profitPercent: r.profit,
                unit: r.unit,
              })),
            }),
          });
        }
      } else {
        await apiFetch("/products/bulk", {
          method: "POST",
          body: JSON.stringify({
            section: "paramedical",
            items: rows.map((r) => ({
              name: r.name,
              manufactory: r.brand || null,
              size: r.size || null,
              categoryId: r.categoryId ? Number(r.categoryId) : null,
              batchNumber: r.batch || null,
              expiry: r.exp || null,
              quantity: r.qty,
              companyPrice: r.buy,
              profitPercent: r.profit,
              unit: r.unit,
            })),
          }),
        });
      }
      close();
      loadData();
    } catch {
      // ignore
    }
  };

  const remove = async (id: number) => {
    if (!confirm(t("حذف هذا الصنف؟"))) return;
    await apiFetch(`/products/${id}`, { method: "DELETE" }).catch(() => {});
    loadData();
  };

  const list = items.filter(
    (i) =>
      `${i.name} ${i.manufactory || ""} ${i.paramedical_detail?.size || ""}`
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (!cat || String(i.categoryId || "") === cat)
  );
  const value = items.reduce(
    (s, i) => s + Number(i.quantity) * Number(i.companyPrice),
    0
  );
  const low = items.filter((i) => i.quantity <= 5).length;
  const total = rows.reduce((s, r) => s + r.qty * r.buy, 0);

  return (
    <>
      <PageHead
        title={t("المستلزمات شبه الطبية")}
        sub={`${t("إدارة المستلزمات شبه الطبية والأجهزة والمستهلكات")} (USD Rate: ${usdRate} SDG)`}
      >
        <Btn onClick={() => setOpen(true)}>{t("+ إضافة صنف")}</Btn>
      </PageHead>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Stat a={t("إجمالي الأصناف")} b={String(items.length)} />
        <Stat a={t("قيمة المخزون")} b={fmt(value)} c="text-brand" />
        <Stat
          a={t("مخزون منخفض")}
          b={String(low)}
          c={low ? "text-danger" : ""}
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <Inp
          soft
          className="bg-zinc-50 sm:max-w-sm"
          placeholder={t("بحث بالاسم أو الشركة المصنعة...")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Sel
          soft
          className="sm:w-52"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
        >
          <option value="">{t("كل الأقسام")}</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </Sel>
      </div>

      <Card>
        <Tbl>
          <thead>
            <tr>
              {[
                "#",
                "اسم الصنف",
                "القسم",
                "رقم التشغيلة",
                "تاريخ الصلاحية",
                "الكمية",
                "سعر الشراء",
                "سعر البيع",
                "الإجراءات",
              ].map((h) => (
                <Th key={h}>{h === "#" ? h : t(h)}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id}>
                <Td>{i.id}</Td>
                <Td>
                  <b>{i.name}</b>
                  <br />
                  <small className="text-zinc-400">
                    {i.manufactory || "—"}
                    {i.paramedical_detail?.size &&
                      " · " + i.paramedical_detail.size}
                  </small>
                </Td>
                <Td>{i.category?.name || "—"}</Td>
                <Td>{i.batchNumber || "—"}</Td>
                <Td>
                  {i.expiry ? (
                    <span className={i.expiry < today() ? "text-danger" : ""}>
                      {i.expiry}
                      {i.expiry < today() && " · " + t("منتهي")}
                    </span>
                  ) : (
                    "—"
                  )}
                </Td>
                <Td>
                  <span
                    className={cx(
                      "rounded-md px-2 py-0.5 text-xs font-bold",
                      i.quantity <= 5
                        ? "bg-red-100 text-danger"
                        : "bg-brand text-white"
                    )}
                  >
                    {i.quantity}
                  </span>{" "}
                  <small className="text-zinc-400">{t(i.unit)}</small>
                </Td>
                <Td>
                  {fmt(Number(i.companyPrice))}
                  {i.companyPriceUsd !== null &&
                    i.companyPriceUsd !== undefined && (
                      <div className="text-xs text-zinc-400">
                        ${Number(i.companyPriceUsd).toFixed(2)}
                      </div>
                    )}
                </Td>
                <Td>{fmt(Number(i.sellingPrice))}</Td>
                <Td>
                  <div className="flex gap-1.5">
                    <Btn sm onClick={() => openEdit(i)}>
                      {t("تعديل")}
                    </Btn>
                    <Btn v="red" sm onClick={() => remove(i.id)}>
                      {t("حذف")}
                    </Btn>
                  </div>
                </Td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <Td colSpan={9} className="py-10 text-center text-zinc-400">
                  {t("لا توجد أصناف.")}
                </Td>
              </tr>
            )}
          </tbody>
        </Tbl>
      </Card>

      {open && (
        <Modal w={860}>
          <h3 className="mb-3.5 text-lg font-bold">
            {editId !== null ? t("تعديل الصنف") : t("إضافة أصناف جديدة")}
          </h3>
          <div className="flex flex-wrap items-end gap-3">
            <F l={t("اسم الصنف")} c="min-w-[160px] flex-[2]">
              <Inp
                placeholder="e.g. Elastic Bandage"
                value={f.name}
                onChange={(e) => up("name", e.target.value)}
              />
            </F>
            <F l={t("الشركة المصنعة")} c="min-w-[140px] flex-[1.5]">
              <Inp
                placeholder="e.g. 3M"
                value={f.brand}
                onChange={(e) => up("brand", e.target.value)}
              />
            </F>
            <F l={t("القسم")} c="min-w-[150px] flex-[1.5]">
              <Sel
                value={f.categoryId}
                onChange={(e) => up("categoryId", e.target.value)}
              >
                <option value="">{t("كل الأقسام")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </Sel>
            </F>
            <F l={t("المقاس / الموديل")}>
              <Inp
                value={f.size}
                onChange={(e) => up("size", e.target.value)}
              />
            </F>
          </div>
          <div className="mt-3.5 flex flex-wrap items-end gap-3">
            <F l={t("رقم التشغيلة")}>
              <Inp
                value={f.batch}
                onChange={(e) => up("batch", e.target.value)}
              />
            </F>
            <F
              l={t("تاريخ الصلاحية") + " (" + t("اختياري") + ")"}
              c="min-w-[150px] flex-[1.5]"
            >
              <Inp
                type="date"
                value={f.exp}
                onChange={(e) => up("exp", e.target.value)}
              />
            </F>
            <F l={t("الكمية")}>
              <Inp
                type="number"
                min={1}
                value={f.qty}
                onChange={(e) => up("qty", e.target.value)}
              />
            </F>
            <F l={t("سعر الشراء بالدولار ($)")}>
              <Inp
                type="number"
                min={0}
                step="any"
                value={f.buy}
                onChange={(e) => up("buy", e.target.value)}
              />
              <div className="mt-1 text-[11px] text-zinc-400">
                ≈ {fmt(Number(f.buy || 0) * usdRate)}
              </div>
            </F>
            <F l={t("نسبة الربح %")}>
              <Inp
                type="number"
                min={0}
                value={f.profit}
                onChange={(e) => up("profit", e.target.value)}
              />
            </F>
            <F l={t("الوحدة")}>
              <Sel value={f.unit} onChange={(e) => up("unit", e.target.value)}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {t(u)}
                  </option>
                ))}
              </Sel>
            </F>
            <Btn onClick={addRow}>{t("إضافة")}</Btn>
          </div>
          <Card className="mt-4 h-56 rounded-md p-0">
            <Tbl>
              <thead>
                <tr>
                  {[
                    "اسم الصنف",
                    "رقم التشغيلة",
                    "تاريخ الصلاحية",
                    "الكمية",
                    "سعر الشراء",
                    "الإجمالي",
                    "الإجراءات",
                  ].map((h) => (
                    <Th key={h}>{t(h)}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <Td>
                      {r.name}
                      {r.size && " · " + r.size}
                    </Td>
                    <Td>{r.batch || "—"}</Td>
                    <Td>{r.exp || "—"}</Td>
                    <Td>{r.qty}</Td>
                    <Td>{usdFmt(r.buy)}</Td>
                    <Td>
                      {usdFmt(r.qty * r.buy)}
                      <div className="text-xs text-zinc-400">
                        ≈ {fmt(r.qty * r.buy * usdRate)}
                      </div>
                    </Td>
                    <Td>
                      <div className="flex gap-1.5">
                        <Btn
                          sm
                          onClick={() => {
                            setF(r);
                            setRowEdit(i);
                          }}
                        >
                          {t("تعديل")}
                        </Btn>
                        <Btn
                          v="red"
                          sm
                          onClick={() =>
                            setRows(rows.filter((_, j) => j !== i))
                          }
                        >
                          {t("حذف")}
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
              {t("إجمالي التكلفة")}: {usdFmt(total)}
              <span className="ms-2 text-xs font-normal text-zinc-400">
                ≈ {fmt(total * usdRate)}
              </span>
            </b>
            <div className="flex items-center gap-3.5">
              <Btn v="link" onClick={close}>
                {t("رجوع")}
              </Btn>
              <Btn onClick={commit}>{t("حفظ")}</Btn>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
