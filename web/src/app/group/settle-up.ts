import { Component, inject, signal } from '@angular/core';
import { LucideCheck, LucideSparkles } from '@lucide/angular';
import { GroupStore } from '../core/group.store';
import { Settlement } from '../core/models';
import { CountUp } from '../shared/count-up';

/** The main answer of the app: who pays whom to get everyone even. */
@Component({
  selector: 'app-settle-up',
  host: { class: 'block' },
  imports: [CountUp, LucideCheck, LucideSparkles],
  template: `
    @let settlements = store.balances()?.settlements ?? [];
    <section aria-labelledby="settle-title">
      <div class="mb-2 flex items-baseline justify-between">
        <h2 id="settle-title" class="display text-2xl">Settle up</h2>
        @if (settlements.length) {
          <span class="text-sm text-ink/50">{{ settlements.length }} {{ settlements.length === 1 ? 'payment' : 'payments' }} to even out</span>
        }
      </div>

      @if (settlements.length) {
        <ul class="divide-y divide-ink/10 border-y border-ink/10">
          @for (s of settlements; track s.from.id + '-' + s.to.id) {
            <li class="py-6">
              <div class="flex items-center justify-between gap-4">
                <p class="min-w-0 text-lg leading-snug sm:text-xl">
                  <span class="font-semibold">{{ s.from.name }}</span>
                  <span class="text-ink/50"> pays </span>
                  <span class="font-semibold">{{ s.to.name }}</span>
                </p>
                <button
                  type="button"
                  class="btn btn-sm btn-outline shrink-0"
                  [disabled]="paying() === key(s)"
                  (click)="markPaid(s)"
                >
                  <svg lucideCheck [size]="15" [strokeWidth]="2.5"></svg>
                  {{ paying() === key(s) ? 'Saving…' : 'Mark as paid' }}
                </button>
              </div>
              <p class="display mt-3 text-[2.75rem] sm:text-6xl">
                <app-count-up [value]="s.amount" [currency]="store.currency()" />
              </p>
            </li>
          }
        </ul>
      } @else {
        <div class="flex items-center gap-5 rounded-[2rem] bg-lime px-7 py-8">
          <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-lime">
            <svg lucideSparkles [size]="26" [strokeWidth]="2"></svg>
          </span>
          <div>
            <p class="display text-3xl">All square</p>
            <p class="mt-1.5 text-[15px] text-ink/70">
              {{ store.expenses().length ? 'Nobody owes anybody. Enjoy the next round.' : 'Nothing to settle yet. Add the first expense to get going.' }}
            </p>
          </div>
        </div>
      }
    </section>
  `,
})
export class SettleUp {
  protected store = inject(GroupStore);
  protected paying = signal<string | null>(null);

  protected key = (s: Settlement) => `${s.from.id}-${s.to.id}`;

  async markPaid(s: Settlement) {
    this.paying.set(this.key(s));
    await this.store.addPayment({ from_member_id: s.from.id, to_member_id: s.to.id, amount: s.amount });
    this.paying.set(null);
  }
}
