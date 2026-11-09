import { Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon, LucideX } from '@lucide/angular';
import { CATEGORY_META } from '../core/categories';
import { GroupStore } from '../core/group.store';
import { CATEGORIES, Category } from '../core/models';
import { formatMoney } from '../core/money';
import { SPRING, play } from '../core/motion';

/** "Add expense" sheet: a native <dialog>, bottom sheet on phones and centered on larger screens. */
@Component({
  selector: 'app-expense-dialog',
  imports: [FormsModule, LucideDynamicIcon, LucideX],
  template: `
    <dialog #dialog class="sheet" aria-labelledby="expense-title" (cancel)="$event.preventDefault(); close()">
      <div #backdrop class="absolute inset-0 bg-ink/50" (click)="close()"></div>
      <div #panel class="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-[1.75rem] bg-paper text-ink sm:inset-0 sm:m-auto sm:h-fit sm:max-w-[34rem] sm:rounded-[1.75rem]">
      <form class="px-6 pt-4 sm:px-8 sm:pt-7" (ngSubmit)="submit()" #f="ngForm">
        <div class="mx-auto mb-4 h-1.5 w-10 rounded-full bg-ink/15 sm:hidden"></div>
        <div class="mb-6 flex items-center justify-between">
          <h2 id="expense-title" class="display text-[1.75rem]">New expense</h2>
          <button type="button" class="btn-icon hover:bg-ink/5 hover:text-ink" aria-label="Close" (click)="close()">
            <svg lucideX [size]="20" [strokeWidth]="2.25"></svg>
          </button>
        </div>

        <div class="space-y-6">
          <div>
            <label class="label" for="exp-amount">Amount</label>
            <div class="flex items-baseline gap-2 border-b-2 border-ink pb-2 focus-within:border-cobalt">
              <span class="display text-4xl text-ink/30">{{ symbol() }}</span>
              <input
                id="exp-amount" name="amount" type="number" inputmode="decimal" min="0.01" step="0.01" required placeholder="0"
                class="display w-full bg-transparent text-5xl outline-none placeholder:text-ink/20 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                [ngModel]="amount()" (ngModelChange)="amount.set($event)"
              />
              <span class="text-sm font-semibold text-ink/40">{{ store.currency() }}</span>
            </div>
          </div>

          <div>
            <label class="label" for="exp-what">What was it?</label>
            <input id="exp-what" name="description" class="input" placeholder="Tacos al pastor" required maxlength="255" [(ngModel)]="description" autocomplete="off" />
          </div>

          <fieldset>
            <legend class="label">Paid by</legend>
            <div class="flex flex-wrap gap-2">
              @for (m of store.members(); track m.id) {
                <button type="button" class="chip" [class.chip-on]="paidBy() === m.id" [attr.aria-pressed]="paidBy() === m.id" (click)="paidBy.set(m.id)">{{ m.name }}</button>
              }
            </div>
          </fieldset>

          <fieldset>
            <div class="mb-2 flex items-baseline justify-between">
              <legend class="label mb-0">Split between</legend>
              <button type="button" class="text-[13px] font-semibold text-cobalt" (click)="toggleEveryone()">
                {{ everyoneSelected() ? 'Clear' : 'Everyone' }}
              </button>
            </div>
            <div class="flex flex-wrap gap-2">
              @for (m of store.members(); track m.id) {
                <button type="button" class="chip" [class.chip-on]="split().has(m.id)" [attr.aria-pressed]="split().has(m.id)" (click)="toggle(m.id)">{{ m.name }}</button>
              }
            </div>
            <p class="mt-2 text-[13px] text-ink/55">
              @if (split().size === 0) {
                <span class="text-coral">Pick at least one person.</span>
              } @else if (eachShare()) {
                {{ eachShare() }} each · {{ split().size }} {{ split().size === 1 ? 'person' : 'people' }}
              }
            </p>
          </fieldset>

          <fieldset>
            <legend class="label">Category</legend>
            <div class="flex flex-wrap gap-2">
              @for (c of categories; track c) {
                <button type="button" class="chip" [class.chip-on]="category() === c" [attr.aria-pressed]="category() === c" (click)="category.set(c)">
                  <svg [lucideIcon]="meta[c].icon" [size]="15" [strokeWidth]="2"></svg> {{ meta[c].label }}
                </button>
              }
            </div>
          </fieldset>

          <div>
            <label class="label" for="exp-date">Date</label>
            <input id="exp-date" name="spent_on" type="date" class="input" required [(ngModel)]="spentOn" />
          </div>
        </div>

        <div class="sticky bottom-0 -mx-6 mt-6 bg-paper px-6 pt-3 pb-6 sm:-mx-8 sm:px-8 sm:pb-8">
        <button class="btn btn-cobalt w-full py-4 text-base" [disabled]="f.invalid || !split().size || !paidBy() || saving()">
          {{ saving() ? 'Saving…' : 'Add expense' }}
        </button>
        </div>
      </form>
      </div>
    </dialog>
  `,
})
export class ExpenseDialog {
  protected store = inject(GroupStore);
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private backdrop = viewChild.required<ElementRef<HTMLElement>>('backdrop');
  private panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private closing = false;
  /** Fires after an expense is saved. */
  readonly saved = output<void>();

  protected categories = CATEGORIES;
  protected meta = CATEGORY_META;
  protected saving = signal(false);

  protected description = '';
  protected spentOn = today();
  protected amount = signal<number | null>(null);
  protected paidBy = signal<number | null>(null);
  protected category = signal<Category>('food');
  protected split = signal(new Set<number>());

  protected symbol = computed(() => formatMoney(0, this.store.currency()).replace(/[\d.,\s]/g, ''));
  protected everyoneSelected = computed(() => this.split().size === this.store.members().length);
  protected eachShare = computed(() => {
    const amount = Number(this.amount());
    return amount > 0 && this.split().size ? formatMoney(amount / this.split().size, this.store.currency()) : '';
  });

  open() {
    const members = this.store.members();
    this.paidBy.set(members[0]?.id ?? null);
    this.split.set(new Set(members.map((m) => m.id)));
    this.dialog().nativeElement.showModal();

    const panel = this.panel().nativeElement;
    play(this.backdrop().nativeElement, { opacity: [0, 1] }, { duration: 0.2 });
    if (isPhone()) play(panel, { y: ['100%', '0%'] }, SPRING.sheet);
    else play(panel, { opacity: [0, 1], scale: [0.95, 1], y: [24, 0] }, { ...SPRING.bouncy, opacity: { duration: 0.15 } });
  }

  async close() {
    const dialog = this.dialog().nativeElement;
    if (!dialog.open || this.closing) return;
    this.closing = true;
    const panel = this.panel().nativeElement;
    await Promise.all([
      play(this.backdrop().nativeElement, { opacity: 0 }, { duration: 0.2 }),
      isPhone()
        ? play(panel, { y: '100%' }, { duration: 0.24, ease: [0.4, 0, 1, 1] })
        : play(panel, { opacity: 0, scale: 0.97, y: 12 }, { duration: 0.16, ease: 'easeIn' }),
    ]);
    dialog.close();
    this.closing = false;
    this.reset();
  }

  protected toggle(id: number) {
    const next = new Set(this.split());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.split.set(next);
  }

  protected toggleEveryone() {
    this.split.set(this.everyoneSelected() ? new Set() : new Set(this.store.members().map((m) => m.id)));
  }

  protected reset() {
    this.description = '';
    this.amount.set(null);
    this.category.set('food');
    this.spentOn = today();
  }

  async submit() {
    const amount = Number(this.amount());
    const paidBy = this.paidBy();
    if (!(amount > 0) || !paidBy || !this.split().size || !this.description.trim()) return;

    this.saving.set(true);
    const ok = await this.store.addExpense({
      description: this.description.trim(),
      amount,
      category: this.category(),
      paid_by_member_id: paidBy,
      participant_ids: [...this.split()],
      spent_on: this.spentOn,
    });
    this.saving.set(false);
    if (ok) {
      this.saved.emit();
      await this.close();
    }
  }
}

function isPhone(): boolean {
  return !matchMedia('(min-width: 640px)').matches;
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
