import { useState, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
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

// ---- translations for this page (Arabic text is the key, same as the rest of the app) ----
i18n.addResourceBundle(
  "en",
  "translation",
  {
    "مستحضرات التجميل": "Cosmetics",
    "إدارة أصناف التجميل والعناية الشخصية":
      "Manage cosmetics and personal-care items",
    "+ إضافة صنف": "+ Add item",
    "بحث بالاسم أو الماركة...": "Search by name or brand...",
    "كل الأقسام": "All categories",
    "إجمالي الأصناف": "Total items",
    "قيمة المخزون": "Stock value",
    "مخزون منخفض": "Low stock",
    "اسم الصنف": "Item name",
    الماركة: "Brand",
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
    "العناية بالبشرة": "Skin care",
    "العناية بالشعر": "Hair care",
    المكياج: "Makeup",
    العطور: "Perfumes",
    "العناية الشخصية": "Personal care",
  },
  true,
  true
);
i18n.addResourceBundle(
  "ar",
  "translation",
  { Pack: "عبوة", Box: "علبة", Bottle: "زجاجة", Pcs: "قطعة", Tube: "أنبوب" },
  true,
  true
);

type Item = {
  id: number;
  name: string;
  brand: string;
  category: string;
  batch: string;
  exp: string;
  qty: number;
  buy: number;
  profit: number;
  unit: string;
};
const CATS = [
  "العناية بالبشرة",
  "العناية بالشعر",
  "المكياج",
  "العطور",
  "العناية الشخصية",
];
const UNITS = ["Pcs", "Bottle", "Tube", "Box", "Pack"];
const KEY = "pharmapro.cosmetics";
const seed: Item[] = [
  {
    id: 1,
    name: "Nivea Soft Cream 200ml",
    brand: "Nivea",
    category: CATS[0],
    batch: "C101",
    exp: "2028-03-01",
    qty: 12,
    buy: 4200,
    profit: 25,
    unit: "Tube",
  },
  {
    id: 2,
    name: "Garnier Shampoo 400ml",
    brand: "Garnier",
    category: CATS[1],
    batch: "C102",
    exp: "2027-09-15",
    qty: 4,
    buy: 3800,
    profit: 30,
    unit: "Bottle",
  },
  {
    id: 3,
    name: "Maybelline Lipstick",
    brand: "Maybelline",
    category: CATS[2],
    batch: "C103",
    exp: "2027-01-10",
    qty: 9,
    buy: 6500,
    profit: 35,
    unit: "Pcs",
  },
  {
    id: 4,
    name: "Vaseline Body Lotion 400ml",
    brand: "Vaseline",
    category: CATS[0],
    batch: "C104",
    exp: "2026-08-01",
    qty: 6,
    buy: 4800,
    profit: 25,
    unit: "Bottle",
  },
];
const blank: Item = {
  id: 0,
  name: "",
  brand: "",
  category: CATS[0],
  batch: "",
  exp: "",
  qty: 1,
  buy: 0,
  profit: 25,
  unit: "Pcs",
};
const load = (): Item[] => {
  try {
    const s = localStorage.getItem(KEY);
    return s ? JSON.parse(s) : seed;
  } catch {
    return seed;
  }
};
const persist = (v: Item[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
};
const sell = (x: Pick<Item, "buy" | "profit">) =>
  Math.round(x.buy * (1 + x.profit / 100));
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

export default function Cosmetics() {
  const { t } = useTranslation();
  const [items, setItems] = useState<Item[]>(load);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Item[]>([]);
  const [f, setF] = useState<Item>(blank);
  const [rowEdit, setRowEdit] = useState<number | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const up = (k: keyof Item, v: string) =>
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
    setF({ ...blank, category: f.category, unit: f.unit, profit: f.profit });
  };
  const openEdit = (i: Item) => {
    setRows([i]);
    setF(blank);
    setEditId(i.id);
    setOpen(true);
  };
  const commit = () => {
    if (!rows.length) return;
    let id = Math.max(0, ...items.map((i) => i.id));
    let next: Item[];
    if (editId !== null) {
      const [first, ...rest] = rows;
      next = [
        ...items.map((i) => (i.id === editId ? { ...first, id: editId } : i)),
        ...rest.map((r) => ({ ...r, id: ++id })),
      ];
    } else next = [...items, ...rows.map((r) => ({ ...r, id: ++id }))];
    setItems(next);
    persist(next);
    close();
  };
  const remove = (id: number) => {
    if (!confirm(t("حذف هذا الصنف؟"))) return;
    const n = items.filter((i) => i.id !== id);
    setItems(n);
    persist(n);
  };
  const list = items.filter(
    (i) =>
      (i.name + i.brand).toLowerCase().includes(q.toLowerCase()) &&
      (!cat || i.category === cat)
  );
  const value = items.reduce((s, i) => s + i.qty * i.buy, 0);
  const low = items.filter((i) => i.qty <= 5).length;
  const total = rows.reduce((s, r) => s + r.qty * r.buy, 0);
  return (
    <>
      <PageHead
        title={t("مستحضرات التجميل")}
        sub={t("إدارة أصناف التجميل والعناية الشخصية")}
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
          placeholder={t("بحث بالاسم أو الماركة...")}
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
          {CATS.map((c) => (
            <option key={c} value={c}>
              {t(c)}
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
                  <small className="text-zinc-400">{i.brand}</small>
                </Td>
                <Td>{t(i.category)}</Td>
                <Td>{i.batch || "—"}</Td>
                <Td>
                  {i.exp ? (
                    <span className={i.exp < today() ? "text-danger" : ""}>
                      {i.exp}
                      {i.exp < today() && " · " + t("منتهي")}
                    </span>
                  ) : (
                    "—"
                  )}
                </Td>
                <Td>
                  <span
                    className={cx(
                      "rounded-md px-2 py-0.5 text-xs font-bold",
                      i.qty <= 5
                        ? "bg-red-100 text-danger"
                        : "bg-brand text-white"
                    )}
                  >
                    {i.qty}
                  </span>{" "}
                  <small className="text-zinc-400">{t(i.unit)}</small>
                </Td>
                <Td>{fmt(i.buy)}</Td>
                <Td>{fmt(sell(i))}</Td>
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
                placeholder="e.g. Nivea Cream"
                value={f.name}
                onChange={(e) => up("name", e.target.value)}
              />
            </F>
            <F l={t("الماركة")} c="min-w-[140px] flex-[1.5]">
              <Inp
                placeholder="e.g. Nivea"
                value={f.brand}
                onChange={(e) => up("brand", e.target.value)}
              />
            </F>
            <F l={t("القسم")} c="min-w-[150px] flex-[1.5]">
              <Sel
                value={f.category}
                onChange={(e) => up("category", e.target.value)}
              >
                {CATS.map((c) => (
                  <option key={c} value={c}>
                    {t(c)}
                  </option>
                ))}
              </Sel>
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
                min={1}
                value={f.qty}
                onChange={(e) => up("qty", e.target.value)}
              />
            </F>
            <F l={t("سعر الشراء")}>
              <Inp
                type="number"
                min={0}
                value={f.buy}
                onChange={(e) => up("buy", e.target.value)}
              />
            </F>
            <F l={t("نسبة الربح %")}>
              <Inp
                type="number"
                min={0}
                value={f.profit}
                onChange={(e) => up("profit", e.target.value)}
              />
            </F>
            <F l={t("سعر البيع")}>
              <Inp readOnly className="bg-zinc-100" value={sell(f)} />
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
                    "القسم",
                    "رقم التشغيلة",
                    "تاريخ الصلاحية",
                    "الكمية",
                    "سعر الشراء",
                    "سعر البيع",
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
                    <Td>{r.name}</Td>
                    <Td>{t(r.category)}</Td>
                    <Td>{r.batch || "—"}</Td>
                    <Td>{r.exp || "—"}</Td>
                    <Td>{r.qty}</Td>
                    <Td>{r.buy.toFixed(2)}</Td>
                    <Td>{sell(r).toFixed(2)}</Td>
                    <Td>{(r.qty * r.buy).toFixed(2)}</Td>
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
              {t("إجمالي التكلفة")}: {total.toFixed(2)} SDG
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

// used by the POS (Sell) screen
export const loadItems = load;
export const sellPrice = sell;
