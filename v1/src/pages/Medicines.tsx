import { useState } from "react";
import { useTranslation } from "react-i18next";
import { meds, fmt } from "../data";
import { Btn, Card, Inp, Tbl, Th, Td } from "../components/ui";
const H = [
  "Medicine",
  "Manufacturer",
  "Supplier",
  "Purchase price",
  "Selling price",
  "Quantity",
  "Expiry",
  "Unit",
  "Action",
];
export default function Medicines() {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const l = meds.filter((m) =>
    (m.name + m.maker + m.supplier).toLowerCase().includes(q.toLowerCase())
  );
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Inp
          soft
          className="bg-zinc-50 md:max-w-sm"
          placeholder={t(
            "Search medicines by name, manufacturer, or supplier..."
          )}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="flex flex-wrap gap-2.5">
          <Btn v="gray">{t("Update Prices via PDF")}</Btn>
          <Btn>{t("Add Medicine +")}</Btn>
        </div>
      </div>
      <Card>
        <Tbl>
          <thead>
            <tr>
              {H.map((h) => (
                <Th key={h}>{t(h)}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {l.map((m) => (
              <tr key={m.id}>
                <Td>{m.name}</Td>
                <Td>{m.maker}</Td>
                <Td>{m.supplier}</Td>
                <Td>{fmt(m.buy).slice(4)}</Td>
                <Td>{fmt(m.sell).slice(4)}</Td>
                <Td>{m.qty}</Td>
                <Td>{m.exp}</Td>
                <Td>{t(m.unit)}</Td>
                <Td>
                  <Btn sm>{t("Edit")}</Btn>
                </Td>
              </tr>
            ))}
          </tbody>
        </Tbl>
      </Card>
    </>
  );
}
