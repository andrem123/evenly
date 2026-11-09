import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formats money as "$1,234" or "$1,234.50" (cents only when there are some).
 * Uses the narrow symbol, so MXN shows as "$" rather than "MX$".
 */
export function formatMoney(value: number, currency: string): string {
  const hasCents = Math.round(value * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined, currency: string): string {
    return formatMoney(value ?? 0, currency);
  }
}
