import { Logo } from "@/components/shared/Logo";
import { LanguageSwitch } from "@/components/shared/LanguageSwitch";
import { Icon } from "@/components/ui/Icon";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { tripDates, tripLength } from "@/features/itinerary/schedule";
import type { Page } from "@/routes/paths";

export function AppHeader({ page }: { page: Page }) {
  const { trip, trips, currentId } = useJourney();
  const { text } = useLanguage();
  const changePage = usePageNavigation();
  const name = trips.find(({ id }) => id === currentId)?.name;
  return (
    <header className="app-header">
      <Logo />
      <nav aria-label={text.header.tripNavigation}>
        <button
          className={page === "workspace" ? "active" : ""}
          aria-current={page === "workspace" ? "page" : undefined}
          onClick={() => changePage("workspace")}
        >
          <Icon name="map" size={17} /> {text.header.map}
        </button>
        <button
          className={page === "itinerary" ? "active" : ""}
          aria-current={page === "itinerary" ? "page" : undefined}
          onClick={() => changePage("itinerary")}
        >
          <Icon name="calendar" size={17} /> {text.header.itinerary}
        </button>
        <button
          className={page === "trips" ? "active" : ""}
          aria-current={page === "trips" ? "page" : undefined}
          onClick={() => changePage("trips")}
        >
          <Icon name="layers" size={17} /> {text.header.trips}
        </button>
      </nav>
      <button className="app-trip" onClick={() => changePage("trips")} aria-label={text.header.switchTrip}>
        <span>{text.header.currentTrip}</span>
        <strong dir="auto">
          {name || trip.city} · {tripDates(trip, text.locale) ?? tripLength(trip, text)}
        </strong>
      </button>
      <LanguageSwitch />
      <span className="user-avatar grid place-items-center" aria-label={text.header.profile}>
        JD
      </span>
    </header>
  );
}
