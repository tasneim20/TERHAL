import { useNavigate } from "react-router";
import { useLanguage } from "@/hooks/useLanguage";
import { pagePath, type Page } from "@/routes/paths";
import type { Spot } from "@/types/journey";

export function usePageNavigation() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  return (page: Page, spot?: Spot) => void navigate(pagePath(language, page, spot?.id));
}
