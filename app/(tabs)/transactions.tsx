// app/(tabs)/transactions.tsx
// Un-slopped Transactions Ledger: date grouping, segmented control, shared TransactionRow.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  SectionList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, X, SlidersHorizontal, FileDown } from 'lucide-react-native';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { transactionsApi } from '../../src/api/transactions';
import { useTheme } from '../../src/context/ThemeContext';
import { TransactionRow } from '../../src/components/ui/TransactionRow';
import { TransactionSkeleton } from '../../src/components/ui/LoadingSkeleton';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { ErrorView } from '../../src/components/ui/ErrorView';
import { FAB } from '../../src/components/ui/FAB';
import { AddTransactionSheet } from '../../src/components/features/AddTransactionSheet';
import { fontSize, fontWeight, spacing } from '../../src/theme/spacing';
import { formatDateGroupHeader, formatINR } from '../../src/utils/formatters';
import { exportTransactionsToPDF } from '../../src/utils/pdfExport';
import type { Transaction } from '../../src/types';

type FilterType = 'all' | 'income' | 'expense';

const SEGMENTS: { label: string; value: FilterType }[] = [
  { label: 'All', value: 'all' },
  { label: 'Expenses', value: 'expense' },
  { label: 'Income', value: 'income' },
];

export default function TransactionsScreen() {
  const { colors, isDark } = useTheme();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [showSheet, setShowSheet] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExportPDF = async () => {
    try {
      setExporting(true);
      await exportTransactionsToPDF();
    } catch (err: any) {
      Alert.alert('Export Failed', err.message ?? 'Could not generate PDF');
    } finally {
      setExporting(false);
    }
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['transactions', search, filter],
    queryFn: ({ pageParam = 1 }) =>
      transactionsApi.list({
        search: search || undefined,
        type: filter === 'all' ? undefined : filter,
        page: pageParam as number,
        page_size: 25,
      }),
    getNextPageParam: last =>
      last.page < last.total_pages ? last.page + 1 : undefined,
    initialPageParam: 1,
  });

  const allItems = useMemo(
    () => data?.pages.flatMap(p => p.items) ?? [],
    [data]
  );

  // Group transactions by date for realistic, structured finance ledger
  const sections = useMemo(() => {
    const groups: { [key: string]: { date: string; items: Transaction[]; totalExpense: number } } = {};

    for (const item of allItems) {
      const dateKey = item.date.slice(0, 10); // YYYY-MM-DD
      if (!groups[dateKey]) {
        groups[dateKey] = { date: dateKey, items: [], totalExpense: 0 };
      }
      groups[dateKey].items.push(item);
      if (item.type === 'expense') {
        groups[dateKey].totalExpense += item.amount;
      }
    }

    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map(key => ({
        title: formatDateGroupHeader(groups[key].date),
        totalExpense: groups[key].totalExpense,
        data: groups[key].items,
      }));
  }, [allItems]);

  const handleEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setShowSheet(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Compact, deliberate header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.contextLabel, { color: colors.textMuted }]}>Records</Text>
            <Text style={[styles.title, { color: colors.text }]}>Transactions</Text>
          </View>
          <View style={styles.headerActions}>
            <View style={[styles.countBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
              <Text style={[styles.countText, { color: colors.textSecondary }]}>
                {allItems.length} entries
              </Text>
            </View>

            {/* Download PDF Statement */}
            <TouchableOpacity
              style={[
                styles.pdfBtn,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                  borderColor: colors.border,
                },
              ]}
              onPress={handleExportPDF}
              disabled={exporting}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              {exporting ? (
                <ActivityIndicator size="small" color={colors.accent} />
              ) : (
                <View style={styles.pdfBtnContent}>
                  <FileDown size={14} color={colors.text} strokeWidth={2} />
                  <Text style={[styles.pdfBtnText, { color: colors.text }]}>PDF</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Clean Search Input */}
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          <Search size={16} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by merchant or notes..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={15} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Segmented Control (Joined toggle bar, no raw arrow characters) */}
        <View
          style={[
            styles.segmentedBar,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
            },
          ]}
        >
          {SEGMENTS.map(seg => {
            const active = filter === seg.value;
            return (
              <TouchableOpacity
                key={seg.value}
                onPress={() => setFilter(seg.value)}
                style={[
                  styles.segmentBtn,
                  active && [
                    styles.segmentActive,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      shadowColor: isDark ? '#000000' : 'rgba(0,0,0,0.08)',
                    },
                  ],
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: active ? colors.text : colors.textMuted,
                      fontWeight: active ? fontWeight.semibold : fontWeight.medium,
                    },
                  ]}
                >
                  {seg.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Ledger List */}
        {isLoading ? (
          <View style={styles.listContainer}>
            {[1, 2, 3, 4, 5].map(i => (
              <TransactionSkeleton key={i} />
            ))}
          </View>
        ) : isError ? (
          <ErrorView onRetry={refetch} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={item => item.id.toString()}
            renderItem={({ item, index, section }) => (
              <TransactionRow
                transaction={item}
                showDivider={index < section.data.length - 1}
                onPress={handleEdit}
              />
            )}
            renderSectionHeader={({ section: { title, totalExpense } }) => (
              <View
                style={[
                  styles.sectionHeader,
                  { backgroundColor: colors.background },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  {title}
                </Text>
                {totalExpense > 0 && (
                  <Text style={[styles.sectionTotal, { color: colors.textMuted }]}>
                    {formatINR(totalExpense, { isExpense: true })}
                  </Text>
                )}
              </View>
            )}
            renderSectionFooter={() => <View style={{ height: 8 }} />}
            contentContainerStyle={[
              styles.listContainer,
              { paddingBottom: 130 }, // Reserves bottom padding so FAB/dock never covers content
            ]}
            showsVerticalScrollIndicator={false}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) fetchNextPage();
            }}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={
              <EmptyState
                title="No transactions found"
                description={search ? 'Try clearing search filters.' : 'Tap + to record an entry.'}
              />
            }
            ListFooterComponent={
              isFetchingNextPage ? (
                <ActivityIndicator color={colors.accent} style={{ marginVertical: 16 }} />
              ) : null
            }
          />
        )}
      </SafeAreaView>

      {/* Floating Action Button */}
      <FAB onPress={() => { setEditingTx(null); setShowSheet(true); }} />

      <AddTransactionSheet
        visible={showSheet}
        editingTransaction={editingTx}
        onClose={() => { setShowSheet(false); setEditingTx(null); }}
        onSuccess={() => {
          setShowSheet(false);
          setEditingTx(null);
          queryClient.invalidateQueries({ queryKey: ['transactions'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
          queryClient.invalidateQueries({ queryKey: ['recent-transactions'] });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  contextLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    letterSpacing: 0.3,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.bold,
    letterSpacing: -0.4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  countBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  countText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    fontVariant: ['tabular-nums'],
  },
  pdfBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pdfBtnText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing['2xl'],
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.sm,
  },
  segmentedBar: {
    flexDirection: 'row',
    marginHorizontal: spacing['2xl'],
    marginBottom: spacing.md,
    borderRadius: 12,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  segmentActive: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontSize: fontSize.xs,
    letterSpacing: -0.1,
  },
  listContainer: {
    paddingHorizontal: spacing['2xl'],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sectionTotal: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    fontVariant: ['tabular-nums'],
  },
});
