import styles from './InstructionBanner.module.css';

interface InstructionBannerProps {
  heading: string;
  steps: readonly string[];
}

export function InstructionBanner({ heading, steps }: InstructionBannerProps) {
  return (
    <aside className={`squircle-shadow-wrap`} aria-label={heading}>
      <div className={`squircle-card ${styles.banner}`}>
        <div className={styles.header}>
          <span className={styles.icon} aria-hidden="true">
            ?
          </span>
          <h3 className={styles.heading}>{heading}</h3>
        </div>
        <ol className={styles.list}>
          {steps.map((step) => (
            <li key={step} className={styles.item}>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
