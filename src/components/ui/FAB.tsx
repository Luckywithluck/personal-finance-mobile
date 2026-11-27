// src/components/ui/FAB.tsx
// Floating Action Button — triggers Quick Add Transaction.

import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Plus } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { safeHaptics } from '../../utils/safeHaptics';
import { useTheme } from '../../context/ThemeContext';

interface FABProps {
  onPress: () => void;
}

export function FAB({ onPress }: FABProps) {
  const { accentColor } = useTheme();

  const handlePress = () => {
    safeHaptics.impact();
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={styles.fab}
      activeOpacity={0.85}
    >
      <LinearGradient
        colors={[accentColor, '#2BC48A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <Plus size={28} color="#fff" strokeWidth={2.5} />
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    shadowColor: '#2BC48A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
    zIndex: 100,
  },
  gradient: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
