import { SpotImage } from "@/components/shared/SpotImage";
import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { usePageNavigation } from "@/hooks/usePageNavigation";

export function MapStopCard() {
  const { trip, layer, selected, saved, toggleStop } = useJourney();
  const { text } = useLanguage();
  const changePage = usePageNavigation();
  const savedHere = saved.includes(selected.id);
  return (
          <div className="spot-card">
            <div className="spot-photo">
              <SpotImage layer={layer} />
              <span>{text.layers[layer].label}</span>
            </div>
            <div className="spot-content">
              <div className="spot-top">
                <div>
                  <small>
                    {text.itinerary.stop(trip.spots.filter((s) => s.layer === layer).findIndex((s) => s.id === selected.id) + 1)} ·{" "}
                    {selected.area}
                  </small>
                  <h2 dir="auto">{selected.name}</h2>
                </div>
                <button
                  className={savedHere ? "saved" : ""}
                  onClick={() => toggleStop(selected.id)}
                  aria-pressed={savedHere}
                  aria-label={savedHere ? text.workspace.removeFromTrip : text.workspace.addToTrip}
                >
                  <Icon name={savedHere ? "check" : "plus"} size={16} />
                </button>
              </div>
              <p dir="auto">{selected.description}</p>
              <div className="why">
                <Icon name="spark" size={15} />
                <span>
                  <strong>{trip.source === "sample" ? text.workspace.samplePlanningNote : text.workspace.whyItFits}</strong>
                  <span dir="auto">{selected.reason}</span>
                </span>
              </div>
              <div className="spot-actions">
                <span>{text.workspace.duration(selected.duration)} {text.workspace.recommended}</span>
                <button onClick={() => changePage("destination", selected)}>
                  {text.workspace.exploreDetails} <Icon name="arrow" size={14} />
                </button>
              </div>
            </div>
          </div>
  );
}
