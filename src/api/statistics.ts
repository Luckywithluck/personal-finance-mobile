// src/api/statistics.ts
// Local-first offline statistics computation engine.
import { localDb } from '../storage/localDatabase';
import type { DashboardSummary, FullStatistics, CategoryBreakdown, MonthlySummary } from '../types';

export const statisticsApi = {
  async getSummary(): Promise<DashboardSummary> {
    return localDb.getDashboardSummary();
  },

  async getMonthly(year?: number): Promise<MonthlySummary[]> {
    const full = await localDb.getFullStatistics(year ?? new Date().getFullYear());
    return full.monthly;
  },

  async getCategoryBreakdown(
    type: 'income' | 'expense',
    month_year?: string
  ): Promise<CategoryBreakdown[]> {
    const full = await localDb.getFullStatistics(new Date().getFullYear());
    return type === 'income' ? full.income_by_category : full.expense_by_category;
  },

  async getFullStatistics(year?: number): Promise<FullStatistics> {
    return localDb.getFullStatistics(year ?? new Date().getFullYear());
  },
};
