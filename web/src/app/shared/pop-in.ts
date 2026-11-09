import { Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { SPRING, play } from '../core/motion';

/** Pops the element in with a small spring bounce when it appears (if enabled). */
@Directive({ selector: '[appPopIn]' })
export class PopIn {
  readonly enabled = input(true, { alias: 'appPopIn' });

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (this.enabled()) play(el, { opacity: [0, 1], scale: [0.9, 1] }, { ...SPRING.bouncy, opacity: { duration: 0.2 } });
    });
  }
}
