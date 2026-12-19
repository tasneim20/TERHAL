import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { layerData } from "@/features/destinations/catalog";
import type { Layer } from "@/types/journey";

export function TripSidebar({ open }: { open: boolean }) {
  const { layer, selected, setSelected, selectLayer, saved } = useJourney();
  const changePage = usePageNavigation();
  return (
        <aside id="workspace-layers" aria-label="Trip layers and stops" className={`trip-sidebar ${open ? "layers-open" : ""}`}>
          <div className="trip-title">
            <div>
              <span>Your personalized journey</span>
              <h1>Paris, your way.</h1>
            </div>
          </div>
          <div className="trip-meta">
            <span>
              <Icon name="calendar" size={15} /> May 14–17
            </span>
            <span>3 days</span>
            <span>{saved.length} in itinerary</span>
          </div>
          <div className="layer-heading">
            <span>Experience layers</span>
            <small>Tap to explore</small>
          </div>
          <div className="layer-tabs">
            {(Object.keys(layerData) as Layer[]).map((key) => (
              <button
                key={key}
                className={layer === key ? "active" : ""}
                aria-pressed={layer === key}
                onClick={() => selectLayer(key)}
                style={{ "--tab": layerData[key].color } as CSSProperties}
              >
                <span>
                  <Icon name={layerData[key].icon} size={17} />
                </span>
                <div>
                  <strong>{layerData[key].label}</strong>
                  <small>{layerData[key].stops.length} stops</small>
                </div>
              </button>
            ))}
          </div>
          <div className="route-list-head">
            <span>{layerData[layer].short}</span>
            <small>Sample order</small>
          </div>
          <div className="route-list">
            {layerData[layer].stops.map((spot, index) => (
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
                    {spot.time} · {spot.duration}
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
