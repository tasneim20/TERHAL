import { useState } from "react";
import { SpotImage } from "@/components/shared/SpotImage";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { layerData } from "@/features/destinations/catalog";
import { dayLabels, moveStop, tripDates, tripLength } from "@/features/itinerary/schedule";

export function ItineraryPage() {
  const changePage = usePageNavigation();
  const { trip, plan, saved, setDayOrder } = useJourney();
  const { text } = useLanguage();
  const [day, setDay] = useState(0);
  const [editing, setEditing] = useState(false);
  const orderedStops = plan[day].flatMap((id) => trip.spots.filter((spot) => spot.id === id));
  const layerNames = (ids: string[]) => [...new Set(trip.spots.filter(({ id }) => ids.includes(id)).map(({ layer }) => layer))]
    .map((layer) => text.layers[layer].label).join(" · ");
  const labels = dayLabels(trip, day, text.locale);
  const dayWords = text.itinerary.dayWords[trip.days.length - 1] ?? tripLength(trip, text);
  const move = (from: number, to: number) => {
    const next = moveStop(plan[day], from, to);
    if (next) setDayOrder(day, next);
  };
  return (
    <TripPageLayout page="itinerary">
      <section className="itinerary-head">
        <div>
          <p className="eyebrow">{text.itinerary.yourJourney}</p>
          <h1>
            {text.itinerary.titleIn(dayWords, trip.city)}
            <br />
            <em>{text.itinerary.titleAccent}</em>
          </h1>
        </div>
        <div className="itinerary-summary">
          <span>
            <b>{tripDates(trip, text.locale) ?? tripLength(trip, text)}</b>{trip.startDate?.slice(0, 4) ?? text.itinerary.datesOpen}
          </span>
          <span>
            <b>{text.itinerary.placesCount(saved.length)}</b>{text.itinerary.inYourItinerary}
          </span>
          <span>
            <b>{trip.source === "sample" ? text.itinerary.sampleTrip : text.itinerary.yourTrip}</b>{text.itinerary.savedInBrowser}
          </span>
          <Button variant="secondary" onClick={() => changePage("workspace")} icon="map">
            {text.itinerary.openMap}
          </Button>
          <Button variant="secondary" onClick={() => changePage("onboarding")} icon="spark">
            {text.itinerary.planNew}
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
                {text.itinerary.day(i + 1)}
                <b>{dayLabels(trip, i, text.locale)?.weekday}</b>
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
              <strong>{text.itinerary.builtAroundYou}</strong>
              <span dir="auto">{trip.note}</span>
            </p>
          </div>
        </aside>
        <div className="timeline-panel">
          <header>
            <div>
              <span>
                {text.itinerary.day(day + 1)}{labels && ` · ${labels.date}`}
              </span>
              <h2 dir="auto">{trip.days[day].title}</h2>
            </div>
            <button aria-pressed={editing} onClick={() => setEditing(!editing)}>
              <Icon name="wand" size={16} /> {editing ? text.itinerary.doneEditing : text.itinerary.editDay}
            </button>
          </header>
          <div className="timeline">
            {!orderedStops.length && <p className="p-4 text-sm text-(--indigo)">{text.itinerary.empty}</p>}
            {orderedStops.map((spot, i) => (
              <div className="timeline-stop" key={spot.id}>
                <div className="stop-time" dir="ltr">{spot.time}</div>
                <div className={`timeline-dot ${spot.layer}`}>
                  <Icon name={layerData[spot.layer].icon} size={15} />
                </div>
                <div className="timeline-card">
                  <div className="timeline-thumb">
                    <SpotImage spot={spot} position={`${30 + i * 18}% center`} photos={false} />
                  </div>
                  <div>
                    <span>
                      {text.layers[spot.layer].label} · {text.itinerary.stop(i + 1)}
                    </span>
                    <h3 dir="auto">{spot.name}</h3>
                    <p dir="auto">{spot.summary ?? spot.description}</p>
                    <small>{text.workspace.duration(spot.duration)}</small>
                  </div>
                  {editing ? (
                    <div className="stop-reorder col-span-full flex flex-wrap gap-2 px-2 pb-2">
                      <button onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={text.itinerary.moveEarlier(spot.name)}>{text.itinerary.earlier}</button>
                      <button onClick={() => move(i, i + 1)} disabled={i === orderedStops.length - 1} aria-label={text.itinerary.moveLater(spot.name)}>{text.itinerary.later}</button>
                    </div>
                  ) : (
                    <button onClick={() => changePage("destination", spot)} aria-label={text.itinerary.view(spot.name)}>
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
