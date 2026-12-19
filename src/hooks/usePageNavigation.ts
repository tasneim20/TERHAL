import { useNavigate } from "react-router";
import { pagePath, type Page } from "@/routes/paths";
import type { Spot } from "@/types/journey";

export function usePageNavigation() {
  const navigate = useNavigate();
  return (page: Page, spot?: Spot) => void navigate(pagePath(page, spot?.id));
}
