import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number | null;
  decimals?: number;
  durationMs?: number;
  className?: string;
}

/**
 * Smoothly interpolates numeric telemetry readouts when new readings arrive.
 * Honors prefers-reduced-motion and renders tabular figures for zero layout jitter.
 */
export function AnimatedNumber({
  value,
  decimals = 2,
  durationMs = 450,
  className = '',
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState<number | null>(value);
  const previousValueRef = useRef<number | null>(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (value === null || !Number.isFinite(value)) {
      previousValueRef.current = null;
      setDisplayValue(null);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const startValue = previousValueRef.current;
    if (prefersReducedMotion || startValue === null || startValue === value) {
      previousValueRef.current = value;
      setDisplayValue(value);
      return;
    }

    const startTime = performance.now();
    const delta = value - startValue;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Ease-out cubic settling curve
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startValue + delta * eased;
      setDisplayValue(next);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        previousValueRef.current = value;
        setDisplayValue(value);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [value, durationMs]);

  if (displayValue === null || !Number.isFinite(displayValue)) {
    return <span className={`tabular-nums ${className}`}>--</span>;
  }

  return <span className={`tabular-nums ${className}`}>{displayValue.toFixed(decimals)}</span>;
}
