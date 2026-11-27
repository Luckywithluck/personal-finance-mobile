// src/api/categories.ts
// Local-first offline category repository.
import { localDb } from '../storage/localDatabase';
import type { Category } from '../types';

export const categoriesApi = {
  async list(): Promise<Category[]> {
    return localDb.getCategories();
  },
  async create(data: {
    name: string;
    icon?: string;
    color?: string;
    type?: 'income' | 'expense' | 'both';
  }): Promise<Category> {
    return localDb.addCategory(data);
  },
  async delete(id: number): Promise<void> {
    return localDb.deleteCategory(id);
  },
};
