import { useState } from "react";
import { useTranslation } from "react-i18next";
import { users as seed } from "../data";
import { Btn, Card, Tbl, Th, Td, PageHead } from "../components/ui";
export default function Users() {
  const { t } = useTranslation();
  const [u, setU] = useState(seed);
  return (
    <>
      <PageHead
        title={t("إدارة المستخدمين")}
        sub={t("إدارة مستخدمي النظام، كلمات المرور، وصلاحيات الوصول.")}
      >
        <Btn
          onClick={() => {
            const n = prompt(t("اسم المستخدم"));
            if (n) setU([...u, { name: n, role: "Worker" }]);
          }}
        >
          {t("إضافة مستخدم جديد")}
        </Btn>
      </PageHead>
      <Card className="md:min-h-[75vh]">
        <Tbl>
          <thead>
            <tr>
              <Th>{t("اسم المستخدم")}</Th>
              <Th>{t("الصلاحية")}</Th>
              <Th>{t("الإجراءات")}</Th>
            </tr>
          </thead>
          <tbody>
            {u.map((x) => (
              <tr key={x.name}>
                <Td>{x.name}</Td>
                <Td>{x.role}</Td>
                <Td>
                  <div className="flex gap-2">
                    <Btn v="teal" sm className="font-normal">
                      {t("تعديل")}
                    </Btn>
                    <Btn
                      v="red"
                      sm
                      onClick={() => setU(u.filter((y) => y !== x))}
                    >
                      {t("حذف")}
                    </Btn>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Tbl>
      </Card>
    </>
  );
}
