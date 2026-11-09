export interface Member {
  id: number;
  group_id: number;
  name: string;
}

export interface Group {
  id: number;
  name: string;
  currency: string;
  members_count?: number;
  members?: Member[];
}

export const CATEGORIES = [
  'food',
  'groceries',
  'transport',
  'accommodation',
  'entertainment',
  'utilities',
  'other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Expense {
  id: number;
  group_id: number;
  description: string;
  amount: number;
  category: Category;
  paid_by_member_id: number;
  paid_by?: Member;
  spent_on: string;
}

export interface NewExpense {
  description: string;
  amount: number;
  category: Category;
  paid_by_member_id: number;
  spent_on: string;
}

export interface MemberBalance {
  id: number;
  name: string;
  paid: number;
  owed: number;
  net: number;
}

export interface Settlement {
  from: { id: number; name: string };
  to: { id: number; name: string };
  amount: number;
}

export interface Balances {
  currency: string;
  members: MemberBalance[];
  settlements: Settlement[];
}

export interface CategoryStats {
  currency: string;
  total: number;
  categories: { category: Category; total: number; count: number }[];
}
