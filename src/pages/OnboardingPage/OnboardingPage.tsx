import { Logo } from "@/components/shared/Logo";
import { LanguageSwitch } from "@/components/shared/LanguageSwitch";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import type { Pace } from "@/types/journey";
import { useOnboardingPreferences } from "@/features/onboarding/useOnboardingPreferences";
import { useLanguage } from "@/hooks/useLanguage";

export function OnboardingPage() {
  const changePage = usePageNavigation();
  const { text } = useLanguage();
  const {
    live, trip, answer, setAnswer, selected, chosenInterests, toggle, quickInterests, sent, setSent, canContinue, submitInterests,
    destination, setDestination, days, setDays, startDate, setStartDate, pace, setPace,
    building, error, buildTrip, openCurrentTrip,
  } = useOnboardingPreferences();
  const step = building ? 3 : sent ? 2 : 1;

  return (
    <main className="onboarding page-enter">
      <aside className="onboarding-aside">
        <Logo light />
        <LanguageSwitch className="language-switch light" />
        <div className="aside-intro">
          <div className="ai-orbit">
            <span>
              <Icon name="spark" size={28} />
            </span>
            <i />
            <b />
          </div>
          <p className="eyebrow light">{text.onboarding.meetCompanion}</p>
          <h1>
            {text.onboarding.titleTop}
            <br />{text.onboarding.titleBottom} <em>{text.onboarding.titleAccent}</em>
          </h1>
          <p>{text.onboarding.lead}</p>
        </div>
        <div className="privacy-note">
          <Icon name="check" size={15} /> {live ? text.onboarding.privacyLive : text.onboarding.privacyPreview}
        </div>
      </aside>

      <section className="conversation">
        <header className="conversation-head">
          <div>
            <button className="back-link" onClick={() => changePage("home")}>
              {text.onboarding.back}
            </button>
            <p>{text.onboarding.planTogether}</p>
          </div>
          <div className="progress">
            <span>{text.onboarding.gettingToKnow}</span>
            <div>
              <i style={{ width: `${step * 33}%` }} />
            </div>
            <b>{text.onboarding.stepOf(step, 3)}</b>
          </div>
        </header>
        <div className="chat-body">
          <div className="assistant-row">
            <div className="assistant-avatar">
              <Icon name="spark" />
            </div>
            <div className="messages">
              <div className="bubble ai">
                {text.onboarding.welcome}
              </div>
              <div className="bubble ai delay">
                {text.onboarding.question}
              </div>
            </div>
          </div>
          <div className="quick-grid" hidden={sent}>
            {quickInterests.map((item, i) => (
              <button
                className={selected.includes(i) ? "selected" : ""}
                aria-pressed={selected.includes(i)}
                onClick={() => toggle(i)}
                key={item}
              >
                <span className={`quick-icon q${i}`}>
                  <Icon name={["food", "leaf", "history", "walk", "spark"][i] as IconName} />
                </span>
                {item}
                <i>
                  {selected.includes(i) ? (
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
                {[chosenInterests.join(" · "), answer.trim()].filter(Boolean).map((line) => <div key={line}>{line}</div>)}
              </div>
              <div className="assistant-row">
                <div className="assistant-avatar">
                  <Icon name="spark" />
                </div>
                <div className="bubble ai">
                  {live ? text.onboarding.askWhere : text.onboarding.notConnected}
                </div>
              </div>
              {live && (
                <form id="trip-basics" className="trip-basics" onSubmit={buildTrip}>
                  <label className="wide">
                    {text.onboarding.destination}
                    <input value={destination} onChange={(e) => setDestination(e.target.value)} maxLength={80}
                      placeholder={text.onboarding.destinationPlaceholder} dir="auto" autoFocus required disabled={building} />
                  </label>
                  <label>
                    {text.onboarding.length}
                    <select value={days} onChange={(e) => setDays(Number(e.target.value))} disabled={building}>
                      {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{text.onboarding.days(n)}</option>)}
                    </select>
                  </label>
                  <label>
                    {text.onboarding.pace}
                    <select value={pace} onChange={(e) => setPace(e.target.value as Pace)} disabled={building}>
                      <option value="relaxed">{text.onboarding.paceRelaxed}</option>
                      <option value="balanced">{text.onboarding.paceBalanced}</option>
                      <option value="full">{text.onboarding.paceFull}</option>
                    </select>
                  </label>
                  <label>
                    {text.onboarding.startDate}
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} disabled={building} />
                  </label>
                </form>
              )}
              {building && <p role="status" className="trip-status">{text.onboarding.building}</p>}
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
            placeholder={text.onboarding.composerPlaceholder}
            aria-label={text.onboarding.composerLabel}
          />
          <button type="submit" aria-label={text.onboarding.send}>
            <Icon name="send" />
          </button>
        </form>
        <div className="onboarding-footer">
          <p>
            <Icon name="spark" size={13} /> {text.onboarding.listensFor}
          </p>
          <div className="onboarding-actions">
            {!sent && <Button onClick={() => submitInterests()} disabled={!canContinue} icon="arrow">{text.onboarding.continue}</Button>}
            {sent && !building && <Button variant="secondary" onClick={() => setSent(false)}>{text.onboarding.editInterests}</Button>}
            {sent && (!live || error) && !building && (
              <Button variant={live ? "secondary" : "primary"} onClick={openCurrentTrip}>
                {trip.source === "sample" ? text.onboarding.openSample : text.onboarding.backToTrip(trip.city)}
              </Button>
            )}
            {sent && live && (
              <Button type="submit" form="trip-basics" disabled={building} icon="arrow">
                {building ? text.onboarding.buildPending : text.onboarding.build}
              </Button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
