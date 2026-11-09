import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { GroupStore } from '../core/group.store';

@Component({
  selector: 'app-balances-card',
  host: { class: 'block' },
  imports: [CurrencyPipe],
  template: `
    @let b = store.balances();
    @let cur = store.currency();
    <section class="card">
      <h2 class="card-title mb-4">Balances</h2>

      @if (b && b.members.length) {
        <div class="-mx-2 overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-xs font-medium tracking-wide text-slate-400 uppercase">
                <th class="px-2 pb-2 font-medium">Member</th>
                <th class="px-2 pb-2 text-right font-medium">Paid</th>
                <th class="px-2 pb-2 text-right font-medium">Share</th>
                <th class="px-2 pb-2 text-right font-medium">Net</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (m of b.members; track m.id) {
                <tr>
                  <td class="px-2 py-3 font-medium text-slate-900">{{ m.name }}</td>
                  <td class="px-2 py-3 text-right text-slate-500 tabular-nums">{{ m.paid | currency: cur }}</td>
                  <td class="px-2 py-3 text-right text-slate-500 tabular-nums">{{ m.owed | currency: cur }}</td>
                  <td class="px-2 py-3 text-right tabular-nums">
                    <span
                      class="rounded-lg px-2 py-1 font-semibold"
                      [class]="m.net > 0 ? 'bg-emerald-50 text-emerald-700' : m.net < 0 ? 'bg-rose-50 text-rose-700' : 'text-slate-400'"
                    >
                      {{ m.net > 0 ? '+' : '' }}{{ m.net | currency: cur }}
                    </span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h3 class="mt-8 mb-3 text-sm font-semibold text-slate-900">Settle up</h3>
        @if (b.settlements.length) {
          <ul class="space-y-2">
            @for (s of b.settlements; track $index) {
              <li class="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <span class="font-medium text-slate-900">{{ s.from.name }}</span>
                <span class="text-slate-400">pays</span>
                <span class="font-medium text-slate-900">{{ s.to.name }}</span>
                <span class="ml-auto font-semibold text-indigo-600 tabular-nums">{{ s.amount | currency: cur }}</span>
              </li>
            }
          </ul>
        } @else {
          <p class="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Everyone is settled up. 🎉</p>
        }
      } @else {
        <p class="text-sm text-slate-500">Balances appear once the group has members.</p>
      }
    </section>
  `,
})
export class BalancesCard {
  protected store = inject(GroupStore);
}
