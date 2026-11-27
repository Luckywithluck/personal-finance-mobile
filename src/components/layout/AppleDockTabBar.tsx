// src/components/layout/AppleDockTabBar.tsx
// Apple Photos-style bottom dock with a gliding, popping active background capsule.

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  LayoutDashboard,
  ArrowLeftRight,
  BarChart3,
  User,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { safeHaptics } from '../../utils/safeHaptics';
import { fontSize, fontWeight, spacing } from '../../theme/spacing';

const TAB_ICONS = [
  LayoutDashboard,
  ArrowLeftRight,
  BarChart3,
  User,
];

const TAB_LABELS = ['Overview', 'Transactions', 'Analytics', 'Account'];

export function AppleDockTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const [containerWidth, setContainerWidth] = useState(Dimensions.get('window').width);

  const activeIndex = state.index;
  const numTabs = state.routes.length;

  // Horizontal dock padding
  const DOCK_MARGIN_H = 16;
  const DOCK_PADDING = 4;
  const innerWidth = Math.max(containerWidth - DOCK_MARGIN_H * 2 - DOCK_PADDING * 2, 200);
  const tabWidth = innerWidth / numTabs;

  // Animated values for gliding and popping pill
  const translateX = useRef(new Animated.Value(activeIndex * tabWidth)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Smooth glide to new active tab with subtle pop-out spring
    Animated.parallel([
      Animated.spring(translateX, {
        toValue: activeIndex * tabWidth,
        useNativeDriver: true,
        friction: 8,
        tension: 80,
      }),
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.08,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [activeIndex, tabWidth]);

  return (
    <View
      style={styles.dockWrapper}
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        if (w > 0) setContainerWidth(w);
      }}
    >
      <View
        style={[
          styles.dockContainer,
          {
            backgroundColor: isDark ? 'rgba(10,10,12,0.95)' : 'rgba(255,255,255,0.92)',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
            shadowColor: isDark ? '#000000' : 'rgba(0,0,0,0.12)',
          },
        ]}
      >
        {/* Apple Photos Gliding Pill Highlight */}
        <Animated.View
          style={[
            styles.activeIndicator,
            {
              width: tabWidth,
              backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
              transform: [{ translateX }, { scale: scaleAnim }],
            },
          ]}
        />

        {/* Tab Items */}
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const Icon = TAB_ICONS[index] || LayoutDashboard;
          const label = TAB_LABELS[index] || route.name;

          const onPress = () => {
            safeHaptics.selection();
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.8}
              style={[styles.tabButton, { width: tabWidth }]}
            >
              <Icon
                size={19}
                color={isFocused ? (isDark ? '#EDEDED' : '#111116') : colors.textMuted}
                strokeWidth={isFocused ? 2.2 : 1.75}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? (isDark ? '#EDEDED' : '#111116') : colors.textMuted,
                    fontWeight: isFocused ? fontWeight.semibold : fontWeight.regular,
                  },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 14,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    zIndex: 90,
  },
  dockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 28,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    backdropFilter: 'blur(20px)',
  },
  activeIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 24,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    gap: 3,
    zIndex: 2,
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: -0.1,
  },
});

