import { useState } from "react";
import { SpotImage } from "@/components/shared/SpotImage";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { layerData } from "@/features/destinations/catalog";
import { dayLabels, moveStop, tripDates, tripLength } from "@/features/itinerary/schedule";

export function ItineraryPage() {
  const changePage = usePageNavigation();
  const { trip, plan, saved, setDayOrder } = useJourney();
  const [day, setDay] = useState(0);
  const [editing, setEditing] = useState(false);
  const orderedStops = plan[day].flatMap((id) => trip.spots.filter((spot) => spot.id === id));
  const layerNames = (ids: string[]) => [...new Set(trip.spots.filter(({ id }) => ids.includes(id)).map(({ layer }) => layer))]
    .map((layer) => layerData[layer].label).join(" · ");
  const labels = dayLabels(trip, day);
  const dayWords = ["One day", "Two days", "Three days", "Four days", "Five days"][trip.days.length - 1] ?? tripLength(trip);
  const move = (from: number, to: number) => {
    const next = moveStop(plan[day], from, to);
    if (next) setDayOrder(day, next);
  };
  return (
    <TripPageLayout page="itinerary">
      <section className="itinerary-head">
        <div>
          <p className="eyebrow">Your personalized journey</p>
          <h1>
            {dayWords} in {trip.city},
            <br />
            <em>made yours.</em>
          </h1>
        </div>
        <div className="itinerary-summary">
          <span>
            <b>{tripDates(trip) ?? tripLength(trip)}</b>{trip.startDate?.slice(0, 4) ?? "Dates open"}
          </span>
          <span>
            <b>{saved.length} places</b>In your itinerary
          </span>
          <span>
            <b>{trip.source === "sample" ? "Sample trip" : "Your trip"}</b>Saved in this browser
          </span>
          <Button variant="secondary" onClick={() => changePage("workspace")} icon="map">
            Open map
          </Button>
          <Button variant="secondary" onClick={() => changePage("onboarding")} icon="spark">
            Plan a new trip
          </Button>
        </div>
      </section>
      <section className="itinerary-body">
        <aside className="day-nav">
          {trip.days.map((d, i) => (
            <button
              key={i}
              className={day === i ? "active" : ""}
              aria-pressed={day === i}
              onClick={() => setDay(i)}
            >
              <span>
                DAY {i + 1}
                <b>{dayLabels(trip, i)?.weekday}</b>
              </span>
              <div>
                <strong dir="auto">{d.title}</strong>
                <small>{layerNames(plan[i])}</small>
              </div>
            </button>
          ))}
          <div className="trip-note">
            <Icon name="spark" />
            <p dir="auto">
              <strong>Built around your rhythm</strong>{trip.note}
            </p>
          </div>
        </aside>
        <div className="timeline-panel">
          <header>
            <div>
              <span>
                DAY {day + 1}{labels && ` · ${labels.date}`}
              </span>
              <h2 dir="auto">{trip.days[day].title}</h2>
            </div>
            <button aria-pressed={editing} onClick={() => setEditing(!editing)}>
              <Icon name="wand" size={16} /> {editing ? "Done editing" : "Edit this day"}
            </button>
          </header>
          <div className="timeline">
            {!orderedStops.length && <p className="p-4 text-sm text-(--indigo)">No stops on this day. Open the map to add a destination.</p>}
            {orderedStops.map((spot, i) => (
              <div className="timeline-stop" key={spot.id}>
                <div className="stop-time">{spot.time}</div>
                <div className={`timeline-dot ${spot.layer}`}>
                  <Icon name={layerData[spot.layer].icon} size={15} />
                </div>
                <div className="timeline-card">
                  <div className="timeline-thumb">
                    <SpotImage layer={spot.layer} position={`${30 + i * 18}% center`} />
                  </div>
                  <div>
                    <span>
                      {layerData[spot.layer].label} · STOP {i + 1}
                    </span>
                    <h3 dir="auto">{spot.name}</h3>
                    <p dir="auto">{spot.summary ?? spot.description}</p>
                    <small>{spot.duration}</small>
                  </div>
                  {editing ? (
                    <div className="stop-reorder col-span-full flex flex-wrap gap-2 px-2 pb-2">
                      <button onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${spot.name} earlier`}>↑ Earlier</button>
                      <button onClick={() => move(i, i + 1)} disabled={i === orderedStops.length - 1} aria-label={`Move ${spot.name} later`}>↓ Later</button>
                    </div>
                  ) : (
                    <button onClick={() => changePage("destination", spot)} aria-label={`View ${spot.name}`}>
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
