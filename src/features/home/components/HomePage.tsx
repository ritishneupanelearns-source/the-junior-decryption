import { Link } from 'react-router-dom';
import { getEnabledModules } from '../../../app/moduleRegistry';
import { APP_COPY, InstructionBanner, MascotGuide, StateFeedback } from '../../../shared';
import { TopicIcon } from './TopicIcon';
import styles from './HomePage.module.css';

export function HomePage() {
  const modules = getEnabledModules();

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <span className={styles.pill}>Purple Coding Playground • Ages 9+</span>
        <h1 className={styles.title}>{APP_COPY.brandTitle}</h1>
        <p className={styles.tagline}>{APP_COPY.brandTagline}</p>
      </header>

      <MascotGuide
        title={APP_COPY.homeMascotTitle}
        message={APP_COPY.homeMascotMessage}
        mood="happy"
      />

      <InstructionBanner
        heading={APP_COPY.homeInstructionsHeading}
        steps={APP_COPY.homeInstructions}
      />

      <section aria-label="Learning Topics">
        <h2 className={styles.sectionTitle}>Pick a Topic to Start</h2>

        {modules.length === 0 ? (
          <StateFeedback
            kind="empty"
            title={APP_COPY.emptyModulesTitle}
            description={APP_COPY.emptyModulesDescription}
          />
        ) : (
          <div className={styles.tileGrid}>
            {modules.map((mod) => (
              <Link
                key={mod.id}
                to={mod.route}
                aria-label={`${mod.title} — ${mod.tagline}`}
                className={`squircle-shadow-wrap ${styles.tileLink}`}
              >
                <article className={`squircle-card ${styles.tileCard}`}>
                  <div className={styles.tileBadge}>{mod.badgeText}</div>
                  <div className={styles.iconBox}>
                    <TopicIcon icon={mod.icon} />
                  </div>
                  <h3 className={styles.tileTitle}>{mod.title}</h3>
                  <p className={styles.tileTagline}>{mod.tagline}</p>
                  <p className={styles.tileWhy}>
                    <strong>Why it matters:</strong> {mod.whyItMatters}
                  </p>
                  <span className={styles.startCta}>Open Lesson →</span>
                </article>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
