import { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import styles from './ReadAloudButton.module.css';

interface ReadAloudButtonProps {
  text: string;
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Child-friendly read-aloud control using the browser Web Speech API.
 * Never auto-plays: speech starts only after an explicit tap or key press.
 */
export function ReadAloudButton({
  text,
  label = 'Read aloud',
  compact = false,
  className = '',
}: ReadAloudButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  const handleToggle = useCallback(() => {
    if (!supported) {
      return;
    }
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }

    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1.05;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  }, [speaking, supported, text]);

  const displayText = !supported ? 'No voice' : speaking ? 'Stop' : label;

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={!supported}
      aria-pressed={speaking}
      aria-label={speaking ? 'Stop reading aloud' : label}
      className={`${styles.button} ${compact ? styles.compact : ''} ${speaking ? styles.active : ''} ${className}`}
    >
      {supported ? (
        <Volume2 size={24} strokeWidth={2.4} aria-hidden="true" />
      ) : (
        <VolumeX size={24} strokeWidth={2.4} aria-hidden="true" />
      )}
      {!compact ? <span className={styles.label}>{displayText}</span> : null}
    </button>
  );
}
