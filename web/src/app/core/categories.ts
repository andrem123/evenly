import {
  LucideBedDouble,
  LucideCar,
  LucideLightbulb,
  LucidePackage,
  LucideShoppingBasket,
  LucideTicket,
  LucideUtensils,
  type LucideIconInput,
} from '@lucide/angular';
import { Category } from './models';

export interface CategoryMeta {
  label: string;
  icon: LucideIconInput;
  /** Fill used in the spending bar and legend. */
  color: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  food: { label: 'Food & drinks', icon: LucideUtensils, color: '#2337FF' },
  accommodation: { label: 'Stay', icon: LucideBedDouble, color: '#111111' },
  transport: { label: 'Transport', icon: LucideCar, color: '#D4FF3A' },
  entertainment: { label: 'Fun', icon: LucideTicket, color: '#FF5A4E' },
  groceries: { label: 'Groceries', icon: LucideShoppingBasket, color: '#9AA3FF' },
  utilities: { label: 'Bills', icon: LucideLightbulb, color: '#FFB1AA' },
  other: { label: 'Other', icon: LucidePackage, color: '#C9C3B6' },
};
