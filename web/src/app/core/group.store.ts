import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Balances, CategoryStats, Expense, Group, NewExpense } from './models';

const STORAGE_KEY = 'evenly.groupId';

/** App state for the selected group, kept in signals so the UI updates automatically. */
@Injectable({ providedIn: 'root' })
export class GroupStore {
  private api = inject(ApiService);

  readonly groups = signal<Group[]>([]);
  readonly group = signal<Group | null>(null);
  readonly expenses = signal<Expense[]>([]);
  readonly balances = signal<Balances | null>(null);
  readonly stats = signal<CategoryStats | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly members = computed(() => this.group()?.members ?? []);
  readonly currency = computed(() => this.group()?.currency ?? 'EUR');

  async init() {
    await this.run(async () => {
      const groups = await this.api.groups();
      this.groups.set(groups);
      const saved = Number(readStorage());
      const initial = groups.find((g) => g.id === saved) ?? groups[0];
      if (initial) await this.select(initial.id);
    });
    this.loading.set(false);
  }

  async select(id: number) {
    writeStorage(String(id));
    await this.run(() => this.refresh(id));
  }

  async createGroup(name: string) {
    await this.run(async () => {
      const group = await this.api.createGroup(name);
      this.groups.update((gs) => [...gs, group].sort((a, b) => a.name.localeCompare(b.name)));
      await this.select(group.id);
    });
  }

  addMember = (name: string) => this.mutate((id) => this.api.addMember(id, name));
  removeMember = (memberId: number) => this.mutate(() => this.api.removeMember(memberId));
  addExpense = (e: NewExpense) => this.mutate((id) => this.api.addExpense(id, e));
  deleteExpense = (expenseId: number) => this.mutate(() => this.api.deleteExpense(expenseId));

  dismissError() {
    this.error.set(null);
  }

  /** Runs a change against the current group, then reloads everything. Resolves true on success. */
  private async mutate(change: (groupId: number) => Promise<unknown>): Promise<boolean> {
    const id = this.group()?.id;
    if (!id) return false;
    return this.run(async () => {
      await change(id);
      await this.refresh(id);
    });
  }

  private async refresh(id: number) {
    const [group, expenses, balances, stats] = await Promise.all([
      this.api.group(id),
      this.api.expenses(id),
      this.api.balances(id),
      this.api.categoryStats(id),
    ]);
    this.group.set(group);
    this.expenses.set(expenses);
    this.balances.set(balances);
    this.stats.set(stats);
  }

  private async run(fn: () => Promise<void>): Promise<boolean> {
    this.error.set(null);
    try {
      await fn();
      return true;
    } catch (err) {
      this.error.set(errorMessage(err));
      return false;
    }
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return "Can't reach the API. Is it running?";
    const firstFieldError = err.error?.errors && Object.values<string[]>(err.error.errors)[0]?.[0];
    return firstFieldError || err.error?.message || `Something went wrong (${err.status}).`;
  }
  return 'Something went wrong.';
}

function readStorage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(value: string) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* storage unavailable: just don't remember the choice */
  }
}
