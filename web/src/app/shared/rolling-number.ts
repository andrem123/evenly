import { Component, ElementRef, afterRenderEffect, computed, input, viewChild } from '@angular/core';
import { formatMoney } from '../core/money';
import { SPRING, play } from '../core/motion';

/**
 * A money amount whose digits roll when the value changes: each changed
 * character slides up and blurs out while the new one slides in from below.
 * Digits are compared right-to-left, so "$1,990" -> "$1,466" only rolls the last three.
 *
 * The visible digits are built by hand (one span per character) so Motion can animate
 * each one; screen readers get the plain text instead.
 */
@Component({
  selector: 'app-rolling-number',
  template: `<span #track class="whitespace-nowrap" aria-hidden="true"></span><span class="sr-only">{{ text() }}</span>`,
})
export class RollingNumber {
  readonly value = input.required<number>();
  readonly currency = input.required<string>();
  /** Draw cents smaller (for giant numbers). */
  readonly smallCents = input(true);

  protected text = computed(() => formatMoney(this.value(), this.currency()));
  private track = viewChild.required<ElementRef<HTMLElement>>('track');
  private cells: HTMLElement[] = [];

  constructor() {
    afterRenderEffect(() => this.render(this.track().nativeElement, this.text()));
  }

  private render(track: HTMLElement, text: string) {
    const chars = [...text];
    const centsFrom = this.smallCents() && text.includes('.') ? text.lastIndexOf('.') : Infinity;
    const firstRender = this.cells.length === 0;

    // Match lengths by adding/removing cells on the left (numbers grow leftwards).
    const diff = chars.length - this.cells.length;
    if (diff > 0) {
      const added = Array.from({ length: diff }, () => this.cell());
      track.prepend(...added);
      this.cells.unshift(...added);
    } else if (diff < 0) {
      this.cells.splice(0, -diff).forEach((c) => c.remove());
    }

    chars.forEach((ch, i) => {
      const cell = this.cells[i];
      cell.classList.toggle('roll-small', i >= centsFrom);
      if (cell.dataset['ch'] === ch) return;
      cell.dataset['ch'] = ch;
      this.swap(cell, ch, firstRender ? i * 0.025 : 0);
    });
  }

  private cell(): HTMLElement {
    const el = document.createElement('span');
    el.className = 'roll-cell';
    return el;
  }

  private swap(cell: HTMLElement, ch: string, delay: number) {
    const old = cell.querySelector<HTMLElement>('.roll-glyph:not(.leaving)');
    if (old) {
      old.classList.add('leaving');
      play(old, { y: ['0em', '-0.55em'], opacity: [1, 0], filter: ['blur(0px)', 'blur(5px)'] }, { duration: 0.2, ease: 'easeIn' })
        .then(() => old.remove());
    }

    const glyph = document.createElement('span');
    glyph.className = 'roll-glyph';
    glyph.textContent = ch;
    cell.append(glyph);
    play(
      glyph,
      { y: ['0.55em', '0em'], opacity: [0, 1], filter: ['blur(5px)', 'blur(0px)'] },
      { ...SPRING.snappy, delay, opacity: { duration: 0.2, delay }, filter: { duration: 0.25, delay } },
    );
  }
}
