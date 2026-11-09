import { Component, computed, effect, input, signal, untracked } from '@angular/core';
import { formatMoney } from '../core/money';

/**
 * Shows a money amount that counts up/down to its new value (~600 ms).
 * Cents, when present, are drawn smaller so giant numbers stay readable.
 */
@Component({
  selector: 'app-count-up',
  template: `<span class="whitespace-nowrap">{{ parts().whole }}<span class="text-[0.45em] tracking-normal">{{ parts().cents }}</span></span>`,
})
export class CountUp {
  readonly value = input.required<number>();
  readonly currency = input.required<string>();

  private shown = signal(0);
  private frame = 0;

  protected parts = computed(() => {
    const text = formatMoney(this.shown(), this.currency());
    const dot = text.lastIndexOf('.');
    return dot === -1 ? { whole: text, cents: '' } : { whole: text.slice(0, dot), cents: text.slice(dot) };
  });

  constructor() {
    effect((onCleanup) => {
      const target = this.value();
      const from = untracked(this.shown);
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduce || from === target) {
        this.shown.set(target);
        return;
      }

      const start = performance.now();
      const duration = 650;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        // Snap to whole cents while animating, and land exactly on the target.
        this.shown.set(t < 1 ? Math.round((from + (target - from) * eased) * 100) / 100 : target);
        if (t < 1) this.frame = requestAnimationFrame(tick);
      };
      this.frame = requestAnimationFrame(tick);
      onCleanup(() => cancelAnimationFrame(this.frame));
    });
  }
}
