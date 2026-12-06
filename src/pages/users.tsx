import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import {
  ALL_PERMISSIONS,
  apiFetch,
  normalizePermissions,
  type AuthUser,
} from "../api";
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
  PageHead,
} from "../components/ui";

i18n.addResourceBundle(
  "en",
  "translation",
  {
    "الاسم الكامل": "Full Name",
    "كلمة المرور": "Password",
    القسم: "Section",
    "كل الأقسام": "All Sections",
    الصلاحيات: "Permissions",
    حفظ: "Save",
    إلغاء: "Cancel",
  },
  true,
  true
);

type FormState = {
  id: number | null;
  username: string;
  fullname: string;
  password: string;
  role: "admin" | "pharmacist" | "worker";
  section: string;
  permissions: string[];
};

const EMPTY_FORM: FormState = {
  id: null,
  username: "",
  fullname: "",
  password: "",
  role: "worker",
  section: "medical",
  permissions: ["sell"],
};

export default function Users() {
  const { t, i18n: i18nHook } = useTranslation();
  const isAr = i18nHook.language === "ar";

  const [users, setUsers] = useState<AuthUser[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadUsers = () => {
    apiFetch<{ success: boolean; data: AuthUser[] }>("/auth/users")
      .then((res) => {
        if (Array.isArray(res?.data)) setUsers(res.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setErr(null);
    setOpen(true);
  };

  const openEdit = (u: AuthUser) => {
    const secName = u.sections?.[0]?.name || "all";
    const perms = normalizePermissions(u.permissions);
    setForm({
      id: u.id,
      username: u.username,
      fullname: u.fullname || "",
      password: "",
      role: u.role,
      section: secName,
      permissions:
        u.role === "admin"
          ? ALL_PERMISSIONS.map((p) => p.key)
          : perms.length > 0
          ? perms
          : ["sell"],
    });
    setErr(null);
    setOpen(true);
  };

  const togglePerm = (key: string) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(key);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter((p) => p !== key)
          : [...prev.permissions, key],
      };
    });
  };

  const handleRoleChange = (role: "admin" | "pharmacist" | "worker") => {
    setForm((prev) => ({
      ...prev,
      role,
      permissions:
        role === "admin"
          ? ALL_PERMISSIONS.map((p) => p.key)
          : role === "pharmacist"
          ? ["sell", "medicines", "cosmetics", "paramedical", "inventory"]
          : ["sell"],
    }));
  };

  const submit = async () => {
    if (!form.username.trim() || (!form.id && !form.password)) {
      setErr("Username and password are required");
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const payload: Record<string, unknown> = {
        username: form.username.trim(),
        fullname: form.fullname.trim() || form.username.trim(),
        role: form.role,
        section: form.section,
        permissions: form.permissions,
      };
      if (form.password) payload.password = form.password;

      if (form.id) {
        await apiFetch(`/auth/users/${form.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/auth/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setOpen(false);
      loadUsers();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to save user");
    } finally {
      setSaving(false);
    }
  };

  const removeUser = async (id: number) => {
    if (!confirm(t("حذف هذا المستخدم؟"))) return;
    try {
      await apiFetch(`/auth/users/${id}`, { method: "DELETE" });
      loadUsers();
    } catch {
      // ignore
    }
  };

  return (
    <>
      <PageHead
        title={t("إدارة المستخدمين")}
        sub={t("إدارة مستخدمي النظام، كلمات المرور، وصلاحيات الوصول.")}
      >
        <Btn onClick={openCreate}>{t("إضافة مستخدم جديد")}</Btn>
      </PageHead>

      <Card className="md:min-h-[75vh]">
        <Tbl>
          <thead>
            <tr>
              <Th>{t("اسم المستخدم")}</Th>
              <Th>{t("الاسم الكامل")}</Th>
              <Th>{t("الصلاحية")}</Th>
              <Th>{t("القسم")}</Th>
              <Th>{t("الصلاحيات")}</Th>
              <Th>{t("الإجراءات")}</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((x) => {
              const permsList = normalizePermissions(x.permissions);
              return (
                <tr key={x.id}>
                  <Td className="font-bold">{x.username}</Td>
                  <Td>{x.fullname || "—"}</Td>
                  <Td>{x.role}</Td>
                  <Td>
                    {x.sections && x.sections.length > 0
                      ? x.sections.map((s) => s.name).join(", ")
                      : t("كل الأقسام")}
                  </Td>
                  <Td className="max-w-xs truncate text-xs text-zinc-500">
                    {x.role === "admin"
                      ? "All"
                      : permsList.join(", ") || "sell"}
                  </Td>
                  <Td>
                    <div className="flex gap-2">
                      <Btn
                        v="teal"
                        sm
                        className="font-normal"
                        onClick={() => openEdit(x)}
                      >
                        {t("تعديل")}
                      </Btn>
                      <Btn
                        v="red"
                        sm
                        onClick={() => removeUser(x.id)}
                      >
                        {t("حذف")}
                      </Btn>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Tbl>
      </Card>

      {open && (
        <Modal w={580} onClose={() => setOpen(false)}>
          <h3 className="mb-4 text-lg font-bold">
            {form.id ? t("تعديل") : t("إضافة مستخدم جديد")}
          </h3>
          {err && (
            <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {err}
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Lbl>{t("اسم المستخدم")}</Lbl>
              <Inp
                soft
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div>
              <Lbl>{t("الاسم الكامل")}</Lbl>
              <Inp
                soft
                value={form.fullname}
                onChange={(e) => setForm({ ...form, fullname: e.target.value })}
              />
            </div>
            <div>
              <Lbl>
                {t("كلمة المرور")} {form.id ? "(optional)" : ""}
              </Lbl>
              <Inp
                soft
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div>
              <Lbl>{t("الصلاحية")}</Lbl>
              <Sel
                soft
                value={form.role}
                onChange={(e) =>
                  handleRoleChange(
                    e.target.value as "admin" | "pharmacist" | "worker"
                  )
                }
              >
                <option value="worker">worker</option>
                <option value="pharmacist">pharmacist</option>
                <option value="admin">admin</option>
              </Sel>
            </div>
          </div>

          <div className="mt-3">
            <Lbl>{t("القسم")}</Lbl>
            <Sel
              soft
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
            >
              <option value="medical">Medical (الأدوية)</option>
              <option value="cosmetic">Cosmetic (مستحضرات التجميل)</option>
              <option value="paramedical">
                Paramedical (المستلزمات شبه الطبية)
              </option>
              <option value="all">{t("كل الأقسام")}</option>
            </Sel>
          </div>

          <div className="mt-4">
            <Lbl>{t("الصلاحيات")}</Lbl>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-zinc-50 p-3 sm:grid-cols-3">
              {ALL_PERMISSIONS.map((perm) => {
                const checked =
                  form.role === "admin" || form.permissions.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className="flex cursor-pointer items-center gap-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={form.role === "admin"}
                      onChange={() => togglePerm(perm.key)}
                    />
                    <span>{isAr ? perm.labelAr : perm.labelEn}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <Btn v="link" onClick={() => setOpen(false)}>
              {t("إلغاء")}
            </Btn>
            <Btn onClick={submit} disabled={saving}>
              {saving ? "..." : t("حفظ")}
            </Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
