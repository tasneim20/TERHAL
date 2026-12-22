import { Logo } from "@/components/shared/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import type { Pace } from "@/types/journey";
import { quickInterests, useOnboardingPreferences } from "@/features/onboarding/useOnboardingPreferences";

export function OnboardingPage() {
  const changePage = usePageNavigation();
  const {
    live, trip, answer, setAnswer, selected, toggle, sent, setSent, canContinue, submitInterests,
    destination, setDestination, days, setDays, startDate, setStartDate, pace, setPace,
    building, error, buildTrip, openCurrentTrip,
  } = useOnboardingPreferences();
  const step = building ? 3 : sent ? 2 : 1;

  return (
    <main className="onboarding page-enter">
      <aside className="onboarding-aside">
        <Logo light />
        <div className="aside-intro">
          <div className="ai-orbit">
            <span>
              <Icon name="spark" size={28} />
            </span>
            <i />
            <b />
          </div>
          <p className="eyebrow light">Meet your travel companion</p>
          <h1>
            A few words.
            <br />A world of <em>possibility.</em>
          </h1>
          <p>Skip the forms. Just tell us what makes a trip memorable to you.</p>
        </div>
        <div className="privacy-note">
          <Icon name="check" size={15} /> {live ? "Your answers are sent to Google Gemini to plan the trip" : "Preview · preferences stay in this tab"}
        </div>
      </aside>

      <section className="conversation">
        <header className="conversation-head">
          <div>
            <button className="back-link" onClick={() => changePage("home")}>
              ← Back
            </button>
            <p>Let’s plan together</p>
          </div>
          <div className="progress">
            <span>Getting to know you</span>
            <div>
              <i style={{ width: `${step * 33}%` }} />
            </div>
            <b>{step} of 3</b>
          </div>
        </header>
        <div className="chat-body">
          <div className="assistant-row">
            <div className="assistant-avatar">
              <Icon name="spark" />
            </div>
            <div className="messages">
              <div className="bubble ai">
                Welcome to TERHAL! I’m here to create a journey that feels like yours.
              </div>
              <div className="bubble ai delay">
                What kind of experiences make you feel most alive when you travel?
              </div>
            </div>
          </div>
          <div className="quick-grid" hidden={sent}>
            {quickInterests.map((item, i) => (
              <button
                className={selected.includes(item) ? "selected" : ""}
                aria-pressed={selected.includes(item)}
                onClick={() => toggle(item)}
                key={item}
              >
                <span className={`quick-icon q${i}`}>
                  <Icon name={["food", "leaf", "history", "walk", "spark"][i] as IconName} />
                </span>
                {item}
                <i>
                  {selected.includes(item) ? (
                    <Icon name="check" size={14} />
                  ) : (
                    <Icon name="plus" size={14} />
                  )}
                </i>
              </button>
            ))}
          </div>
          {sent && (
            <div className="sent-sequence">
              <div className="user-bubble" dir="auto">
                {[selected.join(" · "), answer.trim()].filter(Boolean).map((line) => <div key={line}>{line}</div>)}
              </div>
              <div className="assistant-row">
                <div className="assistant-avatar">
                  <Icon name="spark" />
                </div>
                <div className="bubble ai">
                  {live
                    ? "Lovely. Where are you going, and for how long?"
                    : "Live planning isn’t connected here, so you can explore a sample trip instead."}
                </div>
              </div>
              {live && (
                <form id="trip-basics" className="trip-basics" onSubmit={buildTrip}>
                  <label className="wide">
                    Destination
                    <input value={destination} onChange={(e) => setDestination(e.target.value)} maxLength={80}
                      placeholder="Istanbul, Tokyo, Amman…" dir="auto" autoFocus required disabled={building} />
                  </label>
                  <label>
                    Length
                    <select value={days} onChange={(e) => setDays(Number(e.target.value))} disabled={building}>
                      {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? "day" : "days"}</option>)}
                    </select>
                  </label>
                  <label>
                    Pace
                    <select value={pace} onChange={(e) => setPace(e.target.value as Pace)} disabled={building}>
                      <option value="relaxed">Relaxed</option>
                      <option value="balanced">Balanced</option>
                      <option value="full">Full days</option>
                    </select>
                  </label>
                  <label>
                    Start date (optional)
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} disabled={building} />
                  </label>
                </form>
              )}
              {building && <p role="status" className="trip-status">Building your trip. This can take up to a minute…</p>}
              {error && <p role="alert" className="trip-status error">{error}</p>}
            </div>
          )}
        </div>
        <form className="chat-composer" onSubmit={submitInterests} hidden={sent}>
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={1000}
            dir="auto"
            placeholder="Or describe your perfect day in your own words…"
            aria-label="Your travel preferences"
          />
          <button type="submit" aria-label="Send">
            <Icon name="send" />
          </button>
        </form>
        <div className="onboarding-footer">
          <p>
            <Icon name="spark" size={13} /> TERHAL listens for your interests, pace, food
            preferences, and available time.
          </p>
          <div className="onboarding-actions">
            {!sent && <Button onClick={() => submitInterests()} disabled={!canContinue} icon="arrow">Continue</Button>}
            {sent && !building && <Button variant="secondary" onClick={() => setSent(false)}>Edit interests</Button>}
            {sent && (!live || error) && !building && (
              <Button variant={live ? "secondary" : "primary"} onClick={openCurrentTrip}>
                {trip.source === "sample" ? "Open the Paris sample" : `Back to my ${trip.city} trip`}
              </Button>
            )}
            {sent && live && (
              <Button type="submit" form="trip-basics" disabled={building} icon="arrow">
                {building ? "Building…" : "Build my journey"}
              </Button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
