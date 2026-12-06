import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { Btn, Card, Inp, Sel, Lbl, cx } from "../components/ui";
const Sw = ({ on, set }: { on: boolean; set: (v: boolean) => void }) => (
  <button
    onClick={() => set(!on)}
    className={cx(
      "relative h-[22px] w-10 shrink-0 rounded-full border",
      on ? "border-blue-600 bg-blue-600" : "border-zinc-800 bg-white"
    )}
  >
    <span
      className={cx(
        "absolute top-1 size-3 rounded-full",
        on ? "start-[22px] bg-white" : "start-1 bg-zinc-900"
      )}
    />
  </button>
);
const Opt = ({
  t,
  d,
  on,
  set,
}: {
  t: string;
  d: string;
  on: boolean;
  set: (v: boolean) => void;
}) => (
  <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3.5">
    <Sw on={on} set={set} />
    <div className="text-start">
      <b>{t}</b>
      <br />
      <small className="text-zinc-500">{d}</small>
    </div>
  </div>
);
const Sec = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card className="p-4 md:p-5">
    <h3 className="mb-3.5 text-lg text-teal-900">{title}</h3>
    {children}
  </Card>
);
export default function Settings() {
  const { t } = useTranslation();
  const [s, setS] = useState({
    name: "younis",
    phone: "032165",
    addr: "omdurman",
    profit: 20,
    neg: false,
    w: 80,
    h: 200,
    info: true,
  });
  const set = (k: string, v: unknown) => setS({ ...s, [k]: v });
  return (
    <div className="-m-3 md:-m-5">
      <div className="border-b border-line px-4 py-5 md:px-10 md:py-6">
        <h1 className="text-xl font-bold md:text-2xl">{t("الإعدادات")}</h1>
        <p className="mt-1 text-zinc-500">
          {t("خصص طريقة عمل الصيدلية والفواتير")}
        </p>
      </div>
      <div className="mx-auto my-5 grid max-w-3xl gap-5 px-3 md:px-1">
        <Sec title={t("عام")}>
          <div className="grid gap-3.5 md:grid-cols-2">
            <div>
              <Lbl>{t("اسم الصيدلية")}</Lbl>
              <Inp
                soft
                value={s.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </div>
            <div>
              <Lbl>{t("رقم الهاتف")}</Lbl>
              <Inp
                soft
                value={s.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </div>
          </div>
          <Lbl className="mt-3.5">{t("العنوان")}</Lbl>
          <Inp
            soft
            value={s.addr}
            onChange={(e) => set("addr", e.target.value)}
          />
          <Lbl className="mt-3.5">{t("لغة التطبيق")}</Lbl>
          <Sel
            soft
            className="w-40"
            value={i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
          >
            <option value="ar">العربية / Arabic</option>
            <option value="en">English</option>
          </Sel>
        </Sec>
        <Sec title={t("المبيعات")}>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="w-56">
              <Lbl>{t("نسبة الربح الافتراضية %")}</Lbl>
              <Inp
                soft
                type="number"
                value={s.profit}
                onChange={(e) => set("profit", +e.target.value)}
              />
            </div>
            <small className="text-zinc-500">
              {t("تُستخدم تلقائياً عند إضافة صنف جديد إلى المشتريات.")}
            </small>
          </div>
          <Opt
            t={t("السماح بالبيع عند نفاد المخزون")}
            d={t(
              "عند التفعيل يمكن إضافة الصنف إلى فاتورة البيع حتى تكون كميته صفراً."
            )}
            on={s.neg}
            set={(v) => set("neg", v)}
          />
        </Sec>
        <Sec title={t("الطباعة")}>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-36">
              <Lbl>{t("عرض الإيصال (مم)")}</Lbl>
              <Inp
                soft
                type="number"
                value={s.w}
                onChange={(e) => set("w", +e.target.value)}
              />
            </div>
            <div className="w-36">
              <Lbl>{t("ارتفاع الإيصال (مم)")}</Lbl>
              <Inp
                soft
                type="number"
                value={s.h}
                onChange={(e) => set("h", +e.target.value)}
              />
            </div>
            <small className="min-w-48 flex-1 text-zinc-500">
              {t(
                "غيّر المقاس إذا كان الإيصال لا يتوافق مع الطابعة. المقاس الافتراضي 80 × 200 مم."
              )}
            </small>
          </div>
          <Opt
            t={t("طباعة معلومات الصيدلية على الإيصال")}
            d={t("يطبع الاسم والعنوان ورقم الهاتف أعلى الإيصال.")}
            on={s.info}
            set={(v) => set("info", v)}
          />
        </Sec>
        <Sec title={t("قاعدة البيانات")}>
          <p className="mb-3 text-xs text-zinc-600">
            {t(
              "يُنشأ نسخ احتياطي تلقائياً بعد كل 6 مرات تشغيل للتطبيق، وليس حسب تاريخ الجهاز."
            )}
          </p>
          <p className="mb-3 text-xs">{t("No backup created yet.")}</p>
          <b className="text-xs">{t("مكان النسخة الأخيرة")}</b>
          <p
            dir="ltr"
            className="my-1.5 mb-4 break-all text-start text-[11px] text-zinc-600"
          >
            C:\Users\younis\AppData\Local\PharmacyApplications11\Backups\pharmacy-backup.db
          </p>
          <div className="flex flex-wrap gap-3">
            <Btn v="gray" className="bg-teal-50 font-normal text-teal-800">
              {t("إنشاء نسخة الآن")}
            </Btn>
            <Btn v="gray" className="bg-teal-50 font-normal text-teal-800">
              {t("استعادة قاعدة البيانات")}
            </Btn>
          </div>
        </Sec>
      </div>
    </div>
  );
}
