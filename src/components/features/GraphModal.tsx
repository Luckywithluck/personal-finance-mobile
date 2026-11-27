// src/components/features/GraphModal.tsx
// Comprehensive financial charts suite: Pie / Donut Chart, Line Chart, Bar Chart,
// Cashflow Diverging Chart, and Day of Week Velocity.

import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import Svg, {
  Path,
  Circle,
  Rect,
  Line,
  Text as SvgText,
  G,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import {
  X,
  BarChart3,
  PieChart as PieIcon,
  TrendingUp,
  Calendar,
  Activity,
} from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '../../context/ThemeContext';
import { localDb } from '../../storage/localDatabase';
import { formatINR } from '../../utils/formatters';
import { safeHaptics } from '../../utils/safeHaptics';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';
import type { Transaction } from '../../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = Math.min(SCREEN_WIDTH - 64, 340);
const CHART_HEIGHT = 180;

export type GraphType = 'bar' | 'line' | 'pie' | 'cashflow' | 'weekday';
export type FlowFilter = 'all' | 'expense' | 'income';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ── SVG Donut Math Helpers ──────────────────────────────────────────────────
function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}

function describeDonutSlice(
  x: number,
  y: number,
  radius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number
) {
  const sweep = endAngle - startAngle;
  const clampedEnd = sweep >= 360 ? startAngle + 359.99 : endAngle;

  const startOuter = polarToCartesian(x, y, radius, clampedEnd);
  const endOuter = polarToCartesian(x, y, radius, startAngle);
  const startInner = polarToCartesian(x, y, innerRadius, clampedEnd);
  const endInner = polarToCartesian(x, y, innerRadius, startAngle);

  const largeArcFlag = clampedEnd - startAngle <= 180 ? '0' : '1';

  return [
    'M', startOuter.x, startOuter.y,
    'A', radius, radius, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
    'L', endInner.x, endInner.y,
    'A', innerRadius, innerRadius, 0, largeArcFlag, 1, startInner.x, startInner.y,
    'Z',
  ].join(' ');
}

// ── SVG Line Helpers ────────────────────────────────────────────────────────
function buildLinePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  return points.reduce((acc, p, idx) => {
    return idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');
}

function buildAreaPath(points: { x: number; y: number }[], baseY: number): string {
  if (points.length === 0) return '';
  const linePart = buildLinePath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return `${linePart} L ${last.x} ${baseY} L ${first.x} ${baseY} Z`;
}

export function GraphModal({ visible, onClose }: Props) {
  const { colors, isDark } = useTheme();

  // ── Filters State ─────────────────────────────────────────────────────────
  const [graphType, setGraphType] = useState<GraphType>('bar');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [flowFilter, setFlowFilter] = useState<FlowFilter>('all');
  const [selectedCat, setSelectedCat] = useState<string>('all');

  // Fetch transactions from local offline DB
  const { data: allTransactions = [] } = useQuery<Transaction[]>({
    queryKey: ['local-all-transactions'],
    queryFn: () => localDb.getTransactions(),
    enabled: visible,
  });

  // Extract available years from data
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    years.add(new Date().getFullYear());
    allTransactions.forEach(t => {
      const y = new Date(t.date).getFullYear();
      if (!isNaN(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [allTransactions]);

  // Extract unique categories from data
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    allTransactions.forEach(t => {
      if (t.category?.name) cats.add(t.category.name);
    });
    return ['all', ...Array.from(cats)];
  }, [allTransactions]);

  // Filtered transactions based on year, flow, and category
  const filteredTxs = useMemo(() => {
    return allTransactions.filter(t => {
      const txYear = new Date(t.date).getFullYear();
      if (txYear !== selectedYear) return false;
      if (flowFilter !== 'all' && t.type !== flowFilter) return false;
      if (selectedCat !== 'all' && t.category?.name !== selectedCat) return false;
      return true;
    });
  }, [allTransactions, selectedYear, flowFilter, selectedCat]);

  // ── Monthly Aggregations (for Bar, Line & Cashflow) ───────────────────────
  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      monthIdx: i,
      name: MONTH_NAMES[i],
      income: 0,
      expense: 0,
      net: 0,
    }));

    filteredTxs.forEach(t => {
      const m = new Date(t.date).getMonth();
      if (m >= 0 && m < 12) {
        if (t.type === 'income') {
          months[m].income += t.amount;
        } else {
          months[m].expense += t.amount;
        }
        months[m].net = months[m].income - months[m].expense;
      }
    });

    return months;
  }, [filteredTxs]);

  // ── Category Aggregation (for Pie / Donut Chart) ──────────────────────────
  const categoryData = useMemo(() => {
    const catMap: Record<string, { total: number; color: string }> = {};

    filteredTxs.forEach(t => {
      const name = t.category?.name ?? 'General';
      const color = t.category?.color ?? colors.accent;
      if (!catMap[name]) {
        catMap[name] = { total: 0, color };
      }
      catMap[name].total += t.amount;
    });

    const list = Object.entries(catMap).map(([name, data]) => ({
      name,
      total: data.total,
      color: data.color,
    }));

    list.sort((a, b) => b.total - a.total);
    const grandTotal = list.reduce((sum, item) => sum + item.total, 0);

    // Calculate angles for Donut slices
    let currentAngle = 0;
    const slices = list.map(item => {
      const pct = grandTotal > 0 ? item.total / grandTotal : 0;
      const angle = pct * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angle;
      currentAngle += angle;
      return {
        ...item,
        pct: pct * 100,
        startAngle,
        endAngle,
      };
    });

    return { list, grandTotal, slices };
  }, [filteredTxs, colors.accent]);

  // ── Weekday Velocity (Day of Week spending pattern) ───────────────────────
  const weekdayData = useMemo(() => {
    const days = [
      { name: 'Sun', short: 'S', total: 0, count: 0 },
      { name: 'Mon', short: 'M', total: 0, count: 0 },
      { name: 'Tue', short: 'T', total: 0, count: 0 },
      { name: 'Wed', short: 'W', total: 0, count: 0 },
      { name: 'Thu', short: 'T', total: 0, count: 0 },
      { name: 'Fri', short: 'F', total: 0, count: 0 },
      { name: 'Sat', short: 'S', total: 0, count: 0 },
    ];

    filteredTxs
      .filter(t => (flowFilter === 'all' ? t.type === 'expense' : t.type === flowFilter))
      .forEach(t => {
        const d = new Date(t.date).getDay();
        if (d >= 0 && d <= 6) {
          days[d].total += t.amount;
          days[d].count += 1;
        }
      });

    const maxDayVal = Math.max(1000, ...days.map(d => d.total));
    const highestDay = [...days].sort((a, b) => b.total - a.total)[0];
    const totalSpent = days.reduce((acc, d) => acc + d.total, 0);
    const avgDaily = totalSpent / 7;

    return { days, maxDayVal, highestDay, avgDaily, totalSpent };
  }, [filteredTxs, flowFilter]);

  // Totals for summary pill
  const totalIncome = useMemo(
    () => filteredTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [filteredTxs]
  );
  const totalExpense = useMemo(
    () => filteredTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [filteredTxs]
  );

  // Maximum values for scaling
  const maxMonthlyVal = useMemo(() => {
    let max = 1000;
    monthlyData.forEach(m => {
      if (m.income > max) max = m.income;
      if (m.expense > max) max = m.expense;
    });
    return max * 1.15;
  }, [monthlyData]);

  const maxNetVal = useMemo(() => {
    let max = 1000;
    monthlyData.forEach(m => {
      const absNet = Math.abs(m.net);
      if (absNet > max) max = absNet;
    });
    return max * 1.2;
  }, [monthlyData]);

  // Points for Line Chart
  const linePoints = useMemo(() => {
    const colWidth = CHART_WIDTH / 12;
    const baseY = 140;
    const expensePts = monthlyData.map((m, idx) => {
      const x = idx * colWidth + colWidth / 2;
      const h = Math.min((m.expense / maxMonthlyVal) * 120, 120);
      return { x, y: baseY - h, val: m.expense, name: m.name };
    });
    const incomePts = monthlyData.map((m, idx) => {
      const x = idx * colWidth + colWidth / 2;
      const h = Math.min((m.income / maxMonthlyVal) * 120, 120);
      return { x, y: baseY - h, val: m.income, name: m.name };
    });
    return { expensePts, incomePts, baseY };
  }, [monthlyData, maxMonthlyVal]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

        <View
          style={[
            styles.window,
            {
              backgroundColor: isDark ? '#0A0A0C' : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.headerSub, { color: colors.textMuted }]}>Visual Financial Intelligence</Text>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Analytics & Graphs</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' },
              ]}
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* Graph Type Tab Selector */}
            <View style={styles.filterSection}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Select Chart Mode</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
                {/* 1. Bar Chart */}
                <TouchableOpacity
                  onPress={() => { safeHaptics.selection(); setGraphType('bar'); }}
                  style={[
                    styles.tabBtn,
                    graphType === 'bar' && {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <BarChart3 size={14} color={graphType === 'bar' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.tabBtnText, { color: graphType === 'bar' ? colors.text : colors.textMuted }]}>
                    Bar Chart
                  </Text>
                </TouchableOpacity>

                {/* 2. Line Chart */}
                <TouchableOpacity
                  onPress={() => { safeHaptics.selection(); setGraphType('line'); }}
                  style={[
                    styles.tabBtn,
                    graphType === 'line' && {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <TrendingUp size={14} color={graphType === 'line' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.tabBtnText, { color: graphType === 'line' ? colors.text : colors.textMuted }]}>
                    Line Chart
                  </Text>
                </TouchableOpacity>

                {/* 3. Pie Chart */}
                <TouchableOpacity
                  onPress={() => { safeHaptics.selection(); setGraphType('pie'); }}
                  style={[
                    styles.tabBtn,
                    graphType === 'pie' && {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <PieIcon size={14} color={graphType === 'pie' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.tabBtnText, { color: graphType === 'pie' ? colors.text : colors.textMuted }]}>
                    Pie Chart
                  </Text>
                </TouchableOpacity>

                {/* 4. Cashflow */}
                <TouchableOpacity
                  onPress={() => { safeHaptics.selection(); setGraphType('cashflow'); }}
                  style={[
                    styles.tabBtn,
                    graphType === 'cashflow' && {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <Activity size={14} color={graphType === 'cashflow' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.tabBtnText, { color: graphType === 'cashflow' ? colors.text : colors.textMuted }]}>
                    Cashflow
                  </Text>
                </TouchableOpacity>

                {/* 5. Day of Week */}
                <TouchableOpacity
                  onPress={() => { safeHaptics.selection(); setGraphType('weekday'); }}
                  style={[
                    styles.tabBtn,
                    graphType === 'weekday' && {
                      backgroundColor: isDark ? colors.surfaceElevated : '#FFFFFF',
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <Calendar size={14} color={graphType === 'weekday' ? colors.accent : colors.textMuted} />
                  <Text style={[styles.tabBtnText, { color: graphType === 'weekday' ? colors.text : colors.textMuted }]}>
                    Weekday Burn
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>

            {/* Filter Pills Row (Year & Flow Type) */}
            <View style={styles.filterPillsRow}>
              {/* Year Selectors */}
              <View style={styles.pillGroup}>
                <Text style={[styles.subLabel, { color: colors.textMuted }]}>Year</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillScroll}>
                  {availableYears.map(yr => (
                    <TouchableOpacity
                      key={yr}
                      onPress={() => { safeHaptics.selection(); setSelectedYear(yr); }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor:
                            selectedYear === yr
                              ? colors.accent
                              : isDark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(0,0,0,0.04)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: selectedYear === yr ? '#000000' : colors.textSecondary,
                            fontWeight: selectedYear === yr ? fontWeight.bold : fontWeight.medium,
                          },
                        ]}
                      >
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Flow Type Filter */}
              <View style={styles.pillGroup}>
                <Text style={[styles.subLabel, { color: colors.textMuted }]}>Flow</Text>
                <View style={styles.flowRow}>
                  {(['all', 'expense', 'income'] as FlowFilter[]).map(f => (
                    <TouchableOpacity
                      key={f}
                      onPress={() => { safeHaptics.selection(); setFlowFilter(f); }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor:
                            flowFilter === f
                              ? colors.accent
                              : isDark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(0,0,0,0.04)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: flowFilter === f ? '#000000' : colors.textSecondary,
                            fontWeight: flowFilter === f ? fontWeight.bold : fontWeight.medium,
                            textTransform: 'capitalize',
                          },
                        ]}
                      >
                        {f}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Category Filter Chips */}
            <View style={styles.filterSection}>
              <Text style={[styles.subLabel, { color: colors.textMuted }]}>Category Filter</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                {availableCategories.map(c => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => { safeHaptics.selection(); setSelectedCat(c); }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          selectedCat === c
                            ? colors.accent
                            : isDark
                            ? 'rgba(255,255,255,0.06)'
                            : 'rgba(0,0,0,0.04)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: selectedCat === c ? '#000000' : colors.textSecondary,
                          fontWeight: selectedCat === c ? fontWeight.bold : fontWeight.medium,
                          textTransform: c === 'all' ? 'uppercase' : 'none',
                        },
                      ]}
                    >
                      {c === 'all' ? 'All Categories' : c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Quick Metrics Summary Bar */}
            <View
              style={[
                styles.metricsPill,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.metricItem}>
                <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Inflow</Text>
                <Text style={[styles.metricVal, { color: colors.income }]}>{formatINR(totalIncome)}</Text>
              </View>
              <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />
              <View style={styles.metricItem}>
                <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Total Outflow</Text>
                <Text style={[styles.metricVal, { color: colors.expense }]}>{formatINR(totalExpense)}</Text>
              </View>
              <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />
              <View style={styles.metricItem}>
                <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Net Savings</Text>
                <Text style={[styles.metricVal, { color: colors.text }]}>
                  {formatINR(totalIncome - totalExpense)}
                </Text>
              </View>
            </View>

            {/* ══════════════════════════════════════════════════════════════════
                CHART 1: BAR CHART (Monthly Comparison)
            ══════════════════════════════════════════════════════════════════ */}
            {graphType === 'bar' && (
              <View style={styles.chartContainer}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Monthly Cash Inflow vs Outflow</Text>
                <Text style={[styles.chartSub, { color: colors.textMuted }]}>
                  Side-by-side comparative bars for {selectedYear}
                </Text>

                <View style={styles.chartWrapper}>
                  <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    {/* Gridlines */}
                    <Line x1="0" y1="20" x2={CHART_WIDTH} y2="20" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} strokeWidth="1" />
                    <Line x1="0" y1="80" x2={CHART_WIDTH} y2="80" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} strokeWidth="1" />
                    <Line x1="0" y1="140" x2={CHART_WIDTH} y2="140" stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'} strokeWidth="1" />

                    {monthlyData.map((m, idx) => {
                      const colWidth = CHART_WIDTH / 12;
                      const barW = Math.max(colWidth * 0.35, 4);
                      const xBase = idx * colWidth + (colWidth - barW * 2 - 2) / 2;

                      const incomeH = Math.min((m.income / maxMonthlyVal) * 120, 120);
                      const expenseH = Math.min((m.expense / maxMonthlyVal) * 120, 120);

                      const incomeY = 140 - incomeH;
                      const expenseY = 140 - expenseH;

                      return (
                        <G key={m.monthIdx}>
                          {flowFilter !== 'expense' && incomeH > 0 && (
                            <Rect x={xBase} y={incomeY} width={barW} height={incomeH} rx="2" fill={colors.income} />
                          )}
                          {flowFilter !== 'income' && expenseH > 0 && (
                            <Rect x={xBase + barW + 2} y={expenseY} width={barW} height={expenseH} rx="2" fill={colors.expense} />
                          )}
                          <SvgText
                            x={idx * colWidth + colWidth / 2}
                            y="160"
                            fontSize="9"
                            fill={colors.textMuted}
                            textAnchor="middle"
                            fontFamily="-apple-system, system-ui"
                          >
                            {m.name[0]}
                          </SvgText>
                        </G>
                      );
                    })}
                  </Svg>
                </View>

                {/* Legend */}
                <View style={styles.legendRow}>
                  {flowFilter !== 'expense' && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
                      <Text style={[styles.legendText, { color: colors.textSecondary }]}>Income</Text>
                    </View>
                  )}
                  {flowFilter !== 'income' && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
                      <Text style={[styles.legendText, { color: colors.textSecondary }]}>Expense</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                CHART 2: LINE CHART (Continuous Trajectory & Trends)
            ══════════════════════════════════════════════════════════════════ */}
            {graphType === 'line' && (
              <View style={styles.chartContainer}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Spending Trajectory & Trendline</Text>
                <Text style={[styles.chartSub, { color: colors.textMuted }]}>
                  Continuous volume flow across {selectedYear}
                </Text>

                <View style={styles.chartWrapper}>
                  <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    <Defs>
                      <LinearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor={colors.expense} stopOpacity="0.25" />
                        <Stop offset="100%" stopColor={colors.expense} stopOpacity="0.0" />
                      </LinearGradient>
                      <LinearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor={colors.income} stopOpacity="0.25" />
                        <Stop offset="100%" stopColor={colors.income} stopOpacity="0.0" />
                      </LinearGradient>
                    </Defs>

                    {/* Gridlines */}
                    <Line x1="0" y1="20" x2={CHART_WIDTH} y2="20" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} strokeWidth="1" />
                    <Line x1="0" y1="80" x2={CHART_WIDTH} y2="80" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} strokeWidth="1" />
                    <Line x1="0" y1="140" x2={CHART_WIDTH} y2="140" stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'} strokeWidth="1" />

                    {/* Area fills */}
                    {flowFilter !== 'expense' && (
                      <Path d={buildAreaPath(linePoints.incomePts, linePoints.baseY)} fill="url(#incomeGrad)" />
                    )}
                    {flowFilter !== 'income' && (
                      <Path d={buildAreaPath(linePoints.expensePts, linePoints.baseY)} fill="url(#expenseGrad)" />
                    )}

                    {/* Polyline strokes */}
                    {flowFilter !== 'expense' && (
                      <Path
                        d={buildLinePath(linePoints.incomePts)}
                        fill="none"
                        stroke={colors.income}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    {flowFilter !== 'income' && (
                      <Path
                        d={buildLinePath(linePoints.expensePts)}
                        fill="none"
                        stroke={colors.expense}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Data dots & Month Labels */}
                    {monthlyData.map((m, idx) => {
                      const expPt = linePoints.expensePts[idx];
                      const incPt = linePoints.incomePts[idx];
                      const colWidth = CHART_WIDTH / 12;

                      return (
                        <G key={m.monthIdx}>
                          {flowFilter !== 'income' && expPt.val > 0 && (
                            <Circle cx={expPt.x} cy={expPt.y} r="3.5" fill={colors.expense} stroke={isDark ? '#0A0A0C' : '#FFFFFF'} strokeWidth="1.5" />
                          )}
                          {flowFilter !== 'expense' && incPt.val > 0 && (
                            <Circle cx={incPt.x} cy={incPt.y} r="3.5" fill={colors.income} stroke={isDark ? '#0A0A0C' : '#FFFFFF'} strokeWidth="1.5" />
                          )}
                          <SvgText
                            x={idx * colWidth + colWidth / 2}
                            y="160"
                            fontSize="9"
                            fill={colors.textMuted}
                            textAnchor="middle"
                          >
                            {m.name[0]}
                          </SvgText>
                        </G>
                      );
                    })}
                  </Svg>
                </View>

                {/* Line Legend */}
                <View style={styles.legendRow}>
                  {flowFilter !== 'expense' && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
                      <Text style={[styles.legendText, { color: colors.textSecondary }]}>Inflow Trend</Text>
                    </View>
                  )}
                  {flowFilter !== 'income' && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
                      <Text style={[styles.legendText, { color: colors.textSecondary }]}>Outflow Trend</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                CHART 3: PIE / DONUT CHART (Category Breakdown)
            ══════════════════════════════════════════════════════════════════ */}
            {graphType === 'pie' && (
              <View style={styles.chartContainer}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Category Distribution Donut</Text>
                <Text style={[styles.chartSub, { color: colors.textMuted }]}>
                  Proportional share of {flowFilter === 'income' ? 'income' : 'spending'}
                </Text>

                {categoryData.list.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                      No categorized data matching filters.
                    </Text>
                  </View>
                ) : (
                  <>
                    {/* Donut SVG */}
                    <View style={styles.donutWrapper}>
                      <Svg width={200} height={200} viewBox="0 0 200 200">
                        {categoryData.slices.length === 1 ? (
                          // If only 1 category (100%), render clean single circle
                          <Circle
                            cx={100}
                            cy={100}
                            r={70}
                            fill="none"
                            stroke={categoryData.slices[0].color}
                            strokeWidth={30}
                          />
                        ) : (
                          // Segmented slices
                          categoryData.slices.map((slice, idx) => {
                            const d = describeDonutSlice(100, 100, 85, 55, slice.startAngle, slice.endAngle);
                            return (
                              <Path
                                key={idx}
                                d={d}
                                fill={slice.color}
                                stroke={isDark ? '#0A0A0C' : '#FFFFFF'}
                                strokeWidth="2"
                              />
                            );
                          })
                        )}

                        {/* Center Text */}
                        <SvgText
                          x={100}
                          y={95}
                          fontSize="11"
                          fill={colors.textMuted}
                          textAnchor="middle"
                          fontWeight="500"
                        >
                          Total {flowFilter === 'income' ? 'Inflow' : 'Outflow'}
                        </SvgText>
                        <SvgText
                          x={100}
                          y={115}
                          fontSize="16"
                          fill={colors.text}
                          textAnchor="middle"
                          fontWeight="bold"
                        >
                          {formatINR(categoryData.grandTotal)}
                        </SvgText>
                      </Svg>
                    </View>

                    {/* Category Slices Breakdown List */}
                    <View style={styles.categoryList}>
                      {categoryData.slices.map((cat, idx) => (
                        <View key={idx} style={styles.catRow}>
                          <View style={[styles.catColorIndicator, { backgroundColor: cat.color }]} />
                          <View style={styles.catDetails}>
                            <View style={styles.catHeadRow}>
                              <Text style={[styles.catName, { color: colors.text }]}>{cat.name}</Text>
                              <Text style={[styles.catAmt, { color: colors.text }]}>{formatINR(cat.total)}</Text>
                            </View>
                            <View
                              style={[
                                styles.catTrack,
                                { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' },
                              ]}
                            >
                              <View style={[styles.catFill, { width: `${cat.pct}%`, backgroundColor: cat.color }]} />
                            </View>
                            <Text style={[styles.catPct, { color: colors.textMuted }]}>
                              {cat.pct.toFixed(1)}% of total
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                CHART 4: CASHFLOW NET TRAJECTORY
            ══════════════════════════════════════════════════════════════════ */}
            {graphType === 'cashflow' && (
              <View style={styles.chartContainer}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Net Monthly Trajectory</Text>
                <Text style={[styles.chartSub, { color: colors.textMuted }]}>
                  Net savings margin (Income − Expense) per month
                </Text>

                <View style={styles.chartWrapper}>
                  <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    <Line
                      x1="0"
                      y1="90"
                      x2={CHART_WIDTH}
                      y2="90"
                      stroke={isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}
                      strokeWidth="1.5"
                      strokeDasharray="4, 4"
                    />

                    {monthlyData.map((m, idx) => {
                      const colWidth = CHART_WIDTH / 12;
                      const barW = Math.max(colWidth * 0.5, 6);
                      const xBase = idx * colWidth + (colWidth - barW) / 2;

                      const isPositive = m.net >= 0;
                      const barH = Math.min((Math.abs(m.net) / maxNetVal) * 70, 70);
                      const yBase = isPositive ? 90 - barH : 90;

                      return (
                        <G key={m.monthIdx}>
                          {barH > 0 && (
                            <Rect
                              x={xBase}
                              y={yBase}
                              width={barW}
                              height={barH}
                              rx="2"
                              fill={isPositive ? colors.income : colors.expense}
                            />
                          )}
                          <SvgText
                            x={idx * colWidth + colWidth / 2}
                            y="170"
                            fontSize="9"
                            fill={colors.textMuted}
                            textAnchor="middle"
                          >
                            {m.name}
                          </SvgText>
                        </G>
                      );
                    })}
                  </Svg>
                </View>

                {/* Cashflow Legend */}
                <View style={styles.legendRow}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
                    <Text style={[styles.legendText, { color: colors.textSecondary }]}>Net Surplus</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
                    <Text style={[styles.legendText, { color: colors.textSecondary }]}>Net Deficit</Text>
                  </View>
                </View>
              </View>
            )}

            {/* ══════════════════════════════════════════════════════════════════
                CHART 5: WEEKDAY BURN (Day of Week Velocity)
            ══════════════════════════════════════════════════════════════════ */}
            {graphType === 'weekday' && (
              <View style={styles.chartContainer}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Day of Week Spending Velocity</Text>
                <Text style={[styles.chartSub, { color: colors.textMuted }]}>
                  Weekly burn pattern & highest expense days
                </Text>

                <View style={styles.chartWrapper}>
                  <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    {/* Baseline */}
                    <Line
                      x1="0"
                      y1="140"
                      x2={CHART_WIDTH}
                      y2="140"
                      stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'}
                      strokeWidth="1"
                    />

                    {weekdayData.days.map((d, idx) => {
                      const colWidth = CHART_WIDTH / 7;
                      const barW = Math.max(colWidth * 0.45, 12);
                      const xBase = idx * colWidth + (colWidth - barW) / 2;
                      const barH = Math.min((d.total / weekdayData.maxDayVal) * 110, 110);
                      const yBase = 140 - barH;
                      const isPeak = d.total === weekdayData.highestDay.total && d.total > 0;

                      return (
                        <G key={idx}>
                          {barH > 0 && (
                            <Rect
                              x={xBase}
                              y={yBase}
                              width={barW}
                              height={barH}
                              rx="3"
                              fill={isPeak ? colors.accent : isDark ? '#27272A' : '#E4E4E7'}
                            />
                          )}
                          <SvgText
                            x={idx * colWidth + colWidth / 2}
                            y="160"
                            fontSize="10"
                            fontWeight={isPeak ? 'bold' : 'normal'}
                            fill={isPeak ? colors.accent : colors.textMuted}
                            textAnchor="middle"
                          >
                            {d.name}
                          </SvgText>
                        </G>
                      );
                    })}
                  </Svg>
                </View>

                {/* Weekday Summary Card */}
                <View
                  style={[
                    styles.insightCard,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.insightTitle, { color: colors.text }]}>
                    Peak Spending Day:{' '}
                    <Text style={{ color: colors.accent, fontWeight: fontWeight.bold }}>
                      {weekdayData.highestDay.total > 0 ? weekdayData.highestDay.name : 'None'}
                    </Text>
                  </Text>
                  <Text style={[styles.insightDesc, { color: colors.textMuted }]}>
                    Daily average burn rate is {formatINR(weekdayData.avgDaily)}.
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  window: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '92%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    padding: spacing.xl,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerSub: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    letterSpacing: -0.4,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  filterSection: {
    gap: spacing.xs,
  },
  filterLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  tabScroll: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'rgba(128,128,128,0.08)',
  },
  tabBtnText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  pillGroup: {
    flex: 1,
    gap: spacing.xs,
  },
  subLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  pillScroll: {
    maxHeight: 36,
  },
  flowRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginRight: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: fontSize.xs,
  },
  catScroll: {
    paddingVertical: 2,
  },
  metricsPill: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: fontSize.xs,
  },
  metricVal: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  metricDivider: {
    width: 1,
    height: 24,
  },
  chartContainer: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  chartTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
  },
  chartSub: {
    fontSize: fontSize.xs,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: fontSize.xs,
  },
  emptyBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: fontSize.sm,
  },
  categoryList: {
    width: '100%',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  catColorIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  catDetails: {
    flex: 1,
    gap: 3,
  },
  catHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catName: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  catAmt: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    fontVariant: ['tabular-nums'],
  },
  catTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  catFill: {
    height: '100%',
    borderRadius: 2,
  },
  catPct: {
    fontSize: 10,
  },
  insightCard: {
    width: '100%',
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: spacing.md,
    gap: 2,
  },
  insightTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  insightDesc: {
    fontSize: fontSize.xs,
  },
});
