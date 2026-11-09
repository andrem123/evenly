import { Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideLink2, LucidePlus, LucideX } from '@lucide/angular';
import { GroupStore } from '../core/group.store';
import { formatMoney } from '../core/money';
import { ActivityList } from '../group/activity-list';
import { BalancesList } from '../group/balances-list';
import { CategoryBar } from '../group/category-bar';
import { ExpenseDialog } from '../group/expense-dialog';
import { MembersList } from '../group/members-list';
import { SettleUp } from '../group/settle-up';
import { CopyLinkButton } from '../shared/copy-link-button';
import { CountUp } from '../shared/count-up';
import { Wordmark } from '../shared/wordmark';

type Tab = 'expenses' | 'balances' | 'members';

/** /g/:slug — everything about one group. Anyone with the link can view and edit. */
@Component({
  selector: 'app-group-page',
  providers: [GroupStore],
  imports: [
    RouterLink, Wordmark, CopyLinkButton, CountUp, SettleUp, CategoryBar,
    ActivityList, BalancesList, MembersList, ExpenseDialog, LucidePlus, LucideX, LucideLink2,
  ],
  template: `
    <header class="mx-auto flex max-w-3xl items-center justify-between px-5 py-5 sm:px-8">
      <app-wordmark />
      @if (store.group()) {
        <app-copy-link-button />
      }
    </header>

    <main class="mx-auto max-w-3xl px-5 pb-24 sm:px-8">
      @if (store.error(); as error) {
        <div class="mb-5 flex items-start gap-3 rounded-2xl bg-coral px-5 py-4 text-[15px] font-medium" role="alert">
          <span class="flex-1">{{ error }}</span>
          <button type="button" aria-label="Dismiss" (click)="store.dismissError()"><svg lucideX [size]="18" [strokeWidth]="2.5"></svg></button>
        </div>
      }

      @if (store.loading()) {
        <div class="h-72 animate-pulse rounded-[2rem] bg-cobalt/15"></div>
      } @else if (store.notFound()) {
        <section class="py-20 text-center">
          <p class="display text-5xl sm:text-6xl">Hmm.</p>
          <p class="mx-auto mt-4 max-w-sm text-[17px] text-ink/60">This link doesn’t lead to a group. Double-check it, or start a new one.</p>
          <a routerLink="/" class="btn btn-ink mt-8">Create a group</a>
        </section>
      } @else if (store.group(); as group) {
        @if (isNew() && !dismissedWelcome()) {
          <div class="relative mb-5 flex flex-wrap items-center gap-4 rounded-[2rem] bg-ink px-6 py-5 text-white">
            <span class="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lime text-ink sm:flex"><svg lucideLink2 [size]="20" [strokeWidth]="2.25"></svg></span>
            <div class="w-full pr-8 sm:w-auto sm:flex-1">
              <p class="font-semibold">Your group is ready.</p>
              <p class="text-sm text-white/65">Share this link. Anyone who has it can view and add expenses.</p>
            </div>
            <app-copy-link-button variant="btn-lime" />
            <button type="button" class="absolute top-5 right-5 text-white/50 hover:text-white sm:static" aria-label="Dismiss" (click)="dismissedWelcome.set(true)"><svg lucideX [size]="18" [strokeWidth]="2.5"></svg></button>
          </div>
        }

        <!-- Hero -->
        <section class="relative overflow-hidden rounded-[2rem] bg-cobalt px-6 pt-7 pb-6 text-white sm:px-10 sm:pt-10 sm:pb-8">
          <div class="pointer-events-none absolute -top-14 -right-14 h-32 w-32 rounded-full bg-lime sm:-top-20 sm:-right-20 sm:h-52 sm:w-52" aria-hidden="true"></div>
          <h1 class="display relative max-w-[75%] text-[1.75rem] sm:text-4xl">{{ group.name }}</h1>
          <p class="relative mt-10 text-[13px] font-semibold tracking-wide text-white/70 uppercase sm:mt-14">Total spent</p>
          <p class="display relative mt-2 text-[clamp(2.75rem,12.5vw,6.25rem)] leading-[0.85] [font-stretch:112%]">
            <app-count-up [value]="store.total()" [currency]="group.currency" />
          </p>
          <div class="relative mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-5">
            <p class="text-[15px] text-white/80">
              <span class="font-semibold text-white">{{ perPerson() }}</span> per person on average · {{ store.members().length }} people
            </p>
            <button type="button" class="btn btn-white" (click)="dialog().open()" [disabled]="!store.members().length">
              <svg lucidePlus [size]="18" [strokeWidth]="2.5"></svg> Add expense
            </button>
          </div>
        </section>

        <app-settle-up class="mt-14" />
        <app-category-bar class="mt-16" />

        <!-- Tabs -->
        <section class="mt-16">
          <div class="flex gap-7 border-b border-ink/10" role="tablist">
            @for (t of tabs; track t.id) {
              <button
                type="button" role="tab"
                class="-mb-px border-b-2 pb-3 text-[15px] font-semibold transition"
                [class]="tab() === t.id ? 'border-ink text-ink' : 'border-transparent text-ink/45 hover:text-ink'"
                [attr.aria-selected]="tab() === t.id"
                (click)="tab.set(t.id)"
              >
                {{ t.label }} <span class="ml-0.5 text-xs font-medium text-ink/40 tabular-nums">{{ count(t.id) }}</span>
              </button>
            }
          </div>

          <div class="pt-2" role="tabpanel">
            @switch (tab()) {
              @case ('expenses') { <app-activity-list (add)="dialog().open()" /> }
              @case ('balances') { <app-balances-list /> }
              @case ('members') { <app-members-list class="pt-2" /> }
            }
          </div>
        </section>
      }
    </main>

    <app-expense-dialog (saved)="tab.set('expenses')" />
  `,
})
export class GroupPage {
  protected store = inject(GroupStore);
  protected dialog = viewChild.required(ExpenseDialog);

  /** Route params, bound by withComponentInputBinding(). */
  readonly slug = input.required<string>();
  readonly new = input<string>();

  protected isNew = computed(() => !!this.new());
  protected dismissedWelcome = signal(false);

  protected tab = signal<Tab>('expenses');
  protected tabs: { id: Tab; label: string }[] = [
    { id: 'expenses', label: 'Expenses' },
    { id: 'balances', label: 'Balances' },
    { id: 'members', label: 'Members' },
  ];

  protected perPerson = computed(() => {
    const n = this.store.members().length;
    return formatMoney(n ? Math.round(this.store.total() / n) : 0, this.store.currency());
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => this.store.load(slug));
    });
  }

  protected count(tab: Tab): number {
    if (tab === 'expenses') return this.store.activity().length;
    return this.store.members().length;
  }
}
