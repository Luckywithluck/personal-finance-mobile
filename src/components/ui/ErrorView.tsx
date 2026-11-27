// src/components/ui/ErrorView.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';
import { Button } from './Button';

interface ErrorViewProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorView({ message = 'Something went wrong', onRetry }: ErrorViewProps) {
  const { colors, isDark } = useTheme();
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconTile,
          {
            backgroundColor: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.06)',
            borderColor: colors.border,
          },
        ]}
      >
        <AlertCircle size={28} color={colors.expense} strokeWidth={1.75} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>Unable to load</Text>
      <Text style={[styles.msg, { color: colors.textMuted }]}>{message}</Text>
      {onRetry && (
        <Button label="Try Again" onPress={onRetry} fullWidth={false} style={{ marginTop: spacing.md }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing['4xl'],
    paddingHorizontal: spacing['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  iconTile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, textAlign: 'center' },
  msg: { fontSize: fontSize.sm, textAlign: 'center', lineHeight: 20 },
});
