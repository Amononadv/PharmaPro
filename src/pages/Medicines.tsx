import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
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
} from "../components/ui";

const H = [
  "Medicine",
  "Manufacturer",
  "Purchase price",
  "Selling price",
  "Quantity",
  "Expiry",
  "Unit",
  "Action",
];

type MedRow = {
  id: number;
  name: string;
  manufactory?: string | null;
  companyPrice: number | string;
  sellingPrice: number | string;
  profitPercent: number | string;
  quantity: number;
  expiry?: string | null;
  batchNumber?: string | null;
  unit: string;
  section?: { id: number; name: string } | null;
};

// The "Add Medicine" button is hidden on purpose (code kept). Set to true to show it again.
const SHOW_ADD_BUTTON = false;

// Medicines = the medical section PLUS inventory items that have no section.
// Products bought through the Purchases screen are saved without a section, and the
// POS already treats "no section" as medical, so the Medicines screen does the same.
const isMedicine = (p: MedRow) =>
  !p.section || String(p.section.name || "").toLowerCase() === "medical";

const EMPTY_MED = {
  id: 0,
  name: "",
  manufactory: "",
  companyPrice: 0,
  profitPercent: 20,
  quantity: 1,
  expiry: "",
  batchNumber: "",
  unit: "Box",
};

export default function Medicines() {
  const { t } = useTranslation();
  const [meds, setMeds] = useState<MedRow[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY_MED);
  const [saving, setSaving] = useState(false);

  const loadMeds = () => {
    apiFetch<{ success: boolean; data: MedRow[] }>("/products")
      .then((res) => {
        if (Array.isArray(res?.data)) setMeds(res.data.filter(isMedicine));
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadMeds();
  }, []);

  const saveMed = async () => {
    if (!f.name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        section: "medical",
        name: f.name.trim(),
        manufactory: f.manufactory || null,
        companyPrice: Number(f.companyPrice),
        profitPercent: Number(f.profitPercent),
        quantity: Number(f.quantity),
        expiry: f.expiry || null,
        batchNumber: f.batchNumber || null,
        unit: f.unit,
      };
      if (f.id) {
        await apiFetch(`/products/${f.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setOpen(false);
      setF(EMPTY_MED);
      loadMeds();
    } finally {
      setSaving(false);
    }
  };

  const removeMed = async (id: number) => {
    if (!confirm(t("حذف هذا الصنف؟"))) return;
    await apiFetch(`/products/${id}`, { method: "DELETE" }).catch(() => {});
    loadMeds();
  };

  const l = meds.filter((m) =>
    `${m.name} ${m.manufactory || ""}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Inp
          soft
          className="bg-zinc-50 md:max-w-sm"
          placeholder={t("Search medicines by name, manufacturer, or supplier...")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="flex flex-wrap gap-2.5">
          {SHOW_ADD_BUTTON && (
            <Btn
              onClick={() => {
                setF(EMPTY_MED);
                setOpen(true);
              }}
            >
              {t("Add Medicine +")}
            </Btn>
          )}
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
                <Td className="font-bold">{m.name}</Td>
                <Td>{m.manufactory || "—"}</Td>
                <Td>{fmt(Number(m.companyPrice)).slice(4)}</Td>
                <Td>{fmt(Number(m.sellingPrice)).slice(4)}</Td>
                <Td>{m.quantity}</Td>
                <Td>{m.expiry || "—"}</Td>
                <Td>{t(m.unit)}</Td>
                <Td>
                  <div className="flex gap-1.5">
                    <Btn
                      sm
                      onClick={() => {
                        setF({
                          id: m.id,
                          name: m.name,
                          manufactory: m.manufactory || "",
                          companyPrice: Number(m.companyPrice),
                          profitPercent: Number(m.profitPercent || 20),
                          quantity: Number(m.quantity),
                          expiry: m.expiry || "",
                          batchNumber: m.batchNumber || "",
                          unit: m.unit || "Box",
                        });
                        setOpen(true);
                      }}
                    >
                      {t("Edit")}
                    </Btn>
                    <Btn v="red" sm onClick={() => removeMed(m.id)}>
                      {t("Delete")}
                    </Btn>
                  </div>
                </Td>
              </tr>
            ))}
            {l.length === 0 && (
              <tr>
                <Td colSpan={8} className="py-8 text-center text-zinc-400">
                  {t("لا توجد بيانات.")}
                </Td>
              </tr>
            )}
          </tbody>
        </Tbl>
      </Card>

      {open && (
        <Modal w={560} onClose={() => setOpen(false)}>
          <h3 className="mb-4 text-lg font-bold">
            {f.id ? t("Edit") : t("Add Medicine +")}
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Lbl>{t("Medicine")}</Lbl>
              <Inp
                soft
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
              />
            </div>
            <div>
              <Lbl>{t("Manufacturer")}</Lbl>
              <Inp
                soft
                value={f.manufactory}
                onChange={(e) => setF({ ...f, manufactory: e.target.value })}
              />
            </div>
            <div>
              <Lbl>{t("Purchase price")}</Lbl>
              <Inp
                soft
                type="number"
                value={f.companyPrice}
                onChange={(e) => setF({ ...f, companyPrice: +e.target.value })}
              />
            </div>
            <div>
              <Lbl>{t("نسبة الربح %")}</Lbl>
              <Inp
                soft
                type="number"
                value={f.profitPercent}
                onChange={(e) =>
                  setF({ ...f, profitPercent: +e.target.value })
                }
              />
            </div>
            <div>
              <Lbl>{t("Quantity")}</Lbl>
              <Inp
                soft
                type="number"
                value={f.quantity}
                onChange={(e) => setF({ ...f, quantity: +e.target.value })}
              />
            </div>
            <div>
              <Lbl>{t("Unit")}</Lbl>
              <Sel
                soft
                value={f.unit}
                onChange={(e) => setF({ ...f, unit: e.target.value })}
              >
                {["Box", "Bottle", "Pcs", "Vial", "Tube"].map((u) => (
                  <option key={u} value={u}>
                    {t(u)}
                  </option>
                ))}
              </Sel>
            </div>
            <div>
              <Lbl>{t("Expiry")}</Lbl>
              <Inp
                soft
                type="date"
                value={f.expiry}
                onChange={(e) => setF({ ...f, expiry: e.target.value })}
              />
            </div>
            <div>
              <Lbl>{t("رقم التشغيلة")}</Lbl>
              <Inp
                soft
                value={f.batchNumber}
                onChange={(e) => setF({ ...f, batchNumber: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            <Btn v="link" onClick={() => setOpen(false)}>
              {t("إلغاء")}
            </Btn>
            <Btn onClick={saveMed} disabled={saving}>
              {saving ? "..." : t("حفظ")}
            </Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
