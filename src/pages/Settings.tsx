import { useState, useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { apiFetch } from "../api";
import { Btn, Card, Inp, Sel, Lbl, cx } from "../components/ui";

i18n.addResourceBundle(
  "en",
  "translation",
  {
    "العملة وسعر الصرف": "Currency & Exchange Rate",
    "سعر الدولار مقابل الجنيه (SDG)": "USD Exchange Rate (SDG)",
    "يُستخدم تلقائياً لتحويل أسعار الأقسام المسعّرة بالدولار (USD) إلى الجنيه السوداني (SDG).":
      "Automatically converts USD-priced section products to SDG.",
    "حفظ الإعدادات": "Save Settings",
    "تم حفظ الإعدادات بنجاح": "Settings saved successfully",
    "تم إنشاء النسخة الاحتياطية على الخادم": "Backup created on server",
    "تمت استعادة قاعدة البيانات بنجاح": "Database restored successfully",
  },
  true,
  true
);

const Sw = ({ on, set }: { on: boolean; set: (v: boolean) => void }) => (
  <button
    type="button"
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

type BackupItem = {
  filename: string;
  path: string;
  size: number;
  createdAt: string;
};

export default function Settings() {
  const { t } = useTranslation();
  const [s, setS] = useState({
    name: "pharmaPro",
    phone: "",
    addr: "General",
    profit: 20,
    usdPrice: 2500,
    neg: false,
    w: 80,
    h: 200,
    info: true,
  });
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [selectedBackup, setSelectedBackup] = useState("");
  const [saving, setSaving] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const set = (k: string, v: unknown) => setS((prev) => ({ ...prev, [k]: v }));

  const loadBackups = () => {
    apiFetch<{ success: boolean; data: BackupItem[] }>("/settings/backups")
      .then((res) => {
        if (Array.isArray(res?.data)) {
          setBackups(res.data);
          if (res.data[0]?.filename) {
            setSelectedBackup(res.data[0].filename);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    apiFetch<{
      success: boolean;
      data: {
        pharmaName?: string;
        phone?: string;
        address?: string;
        percentage?: number | string;
        usdPrice?: number | string;
        allowNegativeStock?: boolean;
        receiptWidth?: number;
        receiptHeight?: number;
        printPharmacyInfo?: boolean;
      };
    }>("/settings")
      .then((res) => {
        if (!res?.data) return;
        const d = res.data;
        setS({
          name: d.pharmaName ?? "pharmaPro",
          phone: d.phone ?? "",
          addr: d.address ?? "General",
          profit: Number(d.percentage ?? 20),
          usdPrice: Number(d.usdPrice ?? 2500),
          neg: Boolean(d.allowNegativeStock),
          w: Number(d.receiptWidth ?? 80),
          h: Number(d.receiptHeight ?? 200),
          info:
            d.printPharmacyInfo !== undefined
              ? Boolean(d.printPharmacyInfo)
              : true,
        });
      })
      .catch(() => {});

    loadBackups();
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{
        success: boolean;
        recalculatedProducts?: number;
      }>("/settings", {
        method: "PUT",
        body: JSON.stringify({
          pharmaName: s.name,
          phone: s.phone,
          address: s.addr,
          percentage: Number(s.profit),
          usdPrice: Number(s.usdPrice),
          allowNegativeStock: s.neg,
          receiptWidth: Number(s.w),
          receiptHeight: Number(s.h),
          printPharmacyInfo: s.info,
        }),
      });
      const extra =
        res.recalculatedProducts && res.recalculatedProducts > 0
          ? ` (${res.recalculatedProducts})`
          : "";
      setStatusMsg({
        ok: true,
        text: t("تم حفظ الإعدادات بنجاح") + extra,
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to save settings",
      });
    } finally {
      setSaving(false);
    }
  };

  const createServerBackup = async () => {
    setBackupBusy(true);
    setStatusMsg(null);
    try {
      await apiFetch("/settings/backup", { method: "POST" });
      loadBackups();
      setStatusMsg({
        ok: true,
        text: t("تم إنشاء النسخة الاحتياطية على الخادم"),
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Backup failed",
      });
    } finally {
      setBackupBusy(false);
    }
  };

  const restoreServerBackup = async () => {
    if (!backups.length) return;
    setBackupBusy(true);
    setStatusMsg(null);
    try {
      await apiFetch("/settings/restore", {
        method: "POST",
        body: JSON.stringify({ filename: selectedBackup || backups[0].filename }),
      });
      setStatusMsg({
        ok: true,
        text: t("تمت استعادة قاعدة البيانات بنجاح"),
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Restore failed",
      });
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <div className="-m-3 md:-m-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-5 md:px-10 md:py-6">
        <div>
          <h1 className="text-xl font-bold md:text-2xl">{t("الإعدادات")}</h1>
          <p className="mt-1 text-zinc-500">
            {t("خصص طريقة عمل الصيدلية والفواتير")}
          </p>
        </div>
        <Btn onClick={saveSettings} disabled={saving}>
          {saving ? "..." : t("حفظ الإعدادات")}
        </Btn>
      </div>

      <div className="mx-auto my-5 grid max-w-3xl gap-5 px-3 md:px-1">
        {statusMsg && (
          <div
            className={cx(
              "rounded-xl px-4 py-3 text-sm font-medium",
              statusMsg.ok
                ? "bg-emerald-50 text-emerald-800"
                : "bg-red-50 text-red-700"
            )}
          >
            {statusMsg.text}
          </div>
        )}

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

        <Sec title={t("العملة وسعر الصرف")}>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="w-56">
              <Lbl>{t("سعر الدولار مقابل الجنيه (SDG)")}</Lbl>
              <Inp
                soft
                type="number"
                min={1}
                step="any"
                value={s.usdPrice}
                onChange={(e) => set("usdPrice", +e.target.value)}
              />
            </div>
            <small className="min-w-52 flex-1 text-zinc-500">
              {t(
                "يُستخدم تلقائياً لتحويل أسعار الأقسام المسعّرة بالدولار (USD) إلى الجنيه السوداني (SDG)."
              )}
            </small>
          </div>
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
            {backups.length > 0
              ? `${backups.length} server backup(s) available`
              : t("No backup created yet.")}
          </p>
          {backups.length > 0 && (
            <div className="mb-4">
              <Lbl>{t("مكان النسخة الأخيرة")}</Lbl>
              <Sel
                soft
                value={selectedBackup}
                onChange={(e) => setSelectedBackup(e.target.value)}
              >
                {backups.map((b) => (
                  <option key={b.filename} value={b.filename}>
                    {b.filename} ({new Date(b.createdAt).toLocaleString()})
                  </option>
                ))}
              </Sel>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Btn
              v="gray"
              disabled={backupBusy}
              onClick={createServerBackup}
              className="bg-teal-50 font-normal text-teal-800"
            >
              {backupBusy ? "..." : t("إنشاء نسخة الآن")}
            </Btn>
            <Btn
              v="gray"
              disabled={backupBusy || backups.length === 0}
              onClick={restoreServerBackup}
              className="bg-teal-50 font-normal text-teal-800"
            >
              {t("استعادة قاعدة البيانات")}
            </Btn>
          </div>
        </Sec>
      </div>
    </div>
  );
}
