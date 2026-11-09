import { Component, ElementRef, Injectable, Injector, afterNextRender, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { SPRING, play } from '../core/motion';

export interface Toast {
  id: number;
  message: string;
  /** If set, the toast shows an "Undo" button that runs this. */
  undo?: () => Promise<unknown>;
}

/** One toast at a time, hidden automatically after 5 seconds. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly current = signal<Toast | null>(null);
  private nextId = 1;
  private timer?: ReturnType<typeof setTimeout>;

  show(message: string, undo?: () => Promise<unknown>) {
    clearTimeout(this.timer);
    this.current.set({ id: this.nextId++, message, undo });
    this.timer = setTimeout(() => this.dismiss(), 5000);
  }

  dismiss() {
    clearTimeout(this.timer);
    this.current.set(null);
  }

  async undo() {
    const toast = this.current();
    this.dismiss();
    await toast?.undo?.();
  }
}

/** Black pill at the bottom of the screen. Placed once in the app root. */
@Component({
  selector: 'app-toast-host',
  imports: [LucideCheck],
  template: `
    @if (shown(); as t) {
      <div class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div #pill class="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-4 text-[15px] text-white" role="status" aria-live="polite">
          <span class="flex h-6 w-6 items-center justify-center rounded-full bg-lime text-ink"><svg lucideCheck [size]="14" [strokeWidth]="3"></svg></span>
          <span class="font-medium">{{ t.message }}</span>
          @if (t.undo) {
            <button type="button" class="rounded-full px-3.5 py-1.5 font-semibold text-lime transition hover:bg-white/10" (click)="service.undo()">Undo</button>
          } @else {
            <span class="w-2"></span>
          }
        </div>
      </div>
    }
  `,
})
export class ToastHost {
  protected service = inject(ToastService);
  protected shown = signal<Toast | null>(null);
  private pill = viewChild<ElementRef<HTMLElement>>('pill');
  private injector = inject(Injector);
  private queue = Promise.resolve();

  constructor() {
    effect(() => {
      const next = this.service.current();
      // Run transitions one after another so a quick replace never overlaps.
      untracked(() => (this.queue = this.queue.then(() => this.transition(next))));
    });
  }

  private async transition(next: Toast | null) {
    if (this.shown()?.id === next?.id) return;
    const el = this.pill()?.nativeElement;
    if (el) {
      await play(el, { y: 16, opacity: 0, filter: 'blur(4px)' }, { duration: 0.18, ease: 'easeIn' });
    }
    this.shown.set(next);
    if (next) {
      afterNextRender(
        () => {
          const pill = this.pill()?.nativeElement;
          if (pill) play(pill, { y: [28, 0], opacity: [0, 1], scale: [0.92, 1] }, { ...SPRING.bouncy, opacity: { duration: 0.15 } });
        },
        { injector: this.injector },
      );
    }
  }
}
