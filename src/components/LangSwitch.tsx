import {Languages} from "lucide-react";import i18n from "../i18n";import {Btn} from "./ui";
export default function LangSwitch(){
  const ar=i18n.language==="ar";
  return <Btn v="light" sm className="inline-flex items-center gap-1.5" onClick={()=>i18n.changeLanguage(ar?"en":"ar")}><Languages size={14}/>{ar?"English":"العربية"}</Btn>;
}
