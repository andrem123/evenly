import { Component, computed, input } from '@angular/core';
import { formatMoney } from '../core/money';
import { RollingText } from './rolling-text';

/**
 * A money amount whose digits roll when the value changes (see RollingText).
 * Screen readers get the plain formatted text.
 */
@Component({
  selector: 'app-rolling-number',
  imports: [RollingText],
  template: `<app-rolling-text [text]="text()" [smallCents]="smallCents()" align="right" /><span class="sr-only">{{ text() }}</span>`,
})
export class RollingNumber {
  readonly value = input.required<number>();
  readonly currency = input.required<string>();
  /** Draw cents smaller (for giant numbers). */
  readonly smallCents = input(true);

  protected text = computed(() => formatMoney(this.value(), this.currency()));
}
