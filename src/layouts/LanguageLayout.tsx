import { Navigate, Outlet, useLocation, useParams } from "react-router";
import { initialLanguage, isLanguage, LanguageProvider } from "@/i18n/LanguageProvider";
import { JourneyProvider } from "@/store/journey";

/**
 * Every page is read under a language, named in the address. An address that
 * names none, such as a link saved before this, keeps its page and gains the
 * reader's own language.
 */
export function LanguageLayout() {
  const { language } = useParams();
  const { pathname, search } = useLocation();

  if (!isLanguage(language)) {
    return <Navigate to={`/${initialLanguage()}${pathname}${search}`} replace />;
  }

  return (
    <LanguageProvider language={language}>
      <JourneyProvider>
        <Outlet />
      </JourneyProvider>
    </LanguageProvider>
  );
}

/** A bare address, or one we do not serve, lands on the reader's own home. */
export function LanguageHome() {
  const { language } = useParams();
  return <Navigate to={`/${isLanguage(language) ? language : initialLanguage()}`} replace />;
}
