import { Logo } from "@/components/shared/Logo";
import { Icon } from "@/components/ui/Icon";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { useJourney } from "@/hooks/useJourney";
import { tripDates, tripLength } from "@/features/itinerary/schedule";
import type { Page } from "@/routes/paths";

export function AppHeader({ page }: { page: Page }) {
  const { trip, trips, currentId } = useJourney();
  const changePage = usePageNavigation();
  const name = trips.find(({ id }) => id === currentId)?.name;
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
        <button
          className={page === "trips" ? "active" : ""}
          aria-current={page === "trips" ? "page" : undefined}
          onClick={() => changePage("trips")}
        >
          <Icon name="layers" size={17} /> Trips
        </button>
      </nav>
      <button className="app-trip" onClick={() => changePage("trips")} aria-label="Switch trip">
        <span>Current trip</span>
        <strong dir="auto">
          {name || trip.city} · {tripDates(trip) ?? tripLength(trip)}
        </strong>
      </button>
      <span className="user-avatar grid place-items-center" aria-label="Sample profile">
        JD
      </span>
    </header>
  );
}
