import { DatePipe } from '@angular/common';
import { Component, ElementRef, afterRenderEffect, inject, output, untracked } from '@angular/core';
import { LucideDynamicIcon, LucideHandCoins, LucideReceipt, LucideTrash2 } from '@lucide/angular';
import { CATEGORY_META } from '../core/categories';
import { GroupStore } from '../core/group.store';
import { Expense, Payment } from '../core/models';
import { MoneyPipe } from '../core/money';
import { SPRING, play } from '../core/motion';
import { ToastService } from '../shared/toast';

/** Expenses and recorded payments, newest first. */
@Component({
  selector: 'app-activity-list',
  host: { class: 'block' },
  imports: [DatePipe, MoneyPipe, LucideDynamicIcon, LucideHandCoins, LucideReceipt, LucideTrash2],
  template: `
    @let cur = store.currency();
    <ul class="divide-y divide-ink/10">
      @for (row of store.activity(); track row.kind + row.item.id) {
        @if (row.kind === 'expense') {
          @let e = row.item;
          <li class="group relative isolate flex items-center gap-4 py-4" [attr.data-key]="'expense' + e.id">
            <span class="row-flash pointer-events-none absolute inset-y-1 -inset-x-3 -z-10 rounded-2xl bg-lime opacity-0"></span>
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white">
              <svg [lucideIcon]="meta(e).icon" [size]="19" [strokeWidth]="1.9"></svg>
            </span>
            <div class="min-w-0 flex-1">
              <p class="line-clamp-2 text-[15px] leading-snug font-semibold">{{ e.description }}</p>
              <p class="truncate text-[13px] text-ink/55">
                Paid by {{ e.paid_by?.name }} · {{ e.spent_on | date: 'MMM d' }}{{ splitNote(e) }}
              </p>
            </div>
            <span class="display text-lg sm:text-xl">{{ e.amount | money: cur }}</span>
            <button type="button" class="btn-icon sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label="Delete expense" (click)="deleteExpense(e)">
              <svg lucideTrash2 [size]="17" [strokeWidth]="2"></svg>
            </button>
          </li>
        } @else {
          @let p = row.item;
          <li class="group -mx-3 my-1 flex items-center gap-4 rounded-2xl bg-lime/45 px-3 py-3.5" [attr.data-key]="'payment' + p.id">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime">
              <svg lucideHandCoins [size]="19" [strokeWidth]="1.9"></svg>
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-[15px]"><span class="font-semibold">{{ p.from?.name }}</span> paid <span class="font-semibold">{{ p.to?.name }}</span></p>
              <p class="text-[13px] text-ink/55">Payment · {{ p.paid_on | date: 'MMM d' }}</p>
            </div>
            <span class="display text-lg sm:text-xl">{{ p.amount | money: cur }}</span>
            <button type="button" class="btn-icon sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label="Delete payment" (click)="deletePayment(p)">
              <svg lucideTrash2 [size]="17" [strokeWidth]="2"></svg>
            </button>
          </li>
        }
      } @empty {
        <li class="flex flex-col items-center py-14 text-center">
          <span class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-ink/5">
            <svg lucideReceipt [size]="24" [strokeWidth]="1.8"></svg>
          </span>
          <p class="display text-xl">No expenses yet</p>
          <p class="mt-1.5 max-w-xs text-sm text-ink/55">Log the first coffee, taxi or Airbnb and Evenly does the math.</p>
          <button type="button" class="btn btn-ink mt-5" (click)="add.emit()">Add expense</button>
        </li>
      }
    </ul>
  `,
})
export class ActivityList {
  protected store = inject(GroupStore);
  private toast = inject(ToastService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly add = output<void>();

  constructor() {
    // Slide the newest row in at the top of the list, with a short lime highlight.
    afterRenderEffect(() => {
      const fresh = this.store.freshRow();
      this.store.activity();
      if (!fresh) return;
      const row = this.host.querySelector<HTMLElement>(`[data-key="${fresh.key}"]`);
      if (!row) return; // list not on screen (another tab is open)
      untracked(() => this.store.freshRow.set(null));
      if (Date.now() - fresh.at < 3000) this.slideIn(row);
    });
  }

  private slideIn(row: HTMLElement) {
    row.style.overflow = 'hidden';
    play(row, { height: [0, row.offsetHeight], opacity: [0, 1], y: [-10, 0] }, { ...SPRING.snappy, opacity: { duration: 0.25 } })
      .then(() => row.style.removeProperty('overflow'));
    const flash = row.querySelector('.row-flash');
    if (flash) play(flash, { opacity: [0.85, 0] }, { duration: 1.3, delay: 0.3, ease: 'easeOut' });
  }

  protected async deleteExpense(e: Expense) {
    if (await this.store.deleteExpense(e.id)) {
      this.toast.show('Expense deleted', () =>
        this.store.addExpense({
          description: e.description,
          amount: e.amount,
          category: e.category,
          paid_by_member_id: e.paid_by_member_id,
          participant_ids: e.participant_ids,
          spent_on: e.spent_on,
        }),
      );
    }
  }

  protected async deletePayment(p: Payment) {
    if (await this.store.deletePayment(p.id)) {
      this.toast.show('Payment deleted', () =>
        this.store.addPayment({ from_member_id: p.from_member_id, to_member_id: p.to_member_id, amount: p.amount, paid_on: p.paid_on }),
      );
    }
  }

  protected meta = (e: Expense) => CATEGORY_META[e.category] ?? CATEGORY_META.other;

  /** Mention the split only when it isn't everyone. */
  protected splitNote(e: Expense): string {
    const n = e.participant_ids.length;
    if (n >= this.store.members().length) return '';
    if (n === 1) {
      const name = this.store.members().find((m) => m.id === e.participant_ids[0])?.name;
      return ` · for ${name}`;
    }
    return ` · split ${n} ways`;
  }
}
