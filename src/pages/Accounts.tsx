import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, Users, TrendingDown } from "lucide-react";
import { apiFetch } from "../api";
import Modal from "../components/Modal";
import { Btn, Card, Inp, Lbl, Tbl, Th, Td, cx } from "../components/ui";

const n = (x: number) => Number(x || 0).toLocaleString("en-US");

const Stat = ({
  icon,
  a,
  b,
  c,
}: {
  icon: React.ReactNode;
  a: string;
  b: string;
  c: string;
}) => (
  <Card className="flex flex-col gap-1.5">
    <small className="flex items-center gap-1.5 text-xs text-zinc-500">
      {icon}
      {a}
    </small>
    <b className={cx("text-[22px]", c)}>{b}</b>
  </Card>
);

type SupplierRow = {
  id: number;
  name: string;
  phone?: string | null;
  totalPurchases: number;
  totalPaid: number;
  balance: number;
  balanceStatus: "debt" | "credit" | "settled";
  transactions: {
    id: number;
    type: "Purchase" | "Payment";
    amount: number | string;
    note?: string;
    transactionDate: string;
  }[];
};

export default function Accounts() {
  const { t } = useTranslation();
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [summary, setSummary] = useState({
    totalDebt: 0,
    totalCredit: 0,
    totalSuppliers: 0,
  });
  const [q, setQ] = useState("");
  const [selId, setSelId] = useState<number | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");

  const loadAccounts = () => {
    apiFetch<{
      success: boolean;
      summary: typeof summary;
      data: SupplierRow[];
    }>("/accounts/suppliers")
      .then((res) => {
        if (Array.isArray(res?.data)) setSuppliers(res.data);
        if (res?.summary) setSummary(res.summary);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const l = suppliers.filter((s) =>
    s.name.toLowerCase().includes(q.toLowerCase())
  );
  const cur = suppliers.find((s) => s.id === selId) || null;

  const submitPayment = async () => {
    if (!cur || !Number(payAmount)) return;
    await apiFetch(`/accounts/suppliers/${cur.id}/pay`, {
      method: "POST",
      body: JSON.stringify({
        amount: Number(payAmount),
        note: payNote || undefined,
      }),
    }).catch(() => {});
    setPayOpen(false);
    setPayAmount("");
    setPayNote("");
    loadAccounts();
  };

  return (
    <div className="-m-3 md:-m-5">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-white px-3 py-4 md:px-5">
        <h1 className="text-lg font-bold md:text-2xl">
          {t("الحسابات / إدارة الديون")}
        </h1>
        <Inp
          className="hidden max-w-64 rounded-full border-0 bg-zinc-100 sm:block"
          placeholder={t("ابحث عن موردين...")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          type="button"
          onClick={loadAccounts}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-200"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      <div className="grid gap-5 p-3 md:grid-cols-[1fr_330px] md:p-5">
        <div className="grid min-w-0 content-start gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              icon={<TrendingDown size={14} />}
              a={t("إجمالي الديون")}
              b={"SDG " + n(summary.totalDebt)}
              c="text-danger"
            />
            <Stat
              icon={<TrendingDown size={14} />}
              a={t("إجمالي الرصيد الدائن")}
              b={"SDG " + n(summary.totalCredit)}
              c="text-green-600"
            />
            <Stat
              icon={<Users size={14} />}
              a={t("Total Suppliers")}
              b={String(summary.totalSuppliers)}
              c=""
            />
          </div>

          <Card className="min-h-80">
            <Tbl>
              <thead>
                <tr>
                  <Th>{t("اسم المورد")}</Th>
                  <Th>{t("جمالي المشتريات")}</Th>
                  <Th>{t("إجمالي المدفوع")}</Th>
                  <Th>{t("الرصيد")}</Th>
                  <Th>{t("الحالة")}</Th>
                </tr>
              </thead>
              <tbody>
                {l.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelId(s.id)}
                    className={cx(
                      "cursor-pointer",
                      selId === s.id && "bg-sky-50"
                    )}
                  >
                    <Td className="font-bold">{s.name}</Td>
                    <Td>{n(s.totalPurchases)}</Td>
                    <Td>{n(s.totalPaid)}</Td>
                    <Td>{n(s.balance)}</Td>
                    <Td
                      className={cx(
                        "text-center text-[11px] font-bold",
                        s.balanceStatus === "debt"
                          ? "bg-red-100 text-danger"
                          : "bg-emerald-100 text-emerald-700"
                      )}
                    >
                      {s.balanceStatus === "debt" ? t("Debt (Owe)") : "Settled"}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Tbl>
          </Card>
        </div>

        <Card className="md:min-h-[80vh]">
          <b className="text-zinc-500">{t("Supplier Details")}</b>
          {cur ? (
            <>
              <div className="my-4 flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-full bg-indigo-50">
                  <Users size={16} />
                </span>
                <b className="text-lg">{cur.name}</b>
              </div>
              <div className="grid gap-1.5 rounded-xl bg-zinc-50 p-3.5 text-[13px]">
                {[
                  ["الرصيد", cur.balance, "text-danger"],
                  ["إجمالي المشتريات", cur.totalPurchases, ""],
                  ["إجمالي المدفوع", cur.totalPaid, ""],
                ].map(([a, b, c]) => (
                  <div key={a as string} className="flex justify-between">
                    <span>{t(a as string)}</span>
                    <span className={c as string}>SDG {n(b as number)}</span>
                  </div>
                ))}
              </div>
              <Btn
                onClick={() => setPayOpen(true)}
                className="mb-5 mt-3.5 w-full bg-indigo-600 py-3"
              >
                {t("تسجيل دفعة")}
              </Btn>
              <b className="text-zinc-500">{t("الحركات")}</b>
              {cur.transactions.map((x) => (
                <div
                  key={x.id}
                  className={cx(
                    "my-3.5 flex justify-between border-e-[3px] pe-2",
                    x.type === "Payment" ? "border-green-600" : "border-danger"
                  )}
                >
                  <b
                    className={
                      x.type === "Payment" ? "text-green-600" : "text-danger"
                    }
                  >
                    SDG {n(Number(x.amount))}
                  </b>
                  <div className="text-start">
                    <b>{t(x.type)}</b>
                    <br />
                    <small className="text-zinc-400">
                      {new Date(x.transactionDate).toLocaleDateString()}
                    </small>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <p className="mt-6 text-zinc-500">{t("الحركات")}</p>
          )}
        </Card>
      </div>

      {payOpen && cur && (
        <Modal w={380} onClose={() => setPayOpen(false)}>
          <h3 className="mb-3 text-lg font-bold">
            {t("تسجيل دفعة")} — {cur.name}
          </h3>
          <Lbl>{t("المبلغ")}</Lbl>
          <Inp
            soft
            type="number"
            min={1}
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
          />
          <Lbl className="mt-3">{t("ملاحظة")}</Lbl>
          <Inp
            soft
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
          />
          <div className="mt-4 flex justify-end gap-2">
            <Btn v="link" onClick={() => setPayOpen(false)}>
              {t("إلغاء")}
            </Btn>
            <Btn onClick={submitPayment}>{t("حفظ")}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
