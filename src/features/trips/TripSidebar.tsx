import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { layerData, layers } from "@/features/destinations/catalog";
import { tripDates, tripLength } from "@/features/itinerary/schedule";

export function TripSidebar({ open }: { open: boolean }) {
  const { trip, plan, layer, selected, setSelected, selectLayer, saved } = useJourney();
  const changePage = usePageNavigation();
  const inLayer = (key: typeof layer) => trip.spots.filter((spot) => spot.layer === key);
  const dayOf = (id: string) => plan.findIndex((ids) => ids.includes(id)) + 1;
  return (
        <aside id="workspace-layers" aria-label="Trip layers and stops" className={`trip-sidebar ${open ? "layers-open" : ""}`}>
          <div className="trip-title">
            <div>
              <span>Your personalized journey</span>
              <h1>{trip.city}, your way.</h1>
            </div>
          </div>
          <div className="trip-meta">
            <span>
              <Icon name="calendar" size={15} /> {tripDates(trip) ?? "Dates open"}
            </span>
            <span>{tripLength(trip)}</span>
            <span>{saved.length} in itinerary</span>
          </div>
          <div className="layer-heading">
            <span>Experience layers</span>
            <small>Tap to explore</small>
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
                  <strong>{layerData[key].label}</strong>
                  <small>{inLayer(key).length} {inLayer(key).length === 1 ? "stop" : "stops"}</small>
                </div>
              </button>
            ))}
          </div>
          <div className="route-list-head">
            <span>{layerData[layer].short}</span>
            <small>Suggested order</small>
          </div>
          <div className="route-list">
            {inLayer(layer).map((spot, index) => (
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
                    {dayOf(spot.id) ? `Day ${dayOf(spot.id)} · ` : ""}{spot.time} · {spot.duration}
                  </p>
                </div>
                <Icon name="arrow" size={15} />
              </button>
            ))}
          </div>
          <button className="view-itinerary" onClick={() => changePage("itinerary")}>
            <Icon name="calendar" size={16} /> View full itinerary <Icon name="arrow" size={15} />
          </button>
        </aside>
  );
}
