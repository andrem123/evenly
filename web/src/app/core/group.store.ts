import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, WritableSignal, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Activity, Balances, CategoryStats, Expense, Group, NewExpense, NewPayment, Payment } from './models';

/**
 * State for one group page, kept in signals so the UI updates automatically.
 * Provided by GroupPage (not app-wide), so every page visit starts fresh.
 */
@Injectable()
export class GroupStore {
  private api = inject(ApiService);
  private slug = '';
  private busy = 0;
  private changes = 0;

  readonly group = signal<Group | null>(null);
  readonly expenses = signal<Expense[]>([]);
  readonly payments = signal<Payment[]>([]);
  readonly balances = signal<Balances | null>(null);
  readonly stats = signal<CategoryStats | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal<string | null>(null);
  /** The row added most recently (e.g. "expense42"), so the list can slide it in and highlight it. */
  readonly freshRow = signal<{ key: string; at: number } | null>(null);

  readonly members = computed(() => this.group()?.members ?? []);
  readonly currency = computed(() => this.group()?.currency ?? 'MXN');
  readonly total = computed(() => this.stats()?.total ?? 0);

  readonly activity = computed<Activity[]>(() => {
    const rows: Activity[] = [
      ...this.expenses().map((item) => ({ kind: 'expense' as const, date: item.spent_on, item })),
      ...this.payments().map((item) => ({ kind: 'payment' as const, date: item.paid_on, item })),
    ];
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.item.id - a.item.id);
  });

  async load(slug: string) {
    this.slug = slug;
    this.loading.set(true);
    this.notFound.set(false);
    try {
      await this.refresh();
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) this.notFound.set(true);
      else this.error.set(errorMessage(err));
    }
    this.loading.set(false);
  }

  addMember = (name: string) => this.mutate(() => this.api.addMember(this.slug, name));
  removeMember = (id: number) => this.mutate(() => this.api.removeMember(this.slug, id));
  deleteExpense = (id: number) => this.mutate(() => this.api.deleteExpense(this.slug, id));
  deletePayment = (id: number) => this.mutate(() => this.api.deletePayment(this.slug, id));

  async addExpense(e: NewExpense) {
    const result = await this.mutate(() => this.api.addExpense(this.slug, e));
    if (result) this.freshRow.set({ key: 'expense' + result.value.id, at: Date.now() });
    return result;
  }

  /** `waitFor` lets the UI finish an exit animation before the lists re-render. */
  async addPayment(p: NewPayment, waitFor?: Promise<unknown>) {
    const result = await this.mutate(() => this.api.addPayment(this.slug, p), waitFor);
    if (result) this.freshRow.set({ key: 'payment' + result.value.id, at: Date.now() });
    return result;
  }

  async revalidate() {
    if (!this.slug || this.loading() || this.notFound() || this.busy) return;
    this.busy++;
    const before = this.changes;
    const data = await this.fetchAll().catch(() => null);
    this.busy--;
    if (data && before === this.changes) this.apply(data);
  }

  dismissError() {
    this.error.set(null);
  }

  /** Runs a change, then reloads everything. Resolves to `{ value }` on success, `null` on failure. */
  private async mutate<T>(change: () => Promise<T>, waitFor?: Promise<unknown>): Promise<{ value: T } | null> {
    this.error.set(null);
    this.busy++;
    this.changes++;
    try {
      const value = await change();
      await waitFor;
      await this.refresh();
      return { value };
    } catch (err) {
      this.error.set(errorMessage(err));
      return null;
    } finally {
      this.busy--;
    }
  }

  private async refresh() {
    this.apply(await this.fetchAll());
  }

  private fetchAll() {
    return Promise.all([
      this.api.group(this.slug),
      this.api.expenses(this.slug),
      this.api.payments(this.slug),
      this.api.balances(this.slug),
      this.api.categoryStats(this.slug),
    ]);
  }

  private apply([group, expenses, payments, balances, stats]: Awaited<ReturnType<GroupStore['fetchAll']>>) {
    const put = <T>(target: WritableSignal<T>, value: T) => {
      if (JSON.stringify(target()) !== JSON.stringify(value)) target.set(value);
    };
    put(this.group, group);
    put(this.expenses, expenses);
    put(this.payments, payments);
    put(this.balances, balances);
    put(this.stats, stats);
  }
}

export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Can’t reach Evenly right now. Check your connection and try again.';
    const firstFieldError = err.error?.errors && Object.values<string[]>(err.error.errors)[0]?.[0];
    return firstFieldError || err.error?.message || `Something went wrong (${err.status}).`;
  }
  return 'Something went wrong.';
}
