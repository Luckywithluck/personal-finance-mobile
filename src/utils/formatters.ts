// src/utils/formatters.ts
// Precision formatting for currency, dates, and numbers with tabular alignment.

import { isToday, isYesterday, format, parseISO } from 'date-fns';

/**
 * Format currency with proper Indian Rupee symbol (₹), Unicode minus (−),
 * tabular numbers, and intelligent decimal handling (no redundant .00 for whole numbers).
 */
export function formatINR(
  amount: number,
  options?: {
    showSign?: boolean;
    isExpense?: boolean;
    forceDecimals?: boolean;
  }
): string {
  const absVal = Math.abs(amount);
  const hasDecimals = options?.forceDecimals || absVal % 1 !== 0;

  const formattedNumber = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absVal);

  let prefix = '';
  if (options?.showSign) {
    prefix = options.isExpense ? '−' : '+';
  } else if (options?.isExpense) {
    prefix = '−';
  }

  return `${prefix}₹${formattedNumber}`;
}

/**
 * Human-friendly relative date grouping (e.g., "Today", "Yesterday", "Nov 3, 2026")
 */
export function formatTransactionDate(dateStr: string): string {
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

/**
 * Formats date label for headers (e.g., "Today, Nov 5")
 */
export function formatDateGroupHeader(dateStr: string): string {
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    if (isToday(date)) return `Today · ${format(date, 'MMM d')}`;
    if (isYesterday(date)) return `Yesterday · ${format(date, 'MMM d')}`;
    return format(date, 'EEEE · MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

