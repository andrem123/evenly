export interface Member {
  id: number;
  name: string;
}

export interface Group {
  slug: string;
  name: string;
  currency: string;
  members: Member[];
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
  description: string;
  amount: number;
  category: Category;
  paid_by_member_id: number;
  paid_by?: Member;
  participant_ids: number[];
  spent_on: string;
}

export interface NewExpense {
  description: string;
  amount: number;
  category: Category;
  paid_by_member_id: number;
  participant_ids: number[];
  spent_on: string;
}

export interface Payment {
  id: number;
  from_member_id: number;
  to_member_id: number;
  from?: Member;
  to?: Member;
  amount: number;
  paid_on: string;
}

export interface NewPayment {
  from_member_id: number;
  to_member_id: number;
  amount: number;
  paid_on?: string;
}

export interface MemberBalance {
  id: number;
  name: string;
  paid: number;
  share: number;
  sent: number;
  received: number;
  net: number;
}

export interface Settlement {
  from: Member;
  to: Member;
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

/** One row in the activity list: an expense or a payment. */
export type Activity =
  | { kind: 'expense'; date: string; item: Expense }
  | { kind: 'payment'; date: string; item: Payment };
