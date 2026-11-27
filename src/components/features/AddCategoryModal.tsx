// src/components/features/AddCategoryModal.tsx
// Un-slopped modal for creating custom personal categories.

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { X, Check } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../../context/ThemeContext';
import { categoriesApi } from '../../api/categories';
import { PICKER_ICONS } from '../../utils/categoryIcons';
import { safeHaptics } from '../../utils/safeHaptics';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';
import type { Category } from '../../types';

const COLOR_PALETTE = [
  '#10B981', // Mint
  '#06B6D4', // Cyan
  '#3B82F6', // Blue
  '#8B5CF6', // Violet
  '#F43F5E', // Rose / Coral
  '#F59E0B', // Amber
  '#D946EF', // Fuchsia
  '#64748B', // Slate
];

interface Props {
  visible: boolean;
  initialType?: 'expense' | 'income';
  onClose: () => void;
  onSuccess: (newCat: Category) => void;
}

export function AddCategoryModal({
  visible,
  initialType = 'expense',
  onClose,
  onSuccess,
}: Props) {
  const { colors, isDark } = useTheme();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income'>(initialType);
  const [color, setColor] = useState(COLOR_PALETTE[0]);
  const [iconId, setIconId] = useState(PICKER_ICONS[0].id);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Reset when opening
  React.useEffect(() => {
    if (visible) {
      setName('');
      setType(initialType);
      setColor(COLOR_PALETTE[0]);
      setIconId(PICKER_ICONS[0].id);
      setError('');
      setSaving(false);
    }
  }, [visible, initialType]);

  const selectedPicker = PICKER_ICONS.find(i => i.id === iconId) ?? PICKER_ICONS[0];
  const SelectedIcon = selectedPicker.Icon;

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a category name');
      return;
    }
    setError('');
    setSaving(true);
    safeHaptics.impact();

    try {
      const created = await categoriesApi.create({
        name: trimmed,
        icon: iconId,
        color,
        type,
      });

      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      safeHaptics.notification();
      onSuccess(created);
      onClose();
    } catch (e: any) {
      setError(e.message || 'Could not save category');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: isDark ? '#0A0A0C' : '#FFFFFF',
              borderColor: colors.border,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>Add New Category</Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Create a personal spending or income category
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' },
              ]}
            >
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Live Preview */}
            <View style={styles.previewContainer}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Live Preview</Text>
              <View
                style={[
                  styles.previewPill,
                  {
                    backgroundColor: color + '22',
                    borderColor: color,
                  },
                ]}
              >
                <View style={[styles.iconCircle, { backgroundColor: color }]}>
                  <SelectedIcon size={16} color="#FFFFFF" strokeWidth={2} />
                </View>
                <Text style={[styles.previewName, { color: colors.text }]}>
                  {name.trim() || 'Category Name'}
                </Text>
                <View
                  style={[
                    styles.typeBadge,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                    },
                  ]}
                >
                  <Text style={[styles.typeBadgeText, { color: colors.textSecondary }]}>
                    {type === 'expense' ? 'Expense' : 'Income'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Name Input */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Category Name</Text>
              <TextInput
                value={name}
                onChangeText={t => {
                  setName(t);
                  if (error) setError('');
                }}
                placeholder="e.g. Subscriptions, Gym, Coffee"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: isDark ? colors.inputBackground : '#F8F9FA',
                    borderColor: error ? colors.expense : colors.border,
                    color: colors.text,
                  },
                ]}
              />
              {error ? (
                <Text style={[styles.errorText, { color: colors.expense }]}>{error}</Text>
              ) : null}
            </View>

            {/* Type selector */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Category Type</Text>
              <View style={styles.typeRow}>
                <TouchableOpacity
                  onPress={() => {
                    safeHaptics.selection();
                    setType('expense');
                  }}
                  style={[
                    styles.typeBtn,
                    {
                      backgroundColor:
                        type === 'expense'
                          ? isDark
                            ? '#271B20'
                            : '#FEE2E2'
                          : isDark
                          ? colors.inputBackground
                          : '#F3F4F6',
                      borderColor: type === 'expense' ? colors.expense : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBtnText,
                      { color: type === 'expense' ? colors.expense : colors.textMuted },
                    ]}
                  >
                    Expense
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    safeHaptics.selection();
                    setType('income');
                  }}
                  style={[
                    styles.typeBtn,
                    {
                      backgroundColor:
                        type === 'income'
                          ? isDark
                            ? '#0E291F'
                            : '#D1FAE5'
                          : isDark
                          ? colors.inputBackground
                          : '#F3F4F6',
                      borderColor: type === 'income' ? colors.income : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBtnText,
                      { color: type === 'income' ? colors.income : colors.textMuted },
                    ]}
                  >
                    Income
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Color Palette */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Accent Color</Text>
              <View style={styles.colorRow}>
                {COLOR_PALETTE.map(c => {
                  const isSelected = color === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      onPress={() => {
                        safeHaptics.selection();
                        setColor(c);
                      }}
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: c },
                        isSelected && { borderColor: '#FFFFFF', borderWidth: 2.5 },
                      ]}
                    >
                      {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Icon Picker */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Icon</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.iconScroll}>
                {PICKER_ICONS.map(item => {
                  const isSelected = iconId === item.id;
                  const IconComp = item.Icon;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => {
                        safeHaptics.selection();
                        setIconId(item.id);
                      }}
                      style={[
                        styles.iconChip,
                        {
                          backgroundColor: isSelected
                            ? color + '2B'
                            : isDark
                            ? colors.inputBackground
                            : '#F3F4F6',
                          borderColor: isSelected ? color : colors.border,
                        },
                      ]}
                    >
                      <IconComp
                        size={18}
                        color={isSelected ? color : colors.textSecondary}
                        strokeWidth={1.75}
                      />
                      <Text
                        style={[
                          styles.iconChipLabel,
                          { color: isSelected ? colors.text : colors.textMuted },
                        ]}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </ScrollView>

          {/* Footer Save Button */}
          <View
            style={[
              styles.footer,
              { borderTopColor: colors.border },
            ]}
          >
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={[
                styles.saveBtn,
                { backgroundColor: color },
              ]}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.saveBtnText}>Save Category</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  subtitle: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.lg,
  },
  previewContainer: {
    gap: spacing.xs,
  },
  sectionLabel: {
    fontSize: fontSize.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.sm,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    flex: 1,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: fontWeight.medium,
    textTransform: 'uppercase',
  },
  fieldGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.sm,
  },
  errorText: {
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconScroll: {
    gap: spacing.sm,
    paddingVertical: 4,
  },
  iconChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconChipLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
  },
  saveBtn: {
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
});
