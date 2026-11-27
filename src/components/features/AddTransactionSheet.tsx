// src/components/features/AddTransactionSheet.tsx
// Bottom sheet — numpad-first amount entry matching reference design.

import React, { useEffect, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { X, Delete, Plus, Trash2, CircleDot } from 'lucide-react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { safeHaptics } from '../../utils/safeHaptics';
import { format } from 'date-fns';

import { useTheme } from '../../context/ThemeContext';
import { categoriesApi } from '../../api/categories';
import { transactionsApi } from '../../api/transactions';
import { budgetsApi } from '../../api/budgets';
import { Input } from '../ui/Input';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';
import { getCategoryIconComponent } from '../../utils/categoryIcons';
import { AddCategoryModal } from './AddCategoryModal';
import type { Transaction } from '../../types';

const { height: SCREEN_H } = Dimensions.get('window');

// ── Numpad layout ──────────────────────────────────────────────────────────────
const NUMPAD_KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', '⌫'],
] as const;

type NumpadKey = string;

interface Props {
  visible: boolean;
  editingTransaction?: Transaction | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddTransactionSheet({ visible, editingTransaction, onClose, onSuccess }: Props) {
  const { colors, cornerRadius, isDark } = useTheme();
  const queryClient = useQueryClient();

  // ── Form state ──────────────────────────────────────────────────────────────
  const [amountStr, setAmountStr]     = useState('0');
  const [title, setTitle]             = useState('');
  const [type, setType]               = useState<'expense' | 'income'>('expense');
  const [categoryId, setCategoryId]   = useState<number | null>(null);
  const [dateStr, setDateStr]         = useState(format(new Date(), 'yyyy-MM-dd'));
  const [notes, setNotes]             = useState('');
  const [titleError, setTitleError]   = useState('');
  const [amountError, setAmountError] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  // Reset when sheet opens
  useEffect(() => {
    if (!visible) return;
    if (editingTransaction) {
      setAmountStr(editingTransaction.amount.toString());
      setTitle(editingTransaction.title);
      setType(editingTransaction.type as 'expense' | 'income');
      setCategoryId(editingTransaction.category_id ?? null);
      setDateStr(format(new Date(editingTransaction.date), 'yyyy-MM-dd'));
      setNotes(editingTransaction.notes ?? '');
    } else {
      setAmountStr('0');
      setTitle('');
      setType('expense');
      setCategoryId(null);
      setDateStr(format(new Date(), 'yyyy-MM-dd'));
      setNotes('');
    }
    setTitleError('');
    setAmountError('');
  }, [visible, editingTransaction]);

  // Auto-select first matching category when type changes
  useEffect(() => {
    const match = categories.find(c => c.type === type || c.type === 'both');
    if (match && !categoryId) setCategoryId(match.id);
  }, [type, categories]);

  // ── Numpad logic ───────────────────────────────────────────────────────────
  const onNumpadPress = useCallback((key: NumpadKey) => {
    safeHaptics.impact();
    setAmountStr(prev => {
      if (key === '⌫') {
        if (prev.length <= 1) return '0';
        return prev.slice(0, -1);
      }
      if (key === '.') {
        if (prev.includes('.')) return prev;
        return prev + '.';
      }
      // Guard: max 2 decimal places
      if (prev.includes('.')) {
        const [, dec] = prev.split('.');
        if (dec && dec.length >= 2) return prev;
      }
      // Guard: max 10 digits total
      if (prev.replace('.', '').length >= 10) return prev;
      if (prev === '0') return key;
      return prev + key;
    });
  }, []);

  // ── Unified Query Invalidator ──────────────────────────────────────────────
  const invalidateAllFinancialQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['recent-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    queryClient.invalidateQueries({ queryKey: ['statistics'] });
    queryClient.invalidateQueries({ queryKey: ['full-statistics'] });
    queryClient.invalidateQueries({ queryKey: ['budgets'] });
    queryClient.invalidateQueries({ queryKey: ['local-all-transactions'] });
  };

  // ── Mutations ──────────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: transactionsApi.create,
    onSuccess: () => {
      safeHaptics.notification();
      invalidateAllFinancialQueries();
      onSuccess();
    },
    onError: (err: any) => {
      Alert.alert('Error', err.message ?? 'Failed to create transaction');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: number; payload: any }) =>
      transactionsApi.update(data.id, data.payload),
    onSuccess: () => {
      safeHaptics.notification();
      invalidateAllFinancialQueries();
      onSuccess();
    },
    onError: (err: any) => {
      Alert.alert('Error', err.message ?? 'Failed to update transaction');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => transactionsApi.delete(id),
    onSuccess: () => {
      safeHaptics.notification();
      invalidateAllFinancialQueries();
      onSuccess();
    },
    onError: (err: any) => {
      Alert.alert('Error', err.message ?? 'Failed to delete transaction');
    },
  });

  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const handleDelete = () => {
    if (!editingTransaction) return;

    const performDelete = () => {
      deleteMutation.mutate(editingTransaction.id);
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Are you sure you want to delete this transaction?')) {
        performDelete();
      }
    } else {
      Alert.alert(
        'Delete Transaction',
        'Are you sure you want to delete this transaction?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: performDelete },
        ]
      );
    }
  };

  const handleSave = () => {
    let valid = true;
    const amt = parseFloat(amountStr);

    if (!title.trim()) {
      setTitleError('Title is required');
      valid = false;
    } else {
      setTitleError('');
    }

    if (isNaN(amt) || amt <= 0) {
      setAmountError('Enter a valid amount');
      valid = false;
    } else {
      setAmountError('');
    }

    if (!valid) return;

    const payload = {
      title: title.trim(),
      amount: amt,
      type,
      category_id: categoryId ?? undefined,
      date: new Date(dateStr).toISOString(),
      notes: notes || undefined,
    };

    if (editingTransaction) {
      updateMutation.mutate({ id: editingTransaction.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const [isBudgetSubmitting, setIsBudgetSubmitting] = useState(false);

  const handleSetBudget = async () => {
    const amt = parseFloat(amountStr);
    if (isNaN(amt) || amt <= 0) {
      setAmountError('Enter a valid budget amount');
      return;
    }
    setAmountError('');

    if (!categoryId) {
      Alert.alert('Select Category', 'Please select a category above to set a budget limit.');
      return;
    }

    try {
      setIsBudgetSubmitting(true);
      const targetMonth = dateStr.slice(0, 7);
      await budgetsApi.upsert(categoryId, amt, targetMonth);
      safeHaptics.notification();
      invalidateAllFinancialQueries();

      const selectedCat = categories.find(c => c.id === categoryId);
      const catName = selectedCat?.name ?? 'Category';

      if (Platform.OS === 'web') {
        window.alert(`🎯 Budget of ₹${amt.toLocaleString('en-IN')} set for ${catName}!`);
      } else {
        Alert.alert('Budget Saved', `₹${amt.toLocaleString('en-IN')} monthly target set for ${catName}.`);
      }
      onSuccess();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to save budget');
    } finally {
      setIsBudgetSubmitting(false);
    }
  };

  const filteredCategories = categories.filter(
    c => c.type === type || c.type === 'both'
  );

  const amountColor = type === 'income' ? colors.income : colors.expense;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        {/* Backdrop */}
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />

        {/* Sheet */}
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderTopWidth: 1,
              borderColor: colors.border,
              height: SCREEN_H * 0.85,
            },
          ]}
        >
        {/* Handle bar */}
        <View style={[styles.handle, { backgroundColor: colors.border }]} />

        {/* Header row */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {editingTransaction ? 'Edit transaction' : 'New transaction'}
          </Text>
          <View style={styles.headerActions}>
            {editingTransaction && (
              <TouchableOpacity
                onPress={handleDelete}
                disabled={isSubmitting}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.deleteHeaderBtn}
                activeOpacity={0.7}
              >
                <Trash2 size={18} color={colors.expense} strokeWidth={2} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Type toggle — Expense / Income */}
        <View
          style={[
            styles.typeRow,
            {
              backgroundColor: isDark ? colors.surfaceElevated : '#F1F3F5',
              borderRadius: cornerRadius,
              borderWidth: 1,
              borderColor: colors.border,
            },
          ]}
        >
          {(['expense', 'income'] as const).map(t => {
            const active = type === t;
            const bg = t === 'expense' ? colors.expense : colors.income;
            return (
              <TouchableOpacity
                key={t}
                style={[
                  styles.typeBtn,
                  active && {
                    backgroundColor: bg,
                    borderRadius: cornerRadius - 4,
                    shadowColor: bg,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: isDark ? 0.35 : 0.2,
                    shadowRadius: 4,
                    elevation: 2,
                  },
                ]}
                onPress={() => { safeHaptics.selection(); setType(t); }}
              >
                <Text
                  style={[
                    styles.typeBtnText,
                    {
                      color: active
                        ? '#FFFFFF'
                        : isDark
                        ? colors.textMuted
                        : colors.textSecondary,
                      fontWeight: active ? fontWeight.bold : fontWeight.medium,
                    },
                  ]}
                >
                  {t === 'expense' ? '↓ Expense' : '↑ Income'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Amount display */}
        <View style={styles.amountDisplay}>
          <Text style={[styles.amountText, { color: amountColor }]}>
            ₹{parseFloat(amountStr || '0').toLocaleString('en-IN', {
              minimumFractionDigits: amountStr.includes('.') ? (amountStr.split('.')[1]?.length ?? 0) : 0,
              maximumFractionDigits: 2,
            })}
          </Text>
          {amountError ? (
            <Text style={[styles.errorText, { color: colors.expense }]}>{amountError}</Text>
          ) : null}
        </View>

        {/* Title input + category chips */}
        <View style={styles.fieldArea}>
          <Input
            label="Title / Merchant"
            placeholder="e.g. Grocery, Salary, Coffee"
            value={title}
            onChangeText={setTitle}
            error={titleError}
          />

          {/* Category chips with '+ Add Category' button */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            overScrollMode="never"
            bounces={false}
            contentContainerStyle={styles.catScroll}
          >
            {/* '+ Add Category' Chip */}
            <TouchableOpacity
              onPress={() => {
                safeHaptics.selection();
                setShowAddCategory(true);
              }}
              style={[
                styles.catChip,
                styles.addCatChip,
                {
                  backgroundColor: isDark ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.08)',
                  borderColor: colors.income,
                  borderRadius: cornerRadius,
                },
              ]}
              activeOpacity={0.7}
            >
              <Plus size={14} color={colors.income} strokeWidth={2.5} />
              <Text style={[styles.catName, { color: colors.income, fontWeight: fontWeight.bold }]}>
                + Add Category
              </Text>
            </TouchableOpacity>

            {filteredCategories.map(cat => {
              const selected = categoryId === cat.id;
              const CatIcon = getCategoryIconComponent(cat.name, cat.type, cat.icon);
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => { safeHaptics.selection(); setCategoryId(cat.id); }}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: selected ? cat.color + '33' : colors.inputBackground,
                      borderColor: selected ? cat.color : colors.border,
                      borderRadius: cornerRadius,
                    },
                  ]}
                >
                  <CatIcon
                    size={14}
                    color={selected ? colors.text : colors.textSecondary}
                    strokeWidth={1.75}
                  />
                  <Text style={[styles.catName, { color: selected ? colors.text : colors.textSecondary }]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Numpad */}
        <View style={styles.numpad}>
          {NUMPAD_KEYS.map((row, ri) => (
            <View key={ri} style={styles.numpadRow}>
              {row.map(key => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.numpadKey,
                    {
                      backgroundColor: key === '⌫'
                        ? colors.inputBackground
                        : isDark ? colors.surfaceElevated : '#F2F2F5',
                    },
                  ]}
                  onPress={() => onNumpadPress(key)}
                  activeOpacity={0.6}
                >
                  {key === '⌫' ? (
                    <Delete size={20} color={colors.textSecondary} />
                  ) : (
                    <Text style={[styles.numpadKeyText, { color: colors.text }]}>{key}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>

        {/* Save & Delete actions — deliberate contrast */}
        {editingTransaction ? (
          <View style={styles.editFooterRow}>
            <TouchableOpacity
              style={[
                styles.deleteBtn,
                {
                  borderColor: isDark ? 'rgba(239, 68, 68, 0.35)' : 'rgba(239, 68, 68, 0.25)',
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.06)',
                  opacity: isSubmitting ? 0.6 : 1,
                },
              ]}
              onPress={handleDelete}
              disabled={isSubmitting}
              activeOpacity={0.75}
            >
              <Trash2 size={16} color={colors.expense} strokeWidth={2} />
              <Text style={[styles.deleteBtnText, { color: colors.expense }]}>
                {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveBtn,
                styles.saveBtnFlex,
                {
                  backgroundColor: isDark ? '#EDEDED' : '#111827',
                  opacity: isSubmitting ? 0.6 : 1,
                },
              ]}
              onPress={handleSave}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.saveBtnText,
                  { color: isDark ? '#000000' : '#FFFFFF' },
                ]}
              >
                {updateMutation.isPending ? 'Saving…' : 'Save changes'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.actionFooterRow}>
            {/* Left 50%: Set Budget */}
            <TouchableOpacity
              style={[
                styles.actionBtnHalf,
                styles.budgetBtn,
                {
                  borderColor: isDark ? 'rgba(52, 211, 153, 0.4)' : '#059669',
                  backgroundColor: isDark ? 'rgba(52, 211, 153, 0.12)' : '#ECFDF5',
                  opacity: isBudgetSubmitting || isSubmitting ? 0.6 : 1,
                },
              ]}
              onPress={handleSetBudget}
              disabled={isBudgetSubmitting || isSubmitting}
              activeOpacity={0.8}
            >
              <CircleDot
                size={16}
                color={isDark ? '#34D399' : '#059669'}
                strokeWidth={2.4}
              />
              <Text
                style={[
                  styles.budgetBtnText,
                  { color: isDark ? '#34D399' : '#059669' },
                ]}
              >
                {isBudgetSubmitting ? 'Setting…' : 'Set Budget'}
              </Text>
            </TouchableOpacity>

            {/* Right 50%: Add Transaction */}
            <TouchableOpacity
              style={[
                styles.actionBtnHalf,
                styles.saveBtn,
                {
                  backgroundColor: isDark ? '#EDEDED' : '#111827',
                  opacity: isSubmitting || isBudgetSubmitting ? 0.6 : 1,
                },
              ]}
              onPress={handleSave}
              disabled={isSubmitting || isBudgetSubmitting}
              activeOpacity={0.85}
            >
              <Plus
                size={16}
                color={isDark ? '#000000' : '#FFFFFF'}
                strokeWidth={2.4}
              />
              <Text
                style={[
                  styles.saveBtnText,
                  { color: isDark ? '#000000' : '#FFFFFF' },
                ]}
              >
                {createMutation.isPending ? 'Saving…' : 'Add Transaction'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Add New Personal Category Modal */}
      <AddCategoryModal
        visible={showAddCategory}
        initialType={type}
        onClose={() => setShowAddCategory(false)}
        onSuccess={newCat => {
          setCategoryId(newCat.id);
        }}
      />
    </View>
  </Modal>
);
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    paddingHorizontal: spacing['2xl'],
    paddingBottom: spacing['4xl'],
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  deleteHeaderBtn: {
    padding: 4,
  },
  typeRow: {
    flexDirection: 'row',
    padding: 4,
    height: 44,
    marginBottom: spacing.md,
  },
  typeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  amountDisplay: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  amountText: {
    fontSize: 42,
    fontWeight: fontWeight.extrabold,
    letterSpacing: -1,
  },
  errorText: {
    fontSize: fontSize.xs,
    marginTop: 4,
  },
  fieldArea: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  catScroll: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    gap: spacing.xs,
  },
  addCatChip: {
    borderStyle: 'dashed',
    marginRight: 2,
  },
  catName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  numpad: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  numpadRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  numpadKey: {
    flex: 1,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numpadKeyText: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.medium,
  },
  editFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: 54,
    paddingHorizontal: spacing.xl,
    borderRadius: 100,
    borderWidth: 1,
  },
  deleteBtnText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
  },
  saveBtnFlex: {
    flex: 1,
  },
  saveBtn: {
    backgroundColor: '#1A1A2E',
    borderRadius: 100,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    letterSpacing: 0.3,
  },
  actionFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actionBtnHalf: {
    flex: 1,
    height: 54,
    borderRadius: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  budgetBtn: {
    borderWidth: 1.5,
  },
  budgetBtnText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.2,
  },
});
