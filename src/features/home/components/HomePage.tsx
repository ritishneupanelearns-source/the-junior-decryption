import { Link } from 'react-router-dom';
import { getEnabledModules, type LearningModuleMeta } from '../../../app/moduleRegistry';
import { APP_COPY, StateFeedback } from '../../../shared';
import { TopicIcon } from './TopicIcon';
import styles from './HomePage.module.css';

const MODULE_PREVIEW: Partial<Record<LearningModuleMeta['id'], string>> = {
  binary: '00101010  →  42',
  morse: '• • •   — — —   • • •   (SOS)',
  passwordLabs: 'purple-Otter-42!  →  Centuries',
};

export function HomePage() {
  const modules = getEnabledModules();

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <span className={styles.pill}>Purple Coding Playground • Ages 9+</span>
        <h1 className={styles.title}>{APP_COPY.brandTitle}</h1>
        <p className={styles.tagline}>{APP_COPY.brandTagline}</p>
      </header>

      <section className={styles.coachBar} aria-label="Byte quick welcome">
        <span className={styles.coachBadge}>Byte</span>
        <p className={styles.coachText}>{APP_COPY.homeMascotMessage}</p>
      </section>

      <section aria-label="Learning Topics">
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
                  <div className={styles.cardTop}>
                    <div className={styles.iconBox}>
                      <TopicIcon icon={mod.icon} />
                    </div>
                    <span className={styles.tileBadge}>{mod.badgeText}</span>
                  </div>

                  <h2 className={styles.tileTitle}>{mod.title}</h2>
                  <p className={styles.tileTagline}>{mod.tagline}</p>

                  {MODULE_PREVIEW[mod.id] ? (
                    <div className={styles.previewChip}>{MODULE_PREVIEW[mod.id]}</div>
                  ) : null}

                  <span className={styles.startCta}>Play Now →</span>
                </article>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
