import { useContext } from "react";
import { LanguageContext } from "@/i18n/LanguageProvider";

/** The active language, its dictionary, and the way to change it. */
export function useLanguage() {
  const language = useContext(LanguageContext);
  if (!language) throw new Error("Language context is missing");
  return language;
}
