import { useCallback, useEffect, useState } from 'react';

export const DEFAULT_FACT_REFRESH_MS = 180_000;

/**
 * Cycles through curated fun facts on a gentle timer (default: every 3 minutes)
 * while letting learners advance manually at any time.
 */
export function useRotatingFact(
  facts: readonly string[],
  intervalMs: number = DEFAULT_FACT_REFRESH_MS,
) {
  const [index, setIndex] = useState(0);

  const nextFact = useCallback(() => {
    if (facts.length <= 1) {
      return;
    }
    setIndex((prev) => (prev + 1) % facts.length);
  }, [facts.length]);

  useEffect(() => {
    if (facts.length <= 1 || intervalMs <= 0) {
      return;
    }
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % facts.length);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [facts.length, intervalMs]);

  const safeIndex = facts.length === 0 ? 0 : index % facts.length;

  return {
    fact: facts[safeIndex] ?? '',
    factNumber: facts.length === 0 ? 0 : safeIndex + 1,
    totalFacts: facts.length,
    nextFact,
  };
}
