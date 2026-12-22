import { SpotImage } from "@/components/shared/SpotImage";
import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { layerData } from "@/features/destinations/catalog";

export function MapStopCard() {
  const { trip, layer, selected, saved, toggleStop } = useJourney();
  const changePage = usePageNavigation();
  const savedHere = saved.includes(selected.id);
  return (
          <div className="spot-card">
            <div className="spot-photo">
              <SpotImage layer={layer} />
              <span>{layerData[layer].label}</span>
            </div>
            <div className="spot-content">
              <div className="spot-top">
                <div>
                  <small>
                    STOP {trip.spots.filter((s) => s.layer === layer).findIndex((s) => s.id === selected.id) + 1} ·{" "}
                    {selected.area}
                  </small>
                  <h2 dir="auto">{selected.name}</h2>
                </div>
                <button
                  className={savedHere ? "saved" : ""}
                  onClick={() => toggleStop(selected.id)}
                  aria-pressed={savedHere}
                  aria-label={savedHere ? "Remove from trip" : "Add to trip"}
                >
                  <Icon name={savedHere ? "check" : "plus"} size={16} />
                </button>
              </div>
              <p dir="auto">{selected.description}</p>
              <div className="why">
                <Icon name="spark" size={15} />
                <span>
                  <strong>{trip.source === "sample" ? "Sample planning note" : "Why it fits you"}</strong>
                  {selected.reason}
                </span>
              </div>
              <div className="spot-actions">
                <span>{selected.duration} recommended</span>
                <button onClick={() => changePage("destination", selected)}>
                  Explore details <Icon name="arrow" size={14} />
                </button>
              </div>
            </div>
          </div>
  );
}
