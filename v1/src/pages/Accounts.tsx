import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, Users, TrendingDown } from "lucide-react";
import { suppliers } from "../data";
import { Btn, Card, Inp, Tbl, Th, Td, cx } from "../components/ui";
const n = (x: number) => x.toLocaleString("en-US");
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
export default function Accounts() {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const l = suppliers.filter((s) => s.name.includes(q));
  const cur = suppliers.find((s) => s.name === sel);
  const debt = suppliers.reduce((s, x) => s + x.total - x.paid, 0);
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
        <button className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-200">
          <RotateCcw size={15} />
        </button>
      </div>
      <div className="grid gap-5 p-3 md:grid-cols-[1fr_330px] md:p-5">
        <div className="grid min-w-0 content-start gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              icon={<TrendingDown size={14} />}
              a={t("إجمالي الديون")}
              b={"SDG " + n(debt)}
              c="text-danger"
            />
            <Stat
              icon={<TrendingDown size={14} />}
              a={t("إجمالي الرصيد الدائن")}
              b="SDG 0"
              c="text-green-600"
            />
            <Stat
              icon={<Users size={14} />}
              a={t("Total Suppliers")}
              b={String(suppliers.length)}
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
                    key={s.name}
                    onClick={() => setSel(s.name)}
                    className={cx(
                      "cursor-pointer",
                      sel === s.name && "bg-sky-400"
                    )}
                  >
                    <Td>{s.name}</Td>
                    <Td>{n(s.total)}</Td>
                    <Td>{n(s.paid)}</Td>
                    <Td>{n(s.total - s.paid)}</Td>
                    <Td className="bg-red-100 text-center text-[11px] font-bold text-danger">
                      {t("Debt (Owe)")}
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
                  ["الرصيد", cur.total - cur.paid, "text-danger"],
                  ["إجمالي المشتريات", cur.total, ""],
                  ["إجمالي المدفوع", cur.paid, ""],
                ].map(([a, b, c]) => (
                  <div key={a as string} className="flex justify-between">
                    <span>{t(a as string)}</span>
                    <span className={c as string}>SDG {n(b as number)}</span>
                  </div>
                ))}
              </div>
              <Btn className="mb-5 mt-3.5 w-full bg-indigo-600 py-3">
                {t("تسجيل دفعة")}
              </Btn>
              <b className="text-zinc-500">{t("الحركات")}</b>
              {cur.tx.map((x, i) => (
                <div
                  key={i}
                  className={cx(
                    "my-3.5 flex justify-between border-e-[3px] pe-2",
                    x.t === "Payment" ? "border-green-600" : "border-danger"
                  )}
                >
                  <b
                    className={
                      x.t === "Payment" ? "text-green-600" : "text-danger"
                    }
                  >
                    SDG {n(x.a)}
                  </b>
                  <div className="text-start">
                    <b>{t(x.t)}</b>
                    <br />
                    <small className="text-zinc-400">{x.d}</small>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <p className="mt-6 text-zinc-500">{t("الحركات")}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
