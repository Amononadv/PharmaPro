import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Btn, Card } from "../components/ui";
const D = () => {
  const { t } = useTranslation();
  return (
    <div className="flex w-full max-w-[300px] overflow-hidden rounded border border-zinc-600 bg-white">
      {["day", "month", "year"].map((p) => (
        <input
          key={p}
          placeholder={t(p)}
          className="min-w-0 flex-1 border-s border-zinc-300 p-1.5 text-center first:border-s-0"
        />
      ))}
    </div>
  );
};
export default function Shifts() {
  const { t } = useTranslation();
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
          <D />
          <span className="text-zinc-500">{t("إلى")}</span>
          <D />
          <Btn v="blue">{t("تطبيق الفلتر")}</Btn>
          <Btn v="dark">{t("إعادة ضبط")}</Btn>
        </div>
      </Card>
      <p className="mt-32 text-center italic">{t("لا توجد ورديات مسجلة.")}</p>
    </>
  );
}
