// app/(tabs)/dashboard.tsx
// Un-slopped Dashboard: clean balance card, tabular finance metrics, flat transactions list.

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { statisticsApi } from '../../src/api/statistics';
import { transactionsApi } from '../../src/api/transactions';
import { budgetsApi } from '../../src/api/budgets';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { GlassCard } from '../../src/components/ui/GlassCard';
import { FAB } from '../../src/components/ui/FAB';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { TransactionRow } from '../../src/components/ui/TransactionRow';
import { BudgetCard } from '../../src/components/ui/BudgetCard';
import { DashboardSkeleton } from '../../src/components/ui/LoadingSkeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { AddTransactionSheet } from '../../src/components/features/AddTransactionSheet';
import { fontSize, fontWeight, spacing } from '../../src/theme/spacing';
import { formatINR } from '../../src/utils/formatters';
import { format } from 'date-fns';
import type { Transaction } from '../../src/types';

export default function DashboardScreen() {
  const { user } = useAuth();
  const { colors, accentColor, isDark } = useTheme();
  const queryClient = useQueryClient();
  const [showSheet, setShowSheet] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const currentMonth = format(new Date(), 'yyyy-MM');

  const summaryQ = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: statisticsApi.getSummary,
  });

  const recentQ = useQuery({
    queryKey: ['recent-transactions'],
    queryFn: () => transactionsApi.list({ page: 1, page_size: 6 }),
  });

  const budgetsQ = useQuery({
    queryKey: ['budgets', currentMonth],
    queryFn: () => budgetsApi.list(currentMonth),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    await queryClient.invalidateQueries({ queryKey: ['recent-transactions'] });
    await queryClient.invalidateQueries({ queryKey: ['budgets'] });
    setRefreshing(false);
  }, [queryClient]);

  const isLoading = summaryQ.isLoading || recentQ.isLoading;
  const summary = summaryQ.data;
  const transactions = recentQ.data?.items ?? [];
  const budgets = (budgetsQ.data ?? []).slice(0, 3);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header with clickable profile avatar -> Account */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.subContext, { color: colors.textMuted }]}>Personal Account</Text>
            <Text style={[styles.username, { color: colors.text }]}>
              {user?.full_name ?? 'Overview'}
            </Text>
          </View>

          {/* Clicking profile avatar navigates directly to Profile / Account */}
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.75}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.avatarText, { color: colors.text }]}>
                {user?.full_name?.[0]?.toUpperCase() ?? 'U'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: 130 }, // Safe padding so FAB and dock never obscure content
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
        >
          {isLoading ? (
            <DashboardSkeleton />
          ) : (
            <>
              {/* Balance card — purposeful mint gradient with crisp typography */}
              <LinearGradient
                colors={['#4CD9AC', '#2BC48A', '#1A9E70']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroCard}
              >
                <Text style={styles.heroLabel}>Net Balance</Text>
                <Text style={styles.heroAmount}>
                  {formatINR(summary?.balance ?? 0)}
                </Text>
                <Text style={styles.heroSub}>
                  Total Savings: {formatINR(summary?.savings ?? 0)}
                </Text>

                {/* Subtle soft architectural curves */}
                <View style={styles.heroCircle1} />
                <View style={styles.heroCircle2} />
              </LinearGradient>

              {/* Income / Expense metric summary row */}
              <View style={styles.summaryRow}>
                <View
                  style={[
                    styles.summaryCard,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.metricHeader}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Income</Text>
                    <TrendingUp size={16} color={colors.income} strokeWidth={2} />
                  </View>
                  <Text style={[styles.summaryAmount, { color: colors.income }]}>
                    {formatINR(summary?.total_income ?? 0)}
                  </Text>
                </View>

                <View
                  style={[
                    styles.summaryCard,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.metricHeader}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Expense</Text>
                    <TrendingDown size={16} color={colors.expense} strokeWidth={2} />
                  </View>
                  <Text style={[styles.summaryAmount, { color: colors.expense }]}>
                    {formatINR(summary?.total_expense ?? 0)}
                  </Text>
                </View>
              </View>

              {/* Budget Progress (if configured) */}
              {budgets.length > 0 && (
                <View style={styles.section}>
                  <SectionHeader
                    title="Budget Progress"
                    actionLabel="View all"
                    onAction={() => router.push('/(tabs)/analytics')}
                  />
                  {budgets.map(b => (
                    <BudgetCard key={b.id} budget={b} currency="₹" />
                  ))}
                </View>
              )}

              {/* Recent Transactions — Clean flat list without muddy random card tints */}
              <View style={styles.section}>
                <SectionHeader
                  title="Recent Transactions"
                  actionLabel="See all"
                  onAction={() => router.push('/(tabs)/transactions')}
                />

                {transactions.length === 0 ? (
                  <EmptyState
                    title="No transactions yet"
                    description="Tap + below to record your first entry."
                  />
                ) : (
                  <View
                    style={[
                      styles.flatListCard,
                      {
                        backgroundColor: isDark ? colors.surface : '#FFFFFF',
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {transactions.map((t, index) => (
                      <TransactionRow
                        key={t.id}
                        transaction={t}
                        showDivider={index < transactions.length - 1}
                        onPress={(tx) => {
                          setEditingTx(tx);
                          setShowSheet(true);
                        }}
                      />
                    ))}
                  </View>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Floating Action Button */}
      <FAB
        onPress={() => {
          setEditingTx(null);
          setShowSheet(true);
        }}
      />

      {/* Add / Edit Transaction Bottom Sheet */}
      <AddTransactionSheet
        visible={showSheet}
        editingTransaction={editingTx}
        onClose={() => {
          setShowSheet(false);
          setEditingTx(null);
        }}
        onSuccess={() => {
          setShowSheet(false);
          setEditingTx(null);
          onRefresh();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  subContext: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    marginBottom: 2,
  },
  username: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.bold,
    letterSpacing: -0.5,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  scroll: {
    paddingHorizontal: spacing['2xl'],
    gap: spacing.lg,
    paddingTop: spacing.xs,
  },
  heroCard: {
    borderRadius: 22,
    padding: spacing['2xl'],
    overflow: 'hidden',
    position: 'relative',
    minHeight: 130,
    justifyContent: 'center',
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: fontSize['3xl'],
    fontWeight: fontWeight.extrabold,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.6,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  heroCircle1: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -30,
    right: -20,
  },
  heroCircle2: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -15,
    right: 50,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  summaryCard: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.xs,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  summaryAmount: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  section: {
    gap: spacing.sm,
  },
  flatListCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
