// src/components/ui/BudgetCard.tsx
// Budget progress card with Lucide icons, tabular numbers, and un-slopped dark theme.

import React, { memo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';
import { formatINR } from '../../utils/formatters';
import { getCategoryIconComponent } from '../../utils/categoryIcons';
import type { Budget } from '../../types';

interface Props {
  budget: Budget;
  currency?: string;
}

export const BudgetCard = memo(function BudgetCard({ budget }: Props) {
  const { colors, isDark } = useTheme();
  const pct = Math.min(budget.percentage, 100);
  const isOver = budget.percentage > 100;
  const barColor = isOver ? colors.expense : pct > 80 ? colors.warning : colors.income;

  const animWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animWidth, {
      toValue: pct,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [pct]);

  const IconComponent = getCategoryIconComponent(
    budget.category?.name,
    budget.category?.type,
    budget.category?.icon
  );

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? colors.surface : '#FFFFFF',
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.labelRow}>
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
              size={16}
              color={isDark ? colors.textSecondary : '#4B4B5A'}
              strokeWidth={1.75}
            />
          </View>
          <Text style={[styles.name, { color: colors.text }]}>
            {budget.category?.name ?? 'Budget'}
          </Text>
        </View>

        <Text
          style={[
            styles.pct,
            { color: isOver ? colors.expense : colors.textSecondary },
          ]}
        >
          {budget.percentage.toFixed(0)}%
        </Text>
      </View>

      {/* Progress bar — slender 4px track */}
      <View
        style={[
          styles.track,
          {
            backgroundColor: isDark
              ? 'rgba(255,255,255,0.08)'
              : 'rgba(0,0,0,0.06)',
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: barColor,
              width: animWidth.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
      </View>

      <View style={styles.footer}>
        <Text style={[styles.spent, { color: colors.textSecondary }]}>
          Spent: {formatINR(budget.spent)}
        </Text>
        <Text style={[styles.limit, { color: colors.textMuted }]}>
          Limit: {formatINR(budget.amount)}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  pct: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginVertical: 4,
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spent: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    fontVariant: ['tabular-nums'],
  },
  limit: {
    fontSize: fontSize.xs,
    fontVariant: ['tabular-nums'],
  },
});
