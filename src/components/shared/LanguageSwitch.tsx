import { useLanguage } from "@/hooks/useLanguage";

/** Switches between the two languages, showing the one you would move to. */
export function LanguageSwitch({ className = "language-switch" }: { className?: string }) {
  const { language, setLanguage, text } = useLanguage();
  const next = language === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      className={className}
      lang={next}
      title={text.nav.language}
      aria-label={text.nav.language}
      onClick={() => setLanguage(next)}
    >
      {text.nav.switchTo}
    </button>
  );
}
