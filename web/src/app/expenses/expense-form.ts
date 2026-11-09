import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CATEGORY_LABELS } from '../core/categories';
import { GroupStore } from '../core/group.store';
import { CATEGORIES, Category } from '../core/models';

@Component({
  selector: 'app-expense-form',
  host: { class: 'block' },
  imports: [FormsModule],
  template: `
    <section class="card">
      <h2 class="card-title mb-1">Add an expense</h2>
      <p class="mb-5 text-sm text-slate-500">Split equally between everyone in the group.</p>

      @if (store.members().length === 0) {
        <p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Add a member first, then you can log expenses.</p>
      } @else {
        <form class="space-y-4" (ngSubmit)="submit()" #f="ngForm">
          <div>
            <label class="label" for="description">What was it?</label>
            <input id="description" name="description" class="input" placeholder="e.g. Dinner by the river" required maxlength="255" [(ngModel)]="description" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label" for="amount">Amount ({{ store.currency() }})</label>
              <input id="amount" name="amount" type="number" inputmode="decimal" min="0.01" step="0.01" class="input" placeholder="0.00" required [(ngModel)]="amount" />
            </div>
            <div>
              <label class="label" for="spent_on">Date</label>
              <input id="spent_on" name="spent_on" type="date" class="input" required [(ngModel)]="spentOn" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label" for="paid_by">Paid by</label>
              <select id="paid_by" name="paid_by" class="input" required [(ngModel)]="paidBy">
                @for (m of store.members(); track m.id) {
                  <option [ngValue]="m.id">{{ m.name }}</option>
                }
              </select>
            </div>
            <div>
              <label class="label" for="category">Category</label>
              <select id="category" name="category" class="input" required [(ngModel)]="category">
                @for (c of categories; track c) {
                  <option [ngValue]="c">{{ labels[c] }}</option>
                }
              </select>
            </div>
          </div>

          <button class="btn-primary w-full" [disabled]="f.invalid || saving()">
            {{ saving() ? 'Saving…' : 'Add expense' }}
          </button>
        </form>
      }
    </section>
  `,
})
export class ExpenseForm {
  protected store = inject(GroupStore);
  protected categories = CATEGORIES;
  protected labels = CATEGORY_LABELS;
  protected saving = signal(false);

  protected description = '';
  protected amount: number | null = null;
  protected spentOn = today();
  protected category: Category = 'food';
  protected paidBy: number | null = null;

  constructor() {
    // Default "paid by" to the first member whenever the member list changes.
    effect(() => {
      const members = this.store.members();
      if (!members.some((m) => m.id === this.paidBy)) this.paidBy = members[0]?.id ?? null;
    });
  }

  async submit() {
    if (!this.amount || !this.paidBy || !this.description.trim()) return;
    this.saving.set(true);
    const ok = await this.store.addExpense({
      description: this.description.trim(),
      amount: this.amount,
      category: this.category,
      paid_by_member_id: this.paidBy,
      spent_on: this.spentOn,
    });
    if (ok) {
      this.description = '';
      this.amount = null;
    }
    this.saving.set(false);
  }
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
