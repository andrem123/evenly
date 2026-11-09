import { Component, ElementRef, afterRenderEffect, inject, input } from '@angular/core';
import { SPRING, play, reducedMotion } from '../core/motion';

/**
 * Renders a short string (a formatted amount) one character per cell and animates changes:
 * - a character that appears springs in from below with a slight blur,
 * - a character that disappears slides out upward and blurs,
 * - a character that changes rolls (old out, new in),
 * - everything else slides smoothly to its new spot (so commas re-flow).
 *
 * Characters keep their identity between renders through a key:
 * integer digits are counted from the right (`align="right"`, for values that change as a whole,
 * where the ones digit should stay the ones digit) or from the left (`align="left"`, for typing,
 * where earlier digits should stay put). Commas are counted from the right so they glide as digits
 * are added. Decimal digits are counted from the decimal point.
 *
 * The host is aria-hidden: callers provide the readable text separately.
 */
@Component({
  selector: 'app-rolling-text',
  host: { class: 'roll-track', 'aria-hidden': 'true' },
  template: '',
})
export class RollingText {
  readonly text = input.required<string>();
  readonly align = input<'left' | 'right'>('right');
  /** Draw everything after the decimal point smaller. */
  readonly smallCents = input(false);
  /** Roll the characters in on the first render too. */
  readonly animateFirst = input(true);

  private track = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private cells = new Map<string, HTMLElement>();
  private rendered = false;

  constructor() {
    afterRenderEffect(() => this.render(this.text()));
  }

  private render(text: string) {
    const items = keyed(text, this.align());
    const first = !this.rendered;
    this.rendered = true;
    const animate = !reducedMotion() && (!first || this.animateFirst());

    // FLIP, step 1: remember where every current cell is.
    const trackLeft = this.track.getBoundingClientRect().left;
    const before = new Map<string, number>();
    this.cells.forEach((cell, key) => before.set(key, cell.getBoundingClientRect().left - trackLeft));

    // Cells whose key is gone: take them out of the flow where they stand, then animate out.
    const keep = new Set(items.map((i) => i.key));
    this.cells.forEach((cell, key) => {
      if (keep.has(key)) return;
      this.cells.delete(key);
      if (!animate) return cell.remove();
      cell.classList.add('leaving');
      cell.style.left = `${before.get(key)}px`;
      play(cell, { y: '-0.5em', opacity: 0, filter: 'blur(5px)' }, { duration: 0.2, ease: 'easeIn' }).then(() => cell.remove());
    });

    // Build the new order, reusing cells by key.
    const centsFrom = this.smallCents() ? text.indexOf('.') : -1;
    items.forEach((item, index) => {
      let cell = this.cells.get(item.key);
      if (!cell) {
        cell = document.createElement('span');
        cell.className = 'roll-cell';
        this.cells.set(item.key, cell);
      }
      cell.classList.toggle('roll-small', centsFrom !== -1 && index >= centsFrom);
      this.track.append(cell); // appending an existing node moves it into order
      if (cell.dataset['ch'] !== item.ch) {
        cell.dataset['ch'] = item.ch;
        this.setGlyph(cell, item.ch, animate, first ? index * 0.025 : 0);
      }
    });

    // FLIP, step 2: slide kept cells from their old spot to the new one.
    if (!animate || first) return;
    this.cells.forEach((cell, key) => {
      const from = before.get(key);
      if (from === undefined) return;
      const dx = from - (cell.getBoundingClientRect().left - trackLeft);
      if (Math.abs(dx) > 0.5) play(cell, { x: [dx, 0] }, SPRING.snappy);
    });
  }

  /** Swap the character shown in a cell: old glyph rolls up and out, new one springs in from below. */
  private setGlyph(cell: HTMLElement, ch: string, animate: boolean, delay: number) {
    const old = cell.querySelector<HTMLElement>('.roll-glyph:not(.leaving)');
    const glyph = document.createElement('span');
    glyph.className = 'roll-glyph';
    glyph.textContent = ch;

    if (!animate) {
      old?.remove();
      cell.append(glyph);
      return;
    }
    if (old) {
      old.classList.add('leaving');
      play(old, { y: ['0em', '-0.55em'], opacity: [1, 0], filter: ['blur(0px)', 'blur(5px)'] }, { duration: 0.2, ease: 'easeIn' })
        .then(() => old.remove());
    }
    cell.append(glyph);
    play(
      glyph,
      { y: ['0.55em', '0em'], opacity: [0, 1], filter: ['blur(5px)', 'blur(0px)'] },
      { ...SPRING.snappy, delay, opacity: { duration: 0.2, delay }, filter: { duration: 0.25, delay } },
    );
  }
}

/** Gives every character a stable key (see class docs). */
function keyed(text: string, align: 'left' | 'right'): { key: string; ch: string }[] {
  const chars = [...text];
  const dot = text.indexOf('.');
  const intEnd = dot === -1 ? chars.length : dot;
  const intDigits = chars.slice(0, intEnd).filter((c) => /\d/.test(c)).length;

  let digitFromLeft = 0;
  let commasSeen = 0;
  const totalCommas = chars.slice(0, intEnd).filter((c) => c === ',').length;

  return chars.map((ch, i) => {
    if (i < intEnd && /\d/.test(ch)) {
      const n = align === 'left' ? digitFromLeft : intDigits - 1 - digitFromLeft;
      digitFromLeft++;
      return { key: `i${n}`, ch };
    }
    if (i < intEnd && ch === ',') return { key: `c${totalCommas - 1 - commasSeen++}`, ch };
    if (i === dot) return { key: 'dot', ch };
    if (i > dot && dot !== -1) return { key: `f${i - dot}`, ch };
    return { key: `s${i}`, ch }; // currency symbol and anything else, by position
  });
}
