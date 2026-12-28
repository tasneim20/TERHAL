import { useEffect } from "react";
import { useParams } from "react-router";
import { SpotImage } from "@/components/shared/SpotImage";
import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { mapLink } from "@/utils/mapLink";
import { layerData } from "@/features/destinations/catalog";

export function DestinationDetailsPage() {
  const changePage = usePageNavigation();
  const { trip, selected: current, saved, toggleStop, setSelected } = useJourney();
  const { destinationId } = useParams();
  const { text } = useLanguage();
  const selected = trip.spots.find(({ id }) => id === destinationId) ?? current;
  useEffect(() => setSelected(selected), [selected, setSelected]);
  const added = saved.includes(selected.id);
  const category = layerData[selected.layer];
  const isChapel = trip.source === "sample" && selected.id === "sainte";
  return (
    <TripPageLayout page="destination">
      <div className="destination-shell">
        <button className="back-to-map" onClick={() => changePage("workspace")}>
          {text.destination.backToMap}
        </button>
        <section className="destination-hero">
          <SpotImage spot={selected} box="hero" />
          <div className="destination-overlay">
            <span className="destination-tag">
              <Icon name={category.icon} size={15} /> {text.layers[selected.layer].label} · {selected.area}
            </span>
            <p>{text.destination.preview(trip.city)}</p>
            <h1 dir="auto">{selected.name}</h1>
            <div className="destination-stats">
              <span>
                <b>{text.workspace.duration(selected.duration)}</b>{text.destination.suggestedVisit}
              </span>
              <span>
                <b dir="ltr">{selected.time}</b>{text.destination.suggestedArrival}
              </span>
            </div>
          </div>
          <button
            className={`add-destination ${added ? "added" : ""}`}
            onClick={() => toggleStop(selected.id)}
            aria-pressed={added}
          >
            <Icon name={added ? "check" : "plus"} /> {added ? text.destination.inJourney : text.destination.addToJourney}
          </button>
        </section>
        <section className="destination-content">
          <article>
            <p className="eyebrow">{isChapel ? text.destination.chapelEyebrow : text.destination.about}</p>
            <h2>{isChapel ? text.destination.chapelTitle : selected.area}</h2>
            <p className="lead" dir="auto">
              {isChapel ? text.destination.chapelLead : selected.description}
            </p>
            <div className="recommendation">
              <Icon name="spark" />
              <div>
                <strong>{trip.source === "sample" ? text.destination.samplePlanningNote : text.destination.whyItFits}</strong>
                <p dir="auto">{selected.reason}</p>
              </div>
            </div>
          </article>
          <aside className="visit-card">
            <h3>{text.destination.makeTheMost}</h3>
            {isChapel && text.destination.chapelTips.map(([title, body], i) => (
              <div key={title}>
                <span>{`0${i + 1}`}</span>
                <p>
                  <strong>{title}</strong>{body}
                </p>
              </div>
            ))}
            {selected.tip && <p dir="auto">{selected.tip}</p>}
            <a className="button button-secondary mt-3" href={mapLink(selected, trip)} target="_blank" rel="noreferrer">
              <Icon name="route" size={16} /> {text.destination.findOnMap}
            </a>
          </aside>
        </section>
        <section className="nearby-row">
          <div>
            <p className="eyebrow">{text.destination.continueExploring}</p>
            <h2>{text.destination.moreInLayer}</h2>
          </div>
          {trip.spots.filter((spot) => spot.layer === selected.layer && spot.id !== selected.id).slice(0, 3).map((spot, i) => (
            <button key={spot.id} onClick={() => changePage("destination", spot)}>
              <span>{i + 1}</span>
              <div>
                <strong>{spot.name}</strong>
                <small>{spot.area}</small>
              </div>
              <Icon name="arrow" size={15} />
            </button>
          ))}
        </section>
      </div>
    </TripPageLayout>
  );
}
