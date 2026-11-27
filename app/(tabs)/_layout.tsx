// app/(tabs)/_layout.tsx
// Tab layout with Apple Photos-style fluid sliding dock.

import React from 'react';
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { AppleDockTabBar } from '../../src/components/layout/AppleDockTabBar';

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={props => <AppleDockTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen name="dashboard" options={{ title: 'Overview' }} />
        <Tabs.Screen name="transactions" options={{ title: 'Ledger' }} />
        <Tabs.Screen name="analytics" options={{ title: 'Analytics' }} />
        <Tabs.Screen name="profile" options={{ title: 'Account' }} />
      </Tabs>
    </View>
  );
}
