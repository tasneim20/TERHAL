import { useRef, useState } from "react";
import { terhalAssets } from "@/assets/terhalAssets";
import { Logo } from "@/components/shared/Logo";
import { LanguageSwitch } from "@/components/shared/LanguageSwitch";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { usePageNavigation } from "@/hooks/usePageNavigation";
import { layerData, layers } from "@/features/destinations/catalog";
import type { Layer } from "@/types/journey";

export function LandingPage() {
  const changePage = usePageNavigation();
  const { selectLayer } = useJourney();
  const { text } = useLanguage();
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
        <nav className="main-nav" aria-label={text.nav.primary}>
          <button className="active" aria-current="page" onClick={() => window.scrollTo(0, 0)}>{text.nav.home}</button>
          <button onClick={() => explore()}>{text.nav.explore}</button>
          <button onClick={how}>{text.nav.howItWorks}</button>
          <button onClick={() => setNotice(text.landing.aboutNotice)}>{text.nav.about}</button>
        </nav>
        <div className="header-actions">
          <LanguageSwitch className="language" />
          <button className="login" onClick={() => setNotice(text.landing.loginNotice)}>{text.nav.logIn}</button>
          <Button onClick={() => changePage("onboarding")}>{text.nav.getStarted}</Button>
        </div>
        <button ref={menuButton} className="mobile-menu" aria-label={menuOpen ? text.nav.closeMenu : text.nav.openMenu} aria-expanded={menuOpen} aria-controls="compact-nav" onClick={() => setMenuOpen(!menuOpen)}>
          <Icon name="menu" />
        </button>
      </header>
      <nav id="compact-nav" aria-label={text.nav.compact} hidden={!menuOpen}
        className="mx-4 flex flex-wrap gap-2 rounded-lg border border-(--line) bg-(--paper) p-2 text-(--indigo) min-[1101px]:hidden"
        onKeyDown={(event) => {
          if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); }
        }}>
        <button className="min-h-11 px-3" onClick={() => explore()}>{text.nav.explore}</button>
        <button className="min-h-11 px-3" onClick={how}>{text.nav.howItWorks}</button>
        <button className="min-h-11 px-3" onClick={() => changePage("onboarding")}>{text.nav.getStarted}</button>
        {/* The header's own switch is hidden at this width, and a reader who
            lands in the wrong language needs a way out of it. */}
        <LanguageSwitch className="language-switch min-h-11" />
      </nav>
      {notice && <p role="status" className="mx-auto max-w-5xl px-5 text-sm text-(--indigo)">{notice}</p>}

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span>
              <Icon name="spark" size={14} />
            </span>{" "}
            {text.landing.eyebrow}
          </div>
          <h1>
            {text.landing.titleTop}
            <br />
            {text.landing.titleBottom} <em>{text.landing.titleAccent}</em>
          </h1>
          <p>{text.landing.lead}</p>
          <div className="hero-actions">
            <Button onClick={() => changePage("onboarding")} icon="arrow">
              {text.landing.start}
            </Button>
            <Button
              variant="quiet"
              onClick={() =>
                document.querySelector(".how-strip")?.scrollIntoView({ behavior: "smooth" })
              }
            >
              {text.landing.seeHow}
            </Button>
          </div>
        </div>

        <div className="hero-visual">
          <div className="photo-frame editorial-art">
            <img src={terhalAssets.landing} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />
            <span className="editorial-fallback" aria-hidden="true">{text.landing.sampleAlt}</span>
          </div>
          <div className="journey-card">
            <div className="mini-label">
              <Icon name="spark" size={14} /> {text.landing.sampleMatch}
            </div>
            <strong>{text.landing.sampleTitle}</strong>
            <p>{text.landing.sampleMeta}</p>
            <div className="match-row">
              <span>{text.landing.match(94)}</span>
              <div>
                <i style={{ width: "94%" }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="how-strip">
        <div className="categories">
          {layers.map((key) => (
            <button
              key={key}
              onClick={() => explore(key)}
              className={`category-chip ${key}`}
            >
              <span>
                <Icon name={layerData[key].icon} size={18} />
              </span>
              <strong>{text.layers[key].label}</strong>
            </button>
          ))}
        </div>
        <div className="steps">
          <p className="strip-title">
            {text.landing.stripTitleTop}
            <br />
            <strong>{text.landing.stripTitleBottom}</strong>
          </p>
          {text.landing.steps.map((step, i) => (
            <div className="step" key={step}>
              <span>{`0${i + 1}`}</span>
              <p>{step}</p>
            </div>
          ))}
          <button
            className="round-arrow"
            onClick={() => changePage("onboarding")}
            aria-label={text.landing.begin}
          >
            <Icon name="arrow" />
          </button>
        </div>
      </section>
    </main>
  );
}
