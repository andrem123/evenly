import { Component, ElementRef, computed, effect, input, model, signal, viewChild } from '@angular/core';
import { formatMoney } from '../core/money';
import { RollingText } from '../shared/rolling-text';

/**
 * Big amount field for the expense sheet.
 *
 * What you see is a RollingText (digits spring in/out as you type). What you type into is a real
 * <input> laid exactly on top, in the same font and size, with transparent text. That keeps the
 * caret, selection, paste, keyboard (numeric on phones), autofill and screen readers working.
 * The input's value is kept formatted ("1,250.50") so its caret lines up with the digits drawn below.
 */
@Component({
  selector: 'app-amount-input',
  imports: [RollingText],
  template: `
    <div class="flex items-baseline border-b-2 border-ink pb-2 transition-colors focus-within:border-cobalt">
      <span class="display text-5xl transition-colors" [class]="text() ? 'text-ink' : 'text-ink/20'" aria-hidden="true">{{ symbol() }}</span>
      <div class="relative min-w-0 flex-1">
        <span class="display relative block text-5xl" aria-hidden="true">
          <app-rolling-text [text]="text()" align="left" />
          @if (!text()) {
            <span class="absolute top-0 left-0 text-ink/20">0</span>
          }
        </span>
        <input
          #field
          [id]="inputId()"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          enterkeyhint="next"
          spellcheck="false"
          aria-describedby="amount-currency"
          class="display amount-field absolute inset-0 h-full w-full bg-transparent text-5xl text-transparent caret-ink outline-none"
          (input)="onInput(field)"
          (keydown)="onKeydown($event, field)"
        />
      </div>
      <span id="amount-currency" class="ml-2 text-sm font-semibold text-ink/40">{{ currency() }}</span>
    </div>
  `,
})
export class AmountInput {
  readonly currency = input.required<string>();
  readonly inputId = input('amount');
  /** The parsed amount, or null when empty. Two-way bindable: [(value)]. */
  readonly value = model<number | null>(null);

  /** What the field shows, without the symbol: "1,250.5". */
  protected text = signal('');
  protected symbol = computed(() => formatMoney(0, this.currency()).replace(/[\d.,\s]/g, ''));
  private field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  constructor() {
    // Cleared from outside (the sheet resets after saving): empty the field too.
    effect(() => {
      if (this.value() === null && this.text()) {
        this.text.set('');
        this.field().nativeElement.value = '';
      }
    });
  }

  focus() {
    this.field().nativeElement.focus();
  }

  protected onInput(el: HTMLInputElement) {
    const caret = el.selectionStart ?? el.value.length;
    // How many digits/dots were before the caret, so we can put it back after re-formatting.
    const significantBefore = el.value.slice(0, caret).replace(/[^\d.]/g, '').length;

    const text = formatTyped(el.value);
    el.value = text;
    const pos = caretAfter(text, significantBefore);
    el.setSelectionRange(pos, pos);

    this.text.set(text);
    const amount = text ? Number(text.replace(/,/g, '')) : null;
    this.value.set(amount !== null && Number.isFinite(amount) ? amount : null);
  }

  /** Backspace/Delete next to a comma removes the digit beyond it (commas aren't really "there"). */
  protected onKeydown(event: KeyboardEvent, el: HTMLInputElement) {
    const start = el.selectionStart ?? 0;
    if (start !== el.selectionEnd) return;
    if (event.key === 'Backspace' && el.value[start - 1] === ',') el.setSelectionRange(start - 1, start - 1);
    if (event.key === 'Delete' && el.value[start] === ',') el.setSelectionRange(start + 1, start + 1);
  }
}

/**
 * Turns whatever was typed or pasted into a clean amount with thousands separators:
 * "$3400.758abc" -> "3,400.75", "007" -> "7", ".5" -> "0.5". Max 7 integer digits, 2 decimals.
 */
export function formatTyped(raw: string): string {
  let clean = raw.replace(/[^\d.]/g, '');
  const dot = clean.indexOf('.');
  if (dot !== -1) clean = clean.slice(0, dot + 1) + clean.slice(dot + 1).replace(/\./g, '');

  let [int, frac] = clean.split('.') as [string, string | undefined];
  int = int.replace(/^0+(?=\d)/, '').slice(0, 7);
  if (frac !== undefined) {
    frac = frac.slice(0, 2);
    if (int === '') int = '0';
  }
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac !== undefined ? `${grouped}.${frac}` : grouped;
}

/** Position in `text` just after the n-th digit-or-dot. */
function caretAfter(text: string, significant: number): number {
  if (significant <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/[\d.]/.test(text[i]) && ++seen === significant) return i + 1;
  }
  return text.length;
}
