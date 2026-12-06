import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Eye } from "lucide-react";
import { apiFetch } from "../api";
import { fmt } from "../data";
import Modal from "../components/Modal";
import { Btn, Card, Inp, Tbl, Th, Td } from "../components/ui";

type InvProduct = {
  id: number;
  name: string;
  manufactory?: string | null;
  quantity: number;
  expiry?: string | null;
  unit: string;
  companyPrice: number;
  sellingPrice: number;
  batchNumber?: string | null;
  section?: { name: string; currency: string } | null;
};

export default function Inventory() {
  const { t } = useTranslation();
  const [products, setProducts] = useState<InvProduct[]>([]);
  const [q, setQ] = useState("");
  const [viewItem, setViewItem] = useState<InvProduct | null>(null);

  useEffect(() => {
    apiFetch<{ success: boolean; data: InvProduct[] }>("/products")
      .then((res) => {
        if (Array.isArray(res?.data)) setProducts(res.data);
      })
      .catch(() => {});
  }, []);

  const l = products.filter((m) =>
    `${m.name} ${m.manufactory || ""}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <Inp
        soft
        className="mb-4 bg-zinc-50 p-3 md:w-[400px]"
        placeholder={t("البحث عن دواء بالاسم أو المادة الفعالة...")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <Card>
        <Tbl>
          <thead>
            <tr>
              <Th>{t("اسم الدواء")}</Th>
              <Th>{t("الاسم التجاري/العلمي")}</Th>
              <Th>{t("إجمالي المخزون")}</Th>
              <Th>{t("تاريخ انتهاء الصلاحية")}</Th>
              <Th>{t("الإجراءات")}</Th>
            </tr>
          </thead>
          <tbody>
            {l.map((m) => (
              <tr key={m.id}>
                <Td className="font-bold">{m.name}</Td>
                <Td>{m.manufactory || "—"}</Td>
                <Td>
                  {m.quantity} {m.unit}
                </Td>
                <Td>{m.expiry || "—"}</Td>
                <Td>
                  <button
                    type="button"
                    onClick={() => setViewItem(m)}
                    className="inline-flex items-center gap-1.5 font-bold text-brand"
                  >
                    {t("View")} <Eye size={16} />
                  </button>
                </Td>
              </tr>
            ))}
            {l.length === 0 && (
              <tr>
                <Td colSpan={5} className="py-8 text-center text-zinc-400">
                  {t("لا توجد بيانات.")}
                </Td>
              </tr>
            )}
          </tbody>
        </Tbl>
      </Card>

      {viewItem && (
        <Modal w={420} onClose={() => setViewItem(null)}>
          <h3 className="mb-3 text-lg font-bold">{viewItem.name}</h3>
          <div className="grid gap-2 text-sm">
            <div>
              <b>{t("الشركة المصنعة")}:</b> {viewItem.manufactory || "—"}
            </div>
            <div>
              <b>{t("القسم")}:</b> {viewItem.section?.name || "—"}
            </div>
            <div>
              <b>{t("الكمية")}:</b> {viewItem.quantity} {viewItem.unit}
            </div>
            <div>
              <b>{t("سعر الشراء")}:</b> {fmt(Number(viewItem.companyPrice))}
            </div>
            <div>
              <b>{t("سعر البيع")}:</b> {fmt(Number(viewItem.sellingPrice))}
            </div>
            <div>
              <b>{t("تاريخ انتهاء الصلاحية")}:</b> {viewItem.expiry || "—"}
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Btn onClick={() => setViewItem(null)}>{t("إغلاق")}</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
