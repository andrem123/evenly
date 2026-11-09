import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BalancesCard } from './balances/balances-card';
import { GroupStore } from './core/group.store';
import { ExpenseForm } from './expenses/expense-form';
import { ExpenseList } from './expenses/expense-list';
import { MembersCard } from './members/members-card';
import { CategoryChart } from './stats/category-chart';

@Component({
  selector: 'app-root',
  imports: [FormsModule, CurrencyPipe, MembersCard, ExpenseForm, ExpenseList, BalancesCard, CategoryChart],
  templateUrl: './app.html',
})
export class App implements OnInit {
  protected store = inject(GroupStore);
  protected creating = signal(false);
  protected newGroupName = '';

  protected perPerson = computed(() => {
    const total = this.store.stats()?.total ?? 0;
    const n = this.store.members().length;
    return n ? total / n : 0;
  });

  ngOnInit() {
    this.store.init();
  }

  protected onSelect(id: number) {
    this.store.select(id);
  }

  protected async createGroup() {
    const name = this.newGroupName.trim();
    if (!name) return;
    await this.store.createGroup(name);
    this.newGroupName = '';
    this.creating.set(false);
  }
}
