import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eye } from "lucide-react";
import { meds } from "../data";
import { Card, Inp, Tbl, Th, Td } from "../components/ui";
export default function Inventory() {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const l = meds.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));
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
                <Td>{m.maker}</Td>
                <Td>{m.qty}</Td>
                <Td>{m.exp}</Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5 font-bold text-brand">
                    {t("View")} <Eye size={16} />
                  </span>
                </Td>
              </tr>
            ))}
          </tbody>
        </Tbl>
      </Card>
    </>
  );
}
