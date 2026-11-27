// src/storage/localDatabase.ts
// 100% offline, local-first storage engine using AsyncStorage.
// Stores transactions, categories, budgets, and user profile with zero server dependency.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  Transaction,
  TransactionCreate,
  TransactionUpdate,
  TransactionFilters,
  PaginatedTransactions,
  Category,
  Budget,
  BudgetCreate,
  DashboardSummary,
  FullStatistics,
  User,
} from '../types';

const STORAGE_KEYS = {
  TRANSACTIONS: '@local_ledger_transactions_v1',
  CATEGORIES: '@local_ledger_categories_v1',
  BUDGETS: '@local_ledger_budgets_v1',
  USER: '@local_ledger_user_v1',
  INITIALIZED: '@local_ledger_initialized_v1',
};

// ── Default Categories (matching Indian context) ────────────────────────────
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 1, name: 'Food & Dining', icon: 'utensils', color: '#F59E0B', type: 'expense', is_default: true, owner_id: null },
  { id: 2, name: 'Transportation', icon: 'car', color: '#3B82F6', type: 'expense', is_default: true, owner_id: null },
  { id: 3, name: 'Shopping', icon: 'shopping-bag', color: '#EC4899', type: 'expense', is_default: true, owner_id: null },
  { id: 4, name: 'Entertainment', icon: 'film', color: '#8B5CF6', type: 'expense', is_default: true, owner_id: null },
  { id: 5, name: 'Housing & Rent', icon: 'home', color: '#10B981', type: 'expense', is_default: true, owner_id: null },
  { id: 6, name: 'Utilities & Bills', icon: 'zap', color: '#F97316', type: 'expense', is_default: true, owner_id: null },
  { id: 7, name: 'Healthcare', icon: 'heart-pulse', color: '#EF4444', type: 'expense', is_default: true, owner_id: null },
  { id: 8, name: 'Salary', icon: 'briefcase', color: '#10B981', type: 'income', is_default: true, owner_id: null },
  { id: 9, name: 'Freelance & Bonus', icon: 'trending-up', color: '#06B6D4', type: 'income', is_default: true, owner_id: null },
];

// ── Default Clean Transactions & Budgets (Zero filler data for production) ──
const INITIAL_TRANSACTIONS: Transaction[] = [];

// ── Default User Profile ───────────────────────────────────────────────────
export const DEFAULT_USER: User = {
  id: 1,
  full_name: 'Personal Account',
  email: 'personal@local.device',
  currency: '₹',
  date_format: 'YYYY-MM-DD',
  theme: 'dark',
  created_at: new Date().toISOString(),
};

class LocalDatabase {
  private initialized = false;

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    try {
      const isInit = await AsyncStorage.getItem(STORAGE_KEYS.INITIALIZED);
      if (isInit !== 'v2_clean_prod') {
        // Clean slate initialization for production APK / real device
        await AsyncStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
        await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
        await AsyncStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify([]));
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(DEFAULT_USER));
        await AsyncStorage.setItem(STORAGE_KEYS.INITIALIZED, 'v2_clean_prod');
      }
      this.initialized = true;
    } catch (e) {
      console.warn('Failed to initialize local database:', e);
    }
  }

  public async clearAllData(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
    await AsyncStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify([]));
    await AsyncStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(DEFAULT_USER));
    await AsyncStorage.setItem(STORAGE_KEYS.INITIALIZED, 'v2_clean_prod');
  }

  // ── Categories ────────────────────────────────────────────────────────────
  public async getCategories(): Promise<Category[]> {
    await this.initialize();
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.CATEGORIES);
      return raw ? JSON.parse(raw) : DEFAULT_CATEGORIES;
    } catch {
      return DEFAULT_CATEGORIES;
    }
  }

  public async addCategory(data: {
    name: string;
    icon?: string;
    color?: string;
    type?: 'income' | 'expense' | 'both';
  }): Promise<Category> {
    const categories = await this.getCategories();
    const newId = categories.length > 0 ? Math.max(...categories.map(c => c.id)) + 1 : 1;
    const newCategory: Category = {
      id: newId,
      name: data.name.trim(),
      icon: data.icon || 'tag',
      color: data.color || '#10B981',
      type: data.type || 'expense',
      is_default: false,
      owner_id: 1,
    };
    const updated = [...categories, newCategory];
    await AsyncStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(updated));
    return newCategory;
  }

  public async deleteCategory(id: number): Promise<void> {
    const categories = await this.getCategories();
    const updated = categories.filter(c => c.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(updated));
  }

  // ── Transactions ──────────────────────────────────────────────────────────
  public async getTransactions(): Promise<Transaction[]> {
    await this.initialize();
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      return raw ? JSON.parse(raw) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  }

  private async saveTransactions(txs: Transaction[]): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs));
  }

  public async listTransactions(filters?: TransactionFilters): Promise<PaginatedTransactions> {
    let items = await this.getTransactions();

    if (filters?.search) {
      const s = filters.search.toLowerCase();
      items = items.filter(
        t => t.title.toLowerCase().includes(s) || (t.notes && t.notes.toLowerCase().includes(s))
      );
    }

    if (filters?.type) {
      items = items.filter(t => t.type === filters.type);
    }

    if (filters?.category_id) {
      items = items.filter(t => t.category_id === filters.category_id);
    }

    // Sort descending by date
    items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const page = filters?.page ?? 1;
    const pageSize = filters?.page_size ?? 25;
    const total = items.length;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const paginatedItems = items.slice(startIndex, startIndex + pageSize);

    return {
      items: paginatedItems,
      total,
      page,
      page_size: pageSize,
      total_pages: totalPages,
    };
  }

  public async createTransaction(data: TransactionCreate): Promise<Transaction> {
    const all = await this.getTransactions();
    const categories = await this.getCategories();
    const category = categories.find(c => c.id === data.category_id) ?? null;

    const newId = all.length > 0 ? Math.max(...all.map(t => t.id)) + 1 : 1;
    const now = new Date().toISOString();

    const newTx: Transaction = {
      id: newId,
      title: data.title,
      amount: data.amount,
      type: data.type,
      notes: data.notes ?? null,
      date: data.date,
      end_date: data.end_date ?? null,
      category_id: data.category_id ?? null,
      category,
      created_at: now,
      updated_at: now,
    };

    all.unshift(newTx);
    await this.saveTransactions(all);
    await this.recalculateBudgets();
    return newTx;
  }

  public async updateTransaction(id: number, data: TransactionUpdate): Promise<Transaction> {
    const all = await this.getTransactions();
    const index = all.findIndex(t => t.id === id);
    if (index === -1) throw new Error('Transaction not found');

    const categories = await this.getCategories();
    const categoryId = data.category_id !== undefined ? data.category_id : all[index].category_id;
    const category = categories.find(c => c.id === categoryId) ?? null;

    const updatedTx: Transaction = {
      ...all[index],
      ...data,
      category_id: categoryId,
      category,
      updated_at: new Date().toISOString(),
    };

    all[index] = updatedTx;
    await this.saveTransactions(all);
    await this.recalculateBudgets();
    return updatedTx;
  }

  public async deleteTransaction(id: number): Promise<void> {
    const all = await this.getTransactions();
    const filtered = all.filter(t => t.id !== id);
    await this.saveTransactions(filtered);
    await this.recalculateBudgets();
  }

  // ── Budgets ───────────────────────────────────────────────────────────────
  public async getBudgets(monthYear?: string): Promise<Budget[]> {
    await this.initialize();
    const targetMonth = monthYear ?? new Date().toISOString().slice(0, 7);
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.BUDGETS);
    let budgets: Budget[] = raw ? JSON.parse(raw) : [];

    // Recalculate spent and percentage from actual transactions & attach category
    const txs = await this.getTransactions();
    const categories = await this.getCategories();
    budgets = budgets.map(b => {
      const spent = txs
        .filter(t => t.type === 'expense' && t.category_id === b.category_id && t.date.startsWith(targetMonth))
        .reduce((sum, t) => sum + t.amount, 0);
      const percentage = b.amount > 0 ? (spent / b.amount) * 100 : 0;
      const cat = categories.find(c => c.id === b.category_id) ?? null;
      return { ...b, spent, percentage, category: cat };
    });

    return budgets;
  }

  public async upsertBudget(categoryId: number, amount: number, monthYear?: string): Promise<Budget> {
    await this.initialize();
    const targetMonth = monthYear ?? new Date().toISOString().slice(0, 7);
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.BUDGETS);
    let budgets: Budget[] = raw ? JSON.parse(raw) : [];
    const categories = await this.getCategories();
    const cat = categories.find(c => c.id === categoryId) ?? null;

    const existingIndex = budgets.findIndex(
      b => b.category_id === categoryId && b.month_year === targetMonth
    );

    let result: Budget;
    if (existingIndex >= 0) {
      budgets[existingIndex].amount = amount;
      result = budgets[existingIndex];
    } else {
      const nextId = budgets.reduce((max, b) => Math.max(max, b.id || 0), 0) + 1;
      result = {
        id: nextId,
        category_id: categoryId,
        category: cat,
        amount,
        month_year: targetMonth,
        spent: 0,
        percentage: 0,
      };
      budgets.push(result);
    }

    await AsyncStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
    await this.recalculateBudgets();
    return result;
  }

  public async deleteBudget(id: number): Promise<void> {
    await this.initialize();
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.BUDGETS);
    if (!raw) return;
    const budgets: Budget[] = JSON.parse(raw);
    const filtered = budgets.filter(b => b.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(filtered));
  }

  private async recalculateBudgets(): Promise<void> {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.BUDGETS);
    if (!raw) return;
    const budgets: Budget[] = JSON.parse(raw);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const txs = await this.getTransactions();
    const categories = await this.getCategories();

    const updated = budgets.map(b => {
      const spent = txs
        .filter(t => t.type === 'expense' && t.category_id === b.category_id && t.date.startsWith(currentMonth))
        .reduce((sum, t) => sum + t.amount, 0);
      const percentage = b.amount > 0 ? (spent / b.amount) * 100 : 0;
      const cat = categories.find(c => c.id === b.category_id) ?? null;
      return { ...b, spent, percentage, category: cat };
    });

    await AsyncStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(updated));
  }

  // ── Statistics & Summary ──────────────────────────────────────────────────
  public async getDashboardSummary(): Promise<DashboardSummary> {
    const txs = await this.getTransactions();
    let total_income = 0;
    let total_expense = 0;

    for (const t of txs) {
      if (t.type === 'income') total_income += t.amount;
      if (t.type === 'expense') total_expense += t.amount;
    }

    const balance = total_income - total_expense;
    const savings = Math.max(0, balance);

    return { total_income, total_expense, balance, savings };
  }

  public async getFullStatistics(year: number = new Date().getFullYear()): Promise<FullStatistics> {
    const txs = await this.getTransactions();
    const categories = await this.getCategories();
    const yearStr = year.toString();

    const yearTxs = txs.filter(t => t.date.startsWith(yearStr));

    let total_income = 0;
    let total_expense = 0;
    let largest_expense = 0;
    let largest_income = 0;
    let expense_count = 0;
    let income_count = 0;

    const monthlyMap: Record<number, { income: number; expense: number }> = {};
    for (let m = 1; m <= 12; m++) {
      monthlyMap[m] = { income: 0, expense: 0 };
    }

    const catExpenseMap: Record<string, { total: number; color: string; icon: string }> = {};
    const catIncomeMap: Record<string, { total: number; color: string; icon: string }> = {};

    for (const t of yearTxs) {
      const month = new Date(t.date).getMonth() + 1;
      const catName = t.category?.name ?? 'Uncategorized';
      const catColor = t.category?.color ?? '#6EECD4';
      const catIcon = t.category?.icon ?? 'tag';

      if (t.type === 'income') {
        total_income += t.amount;
        income_count++;
        if (t.amount > largest_income) largest_income = t.amount;
        if (monthlyMap[month]) monthlyMap[month].income += t.amount;

        if (!catIncomeMap[catName]) {
          catIncomeMap[catName] = { total: 0, color: catColor, icon: catIcon };
        }
        catIncomeMap[catName].total += t.amount;
      } else {
        total_expense += t.amount;
        expense_count++;
        if (t.amount > largest_expense) largest_expense = t.amount;
        if (monthlyMap[month]) monthlyMap[month].expense += t.amount;

        if (!catExpenseMap[catName]) {
          catExpenseMap[catName] = { total: 0, color: catColor, icon: catIcon };
        }
        catExpenseMap[catName].total += t.amount;
      }
    }

    const balance = total_income - total_expense;
    const savings = Math.max(0, balance);

    const monthly = Object.entries(monthlyMap).map(([m, val]) => ({
      month: parseInt(m, 10),
      income: val.income,
      expense: val.expense,
    }));

    const expense_by_category = Object.entries(catExpenseMap).map(([category, val]) => ({
      category,
      color: val.color,
      icon: val.icon,
      total: val.total,
    }));

    const income_by_category = Object.entries(catIncomeMap).map(([category, val]) => ({
      category,
      color: val.color,
      icon: val.icon,
      total: val.total,
    }));

    return {
      summary: { total_income, total_expense, balance, savings },
      monthly,
      total_transactions: yearTxs.length,
      largest_expense,
      largest_income,
      average_expense: expense_count > 0 ? Math.round(total_expense / expense_count) : 0,
      average_income: income_count > 0 ? Math.round(total_income / income_count) : 0,
      expense_by_category,
      income_by_category,
    };
  }

  // ── User Profile ──────────────────────────────────────────────────────────
  public async getUser(): Promise<User> {
    await this.initialize();
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      return raw ? JSON.parse(raw) : DEFAULT_USER;
    } catch {
      return DEFAULT_USER;
    }
  }

  public async updateUser(data: Partial<User>): Promise<User> {
    const current = await this.getUser();
    const updated: User = { ...current, ...data };
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated));
    return updated;
  }
}

export const localDb = new LocalDatabase();

