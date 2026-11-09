import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideArrowRight, LucidePlus, LucideX } from '@lucide/angular';
import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/group.store';
import { Wordmark } from '../shared/wordmark';

/** Home: create a group (name + people) and land on its private link. */
@Component({
  selector: 'app-home-page',
  imports: [FormsModule, RouterLink, Wordmark, LucidePlus, LucideX, LucideArrowRight],
  template: `
    <header class="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
      <app-wordmark />
      <a routerLink="/g/demo" class="btn btn-sm btn-outline">See the demo</a>
    </header>

    <main class="mx-auto grid max-w-5xl gap-12 px-5 pt-8 pb-24 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-16">
      <section>
        <h1 class="display text-[clamp(2.75rem,10vw,4.5rem)]">
          Split it.<br />
          <span class="text-cobalt">Square it.</span>
        </h1>
        <p class="mt-6 max-w-md text-lg text-ink/65">
          Shared costs for trips, flats and dinners. Add what everyone paid and Evenly tells you who pays whom. No sign-up.
        </p>
        <ul class="mt-10 max-w-md divide-y divide-ink/10 border-y border-ink/10 text-[15px]">
          <li class="flex gap-4 py-3.5"><span class="display w-6 text-cobalt">1</span> Name your group and add people</li>
          <li class="flex gap-4 py-3.5"><span class="display w-6 text-cobalt">2</span> Share the private link</li>
          <li class="flex gap-4 py-3.5"><span class="display w-6 text-cobalt">3</span> Log expenses, then settle up</li>
        </ul>
      </section>

      <section class="rounded-[2rem] bg-white px-6 py-8 sm:px-9 sm:py-10">
        <h2 class="display text-[1.75rem]">Create a group</h2>
        <form class="mt-7 space-y-6" (ngSubmit)="create()">
          <div>
            <label class="label" for="group-name">Group name</label>
            <input id="group-name" name="name" class="input" placeholder="Oaxaca Trip" maxlength="100" autocomplete="off" [(ngModel)]="name" />
          </div>

          <fieldset>
            <legend class="label">Who’s in?</legend>
            <div class="space-y-2">
              @for (p of people(); track $index; let i = $index) {
                <div class="flex gap-2">
                  <input
                    class="input" [name]="'person' + i" [placeholder]="placeholders[i % placeholders.length]" maxlength="100" autocomplete="off"
                    [ngModel]="p" (ngModelChange)="setPerson(i, $event)" [attr.aria-label]="'Person ' + (i + 1)"
                  />
                  @if (people().length > 1) {
                    <button type="button" class="btn-icon h-12 w-12 shrink-0" [attr.aria-label]="'Remove person ' + (i + 1)" (click)="removePerson(i)">
                      <svg lucideX [size]="18" [strokeWidth]="2.25"></svg>
                    </button>
                  }
                </div>
              }
            </div>
            <button type="button" class="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-cobalt" (click)="addPerson()">
              <svg lucidePlus [size]="16" [strokeWidth]="2.5"></svg> Add person
            </button>
          </fieldset>

          @if (error()) {
            <p class="rounded-2xl bg-coral px-4 py-3 text-sm font-medium" role="alert">{{ error() }}</p>
          }

          <button class="btn btn-ink w-full py-4 text-base" [disabled]="!canCreate() || saving()">
            {{ saving() ? 'Creating…' : 'Create group' }}
            <svg lucideArrowRight [size]="18" [strokeWidth]="2.5"></svg>
          </button>
          <p class="text-center text-[13px] text-ink/50">You’ll get a private link to share with the group.</p>
        </form>
      </section>
    </main>
  `,
})
export class HomePage {
  private api = inject(ApiService);
  private router = inject(Router);

  protected name = '';
  protected people = signal(['', '']);
  protected saving = signal(false);
  protected error = signal<string | null>(null);
  protected placeholders = ['Ana', 'Ben', 'Chloé', 'Diego', 'Elena', 'Fer'];

  private names = () => [...new Set(this.people().map((p) => p.trim()).filter(Boolean))];
  protected canCreate = () => this.name.trim().length > 0 && this.names().length > 0;

  protected setPerson(i: number, value: string) {
    this.people.update((list) => list.map((p, j) => (j === i ? value : p)));
  }
  protected addPerson() {
    this.people.update((list) => [...list, '']);
  }
  protected removePerson(i: number) {
    this.people.update((list) => list.filter((_, j) => j !== i));
  }

  async create() {
    if (!this.canCreate()) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      const group = await this.api.createGroup(this.name.trim(), this.names());
      await this.router.navigate(['/g', group.slug], { queryParams: { new: 1 } });
    } catch (err) {
      this.error.set(errorMessage(err));
    }
    this.saving.set(false);
  }
}
