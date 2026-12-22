import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { JourneyProvider } from "@/store/journey";
import { LanguageProvider } from "@/i18n/LanguageProvider";

export function RootLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <LanguageProvider>
      <JourneyProvider>
        <Outlet />
      </JourneyProvider>
    </LanguageProvider>
  );
}
