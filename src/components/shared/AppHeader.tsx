import { Logo } from "@/components/shared/Logo";
import { Icon } from "@/components/ui/Icon";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import type { Page } from "@/routes/paths";

export function AppHeader({ page }: { page: Page }) {
  const changePage = usePageNavigation();
  return (
    <header className="app-header">
      <Logo />
      <nav aria-label="Trip navigation">
        <button
          className={page === "workspace" ? "active" : ""}
          aria-current={page === "workspace" ? "page" : undefined}
          onClick={() => changePage("workspace")}
        >
          <Icon name="map" size={17} /> Map
        </button>
        <button
          className={page === "itinerary" ? "active" : ""}
          aria-current={page === "itinerary" ? "page" : undefined}
          onClick={() => changePage("itinerary")}
        >
          <Icon name="calendar" size={17} /> Itinerary
        </button>
      </nav>
      <div className="app-trip">
        <span>Current trip</span>
        <strong>Paris · May 14–17</strong>
      </div>
      <span className="user-avatar grid place-items-center" aria-label="Sample profile">
        JD
      </span>
    </header>
  );
}
