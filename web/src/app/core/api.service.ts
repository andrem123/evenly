import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './config';
import { Balances, CategoryStats, Expense, Group, Member, NewExpense, NewPayment, Payment } from './models';

/** Thin typed wrapper around the Evenly REST API. Groups are addressed by their private slug. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  private get<T>(path: string) {
    return firstValueFrom(this.http.get<unknown>(API_URL + path)).then(unwrap<T>);
  }
  private post<T>(path: string, body: unknown) {
    return firstValueFrom(this.http.post<unknown>(API_URL + path, body)).then(unwrap<T>);
  }
  private delete(path: string) {
    return firstValueFrom(this.http.delete<void>(API_URL + path));
  }

  createGroup = (name: string, members: string[]) => this.post<Group>('/groups', { name, members });
  group = (slug: string) => this.get<Group>(`/groups/${slug}`);

  addMember = (slug: string, name: string) => this.post<Member>(`/groups/${slug}/members`, { name });
  removeMember = (slug: string, id: number) => this.delete(`/groups/${slug}/members/${id}`);

  expenses = (slug: string) => this.get<Expense[]>(`/groups/${slug}/expenses`);
  addExpense = (slug: string, e: NewExpense) => this.post<Expense>(`/groups/${slug}/expenses`, e);
  deleteExpense = (slug: string, id: number) => this.delete(`/groups/${slug}/expenses/${id}`);

  payments = (slug: string) => this.get<Payment[]>(`/groups/${slug}/payments`);
  addPayment = (slug: string, p: NewPayment) => this.post<Payment>(`/groups/${slug}/payments`, p);
  deletePayment = (slug: string, id: number) => this.delete(`/groups/${slug}/payments/${id}`);

  balances = (slug: string) => this.get<Balances>(`/groups/${slug}/balances`);
  categoryStats = (slug: string) => this.get<CategoryStats>(`/groups/${slug}/stats/categories`);
}

// Laravel API resources wrap payloads in { data: ... }; plain JSON endpoints don't.
function unwrap<T>(res: unknown): T {
  return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : (res as T);
}
