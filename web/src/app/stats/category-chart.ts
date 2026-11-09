import { CurrencyPipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, computed, effect, inject, viewChild } from '@angular/core';
import { ArcElement, Chart, DoughnutController, Tooltip } from 'chart.js';
import { ACCENT_SHADES, CATEGORY_LABELS } from '../core/categories';
import { GroupStore } from '../core/group.store';

// Register only the Chart.js pieces we use, to keep the bundle small.
Chart.register(DoughnutController, ArcElement, Tooltip);

@Component({
  selector: 'app-category-chart',
  host: { class: 'block' },
  imports: [CurrencyPipe],
  template: `
    <section class="card">
      <h2 class="card-title mb-4">Spending by category</h2>

      <div [hidden]="!rows().length">
        <div class="relative mx-auto aspect-square max-w-56">
          <canvas #canvas aria-label="Spending by category chart" role="img"></canvas>
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-xs text-slate-400">Total</span>
            <span class="text-lg font-semibold tabular-nums">{{ store.stats()?.total ?? 0 | currency: store.currency() : 'symbol' : '1.0-0' }}</span>
          </div>
        </div>

        <ul class="mt-6 space-y-2">
          @for (r of rows(); track r.label) {
            <li class="flex items-center gap-3 text-sm">
              <span class="h-2.5 w-2.5 rounded-full" [style.background]="r.color"></span>
              <span class="flex-1 text-slate-600">{{ r.label }}</span>
              <span class="font-medium tabular-nums">{{ r.total | currency: store.currency() }}</span>
            </li>
          }
        </ul>
      </div>

      @if (!rows().length) {
        <p class="py-6 text-center text-sm text-slate-500">Nothing spent yet.</p>
      }
    </section>
  `,
})
export class CategoryChart implements OnDestroy {
  protected store = inject(GroupStore);
  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart<'doughnut'>;

  protected rows = computed(() =>
    (this.store.stats()?.categories ?? []).map((c, i) => ({
      label: CATEGORY_LABELS[c.category] ?? c.category,
      total: c.total,
      color: ACCENT_SHADES[i % ACCENT_SHADES.length],
    })),
  );

  constructor() {
    effect(() => this.render(this.rows()));
  }

  private render(rows: { label: string; total: number; color: string }[]) {
    const data = {
      labels: rows.map((r) => r.label),
      datasets: [{ data: rows.map((r) => r.total), backgroundColor: rows.map((r) => r.color), borderWidth: 0 }],
    };

    if (this.chart) {
      this.chart.data = data;
      this.chart.update();
      return;
    }

    const currency = this.store.currency;
    this.chart = new Chart(this.canvas().nativeElement, {
      type: 'doughnut',
      data,
      options: {
        cutout: '72%',
        maintainAspectRatio: false,
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) =>
                ' ' + new Intl.NumberFormat(undefined, { style: 'currency', currency: currency() }).format(ctx.parsed),
            },
          },
        },
      },
    });
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }
}
