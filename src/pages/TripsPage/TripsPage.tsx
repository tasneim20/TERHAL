import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useNavigate } from "react-router";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { isLanguage } from "@/i18n/LanguageProvider";
import { pagePath } from "@/routes/paths";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { tripDates, tripLength } from "@/features/itinerary/schedule";
import { MAX_SAVED_TRIPS, type SavedTrip } from "@/features/trips/tripStorage";

function savedOn(savedAt: number, locale: string) {
  return new Date(savedAt).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function TripsPage() {
  const { trips, currentId, openTrip, renameTrip, removeTrip } = useJourney();
  const changePage = usePageNavigation();
  const navigate = useNavigate();
  const { language, text } = useLanguage();
  const [renaming, setRenaming] = useState("");
  const [draft, setDraft] = useState("");
  const [confirming, setConfirming] = useState("");

  /**
   * A planned trip carries its own words, which cannot be translated without
   * asking for the trip again, so it is read in the language it was written
   * in. Move to that language and to the trip's own page in one step: done
   * as two, the moves raced and left the reader on the list they had just
   * left. The sample is written in whatever language is being read, so it
   * keeps the reader's.
   */
  const open = (saved: SavedTrip) => {
    openTrip(saved.id);
    const written = saved.trip.language;
    const next = saved.trip.source !== "sample" && isLanguage(written) ? written : language;
    navigate(pagePath(next, "itinerary"));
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
          <p className="eyebrow">{text.trips.savedHere}</p>
          <h1>
            {text.trips.titleTop}
            <br />
            <em>{text.trips.titleAccent}</em>
          </h1>
          <p className="trips-intro">{text.trips.lead}</p>
        </div>
        <Button onClick={() => changePage("onboarding")} icon="spark">
          {text.trips.planNew}
        </Button>
      </section>

      <section className="trips-body" aria-label={text.trips.listLabel}>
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
                          {text.trips.nameLabel}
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
                          {text.trips.save}
                        </Button>
                        <Button variant="quiet" onClick={() => setRenaming("")}>
                          {text.trips.cancel}
                        </Button>
                      </form>
                    ) : (
                      <>
                        <h2 dir="auto">{name || trip.city}</h2>
                        <p>
                          {name ? `${trip.city} · ` : ""}
                          {trip.country || text.trips.unknownCountry} · {tripLength(trip, text)}
                        </p>
                      </>
                    )}
                  </div>
                  {isCurrent && <span className="trip-badge">{text.trips.openNow}</span>}
                </div>

                <div className="trip-card-meta">
                  <span>
                    <Icon name="calendar" size={15} /> {tripDates(trip, text.locale) ?? text.workspace.datesOpen}
                  </span>
                  <span>
                    <Icon name="route" size={15} /> {text.trips.places(plan.flat().length)}
                  </span>
                  <span>
                    {trip.source === "sample"
                      ? text.trips.sample
                      : text.trips.plannedOn(savedOn(saved.savedAt, text.locale))}
                  </span>
                </div>

                <p className="trip-card-note" dir="auto">
                  {trip.note}
                </p>

                {confirming === id ? (
                  <div
                    className="trip-card-actions"
                    role="group"
                    aria-label={text.trips.deleteLabel(name || trip.city)}
                  >
                    <p className="trip-confirm">{text.trips.confirmDelete}</p>
                    <Button variant="secondary" onClick={() => setConfirming("")}>
                      {text.trips.keep}
                    </Button>
                    <Button
                      variant="quiet"
                      icon="close"
                      onClick={() => {
                        removeTrip(id);
                        setConfirming("");
                      }}
                    >
                      {text.trips.delete}
                    </Button>
                  </div>
                ) : (
                  <div className="trip-card-actions">
                    <Button onClick={() => open(saved)} icon="arrow">
                      {isCurrent ? text.trips.continue : text.trips.open}
                    </Button>
                    <Button variant="secondary" onClick={() => startRename(saved)} icon="wand">
                      {text.trips.rename}
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => {
                        setRenaming("");
                        setConfirming(id);
                      }}
                    >
                      {text.trips.delete}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="trips-limit">
          {text.trips.limit(trips.length, MAX_SAVED_TRIPS)}
        </p>
      </section>
    </TripPageLayout>
  );
}
