// src/components/ui/Button.tsx
// Primary button with gradient, haptic feedback, and loading state.

import React, { ReactNode } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { safeHaptics } from '../../utils/safeHaptics';
import { useTheme } from '../../context/ThemeContext';
import { fontSize, fontWeight, radius, spacing } from '../../theme/spacing';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  style,
  textStyle,
  fullWidth = true,
}: ButtonProps) {
  const { colors, accentColor, cornerRadius } = useTheme();

  const handlePress = async () => {
    if (disabled || loading) return;
    await safeHaptics.impact();
    onPress();
  };

  const heights = { sm: 36, md: 48, lg: 56 };
  const fontSizes = { sm: fontSize.sm, md: fontSize.base, lg: fontSize.md };
  const paddingH = { sm: spacing.md, md: spacing.lg, lg: spacing.xl };

  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isGhost = variant === 'ghost';
  const isDanger = variant === 'danger';

  const baseStyle: ViewStyle = {
    height: heights[size],
    borderRadius: cornerRadius,
    paddingHorizontal: paddingH[size],
    opacity: disabled || loading ? 0.5 : 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    alignSelf: fullWidth ? 'stretch' : 'auto',
  };

  if (isPrimary) {
    return (
      <TouchableOpacity onPress={handlePress} disabled={disabled || loading} style={style}>
        <LinearGradient
          colors={[accentColor, accentColor + 'bb']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[baseStyle, styles.shadow]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              {leftIcon}
              <Text style={[styles.text, { fontSize: fontSizes[size] }, textStyle]}>
                {label}
              </Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const bgColor = isSecondary
    ? colors.inputBackground
    : isDanger
    ? 'rgba(244,63,94,0.15)'
    : 'transparent';

  const txtColor = isDanger ? colors.expense : isGhost ? colors.textSecondary : colors.text;

  const borderColor = isSecondary
    ? colors.border
    : isDanger
    ? 'rgba(244,63,94,0.3)'
    : 'transparent';

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || loading}
      style={[baseStyle, { backgroundColor: bgColor, borderWidth: 1, borderColor }, style]}
    >
      {loading ? (
        <ActivityIndicator color={colors.accent} size="small" />
      ) : (
        <>
          {leftIcon}
          <Text
            style={[
              styles.text,
              { fontSize: fontSizes[size], color: txtColor },
              textStyle,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  text: {
    color: '#fff',
    fontWeight: fontWeight.semibold,
  },
  shadow: {
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
});
