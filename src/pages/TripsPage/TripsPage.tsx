import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { tripDates, tripLength } from "@/features/itinerary/schedule";
import { MAX_SAVED_TRIPS, type SavedTrip } from "@/features/trips/tripStorage";

function savedOn(savedAt: number) {
  return new Date(savedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function TripsPage() {
  const { trips, currentId, openTrip, renameTrip, removeTrip } = useJourney();
  const changePage = usePageNavigation();
  const [renaming, setRenaming] = useState("");
  const [draft, setDraft] = useState("");
  const [confirming, setConfirming] = useState("");

  const open = (id: string) => {
    openTrip(id);
    changePage("itinerary");
  };
  const startRename = (saved: SavedTrip) => {
    setConfirming("");
    setRenaming(saved.id);
    setDraft(saved.name ?? "");
  };
  const saveRename = (id: string) => {
    renameTrip(id, draft);
    setRenaming("");
  };

  return (
    <TripPageLayout page="trips">
      <section className="trips-head">
        <div>
          <p className="eyebrow">Saved in this browser</p>
          <h1>
            Your trips,
            <br />
            <em>all in one place.</em>
          </h1>
          <p className="trips-intro">
            Every journey you plan is kept here, so you can come back to it later. Trips live in
            this browser only, and are not synced between devices.
          </p>
        </div>
        <Button onClick={() => changePage("onboarding")} icon="spark">
          Plan a new trip
        </Button>
      </section>

      <section className="trips-body" aria-label="Saved trips">
        <ul className="trip-cards">
          {trips.map((saved) => {
            const { id, trip, plan, name } = saved;
            const isCurrent = id === currentId;
            return (
              <li key={id} className={`trip-card ${isCurrent ? "current" : ""}`}>
                <div className="trip-card-head">
                  <div>
                    {renaming === id ? (
                      <form
                        className="trip-rename"
                        onSubmit={(event) => {
                          event.preventDefault();
                          saveRename(id);
                        }}
                      >
                        <label>
                          Trip name
                          <input
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            placeholder={trip.city}
                            maxLength={60}
                            dir="auto"
                            autoFocus
                          />
                        </label>
                        <Button type="submit" variant="secondary" icon="check">
                          Save
                        </Button>
                        <Button variant="quiet" onClick={() => setRenaming("")}>
                          Cancel
                        </Button>
                      </form>
                    ) : (
                      <>
                        <h2 dir="auto">{name || trip.city}</h2>
                        <p>
                          {name ? `${trip.city} · ` : ""}
                          {trip.country || "Somewhere new"} · {tripLength(trip)}
                        </p>
                      </>
                    )}
                  </div>
                  {isCurrent && <span className="trip-badge">Open now</span>}
                </div>

                <div className="trip-card-meta">
                  <span>
                    <Icon name="calendar" size={15} /> {tripDates(trip) ?? "Dates open"}
                  </span>
                  <span>
                    <Icon name="route" size={15} /> {plan.flat().length} places
                  </span>
                  <span>
                    {trip.source === "sample" ? "Sample trip" : `Planned ${savedOn(saved.savedAt)}`}
                  </span>
                </div>

                <p className="trip-card-note" dir="auto">
                  {trip.note}
                </p>

                {confirming === id ? (
                  <div
                    className="trip-card-actions"
                    role="group"
                    aria-label={`Delete ${name || trip.city}`}
                  >
                    <p className="trip-confirm">Delete this trip? This cannot be undone.</p>
                    <Button variant="secondary" onClick={() => setConfirming("")}>
                      Keep it
                    </Button>
                    <Button
                      variant="quiet"
                      icon="close"
                      onClick={() => {
                        removeTrip(id);
                        setConfirming("");
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                ) : (
                  <div className="trip-card-actions">
                    <Button onClick={() => open(id)} icon="arrow">
                      {isCurrent ? "Continue" : "Open trip"}
                    </Button>
                    <Button variant="secondary" onClick={() => startRename(saved)} icon="wand">
                      Rename
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => {
                        setRenaming("");
                        setConfirming(id);
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="trips-limit">
          {trips.length} of {MAX_SAVED_TRIPS} saved. Beyond that, the oldest trip makes room for a
          new one.
        </p>
      </section>
    </TripPageLayout>
  );
}
