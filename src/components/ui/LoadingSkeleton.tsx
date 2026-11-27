// src/components/ui/LoadingSkeleton.tsx
// Animated shimmer skeleton placeholder for loading states.

import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width = '100%', height = 16, borderRadius = 8, style }: SkeletonProps) {
  const { colors, isDark } = useTheme();
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: isDark ? '#2a2a3d' : '#e5e3f5',
          opacity,
        },
        style,
      ]}
    />
  );
}

export function TransactionSkeleton() {
  const { colors, cornerRadius } = useTheme();
  return (
    <View
      style={[
        styles.txCard,
        { backgroundColor: colors.cardBackground, borderRadius: cornerRadius, borderColor: colors.border },
      ]}
    >
      <Skeleton width={44} height={44} borderRadius={12} />
      <View style={styles.txInfo}>
        <Skeleton height={14} width="60%" />
        <Skeleton height={10} width="40%" style={{ marginTop: 6 }} />
      </View>
      <View style={styles.txRight}>
        <Skeleton height={14} width={64} />
      </View>
    </View>
  );
}

export function DashboardSkeleton() {
  return (
    <View style={styles.dashSkel}>
      <Skeleton height={120} borderRadius={20} />
      <View style={styles.row}>
        <Skeleton height={80} borderRadius={16} style={{ flex: 1 }} />
        <Skeleton height={80} borderRadius={16} style={{ flex: 1 }} />
      </View>
      {[1, 2, 3].map(i => (
        <TransactionSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    gap: 12,
  },
  txInfo: { flex: 1, gap: 4 },
  txRight: { alignItems: 'flex-end' },
  dashSkel: { gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
});
