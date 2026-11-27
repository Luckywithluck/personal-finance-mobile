// src/components/ui/TransactionRow.tsx
// High-craft, un-slopped transaction row used on both Dashboard and Transactions screens.

import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';
import { formatINR, formatTransactionDate } from '../../utils/formatters';
import { getCategoryIconComponent } from '../../utils/categoryIcons';
import type { Transaction } from '../../types';

interface Props {
  transaction: Transaction;
  onPress?: (t: Transaction) => void;
  showDivider?: boolean;
}

export const TransactionRow = memo(function TransactionRow({
  transaction,
  onPress,
  showDivider = true,
}: Props) {
  const { colors, isDark } = useTheme();
  const isIncome = transaction.type === 'income';

  const IconComponent = getCategoryIconComponent(
    transaction.category?.name,
    transaction.type
  );

  const amountColor = isIncome ? colors.income : colors.text;
  const formattedAmount = formatINR(transaction.amount, {
    showSign: true,
    isExpense: !isIncome,
  });

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(transaction)}
      style={[
        styles.row,
        {
          backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#FFFFFF',
          borderBottomColor: colors.borderSubtle,
          borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0,
        },
      ]}
    >
      {/* Category Icon in quiet neutral tile */}
      <View
        style={[
          styles.iconTile,
          {
            backgroundColor: isDark
              ? 'rgba(255,255,255,0.06)'
              : 'rgba(0,0,0,0.04)',
          },
        ]}
      >
        <IconComponent
          size={18}
          color={isDark ? colors.textSecondary : '#4B4B5A'}
          strokeWidth={1.75}
        />
      </View>

      {/* Title & Metadata */}
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {transaction.title}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
          {transaction.category?.name ?? 'General'} · {formatTransactionDate(transaction.date)}
        </Text>
      </View>

      {/* Tabular Money Figure */}
      <View style={styles.amountCol}>
        <Text
          style={[
            styles.amount,
            { color: amountColor },
          ]}
        >
          {formattedAmount}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 60,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  title: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    letterSpacing: -0.2,
  },
  meta: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.regular,
  },
  amountCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingLeft: spacing.sm,
  },
  amount: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
});

