import { useState } from "react";
import { terhalAssets } from "@/assets/terhalAssets";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { layerData } from "@/features/destinations/catalog";
import { getOrderedStops, moveStop } from "@/features/itinerary/schedule";
import { sampleDays as days } from "@/features/trips/sampleTrip";

export function ItineraryPage() {
  const changePage = usePageNavigation();
  const { saved, order, setDayOrder } = useJourney();
  const [day, setDay] = useState(1);
  const [editing, setEditing] = useState(false);
  const orderedStops = getOrderedStops(day, saved, order[day]);
  const move = (from: number, to: number) => {
    const next = moveStop(orderedStops.map(({ spot }) => spot.id), from, to);
    if (next) setDayOrder(day, next);
  };
  return (
    <TripPageLayout page="itinerary">
      <section className="itinerary-head">
        <div>
          <p className="eyebrow">Your personalized journey</p>
          <h1>
            Three days in Paris,
            <br />
            <em>made yours.</em>
          </h1>
        </div>
        <div className="itinerary-summary">
          <span>
            <b>May 14–17</b>2026
          </span>
          <span>
            <b>{saved.length} places</b>In your itinerary
          </span>
          <span>
            <b>Sample trip</b>Edits stay in this tab
          </span>
          <Button variant="secondary" onClick={() => changePage("workspace")} icon="map">
            Open map
          </Button>
        </div>
      </section>
      <section className="itinerary-body">
        <aside className="day-nav">
          {days.map((d, i) => (
            <button
              key={d.title}
              className={day === i + 1 ? "active" : ""}
              aria-pressed={day === i + 1}
              onClick={() => setDay(i + 1)}
            >
              <span>
                DAY {i + 1}
                <b>{["THU", "FRI", "SAT"][i]}</b>
              </span>
              <div>
                <strong>{d.title}</strong>
                <small>{d.subtitle}</small>
              </div>
            </button>
          ))}
          <div className="trip-note">
            <Icon name="spark" />
            <p>
              <strong>Built around your rhythm</strong>Late starts, no rushed museums, and time to
              wander.
            </p>
          </div>
        </aside>
        <div className="timeline-panel">
          <header>
            <div>
              <span>
                DAY {day} · {["MAY 14", "MAY 15", "MAY 16"][day - 1]}
              </span>
              <h2>{days[day - 1].title}</h2>
            </div>
            <button aria-pressed={editing} onClick={() => setEditing(!editing)}>
              <Icon name="wand" size={16} /> {editing ? "Done editing" : "Edit this day"}
            </button>
          </header>
          <div className="timeline">
            {!orderedStops.length && <p className="p-4 text-sm text-(--indigo)">No stops on this day. Open the map to add a destination.</p>}
            {orderedStops.map(({ spot, stop }, i) => (
              <div className="timeline-stop" key={spot.id}>
                <div className="stop-time">{stop[0]}</div>
                <div className={`timeline-dot ${stop[4]}`}>
                  <Icon name={layerData[stop[4]].icon} size={15} />
                </div>
                <div className="timeline-card">
                  <div className="timeline-thumb">
                    <img
                      src={terhalAssets.paris}
                      alt=""
                      style={{ objectPosition: `${30 + i * 18}% center` }}
                    />
                  </div>
                  <div>
                    <span>
                      {layerData[stop[4]].label} · STOP {i + 1}
                    </span>
                    <h3>{stop[1]}</h3>
                    <p>{stop[2]}</p>
                    <small>{stop[3]}</small>
                  </div>
                  {editing ? (
                    <div className="stop-reorder col-span-full flex flex-wrap gap-2 px-2 pb-2">
                      <button onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${spot.name} earlier`}>↑ Earlier</button>
                      <button onClick={() => move(i, i + 1)} disabled={i === orderedStops.length - 1} aria-label={`Move ${spot.name} later`}>↓ Later</button>
                    </div>
                  ) : (
                    <button onClick={() => changePage("destination", spot)} aria-label={`View ${stop[1]}`}>
                      <Icon name="arrow" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </TripPageLayout>
  );
}
