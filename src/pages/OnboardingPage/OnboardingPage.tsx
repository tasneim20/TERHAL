import { Logo } from "@/components/shared/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { useOnboardingPreferences } from "@/features/onboarding/useOnboardingPreferences";

export function OnboardingPage() {
  const changePage = usePageNavigation();
  const { selectLayer } = useJourney();
  const { answer, setAnswer, selected, sent, quick, submit, toggle, nextLayer } = useOnboardingPreferences();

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
          <Icon name="check" size={15} /> Preview · preferences stay in this tab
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
              <i style={{ width: sent ? "66%" : "32%" }} />
            </div>
            <b>{sent ? "2" : "1"} of 3</b>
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
          <div className="quick-grid">
            {quick.map((item, i) => (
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
              <div className="user-bubble">
                {answer ||
                  `I’m drawn to ${selected.join(" and ").toLowerCase()}, with a relaxed pace.`}
              </div>
              <div className="assistant-row">
                <div className="assistant-avatar">
                  <Icon name="spark" />
                </div>
                <div className="bubble ai">
                  Preferences noted. The preview opens with your first selected interest.
                </div>
              </div>
            </div>
          )}
        </div>
        <form className="chat-composer" onSubmit={submit}>
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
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
          <Button onClick={() => {
            selectLayer(nextLayer);
            changePage("workspace");
          }} icon="arrow">
            {sent ? "Build my journey" : "Preview my journey"}
          </Button>
        </div>
      </section>
    </main>
  );
}
