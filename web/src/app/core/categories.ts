import { Category } from './models';

export const CATEGORY_LABELS: Record<Category, string> = {
  food: 'Food & drinks',
  groceries: 'Groceries',
  transport: 'Transport',
  accommodation: 'Accommodation',
  entertainment: 'Entertainment',
  utilities: 'Utilities',
  other: 'Other',
};

export const CATEGORY_EMOJI: Record<Category, string> = {
  food: '🍽️',
  groceries: '🛒',
  transport: '🚕',
  accommodation: '🏠',
  entertainment: '🎟️',
  utilities: '💡',
  other: '📦',
};

// Shades of the single accent color (Tailwind indigo), darkest first.
export const ACCENT_SHADES = ['#3730a3', '#4f46e5', '#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe', '#e0e7ff'];
