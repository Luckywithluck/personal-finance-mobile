// src/api/budgets.ts
// Local-first offline budget repository.
import { localDb } from '../storage/localDatabase';
import type { Budget, BudgetCreate } from '../types';

export const budgetsApi = {
  async list(month_year?: string): Promise<Budget[]> {
    return localDb.getBudgets(month_year);
  },

  async create(data: BudgetCreate): Promise<Budget> {
    return localDb.upsertBudget(data.category_id, data.amount, data.month_year);
  },

  async update(id: number, amount: number): Promise<Budget> {
    const budgets = await localDb.getBudgets();
    const found = budgets.find(b => b.id === id);
    if (!found) throw new Error('Budget not found');
    return localDb.upsertBudget(found.category_id, amount, found.month_year);
  },

  async upsert(categoryId: number, amount: number, month_year?: string): Promise<Budget> {
    return localDb.upsertBudget(categoryId, amount, month_year);
  },

  async delete(id: number): Promise<void> {
    return localDb.deleteBudget(id);
  },
};
