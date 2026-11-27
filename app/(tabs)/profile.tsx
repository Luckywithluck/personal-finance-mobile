// app/(tabs)/profile.tsx
// Profile & Settings screen: User profile, theme mode toggle, glass engine settings, API URL editor, and logout.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  User as UserIcon,
  Sun,
  Moon,
  Smartphone,
  Palette,
  Sliders,
  Globe,
  LogOut,
  Check,
  ShieldAlert,
  FileDown,
  HardDrive,
  Trash2,
} from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { storage } from '../../src/storage/secureStorage';
import { resetApiClient } from '../../src/api/client';
import { localDb } from '../../src/storage/localDatabase';
import { GlassCard } from '../../src/components/ui/GlassCard';
import { Button } from '../../src/components/ui/Button';
import { fontSize, fontWeight, spacing } from '../../src/theme/spacing';
import { exportTransactionsToPDF } from '../../src/utils/pdfExport';

const ACCENT_COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f43f5e', '#f59e0b', '#ec4899'];

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const {
    colors,
    mode,
    accentColor,
    glassOpacity,
    blurIntensity,
    cornerRadius,
    setMode,
    setAccentColor,
    setGlassOpacity,
    setBlurIntensity,
    resetSettings,
  } = useTheme();

  const [apiUrl, setApiUrl] = useState('http://10.0.2.2:8000');
  const [editingApiUrl, setEditingApiUrl] = useState(false);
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

  React.useEffect(() => {
    storage.getApiBaseUrl().then(setApiUrl);
  }, []);

  const handleSaveApiUrl = async () => {
    await storage.setApiBaseUrl(apiUrl);
    resetApiClient();
    setEditingApiUrl(false);
    Alert.alert('Success', 'API Base URL updated successfully');
  };

  const handleClearAllData = () => {
    const doClear = async () => {
      await localDb.clearAllData();
      await queryClient.invalidateQueries();
      if (Platform.OS === 'web') {
        window.alert('All transaction and budget data has been cleared.');
      } else {
        Alert.alert('Success', 'All transaction and budget data has been cleared.');
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Reset All Data: Are you sure you want to delete all transactions and reset your records?')) {
        doClear();
      }
    } else {
      Alert.alert(
        'Reset All Data',
        'Are you sure you want to delete all transactions and reset your records? This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Clear All Data', style: 'destructive', onPress: doClear },
        ]
      );
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Profile & Settings</Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: Platform.OS === 'ios' ? 120 : 100 },
          ]}
        >
          {/* User Profile Card */}
          <GlassCard style={styles.card} padding={spacing.xl}>
            <View style={styles.userRow}>
              <View style={[styles.avatar, { backgroundColor: colors.accent + '33' }]}>
                <Text style={[styles.avatarText, { color: colors.accent }]}>
                  {user?.full_name?.[0]?.toUpperCase() ?? 'U'}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.userName, { color: colors.text }]}>{user?.full_name}</Text>
                <Text style={[styles.userEmail, { color: colors.textMuted }]}>{user?.email}</Text>
                <Text style={[styles.userCurrency, { color: colors.textSecondary }]}>
                  Currency: {user?.currency ?? '₹'}
                </Text>
              </View>
            </View>
          </GlassCard>

          {/* Theme Mode Selector */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
            <GlassCard padding={spacing.lg}>
              <Text style={[styles.label, { color: colors.text, marginBottom: spacing.md }]}>Theme Mode</Text>
              <View style={[styles.modeToggle, { backgroundColor: colors.inputBackground, borderRadius: cornerRadius }]}>
                <TouchableOpacity
                  style={[styles.modeBtn, mode === 'light' && { backgroundColor: colors.accent }]}
                  onPress={() => setMode('light')}
                >
                  <Sun size={16} color={mode === 'light' ? '#000000' : colors.textMuted} />
                  <Text style={[styles.modeText, { color: mode === 'light' ? '#000000' : colors.textMuted }]}>Light</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modeBtn, mode === 'dark' && { backgroundColor: colors.accent }]}
                  onPress={() => setMode('dark')}
                >
                  <Moon size={16} color={mode === 'dark' ? '#000000' : colors.textMuted} />
                  <Text style={[styles.modeText, { color: mode === 'dark' ? '#000000' : colors.textMuted }]}>Dark</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modeBtn, mode === 'system' && { backgroundColor: colors.accent }]}
                  onPress={() => setMode('system')}
                >
                  <Smartphone size={16} color={mode === 'system' ? '#000000' : colors.textMuted} />
                  <Text style={[styles.modeText, { color: mode === 'system' ? '#000000' : colors.textMuted }]}>System</Text>
                </TouchableOpacity>
              </View>

              {/* Accent Color Picker */}
              <Text style={[styles.label, { color: colors.text, marginTop: spacing.lg, marginBottom: spacing.md }]}>
                Accent Color
              </Text>
              <View style={styles.accentRow}>
                {ACCENT_COLORS.map(c => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setAccentColor(c)}
                    style={[
                      styles.colorDot,
                      { backgroundColor: c },
                      accentColor === c && { borderWidth: 3, borderColor: colors.text },
                    ]}
                  >
                    {accentColor === c && <Check size={14} color="#fff" />}
                  </TouchableOpacity>
                ))}
              </View>
            </GlassCard>
          </View>

          {/* Glass Engine Controls */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Glass UI Engine</Text>
            <GlassCard padding={spacing.lg}>
              {/* Opacity Control */}
              <View style={styles.settingRow}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>Glass Opacity</Text>
                <View style={styles.valRow}>
                  <TouchableOpacity
                    onPress={() => setGlassOpacity(Math.max(0.2, glassOpacity - 0.1))}
                    style={[styles.stepBtn, { backgroundColor: colors.inputBackground }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 16 }}>-</Text>
                  </TouchableOpacity>
                  <Text style={[styles.valText, { color: colors.accent }]}>
                    {Math.round(glassOpacity * 100)}%
                  </Text>
                  <TouchableOpacity
                    onPress={() => setGlassOpacity(Math.min(1.0, glassOpacity + 0.1))}
                    style={[styles.stepBtn, { backgroundColor: colors.inputBackground }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 16 }}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Blur Intensity Control */}
              <View style={[styles.settingRow, { marginTop: spacing.md }]}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>Blur Intensity</Text>
                <View style={styles.valRow}>
                  <TouchableOpacity
                    onPress={() => setBlurIntensity(Math.max(5, blurIntensity - 5))}
                    style={[styles.stepBtn, { backgroundColor: colors.inputBackground }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 16 }}>-</Text>
                  </TouchableOpacity>
                  <Text style={[styles.valText, { color: colors.accent }]}>{blurIntensity}</Text>
                  <TouchableOpacity
                    onPress={() => setBlurIntensity(Math.min(50, blurIntensity + 5))}
                    style={[styles.stepBtn, { backgroundColor: colors.inputBackground }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 16 }}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </GlassCard>
          </View>

          {/* Data & PDF Export */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Data & Export</Text>
            <GlassCard padding={spacing.lg}>
              <View style={styles.dataRow}>
                <HardDrive size={20} color={colors.accent} />
                <View style={{ flex: 1, marginLeft: spacing.sm }}>
                  <Text style={[styles.dataTitle, { color: colors.text }]}>Local Offline Storage</Text>
                  <Text style={[styles.dataDesc, { color: colors.textMuted }]}>
                    All transactions are stored securely on your phone. No server needed.
                  </Text>
                </View>
              </View>

              <Button
                label={exporting ? 'Generating Statement…' : 'Download PDF Statement'}
                onPress={handleExportPDF}
                loading={exporting}
                variant="secondary"
                leftIcon={<FileDown size={18} color={colors.text} />}
                style={{ marginTop: spacing.md }}
              />

              <Button
                label="Clear All Transactions & Data"
                onPress={handleClearAllData}
                variant="danger"
                leftIcon={<Trash2 size={18} color={colors.expense} />}
                style={{ marginTop: spacing.sm }}
              />
            </GlassCard>
          </View>

          {/* Action Buttons */}
          <Button
            label="Sign Out"
            variant="danger"
            onPress={handleLogout}
            leftIcon={<LogOut size={18} color={colors.expense} />}
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold },
  scroll: { paddingHorizontal: spacing['2xl'], gap: spacing.xl },
  card: {},
  userRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold },
  userName: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  userEmail: { fontSize: fontSize.sm, marginTop: 2 },
  userCurrency: { fontSize: fontSize.xs, marginTop: 4 },
  section: { gap: spacing.xs },
  sectionTitle: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold, textTransform: 'uppercase', letterSpacing: 1 },
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  desc: { fontSize: fontSize.xs },
  modeToggle: { flexDirection: 'row', padding: 4, height: 44 },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 8 },
  modeText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  accentRow: { flexDirection: 'row', gap: spacing.md },
  colorDot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  valRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  valText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, minWidth: 40, textAlign: 'center' },
  apiInput: { height: 44, borderWidth: 1, paddingHorizontal: spacing.md, fontSize: fontSize.sm },
  dataRow: { flexDirection: 'row', alignItems: 'center' },
  dataTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  dataDesc: { fontSize: fontSize.xs, marginTop: 2, lineHeight: 16 },
});
