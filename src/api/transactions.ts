// src/api/transactions.ts
// Local-first offline transaction repository.
import { localDb } from '../storage/localDatabase';
import type {
  PaginatedTransactions,
  Transaction,
  TransactionCreate,
  TransactionUpdate,
  TransactionFilters,
} from '../types';

export const transactionsApi = {
  async list(filters?: TransactionFilters): Promise<PaginatedTransactions> {
    return localDb.listTransactions(filters);
  },

  async getById(id: number): Promise<Transaction> {
    const all = await localDb.getTransactions();
    const found = all.find(t => t.id === id);
    if (!found) throw new Error('Transaction not found');
    return found;
  },

  async create(data: TransactionCreate): Promise<Transaction> {
    return localDb.createTransaction(data);
  },

  async update(id: number, data: TransactionUpdate): Promise<Transaction> {
    return localDb.updateTransaction(id, data);
  },

  async delete(id: number): Promise<void> {
    return localDb.deleteTransaction(id);
  },
};
