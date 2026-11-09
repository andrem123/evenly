import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GroupStore } from '../core/group.store';

@Component({
  selector: 'app-members-card',
  host: { class: 'block' },
  imports: [FormsModule],
  template: `
    <section class="card">
      <div class="mb-4 flex items-baseline justify-between">
        <h2 class="card-title">Members</h2>
        <span class="text-sm text-slate-400">{{ store.members().length }}</span>
      </div>

      <ul class="space-y-1">
        @for (m of store.members(); track m.id) {
          <li class="group flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-50">
            <span class="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-600">
              {{ m.name.charAt(0).toUpperCase() }}
            </span>
            <span class="flex-1 text-sm font-medium">{{ m.name }}</span>
            <button
              type="button"
              class="icon-btn opacity-0 group-hover:opacity-100 focus:opacity-100"
              [attr.aria-label]="'Remove ' + m.name"
              (click)="store.removeMember(m.id)"
            >
              ✕
            </button>
          </li>
        } @empty {
          <li class="py-2 text-sm text-slate-500">Add the people you're sharing costs with.</li>
        }
      </ul>

      <form class="mt-4 flex gap-2" (ngSubmit)="add()">
        <input class="input" name="name" placeholder="Name" [(ngModel)]="name" autocomplete="off" aria-label="New member name" />
        <button class="btn-primary shrink-0" [disabled]="!name.trim() || saving()">Add</button>
      </form>
    </section>
  `,
})
export class MembersCard {
  protected store = inject(GroupStore);
  protected name = '';
  protected saving = signal(false);

  async add() {
    const name = this.name.trim();
    if (!name) return;
    this.saving.set(true);
    if (await this.store.addMember(name)) this.name = '';
    this.saving.set(false);
  }
}
