import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { CATEGORY_EMOJI, CATEGORY_LABELS } from '../core/categories';
import { GroupStore } from '../core/group.store';

@Component({
  selector: 'app-expense-list',
  host: { class: 'block' },
  imports: [CurrencyPipe, DatePipe],
  template: `
    <section class="card">
      <div class="mb-4 flex items-baseline justify-between">
        <h2 class="card-title">Expenses</h2>
        <span class="text-sm text-slate-400">{{ store.expenses().length }}</span>
      </div>

      <ul class="-mx-2 divide-y divide-slate-100">
        @for (e of store.expenses(); track e.id) {
          <li class="group flex items-center gap-4 px-2 py-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-lg" [title]="labels[e.category]">
              {{ emoji[e.category] }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-slate-900">{{ e.description }}</p>
              <p class="text-xs text-slate-500">{{ e.paid_by?.name }} paid · {{ e.spent_on | date: 'MMM d' }}</p>
            </div>
            <span class="text-sm font-semibold tabular-nums">{{ e.amount | currency: store.currency() }}</span>
            <button
              type="button"
              class="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100"
              aria-label="Delete expense"
              (click)="store.deleteExpense(e.id)"
            >
              ✕
            </button>
          </li>
        } @empty {
          <li class="px-2 py-8 text-center text-sm text-slate-500">No expenses yet. Add the first one!</li>
        }
      </ul>
    </section>
  `,
})
export class ExpenseList {
  protected store = inject(GroupStore);
  protected labels = CATEGORY_LABELS;
  protected emoji = CATEGORY_EMOJI;
}
