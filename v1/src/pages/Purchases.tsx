import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { meds, fmt } from "../data";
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
  const [open, setOpen] = useState(false);
  const [conf, setConf] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [f, setF] = useState<Row>(empty);
  const [maker, setMaker] = useState("");
  const [paid, setPaid] = useState("");
  const [edit, setEdit] = useState<number | null>(null);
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
    setOpen(false);
    setRows([]);
    setConf(false);
  };
  return (
    <>
      <PageHead title={t("المشتريات وأصناف المخزون")}>
        <div className="flex gap-2.5">
          <Btn v="light">{t("تحديث")}</Btn>
          <Btn onClick={() => setOpen(true)}>{t("+ عملية شراء جديدة")}</Btn>
        </div>
      </PageHead>
      <Card>
        <Tbl>
          <thead>
            <tr>
              {[
                "رف",
                "اسم الدواء",
                "الشركة المصنعة",
                "المورد",
                "تاريخ الصلاحية",
                "سعر المورد",
                "السعر",
                "الوحدة",
                "الكمية",
              ].map((h) => (
                <Th key={h}>{t(h)}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {meds.map((m) => (
              <tr key={m.id}>
                <Td>{m.id}</Td>
                <Td>{m.name}</Td>
                <Td>{m.maker}</Td>
                <Td>{m.supplier}</Td>
                <Td>{m.exp}</Td>
                <Td>{fmt(m.buy)}</Td>
                <Td>{fmt(m.sell).replace(".00", "")}</Td>
                <Td>{t(m.unit)}</Td>
                <Td>{m.qty}</Td>
              </tr>
            ))}
          </tbody>
        </Tbl>
      </Card>
      {open && (
        <Modal w={820}>
          <h3 className="mb-3.5 text-lg font-bold">
            {t("مشتريات جديدة - إضافة أصناف للفاتورة")}
          </h3>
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
            <F l={t("شرائط بالعلبة")}>
              <Inp defaultValue={0} />
            </F>
            <F l="Tablets/Strip">
              <Inp defaultValue={0} />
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
            <Btn v="gray">{t("رفع ملف PDF")}</Btn>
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
            <b className="text-brand">{total}</b>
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
            <Btn onClick={close}>{t("تأكيد وحفظ")}</Btn>
            <Btn v="link" onClick={() => setConf(false)}>
              {t("إلغاء")}
            </Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
