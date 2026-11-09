import { Component, input, signal } from '@angular/core';
import { LucideCheck, LucideLink } from '@lucide/angular';

/** Copies the current page URL (the group's private link). */
@Component({
  selector: 'app-copy-link-button',
  imports: [LucideLink, LucideCheck],
  template: `
    <button type="button" class="btn btn-sm" [class]="variant()" (click)="copy()" [attr.aria-live]="'polite'">
      @if (copied()) {
        <svg lucideCheck [size]="16" [strokeWidth]="2.5"></svg> Copied
      } @else {
        <svg lucideLink [size]="16" [strokeWidth]="2.25"></svg> Copy link
      }
    </button>
  `,
})
export class CopyLinkButton {
  readonly variant = input('btn-outline');
  protected copied = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  async copy() {
    const url = location.href.split('?')[0];
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard API unavailable (e.g. plain http on a LAN IP): fall back to a hidden textarea.
      const el = document.createElement('textarea');
      el.value = url;
      document.body.append(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), 2000);
  }
}
