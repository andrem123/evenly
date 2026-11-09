import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideUserPlus, LucideX } from '@lucide/angular';
import { GroupStore } from '../core/group.store';

@Component({
  selector: 'app-members-list',
  host: { class: 'block' },
  imports: [FormsModule, LucideUserPlus, LucideX],
  template: `
    <ul class="divide-y divide-ink/10">
      @for (m of store.members(); track m.id) {
        <li class="group flex items-center gap-4 py-3.5">
          <span class="display flex h-11 w-11 items-center justify-center rounded-full bg-cobalt text-[15px] text-white">{{ m.name.charAt(0).toUpperCase() }}</span>
          <span class="flex-1 text-[15px] font-semibold">{{ m.name }}</span>
          <button type="button" class="btn-icon sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" [attr.aria-label]="'Remove ' + m.name" (click)="store.removeMember(m.id)">
            <svg lucideX [size]="17" [strokeWidth]="2.25"></svg>
          </button>
        </li>
      }
    </ul>

    <form class="mt-5 flex gap-2" (ngSubmit)="add()">
      <input class="input" name="name" placeholder="Add someone" [(ngModel)]="name" autocomplete="off" aria-label="New member name" maxlength="100" />
      <button class="btn btn-ink shrink-0" [disabled]="!name.trim() || saving()">
        <svg lucideUserPlus [size]="16" [strokeWidth]="2.25"></svg> Add
      </button>
    </form>
    <p class="mt-3 text-[13px] text-ink/50">New people only share in expenses added after they join.</p>
  `,
})
export class MembersList {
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
