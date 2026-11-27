// src/components/ui/GlassCard.tsx
// Frosted glass card — the core UI primitive used throughout the app.

import React, { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../context/ThemeContext';

interface GlassCardProps {
  children: ReactNode;
  style?: ViewStyle;
  intensity?: number;
  padding?: number;
  onPress?: () => void;
}

export function GlassCard({ children, style, intensity, padding = 16 }: GlassCardProps) {
  const { colors, blurIntensity, glassOpacity, cornerRadius, isDark } = useTheme();

  const cardRadius = cornerRadius;
  const blur = intensity ?? blurIntensity;

  return (
    <View
      style={[
        styles.wrapper,
        {
          borderRadius: cardRadius,
          borderColor: colors.glassBorder,
          shadowColor: colors.shadow,
        },
        style,
      ]}
    >
      <BlurView
        intensity={blur}
        tint={isDark ? 'dark' : 'light'}
        style={[styles.blur, { borderRadius: cardRadius }]}
      >
        <View
          style={[
            styles.inner,
            {
              backgroundColor: isDark
                ? `rgba(14,14,16,${glassOpacity})`
                : `rgba(255,255,255,${glassOpacity})`,
              borderRadius: cardRadius,
              padding,
            },
          ]}
        >
          {children}
        </View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    overflow: 'hidden',
  },
  blur: {
    overflow: 'hidden',
  },
  inner: {
    overflow: 'hidden',
  },
});
