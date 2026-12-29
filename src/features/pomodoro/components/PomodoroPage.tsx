import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  BookmarkCheck,
  Clock,
  Maximize2,
  Monitor,
  Moon,
  RefreshCw,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Timer,
} from 'lucide-react';
import { BrainyArt, useBackdropFocus, useBackdropTone } from '../../../shared';
import { usePomodoroTimer } from '../hooks/usePomodoroTimer';
import {
  ABOUT_TECHNIQUE_COPY,
  buildFaqPageJsonLd,
  buildWebApplicationJsonLd,
  FAQ_LIST,
  FEATURES_LIST,
  HERO_COPY,
  HOW_TO_STEPS,
  INTRO_COPY,
  KEYBOARD_SHORTCUTS_LINE,
  MORE_TOOLS_LIST,
  POMODORO_SEO,
  USE_CASES_LIST,
} from '../logic/pomodoroCopy';
import { BRAND_NAME } from '../logic/settings';
import { TimerWidget } from './TimerWidget';
import styles from './PomodoroPage.module.css';

const FEATURE_ICONS: Record<string, React.ReactNode> = {
  'custom-intervals': <SlidersHorizontal size={20} aria-hidden="true" />,
  'automatic-cycles': <Repeat size={20} aria-hidden="true" />,
  'auto-start': <RefreshCw size={20} aria-hidden="true" />,
  'sound-alerts': <BellRing size={20} aria-hidden="true" />,
  'session-tracking': <BookmarkCheck size={20} aria-hidden="true" />,
  'fullscreen-clock': <Maximize2 size={20} aria-hidden="true" />,
  'browser-saved': <Clock size={20} aria-hidden="true" />,
  'keep-awake': <Sun size={20} aria-hidden="true" />,
  'no-install': <Sparkles size={20} aria-hidden="true" />,
};

function upsertMeta(selector: string, attrs: Record<string, string>): () => void {
  const existing = document.head.querySelector(selector);
  if (existing) {
    const previous = new Map<string, string | null>();
    for (const key of Object.keys(attrs)) {
      previous.set(key, existing.getAttribute(key));
      const val = attrs[key];
      if (val !== undefined) {
        existing.setAttribute(key, val);
      }
    }
    return () => {
      for (const [key, prevVal] of previous.entries()) {
        if (prevVal === null) {
          existing.removeAttribute(key);
        } else {
          existing.setAttribute(key, prevVal);
        }
      }
    };
  }

  const el = document.createElement('meta');
  for (const [key, val] of Object.entries(attrs)) {
    el.setAttribute(key, val);
  }
  document.head.appendChild(el);
  return () => {
    el.remove();
  };
}

function FocusPulseLogo() {
  return (
    <span className={styles.logoMark} aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
        <rect x="2" y="2" width="28" height="28" rx="9" fill="var(--fp-brand)" />
        <circle cx="16" cy="17" r="8.5" stroke="#ffffff" strokeWidth="2.6" />
        <path
          d="M16 12.2V17L19.4 18.8"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M13 7.5H19" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

const MODE_PARTICLE_COLORS: Record<'focus' | 'short' | 'long', string> = {
  focus: '#c84327',
  short: '#0f766e',
  long: '#3744b3',
};

export function PomodoroPage() {
  const widgetRef = useRef<HTMLElement | null>(null);
  const pomodoro = usePomodoroTimer(widgetRef);
  const modeAccentHex = MODE_PARTICLE_COLORS[pomodoro.timer.mode];
  const isRunning = pomodoro.timer.status === 'running';

  useBackdropTone(modeAccentHex);
  const dialFocusRef = useBackdropFocus<HTMLDivElement>(isRunning, {
    color: modeAccentHex,
    strength: 0.72,
    radius: 175,
    priority: 2,
  });

  // Sync page-level backdrop surface so ambient particulates render crisply in both themes.
  useEffect(() => {
    const root = document.documentElement;
    const prev = root.dataset['fpSurface'];
    root.dataset['fpSurface'] = pomodoro.theme;
    return () => {
      if (prev === undefined) {
        delete root.dataset['fpSurface'];
      } else {
        root.dataset['fpSurface'] = prev;
      }
    };
  }, [pomodoro.theme]);

  // Manage SEO metadata, favicon, and JSON-LD structured data for this route.
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://example.com';
    const canonicalUrl = `${origin}${POMODORO_SEO.canonicalPath}`;
    const imageUrl = `${origin}${POMODORO_SEO.socialImage}`;

    cleanups.push(
      upsertMeta('meta[name="description"]', {
        name: 'description',
        content: POMODORO_SEO.description,
      }),
      upsertMeta('meta[name="theme-color"]', {
        name: 'theme-color',
        content: POMODORO_SEO.themeColor,
      }),
      upsertMeta('meta[property="og:title"]', {
        property: 'og:title',
        content: POMODORO_SEO.title,
      }),
      upsertMeta('meta[property="og:description"]', {
        property: 'og:description',
        content: POMODORO_SEO.description,
      }),
      upsertMeta('meta[property="og:type"]', {
        property: 'og:type',
        content: 'website',
      }),
      upsertMeta('meta[property="og:url"]', {
        property: 'og:url',
        content: canonicalUrl,
      }),
      upsertMeta('meta[property="og:image"]', {
        property: 'og:image',
        content: imageUrl,
      }),
      upsertMeta('meta[name="twitter:card"]', {
        name: 'twitter:card',
        content: 'summary_large_image',
      }),
      upsertMeta('meta[name="twitter:title"]', {
        name: 'twitter:title',
        content: POMODORO_SEO.title,
      }),
      upsertMeta('meta[name="twitter:description"]', {
        name: 'twitter:description',
        content: POMODORO_SEO.description,
      }),
      upsertMeta('meta[name="twitter:image"]', {
        name: 'twitter:image',
        content: imageUrl,
      }),
    );

    const canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    canonicalLink.href = canonicalUrl;
    document.head.appendChild(canonicalLink);
    cleanups.push(() => canonicalLink.remove());

    const faviconLink = document.createElement('link');
    faviconLink.rel = 'icon';
    faviconLink.type = 'image/svg+xml';
    faviconLink.href = '/pomodoro-favicon.svg';
    document.head.appendChild(faviconLink);
    cleanups.push(() => faviconLink.remove());

    const appLd = document.createElement('script');
    appLd.type = 'application/ld+json';
    appLd.dataset['focuspulseLd'] = 'web-app';
    appLd.textContent = JSON.stringify(buildWebApplicationJsonLd(origin));
    document.head.appendChild(appLd);
    cleanups.push(() => appLd.remove());

    const faqLd = document.createElement('script');
    faqLd.type = 'application/ld+json';
    faqLd.dataset['focuspulseLd'] = 'faq-page';
    faqLd.textContent = JSON.stringify(buildFaqPageJsonLd());
    document.head.appendChild(faqLd);
    cleanups.push(() => faqLd.remove());

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, []);

  const themeIcon =
    pomodoro.theme === 'dark' ? (
      <Moon size={16} aria-hidden="true" />
    ) : pomodoro.theme === 'light' ? (
      <Sun size={16} aria-hidden="true" />
    ) : (
      <Monitor size={16} aria-hidden="true" />
    );

  const themeLabel =
    pomodoro.theme === 'dark' ? 'Dark' : pomodoro.theme === 'light' ? 'Light' : 'Auto';

  return (
    <div
      className={styles.root}
      data-theme={pomodoro.theme === 'system' ? undefined : pomodoro.theme}
      data-mode={pomodoro.timer.mode}
      data-running={isRunning ? 'true' : undefined}
    >
      {/* 1. Header / nav */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.backPill}>
            ← All Topics
          </Link>

          <a href="#top" className={styles.brand}>
            <FocusPulseLogo />
            <span>{BRAND_NAME}</span>
          </a>

          <nav className={styles.nav} aria-label="Primary navigation">
            <a href="#more-tools" className={styles.navLink}>
              Tools
            </a>
            <a href="#about-technique" className={styles.navLink}>
              About
            </a>
            <button
              type="button"
              onClick={pomodoro.handleCycleTheme}
              className={styles.themeBtn}
              aria-label={`Color theme: ${themeLabel}. Click to switch theme`}
              title={`Theme: ${themeLabel} (click to cycle)`}
            >
              {themeIcon}
              <span>{themeLabel}</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="top" className={styles.main}>
        {/* 2. Hero with Timer Widget */}
        <section className={styles.hero} aria-labelledby="pomodoro-hero-title">
          <div className={styles.heroText}>
            <div className={styles.companionRow}>
              <BrainyArt
                asset={pomodoro.timer.mode === 'focus' ? 'propBell' : 'propTea'}
                decorative
                className={styles.companionArt}
              />
              <span className={styles.eyebrow}>{HERO_COPY.eyebrow}</span>
            </div>
            <h1 id="pomodoro-hero-title" className={styles.heroTitle}>
              {HERO_COPY.h1}
            </h1>
            <p className={styles.heroSubtitle}>{HERO_COPY.subtitle}</p>
          </div>

          <TimerWidget
            widgetRef={widgetRef}
            dialFocusRef={dialFocusRef}
            timer={pomodoro.timer}
            settings={pomodoro.settings}
            pendingModeSwitch={pomodoro.pendingModeSwitch}
            statusMessage={pomodoro.statusMessage}
            announcement={pomodoro.announcement}
            isFullscreen={pomodoro.isFullscreen}
            wakeLockSupported={pomodoro.wakeLockSupported}
            notificationSupported={pomodoro.notificationSupported}
            fullscreenSupported={pomodoro.fullscreenSupported}
            onToggleStartPause={pomodoro.handleToggleStartPause}
            onSkip={pomodoro.handleSkip}
            onReset={pomodoro.handleReset}
            onRequestModeSwitch={pomodoro.handleRequestModeSwitch}
            onConfirmModeSwitch={pomodoro.handleConfirmModeSwitch}
            onCancelModeSwitch={pomodoro.handleCancelModeSwitch}
            onUpdateDuration={pomodoro.handleUpdateDuration}
            onToggleAutoStart={pomodoro.handleToggleAutoStart}
            onToggleSound={pomodoro.handleToggleSound}
            onToggleNotify={() => {
              void pomodoro.handleToggleNotify();
            }}
            onToggleKeepAwake={pomodoro.handleToggleKeepAwake}
            onToggleFullscreen={() => {
              void pomodoro.handleToggleFullscreen();
            }}
          />
        </section>

        {/* 3. Breadcrumb */}
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <ol className={styles.breadcrumbList}>
            <li>
              <Link to="/" className={styles.breadcrumbLink}>
                All Topics
              </Link>
            </li>
            <li aria-hidden="true" className={styles.breadcrumbSep}>
              /
            </li>
            <li aria-current="page" className={styles.breadcrumbCurrent}>
              Pomodoro Timer
            </li>
          </ol>
        </nav>

        {/* 4. Intro */}
        <section className={styles.readingSection} aria-labelledby="intro-heading">
          <h2 id="intro-heading" className={styles.h2}>
            {INTRO_COPY.heading}
          </h2>
          {INTRO_COPY.paragraphs.map((paragraph) => (
            <p key={paragraph} className={styles.bodyText}>
              {paragraph}
            </p>
          ))}
        </section>

        {/* 5. How to use */}
        <section className={styles.readingSection} aria-labelledby="howto-heading">
          <h2 id="howto-heading" className={styles.h2}>
            How to use this timer
          </h2>
          <ol className={styles.stepsList}>
            {HOW_TO_STEPS.map((step, index) => (
              <li key={step} className={styles.stepItem}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <span className={styles.stepText}>{step}</span>
              </li>
            ))}
          </ol>
          <p className={styles.shortcutLine}>{KEYBOARD_SHORTCUTS_LINE}</p>
        </section>

        {/* 6. Feature list (9 items) */}
        <section className={styles.wideSection} aria-labelledby="features-heading">
          <h2 id="features-heading" className={styles.h2}>
            Everything built into {BRAND_NAME}
          </h2>
          <ul className={styles.featureGrid}>
            {FEATURES_LIST.map((feature) => (
              <li key={feature.id} className={styles.featureCard}>
                <span className={styles.featureIcon}>
                  {FEATURE_ICONS[feature.id] ?? <Timer size={20} aria-hidden="true" />}
                </span>
                <h3 className={styles.h3}>{feature.title}</h3>
                <p className={styles.cardText}>{feature.description}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 7. About the Pomodoro Technique */}
        <section
          id="about-technique"
          className={styles.readingSection}
          aria-labelledby="about-heading"
        >
          <h2 id="about-heading" className={styles.h2}>
            {ABOUT_TECHNIQUE_COPY.heading}
          </h2>
          {ABOUT_TECHNIQUE_COPY.intro.map((paragraph) => (
            <p key={paragraph} className={styles.bodyText}>
              {paragraph}
            </p>
          ))}

          <div className={styles.subPair}>
            <article className={styles.subCard}>
              <h3 className={styles.h3}>{ABOUT_TECHNIQUE_COPY.focusSprintHeading}</h3>
              <p className={styles.cardText}>{ABOUT_TECHNIQUE_COPY.focusSprintBody}</p>
            </article>
            <article className={styles.subCard}>
              <h3 className={styles.h3}>{ABOUT_TECHNIQUE_COPY.breakHeading}</h3>
              <p className={styles.cardText}>{ABOUT_TECHNIQUE_COPY.breakBody}</p>
            </article>
          </div>
        </section>

        {/* 8. Use cases */}
        <section className={styles.readingSection} aria-labelledby="use-cases-heading">
          <h2 id="use-cases-heading" className={styles.h2}>
            Ways people use focus sprints
          </h2>
          <div className={styles.useCaseStack}>
            {USE_CASES_LIST.map((item) => (
              <article key={item.id} className={styles.useCaseItem}>
                <h3 className={styles.h3}>{item.title}</h3>
                <p className={styles.bodyText}>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 9. Call to action band */}
        <section className={styles.wideSection} aria-labelledby="cta-heading">
          <div className={styles.ctaBand}>
            <div>
              <h2 id="cta-heading" className={styles.ctaHeading}>
                Explore the rest of The Junior Decrypter
              </h2>
              <p className={styles.ctaText}>
                Between study sprints, try hands-on playgrounds for Binary switches, Morse
                code beeps, Password Labs, and our vector Paint Studio.
              </p>
            </div>
            <Link to="/" className={styles.ctaBtn}>
              Browse all playgrounds →
            </Link>
          </div>
        </section>

        {/* 10. More free tools */}
        <section
          id="more-tools"
          className={styles.wideSection}
          aria-labelledby="more-tools-heading"
        >
          <h2 id="more-tools-heading" className={styles.h2}>
            More free tools
          </h2>
          <div className={styles.toolGrid}>
            {MORE_TOOLS_LIST.map((tool) => (
              <article key={tool.id} className={styles.toolCard}>
                <span className={styles.toolBadge}>{tool.status}</span>
                <h3 className={styles.h3}>{tool.title}</h3>
                <p className={styles.cardText}>{tool.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 11. FAQ Accordion */}
        <section id="faq" className={styles.readingSection} aria-labelledby="faq-heading">
          <h2 id="faq-heading" className={styles.h2}>
            Frequently asked questions
          </h2>
          <div className={styles.faqList}>
            {FAQ_LIST.map((item) => (
              <details key={item.id} className={styles.faqItem}>
                <summary className={styles.faqSummary}>{item.question}</summary>
                <p className={styles.faqAnswer}>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      {/* 12. Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerGrid}>
            <div className={styles.footerBrandCol}>
              <div className={styles.brand}>
                <FocusPulseLogo />
                <span>{BRAND_NAME}</span>
              </div>
              <p className={styles.footerTagline}>
                Calm, browser-based focus sprints and breaks — part of The Junior
                Decrypter playground.
              </p>
            </div>

            <div>
              <h3 className={styles.footerHeading}>Tools</h3>
              <ul className={styles.footerLinks}>
                <li>
                  <a href="#top">Pomodoro Timer</a>
                </li>
                <li>
                  <Link to="/binary">Learn Binary</Link>
                </li>
                <li>
                  <Link to="/morse">Learn Morse Code</Link>
                </li>
                <li>
                  <Link to="/password-labs">Password Labs</Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className={styles.footerHeading}>Resources</h3>
              <ul className={styles.footerLinks}>
                <li>
                  <a href="#howto-heading">How to use</a>
                </li>
                <li>
                  <a href="#about-technique">About the method</a>
                </li>
                <li>
                  <a href="#faq">FAQ</a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className={styles.footerHeading}>Legal</h3>
              <ul className={styles.footerLinks}>
                <li>
                  <a href="#storage-notice">Browser storage</a>
                </li>
                <li>
                  <Link to="/">No accounts or ads</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <p className={styles.copyright}>
              © {new Date().getFullYear()} {BRAND_NAME} · The Junior Decrypter
            </p>
          </div>

          {!pomodoro.cookieDismissed ? (
            <div
              id="storage-notice"
              className={styles.cookieNotice}
              role="region"
              aria-label="Local browser storage notice"
            >
              <p className={styles.cookieText}>
                We use only your browser’s local storage to remember timer durations,
                toggles, and today’s completed count. No tracking cookies, no servers.
              </p>
              <button
                type="button"
                onClick={pomodoro.handleDismissCookieNotice}
                className={styles.cookieBtn}
              >
                Got it
              </button>
            </div>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
