import { Component, computed, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';
import { CATEGORY_META } from '../core/categories';
import { GroupStore } from '../core/group.store';
import { MoneyPipe } from '../core/money';

/** Spending by category as one stacked horizontal bar plus a legend. */
@Component({
  selector: 'app-category-bar',
  host: { class: 'block' },
  imports: [MoneyPipe, LucideDynamicIcon],
  template: `
    @if (rows().length) {
      <section aria-labelledby="spend-title">
        <h2 id="spend-title" class="display mb-5 text-2xl">Where it went</h2>

        <div class="flex h-5 w-full gap-[3px] overflow-hidden rounded-full" role="img" [attr.aria-label]="summary()">
          @for (r of rows(); track r.category) {
            <div class="h-full transition-[flex-grow] duration-700 ease-out first:rounded-l-full last:rounded-r-full" [style.flex-grow]="r.total" [style.background]="r.meta.color"></div>
          }
        </div>

        <ul class="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
          @for (r of rows(); track r.category) {
            <li class="flex items-center gap-3 border-b border-ink/10 py-3">
              <span class="h-3 w-3 shrink-0 rounded-full ring-1 ring-ink/10" [style.background]="r.meta.color"></span>
              <svg [lucideIcon]="r.meta.icon" [size]="17" [strokeWidth]="2" class="shrink-0 text-ink/50"></svg>
              <span class="flex-1 text-[15px]">{{ r.meta.label }}</span>
              <span class="text-sm text-ink/45 tabular-nums">{{ r.percent }}%</span>
              <span class="w-24 text-right font-semibold tabular-nums">{{ r.total | money: store.currency() }}</span>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class CategoryBar {
  protected store = inject(GroupStore);

  protected rows = computed(() => {
    const stats = this.store.stats();
    if (!stats || !stats.total) return [];
    return stats.categories.map((c) => ({
      ...c,
      meta: CATEGORY_META[c.category] ?? CATEGORY_META.other,
      percent: Math.round((c.total / stats.total) * 100),
    }));
  });

  protected summary = computed(() => this.rows().map((r) => `${r.meta.label} ${r.percent}%`).join(', '));
}
