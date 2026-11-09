import { Component, inject } from '@angular/core';
import { GroupStore } from '../core/group.store';
import { MoneyPipe } from '../core/money';
import { RollingNumber } from '../shared/rolling-number';

/** Per member: what they paid, their share, and the result in plain words. */
@Component({
  selector: 'app-balances-list',
  host: { class: 'block' },
  imports: [MoneyPipe, RollingNumber],
  template: `
    @let cur = store.currency();
    <ul class="divide-y divide-ink/10">
      @for (m of store.balances()?.members ?? []; track m.id) {
        <li class="flex flex-wrap items-center gap-x-4 gap-y-3 py-5">
          <div class="w-full sm:w-auto sm:min-w-0 sm:flex-1">
            <p class="text-[17px] font-semibold">{{ m.name }}</p>
            <p class="mt-1 text-[13px] text-ink/55 tabular-nums">
              Paid {{ m.paid | money: cur }} · Their share {{ m.share | money: cur }}
              @if (m.sent) { · Sent {{ m.sent | money: cur }} }
              @if (m.received) { · Received {{ m.received | money: cur }} }
            </p>
          </div>
          @if (m.net > 0.004) {
            <span class="rounded-full bg-lime px-4 py-2 text-[15px] font-semibold tabular-nums">gets back <app-rolling-number [value]="m.net" [currency]="cur" [smallCents]="false" /></span>
          } @else if (m.net < -0.004) {
            <span class="rounded-full bg-coral px-4 py-2 text-[15px] font-semibold text-ink tabular-nums">owes <app-rolling-number [value]="-m.net" [currency]="cur" [smallCents]="false" /></span>
          } @else {
            <span class="rounded-full border border-ink/15 px-4 py-2 text-[15px] font-medium text-ink/60">all square</span>
          }
        </li>
      } @empty {
        <li class="py-14 text-center text-sm text-ink/55">Add people to the group to see balances.</li>
      }
    </ul>
  `,
})
export class BalancesList {
  protected store = inject(GroupStore);
}
