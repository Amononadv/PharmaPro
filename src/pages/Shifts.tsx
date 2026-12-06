import { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { apiFetch } from "../api";
import { Btn, Card, Inp, Tbl, Th, Td } from "../components/ui";

type ShiftRow = {
  id: number;
  start: string;
  end: string | null;
  period: string | null;
  status: "open" | "closed";
  openingCash: number;
  closingCash: number | null;
  user?: {
    id: number;
    username: string;
    fullname?: string;
    role: string;
  };
};

export default function Shifts() {
  const { t } = useTranslation();
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const loadShifts = (f = from, tDate = to) => {
    const params = new URLSearchParams();
    if (f) params.set("from", f);
    if (tDate) params.set("to", tDate);
    const qs = params.toString() ? `?${params.toString()}` : "";
    apiFetch<{ success: boolean; data: ShiftRow[] }>(`/shifts${qs}`)
      .then((res) => {
        if (Array.isArray(res?.data)) setShifts(res.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadShifts();
  }, []);

  return (
    <>
      <Card className="mb-5">
        <div className="mb-1.5 flex items-center gap-2">
          <Clock size={18} className="text-amber-500" />
          <h2 className="text-lg font-medium">{t("سجل الورديات")}</h2>
        </div>
        <p className="mb-3 text-xs text-zinc-400">
          {t("عرض كل الورديات المسجلة مع وقت البداية والنهاية والمدة.")}
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-zinc-500">{t("من")}</span>
          <Inp
            soft
            type="date"
            className="w-44"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <span className="text-zinc-500">{t("إلى")}</span>
          <Inp
            soft
            type="date"
            className="w-44"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <Btn v="blue" onClick={() => loadShifts(from, to)}>
            {t("تطبيق الفلتر")}
          </Btn>
          <Btn
            v="dark"
            onClick={() => {
              setFrom("");
              setTo("");
              loadShifts("", "");
            }}
          >
            {t("إعادة ضبط")}
          </Btn>
        </div>
      </Card>

      {shifts.length === 0 ? (
        <p className="mt-20 text-center italic text-zinc-500">
          {t("لا توجد ورديات مسجلة.")}
        </p>
      ) : (
        <Card>
          <Tbl>
            <thead>
              <tr>
                <Th>#</Th>
                <Th>{t("اسم المستخدم")}</Th>
                <Th>{t("البداية")}</Th>
                <Th>{t("النهاية")}</Th>
                <Th>{t("المدة")}</Th>
                <Th>{t("الحالة")}</Th>
              </tr>
            </thead>
            <tbody>
              {shifts.map((s) => (
                <tr key={s.id}>
                  <Td>{s.id}</Td>
                  <Td className="font-bold">
                    {s.user?.fullname || s.user?.username || "—"}
                  </Td>
                  <Td>{new Date(s.start).toLocaleString()}</Td>
                  <Td>{s.end ? new Date(s.end).toLocaleString() : "—"}</Td>
                  <Td>{s.period || "Active"}</Td>
                  <Td>
                    <span
                      className={
                        s.status === "open"
                          ? "rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700"
                          : "rounded bg-zinc-200 px-2 py-0.5 text-xs text-zinc-700"
                      }
                    >
                      {s.status}
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Tbl>
        </Card>
      )}
    </>
  );
}
