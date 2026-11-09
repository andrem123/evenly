import { Component, inject, signal } from '@angular/core';
import { LucideCheck, LucideSparkles } from '@lucide/angular';
import { GroupStore } from '../core/group.store';
import { Settlement } from '../core/models';
import { play } from '../core/motion';
import { PopIn } from '../shared/pop-in';
import { RollingNumber } from '../shared/rolling-number';
import { ToastService } from '../shared/toast';

/** The main answer of the app: who pays whom to get everyone even. */
@Component({
  selector: 'app-settle-up',
  host: { class: 'block' },
  imports: [RollingNumber, PopIn, LucideCheck, LucideSparkles],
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
          @for (s of settlements; track key(s)) {
            <li #row class="py-6">
              <div class="flex items-center justify-between gap-4">
                <p class="min-w-0 text-lg leading-snug sm:text-xl">
                  <span class="font-semibold">{{ s.from.name }}</span>
                  <span class="text-ink/50"> pays </span>
                  <span class="font-semibold">{{ s.to.name }}</span>
                </p>
                <button type="button" class="btn btn-sm btn-outline shrink-0" [disabled]="paying() === key(s)" (click)="markPaid(s, row)">
                  <svg lucideCheck [size]="15" [strokeWidth]="2.5"></svg>
                  {{ paying() === key(s) ? 'Saving…' : 'Mark as paid' }}
                </button>
              </div>
              <p class="display mt-3 text-[2.75rem] sm:text-6xl">
                <app-rolling-number [value]="s.amount" [currency]="store.currency()" />
              </p>
            </li>
          }
        </ul>
      } @else {
        <div class="flex items-center gap-5 rounded-[2rem] bg-lime px-7 py-8" [appPopIn]="celebrate()">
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
  private toast = inject(ToastService);
  protected paying = signal<string | null>(null);
  /** True once the last settlement was just paid, so "All square" pops in. */
  protected celebrate = signal(false);

  protected key = (s: Settlement) => `${s.from.id}-${s.to.id}`;

  async markPaid(s: Settlement, row: HTMLElement) {
    this.paying.set(this.key(s));
    const isLast = (this.store.balances()?.settlements.length ?? 0) === 1;

    // Fade + blur the row out and collapse its height while the payment saves.
    const style = getComputedStyle(row);
    row.style.overflow = 'hidden';
    const exit = play(
      row,
      {
        opacity: [1, 0],
        filter: ['blur(0px)', 'blur(6px)'],
        height: [`${row.offsetHeight}px`, '0px'],
        paddingTop: [style.paddingTop, '0px'],
        paddingBottom: [style.paddingBottom, '0px'],
      },
      { duration: 0.34, ease: [0.4, 0, 0.2, 1], opacity: { duration: 0.2 } },
    );

    this.celebrate.set(isLast);
    const result = await this.store.addPayment(
      { from_member_id: s.from.id, to_member_id: s.to.id, amount: s.amount },
      new Promise<void>((done) => exit.then(() => done())),
    );
    this.paying.set(null);

    if (!result) {
      // Saving failed: bring the row back.
      exit.stop();
      row.removeAttribute('style');
      return;
    }
    if (row.isConnected) row.removeAttribute('style'); // the same pair still owes (rare): show it again
    const paymentId = result.value.id;
    this.toast.show('Payment recorded', () => this.store.deletePayment(paymentId));
  }
}
