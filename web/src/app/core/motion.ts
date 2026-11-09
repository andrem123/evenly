import { animate } from 'motion';

/**
 * Thin wrapper around Motion's `animate` so every animation in the app:
 * - uses the same few spring presets (subtle and fast), and
 * - finishes instantly when the user prefers reduced motion.
 */
export const SPRING = {
  /** Quick, almost no overshoot: rows, numbers, underline. */
  snappy: { type: 'spring', visualDuration: 0.3, bounce: 0.1 },
  /** A little bounce: toasts, "All square", dialogs. */
  bouncy: { type: 'spring', visualDuration: 0.38, bounce: 0.28 },
  /** Bottom sheet. */
  sheet: { type: 'spring', visualDuration: 0.4, bounce: 0.12 },
} as const;

type Keyframes = Parameters<typeof animate>[1];
type Options = Parameters<typeof animate>[2];

export function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function play(el: Element | Element[], keyframes: Keyframes, options?: Options) {
  return animate(el as Element, keyframes as never, (reducedMotion() ? { duration: 0 } : options) as never);
}
