// app/(tabs)/analytics.tsx
// Analytics screen: Category spending breakdown, monthly statistics, and spending metrics.

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PieChart, TrendingUp, TrendingDown, Calendar, Award, BarChart2 } from 'lucide-react-native';

import { statisticsApi } from '../../src/api/statistics';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { GlassCard } from '../../src/components/ui/GlassCard';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { DashboardSkeleton } from '../../src/components/ui/LoadingSkeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { GraphModal } from '../../src/components/features/GraphModal';
import { fontSize, fontWeight, spacing } from '../../src/theme/spacing';
import { getCategoryIconComponent } from '../../src/utils/categoryIcons';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function AnalyticsScreen() {
  const { user } = useAuth();
  const { colors, accentColor, cornerRadius, isDark } = useTheme();
  const queryClient = useQueryClient();
  const currency = user?.currency ?? '₹';
  
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [refreshing, setRefreshing] = useState(false);
  const [showGraphs, setShowGraphs] = useState(false);

  const statsQ = useQuery({
    queryKey: ['full-statistics', selectedYear],
    queryFn: () => statisticsApi.getFullStatistics(selectedYear),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['full-statistics'] });
    setRefreshing(false);
  }, [queryClient]);

  const stats = statsQ.data;
  const categoryBreakdown =
    activeTab === 'expense'
      ? stats?.expense_by_category ?? []
      : stats?.income_by_category ?? [];

  const totalCategoryAmount = categoryBreakdown.reduce((sum, item) => sum + item.total, 0);

  const fmt = (num: number) =>
    num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>Analytics</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setShowGraphs(true)}
              style={[
                styles.seeGraphsBtn,
                {
                  backgroundColor: colors.accent,
                },
              ]}
              activeOpacity={0.8}
            >
              <BarChart2 size={14} color="#000000" strokeWidth={2.2} />
              <Text style={styles.seeGraphsBtnText}>See Graphs</Text>
            </TouchableOpacity>

            <View style={[styles.yearBadge, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
              <Calendar size={14} color={colors.textMuted} />
              <Text style={[styles.yearText, { color: colors.textSecondary }]}>{selectedYear}</Text>
            </View>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: Platform.OS === 'ios' ? 120 : 100 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
        >
          {statsQ.isLoading ? (
            <DashboardSkeleton />
          ) : (
            <>
              {/* Interactive Graphs Callout Card */}
              <TouchableOpacity
                onPress={() => setShowGraphs(true)}
                activeOpacity={0.85}
                style={[
                  styles.bannerCard,
                  {
                    backgroundColor: isDark ? colors.surface : '#FFFFFF',
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.bannerLeft}>
                  <View
                    style={[
                      styles.bannerIconTile,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' },
                    ]}
                  >
                    <BarChart2 size={20} color={colors.accent} strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bannerTitle, { color: colors.text }]}>Visual Graphs & Trends</Text>
                    <Text style={[styles.bannerSub, { color: colors.textMuted }]}>
                      Tap to open interactive charts & filters
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.seeGraphsPill,
                    { backgroundColor: colors.accent },
                  ]}
                >
                  <Text style={styles.seeGraphsPillText}>See Graphs</Text>
                </View>
              </TouchableOpacity>

              {/* Quick Metrics Grid */}
              <View style={styles.gridRow}>
                <GlassCard style={styles.gridCard} padding={spacing.md}>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Largest Expense</Text>
                  <Text style={[styles.metricValue, { color: colors.expense }]}>
                    {currency}{fmt(stats?.largest_expense ?? 0)}
                  </Text>
                </GlassCard>

                <GlassCard style={styles.gridCard} padding={spacing.md}>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Largest Income</Text>
                  <Text style={[styles.metricValue, { color: colors.income }]}>
                    {currency}{fmt(stats?.largest_income ?? 0)}
                  </Text>
                </GlassCard>
              </View>

              <View style={styles.gridRow}>
                <GlassCard style={styles.gridCard} padding={spacing.md}>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Avg Expense</Text>
                  <Text style={[styles.metricValue, { color: colors.text }]}>
                    {currency}{fmt(stats?.average_expense ?? 0)}
                  </Text>
                </GlassCard>

                <GlassCard style={styles.gridCard} padding={spacing.md}>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Tx Count</Text>
                  <Text style={[styles.metricValue, { color: colors.accent }]}>
                    {stats?.total_transactions ?? 0}
                  </Text>
                </GlassCard>
              </View>

              {/* Category Breakdown Section */}
              <View style={styles.section}>
                <SectionHeader title="Category Breakdown" />

                {/* Expense / Income tab pill */}
                <View style={[styles.tabToggle, { backgroundColor: colors.inputBackground, borderRadius: cornerRadius }]}>
                  <TouchableOpacity
                    style={[
                      styles.tabBtn,
                      activeTab === 'expense' && { backgroundColor: colors.expense, borderRadius: cornerRadius - 2 },
                    ]}
                    onPress={() => setActiveTab('expense')}
                  >
                    <Text style={[styles.tabBtnText, { color: activeTab === 'expense' ? '#fff' : colors.textMuted }]}>
                      Expenses
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.tabBtn,
                      activeTab === 'income' && { backgroundColor: colors.income, borderRadius: cornerRadius - 2 },
                    ]}
                    onPress={() => setActiveTab('income')}
                  >
                    <Text style={[styles.tabBtnText, { color: activeTab === 'income' ? '#fff' : colors.textMuted }]}>
                      Income
                    </Text>
                  </TouchableOpacity>
                </View>

                {categoryBreakdown.length === 0 ? (
                  <EmptyState
                    title={`No ${activeTab} data`}
                    description="Add some transactions to see category insights."
                  />
                ) : (
                  <GlassCard padding={spacing.lg}>
                    {categoryBreakdown.map((item, index) => {
                      const pct = totalCategoryAmount > 0 ? (item.total / totalCategoryAmount) * 100 : 0;
                      const CatIcon = getCategoryIconComponent(item.category, activeTab, item.icon);
                      return (
                        <View key={index} style={styles.catRow}>
                          <View style={styles.catInfo}>
                            <View
                              style={[
                                styles.catIcon,
                                {
                                  backgroundColor: isDark
                                    ? 'rgba(255,255,255,0.06)'
                                    : 'rgba(0,0,0,0.04)',
                                },
                              ]}
                            >
                              <CatIcon
                                size={16}
                                color={isDark ? colors.textSecondary : '#4B4B5A'}
                                strokeWidth={1.75}
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <View style={styles.catTitleRow}>
                                <Text style={[styles.catName, { color: colors.text }]}>{item.category}</Text>
                                <Text style={[styles.catAmount, { color: colors.text }]}>
                                  {currency}{fmt(item.total)}
                                </Text>
                              </View>

                              {/* Progress bar */}
                              <View style={[styles.track, { backgroundColor: colors.border }]}>
                                <View
                                  style={[
                                    styles.fill,
                                    { backgroundColor: item.color || accentColor, width: `${pct}%` },
                                  ]}
                                />
                              </View>
                              <Text style={[styles.catPct, { color: colors.textMuted }]}>
                                {pct.toFixed(1)}% of total
                              </Text>
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </GlassCard>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Interactive Graphs & Filtering Modal */}
      <GraphModal visible={showGraphs} onClose={() => setShowGraphs(false)} />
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
    paddingBottom: spacing.md,
  },
  title: { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  seeGraphsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  seeGraphsBtnText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: '#000000',
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: 18,
    borderWidth: 1,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  bannerIconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  bannerSub: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  seeGraphsPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  seeGraphsPillText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: '#000000',
  },
  yearBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: 20,
    gap: 6,
  },
  yearText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  scroll: { paddingHorizontal: spacing['2xl'], gap: spacing.lg },
  gridRow: { flexDirection: 'row', gap: spacing.md },
  gridCard: { flex: 1 },
  metricLabel: { fontSize: fontSize.xs, marginBottom: 4 },
  metricValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  section: { gap: spacing.md },
  tabToggle: {
    flexDirection: 'row',
    padding: 4,
    height: 44,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  catRow: {
    marginBottom: spacing.lg,
  },
  catInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  catIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catName: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  catAmount: { fontSize: fontSize.base, fontWeight: fontWeight.bold },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  fill: { height: '100%', borderRadius: 3 },
  catPct: { fontSize: fontSize.xs },
});
