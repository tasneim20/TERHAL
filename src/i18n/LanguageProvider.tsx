import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ar } from "./ar";
import { en, type Dictionary } from "./en";

export type Language = "en" | "ar";

const dictionaries: Record<Language, Dictionary> = { en, ar };
export const languages = Object.keys(dictionaries) as Language[];

const STORAGE_KEY = "terhal.language";

export interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
  /** The active dictionary, read as `text.trips.planNew`. */
  text: Dictionary;
  dir: "ltr" | "rtl";
}

export const LanguageContext = createContext<LanguageState | null>(null);

export function isLanguage(value: unknown): value is Language {
  return languages.includes(value as Language);
}

/** The saved choice, else the first browser language we speak, else English. */
function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLanguage(saved)) return saved;
  } catch {
    // Storage can be blocked; fall through to the browser's own languages.
  }
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of preferred) {
    const base = tag?.split("-")[0];
    if (isLanguage(base)) return base;
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setStoredLanguage] = useState<Language>(initialLanguage);
  const dir: LanguageState["dir"] = language === "ar" ? "rtl" : "ltr";

  // The document carries the language, so the browser picks fonts, hyphenation
  // and direction for everything, including text we did not wrap ourselves.
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  const setLanguage = useCallback((next: Language) => {
    setStoredLanguage(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still holds for this tab.
    }
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage, text: dictionaries[language], dir }),
    [language, setLanguage, dir],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
