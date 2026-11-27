// src/types/index.ts
// Shared TypeScript types that mirror the FastAPI backend schemas exactly.

export interface User {
  id: number;
  full_name: string;
  email: string;
  currency: string;
  date_format: string;
  theme: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  type: 'income' | 'expense' | 'both';
  is_default: boolean;
  owner_id: number | null;
}

export interface Transaction {
  id: number;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  notes: string | null;
  date: string;
  end_date: string | null;
  category_id: number | null;
  category: Category | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedTransactions {
  items: Transaction[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TransactionCreate {
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category_id?: number | null;
  date: string;
  end_date?: string | null;
  notes?: string | null;
}

export interface TransactionUpdate extends Partial<TransactionCreate> {}

export interface Budget {
  id: number;
  amount: number;
  month_year: string;
  category_id: number;
  category: Category | null;
  spent: number;
  percentage: number;
}

export interface BudgetCreate {
  category_id: number;
  amount: number;
  month_year: string;
}

export interface DashboardSummary {
  total_income: number;
  total_expense: number;
  balance: number;
  savings: number;
}

export interface MonthlySummary {
  month: number;
  income: number;
  expense: number;
}

export interface CategoryBreakdown {
  category: string;
  color: string;
  icon: string;
  total: number;
}

export interface FullStatistics {
  summary: DashboardSummary;
  monthly: MonthlySummary[];
  total_transactions: number;
  largest_expense: number;
  largest_income: number;
  average_expense: number;
  average_income: number;
  expense_by_category: CategoryBreakdown[];
  income_by_category: CategoryBreakdown[];
}

export interface TransactionFilters {
  search?: string;
  type?: 'income' | 'expense';
  category_id?: number;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface UserUpdate {
  full_name?: string;
  email?: string;
  currency?: string;
  date_format?: string;
  theme?: string;
}

export interface PasswordChange {
  current_password: string;
  new_password: string;
  confirm_new_password: string;
}
