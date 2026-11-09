import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './config';
import { Balances, CategoryStats, Expense, Group, Member, NewExpense } from './models';

/** Thin typed wrapper around the Evenly REST API. Returns promises for easy async/await. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  private get<T>(path: string) {
    return firstValueFrom(this.http.get<{ data: T } | T>(API_URL + path)).then(unwrap<T>);
  }
  private post<T>(path: string, body: unknown) {
    return firstValueFrom(this.http.post<{ data: T }>(API_URL + path, body)).then(unwrap<T>);
  }
  private delete(path: string) {
    return firstValueFrom(this.http.delete<void>(API_URL + path));
  }

  groups = () => this.get<Group[]>('/groups');
  group = (id: number) => this.get<Group>(`/groups/${id}`);
  createGroup = (name: string) => this.post<Group>('/groups', { name });

  addMember = (groupId: number, name: string) => this.post<Member>(`/groups/${groupId}/members`, { name });
  removeMember = (id: number) => this.delete(`/members/${id}`);

  expenses = (groupId: number) => this.get<Expense[]>(`/groups/${groupId}/expenses`);
  addExpense = (groupId: number, e: NewExpense) => this.post<Expense>(`/groups/${groupId}/expenses`, e);
  deleteExpense = (id: number) => this.delete(`/expenses/${id}`);

  balances = (groupId: number) => this.get<Balances>(`/groups/${groupId}/balances`);
  categoryStats = (groupId: number) => this.get<CategoryStats>(`/groups/${groupId}/stats/categories`);
}

// Laravel API resources wrap payloads in { data: ... }; plain JSON endpoints don't.
function unwrap<T>(res: unknown): T {
  return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : (res as T);
}
