import { createContext, useCallback, useEffect, useMemo, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { swapLanguage } from "@/routes/paths";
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
export function initialLanguage(): Language {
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

export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  const navigate = useNavigate();
  const dir: LanguageState["dir"] = language === "ar" ? "rtl" : "ltr";

  // The address names the language, so the choice survives a shared link.
  // Storage only answers for a visitor who arrives without one.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // The address still carries the language.
    }
  }, [language]);

  // The document carries the language, so the browser picks fonts, hyphenation
  // and direction for everything, including text we did not wrap ourselves.
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  // Read the address as it stands when the language changes, not as it stood
  // when this function was made. Opening a trip written in the other language
  // moves the reader and changes the language in the same breath; with a
  // remembered address the second move wrote over the first, and the reader
  // was left on the page they had just left.
  const setLanguage = useCallback(
    (next: Language) => {
      const { pathname: at, search: query } = window.location;
      navigate(swapLanguage(at, next) + query, { replace: true });
    },
    [navigate],
  );

  const value = useMemo(
    () => ({ language, setLanguage, text: dictionaries[language], dir }),
    [language, setLanguage, dir],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
