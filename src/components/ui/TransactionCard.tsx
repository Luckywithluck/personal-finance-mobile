// src/components/ui/TransactionCard.tsx
// A single transaction row with pastel tinted background — matches reference design.

import React, { memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Trash2, Pencil } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';
import { getCategoryIconComponent } from '../../utils/categoryIcons';
import type { Transaction } from '../../types';
import { format } from 'date-fns';

interface Props {
  transaction: Transaction;
  onEdit: (t: Transaction) => void;
  onDelete: (id: number) => void;
  currency?: string;
  index?: number;
}

// Pastel tints cycle A → B → C for reference-matching card rows
const TINT_CYCLE = ['cardTintA', 'cardTintB', 'cardTintC'] as const;

export const TransactionCard = memo(function TransactionCard({
  transaction,
  onEdit,
  onDelete,
  currency = '₹',
  index = 0,
}: Props) {
  const { colors, cornerRadius, isDark } = useTheme();
  const isIncome = transaction.type === 'income';
  const amountColor = isIncome ? colors.income : colors.expense;
  const amountPrefix = isIncome ? '+' : '-';

  // Pick tint by index position for alternating pastel rows
  const tintKey = TINT_CYCLE[index % 3];
  const cardBg = colors[tintKey];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: cardBg,
          borderRadius: cornerRadius,
        },
      ]}
    >
      {/* Category icon badge */}
      {(() => {
        const IconComp = getCategoryIconComponent(
          transaction.category?.name,
          transaction.type,
          transaction.category?.icon
        );
        return (
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
            ]}
          >
            <IconComp
              size={18}
              color={isDark ? colors.textSecondary : '#4B4B5A'}
              strokeWidth={1.75}
            />
          </View>
        );
      })()}

      {/* Title + meta */}
      <View style={styles.info}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {transaction.title}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {transaction.category?.name ?? 'Uncategorized'} •{' '}
          {format(new Date(transaction.date), 'MMM d')}
        </Text>
      </View>

      {/* Amount + actions */}
      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {amountPrefix}{currency}{transaction.amount.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => onEdit(transaction)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
          >
            <Pencil size={14} color={colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onDelete(transaction.id)}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
          >
            <Trash2 size={14} color={colors.expense} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
    // no border — tinted bg carries the distinction
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 20 },
  info: { flex: 1 },
  title: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    marginBottom: 2,
  },
  meta: { fontSize: fontSize.xs },
  right: { alignItems: 'flex-end', gap: 4 },
  amount: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
