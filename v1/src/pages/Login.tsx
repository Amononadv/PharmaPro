import { useState } from "react";
import { useTranslation } from "react-i18next";
import LangSwitch from "../components/LangSwitch";
import { Btn, Inp, Lbl } from "../components/ui";
export default function Login({ onLogin }: { onLogin: () => void }) {
  const { t } = useTranslation();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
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
        <Lbl className="font-bold text-zinc-700">{t("Username")}</Lbl>
        <Inp
          value={u}
          onChange={(e) => setU(e.target.value)}
          placeholder={t("Enter username")}
        />
        <Lbl className="mt-4 font-bold text-zinc-700">{t("Password")}</Lbl>
        <Inp
          type="password"
          value={p}
          onChange={(e) => setP(e.target.value)}
          placeholder={t("Enter password")}
        />
        <Btn className="mt-6 w-full rounded-xl py-3.5" onClick={onLogin}>
          {t("Login")}
        </Btn>
      </div>
    </div>
  );
}
