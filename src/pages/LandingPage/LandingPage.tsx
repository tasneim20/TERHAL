import { useRef, useState } from "react";
import { terhalAssets } from "@/assets/terhalAssets";
import { Logo } from "@/components/shared/Logo";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useJourney } from "@/hooks/useJourney";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { layerData } from "@/features/destinations/catalog";
import type { Layer } from "@/types/journey";

export function LandingPage() {
  const changePage = usePageNavigation();
  const { selectLayer } = useJourney();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const menuButton = useRef<HTMLButtonElement>(null);
  const explore = (key?: Layer) => {
    if (key) selectLayer(key);
    changePage("workspace");
  };
  const how = () => {
    setMenuOpen(false);
    document.querySelector(".how-strip")?.scrollIntoView();
  };
  return (
    <main className="landing page-enter">
      <header className="site-header">
        <Logo />
        <nav className="main-nav" aria-label="Primary navigation">
          <button className="active" aria-current="page" onClick={() => window.scrollTo(0, 0)}>Home</button>
          <button onClick={() => explore()}>Explore</button>
          <button onClick={how}>How it works</button>
          <button onClick={() => setNotice("TERHAL is an independent travel-planning concept. This site is a preview.")}>About</button>
        </nav>
        <div className="header-actions">
          <span className="language" aria-label="English preview">
            EN <span>/ عربي</span>
          </span>
          <button className="login" onClick={() => setNotice("Account sign-in isn’t available in this preview.")}>Log in</button>
          <Button onClick={() => changePage("onboarding")}>Get started</Button>
        </div>
        <button ref={menuButton} className="mobile-menu" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="compact-nav" onClick={() => setMenuOpen(!menuOpen)}>
          <Icon name="menu" />
        </button>
      </header>
      <nav id="compact-nav" aria-label="Compact navigation" hidden={!menuOpen}
        className="mx-4 flex flex-wrap gap-2 rounded-lg border border-(--line) bg-(--paper) p-2 text-(--indigo) min-[1101px]:hidden"
        onKeyDown={(event) => {
          if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); }
        }}>
        <button className="min-h-11 px-3" onClick={() => explore()}>Explore</button>
        <button className="min-h-11 px-3" onClick={how}>How it works</button>
        <button className="min-h-11 px-3" onClick={() => changePage("onboarding")}>Get started</button>
      </nav>
      {notice && <p role="status" className="mx-auto max-w-5xl px-5 text-sm text-(--indigo)">{notice}</p>}

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span>
              <Icon name="spark" size={14} />
            </span>{" "}
            Trips, shaped around you
          </div>
          <h1>
            Your next journey
            <br />
            starts with <em>you.</em>
          </h1>
          <p>
            Discover places, experiences, and hidden gems tailored to the way you love to travel.
          </p>
          <div className="hero-actions">
            <Button onClick={() => changePage("onboarding")} icon="arrow">
              Start your journey
            </Button>
            <Button
              variant="quiet"
              onClick={() =>
                document.querySelector(".how-strip")?.scrollIntoView({ behavior: "smooth" })
              }
            >
              See how it works
            </Button>
          </div>
        </div>

        <div className="hero-visual">
          <div className="photo-frame editorial-art">
            <img src={terhalAssets.landing} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />
            <span className="editorial-fallback" aria-hidden="true">Paris, at your pace</span>
          </div>
          <div className="journey-card">
            <div className="mini-label">
              <Icon name="spark" size={14} /> SAMPLE MATCH
            </div>
            <strong>Paris, at your pace</strong>
            <p>3 days · 12 curated stops</p>
            <div className="match-row">
              <span>94% match</span>
              <div>
                <i style={{ width: "94%" }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="how-strip">
        <div className="categories">
          {(Object.keys(layerData) as Layer[]).map((key) => (
            <button
              key={key}
              onClick={() => explore(key)}
              className={`category-chip ${key}`}
            >
              <span>
                <Icon name={layerData[key].icon} size={18} />
              </span>
              <strong>{layerData[key].label}</strong>
            </button>
          ))}
        </div>
        <div className="steps">
          <p className="strip-title">
            One conversation.
            <br />
            <strong>A journey that fits.</strong>
          </p>
          {[
            ["01", "Tell us what you love"],
            ["02", "We learn your rhythm"],
            ["03", "Meet your journey"],
          ].map(([n, text]) => (
            <div className="step" key={n}>
              <span>{n}</span>
              <p>{text}</p>
            </div>
          ))}
          <button
            className="round-arrow"
            onClick={() => changePage("onboarding")}
            aria-label="Begin onboarding"
          >
            <Icon name="arrow" />
          </button>
        </div>
      </section>
    </main>
  );
}
