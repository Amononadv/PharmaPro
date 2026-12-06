import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  apiFetch,
  setAuthSession,
  type AuthUser,
  type ActiveShift,
} from "../api";
import LangSwitch from "../components/LangSwitch";
import { Btn, Inp, Lbl } from "../components/ui";

export default function Login({
  onLogin,
}: {
  onLogin: (user: AuthUser) => void;
}) {
  const { t } = useTranslation();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    if (!u.trim() || !p) {
      setErr("Username and password are required");
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      const res = await apiFetch<{
        success: boolean;
        token: string;
        user: AuthUser;
        activeShift?: ActiveShift | null;
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: u.trim(), password: p }),
      });
      setAuthSession(res.token, res.user, res.activeShift);
      onLogin(res.user);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center p-3">
      <div className="fixed end-3 top-3">
        <LangSwitch />
      </div>
      <div className="min-h-[440px] w-full max-w-[380px] rounded-3xl bg-white p-6 shadow-xl md:p-8">
        <h2 className="text-center text-2xl font-bold">{t("Welcome Back")}</h2>
        <p className="my-5 text-center text-zinc-500">
          {t("Sign in to your pharmacy account")}
        </p>
        {err && (
          <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {err}
          </div>
        )}
        <Lbl className="font-bold text-zinc-700">{t("Username")}</Lbl>
        <Inp
          value={u}
          onChange={(e) => setU(e.target.value)}
          placeholder={t("Enter username")}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <Lbl className="mt-4 font-bold text-zinc-700">{t("Password")}</Lbl>
        <Inp
          type="password"
          value={p}
          onChange={(e) => setP(e.target.value)}
          placeholder={t("Enter password")}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <Btn
          className="mt-6 w-full rounded-xl py-3.5"
          disabled={loading}
          onClick={submit}
        >
          {loading ? "..." : t("Login")}
        </Btn>
      </div>
    </div>
  );
}
