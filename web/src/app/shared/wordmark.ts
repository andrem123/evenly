import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-wordmark',
  imports: [RouterLink],
  template: `
    <a routerLink="/" class="group inline-flex items-center gap-2" aria-label="evenly home">
      <span class="flex h-8 w-8 flex-col items-center justify-center gap-[3px] rounded-full bg-cobalt transition group-hover:rotate-90">
        <span class="h-[3px] w-3.5 rounded-full bg-lime"></span>
        <span class="h-[3px] w-3.5 rounded-full bg-lime"></span>
      </span>
      <span class="display text-[22px] lowercase">evenly</span>
    </a>
  `,
})
export class Wordmark {}
