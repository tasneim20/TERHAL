import { useEffect } from "react";
import { useParams } from "react-router";
import { SpotImage } from "@/components/shared/SpotImage";
import { Icon } from "@/components/ui/Icon";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { mapLink } from "@/utils/mapLink";
import { layerData } from "@/features/destinations/catalog";

export function DestinationDetailsPage() {
  const changePage = usePageNavigation();
  const { trip, selected: current, saved, toggleStop, setSelected } = useJourney();
  const { destinationId } = useParams();
  const selected = trip.spots.find(({ id }) => id === destinationId) ?? current;
  useEffect(() => setSelected(selected), [selected, setSelected]);
  const added = saved.includes(selected.id);
  const category = layerData[selected.layer];
  const isChapel = trip.source === "sample" && selected.id === "sainte";
  return (
    <TripPageLayout page="destination">
      <div className="destination-shell">
        <button className="back-to-map" onClick={() => changePage("workspace")}>
          ← Back to map
        </button>
        <section className="destination-hero">
          <SpotImage layer={selected.layer} />
          <div className="destination-overlay">
            <span className="destination-tag">
              <Icon name={category.icon} size={15} /> {category.label} · {selected.area}
            </span>
            <p>{trip.city} · Destination preview</p>
            <h1 dir="auto">{selected.name}</h1>
            <div className="destination-stats">
              <span>
                <b>{selected.duration}</b>Suggested visit
              </span>
              <span>
                <b>{selected.time}</b>Suggested arrival
              </span>
            </div>
          </div>
          <button
            className={`add-destination ${added ? "added" : ""}`}
            onClick={() => toggleStop(selected.id)}
            aria-pressed={added}
          >
            <Icon name={added ? "check" : "plus"} /> {added ? "In your journey" : "Add to journey"}
          </button>
        </section>
        <section className="destination-content">
          <article>
            <p className="eyebrow">{isChapel ? "A room made of light" : "About this destination"}</p>
            <h2>{isChapel ? "Eight centuries of color, all around you." : selected.area}</h2>
            <p className="lead" dir="auto">
              {isChapel ? "Built in just seven years, Sainte-Chapelle is one of the most extraordinary achievements of Gothic architecture. Its upper chapel dissolves into 1,113 scenes of jewel-like glass." : selected.description}
            </p>
            <div className="recommendation">
              <Icon name="spark" />
              <div>
                <strong>{trip.source === "sample" ? "Sample planning note" : "Why it fits you"}</strong>
                <p>{selected.reason}</p>
              </div>
            </div>
          </article>
          <aside className="visit-card">
            <h3>Make the most of your visit</h3>
            {isChapel && <>
            <div>
              <span>01</span>
              <p>
                <strong>Look up slowly</strong>The windows read left to right, bottom to top.
              </p>
            </div>
            <div>
              <span>02</span>
              <p>
                <strong>Find the rose window</strong>Its 87 petals depict the Apocalypse.
              </p>
            </div>
            <div>
              <span>03</span>
              <p>
                <strong>Walk to the Seine</strong>Your next stop is a shaded 9-minute walk.
              </p>
            </div>
            </>}
            {selected.tip && <p dir="auto">{selected.tip}</p>}
            <a className="button button-secondary mt-3" href={mapLink(selected, trip)} target="_blank" rel="noreferrer">
              <Icon name="route" size={16} /> Find on OpenStreetMap
            </a>
          </aside>
        </section>
        <section className="nearby-row">
          <div>
            <p className="eyebrow">Continue exploring</p>
            <h2>More in this layer</h2>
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
