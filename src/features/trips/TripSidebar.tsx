import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { layerData, layers } from "@/features/destinations/catalog";
import { dayOfStop, stopsInView, tripDates, tripLength } from "@/features/itinerary/schedule";

export function TripSidebar({ open }: { open: boolean }) {
  const { trip, plan, layer, day, selectDay, visible, selected, setSelected, selectLayer, saved } = useJourney();
  const changePage = usePageNavigation();
  const { text } = useLanguage();
  // Counted the way the list is filtered, so a tab never promises stops the
  // day being read does not hold.
  const inLayer = (key: typeof layer) => stopsInView(trip, plan, key, day);
  const dayOf = (id: string) => dayOfStop(plan, id);
  const days = trip.days.map((_, index) => index + 1);
  return (
        <aside id="workspace-layers" aria-label={text.workspace.sidebarLabel} className={`trip-sidebar ${open ? "layers-open" : ""}`}>
          <div className="trip-title">
            <div>
              <span>{text.workspace.yourJourney}</span>
              <h1>{text.workspace.cityYourWay(trip.city)}</h1>
            </div>
          </div>
          <div className="trip-meta">
            <span>
              <Icon name="calendar" size={15} /> {tripDates(trip, text.locale) ?? text.workspace.datesOpen}
            </span>
            <span>{tripLength(trip, text)}</span>
            <span>{text.workspace.inItinerary(saved.length)}</span>
          </div>
          <div className="layer-heading">
            <span>{text.workspace.experienceLayers}</span>
            <small>{text.workspace.tapToExplore}</small>
          </div>
          <div className="layer-tabs">
            {layers.map((key) => (
              <button
                key={key}
                className={layer === key ? "active" : ""}
                aria-pressed={layer === key}
                disabled={!inLayer(key).length}
                onClick={() => selectLayer(key)}
                style={{ "--tab": layerData[key].color } as CSSProperties}
              >
                <span>
                  <Icon name={layerData[key].icon} size={17} />
                </span>
                <div>
                  <strong>{text.layers[key].label}</strong>
                  <small>{text.workspace.stops(inLayer(key).length)}</small>
                </div>
              </button>
            ))}
          </div>
          {days.length > 1 && (
            <div className="day-tabs" role="group" aria-label={text.workspace.dayFilterLabel}>
              <button className={day ? "" : "active"} aria-pressed={!day} onClick={() => selectDay(0)}>
                {text.workspace.allDays}
              </button>
              {days.map((number) => (
                <button
                  key={number}
                  className={day === number ? "active" : ""}
                  aria-pressed={day === number}
                  aria-label={text.workspace.dayStops(number, plan[number - 1]?.length ?? 0)}
                  onClick={() => selectDay(number)}
                >
                  {text.workspace.dayNumber(number)}
                </button>
              ))}
            </div>
          )}
          <div className="route-list-head">
            <span>{text.layers[layer].short}</span>
            <small>{text.workspace.suggestedOrder}</small>
          </div>
          <div className="route-list">
            {visible.map((spot, index) => (
              <button
                key={spot.id}
                className={selected.id === spot.id ? "active" : ""}
                aria-pressed={selected.id === spot.id}
                onClick={() => setSelected(spot)}
              >
                <span className="route-number">{index + 1}</span>
                <div>
                  <strong>{spot.name}</strong>
                  <p>
                    {dayOf(spot.id) ? `${text.workspace.dayNumber(dayOf(spot.id))} · ` : ""}
                    <span><span dir="ltr">{spot.time}</span> · {text.workspace.duration(spot.duration)}</span>
                  </p>
                </div>
                <Icon name="arrow" size={15} />
              </button>
            ))}
          </div>
          <button className="view-itinerary" onClick={() => changePage("itinerary")}>
            <Icon name="calendar" size={16} /> {text.workspace.viewItinerary} <Icon name="arrow" size={15} />
          </button>
        </aside>
  );
}
