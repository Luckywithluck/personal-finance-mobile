// src/context/ThemeContext.tsx
// Global glass UI engine — accent color, dark/light mode, and glass settings.

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import { storage } from '../storage/secureStorage';
import { darkColors, lightColors, type ThemeColors } from '../theme/colors';
import { radius as defaultRadius } from '../theme/spacing';

interface ThemeSettings {
  mode: 'dark' | 'light' | 'system';
  accentColor: string;
  glassOpacity: number;
  blurIntensity: number;
  cornerRadius: number;
  animationSpeed: number;
}

interface ThemeContextType extends ThemeSettings {
  colors: ThemeColors;
  isDark: boolean;
  setMode: (mode: 'dark' | 'light' | 'system') => Promise<void>;
  setAccentColor: (color: string) => Promise<void>;
  setGlassOpacity: (value: number) => Promise<void>;
  setBlurIntensity: (value: number) => Promise<void>;
  setCornerRadius: (value: number) => Promise<void>;
  setAnimationSpeed: (value: number) => Promise<void>;
  resetSettings: () => Promise<void>;
}

const DEFAULTS: ThemeSettings = {
  mode: 'light',
  accentColor: '#4CD9AC',
  glassOpacity: 0.85,
  blurIntensity: 20,
  cornerRadius: 20,
  animationSpeed: 1.0,
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<ThemeSettings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    const [mode, accentColor, glassOpacity, blurIntensity, cornerRadius, animationSpeed] =
      await Promise.all([
        storage.getThemePreference(),
        storage.getAccentColor(),
        storage.getGlassOpacity(),
        storage.getBlurIntensity(),
        storage.getCornerRadius(),
        storage.getAnimationSpeed(),
      ]);

    setSettings({
      mode: mode as 'dark' | 'light' | 'system',
      accentColor,
      glassOpacity,
      blurIntensity,
      cornerRadius,
      animationSpeed,
    });
    setLoaded(true);
  }

  const isDark =
    settings.mode === 'system'
      ? systemScheme === 'dark'
      : settings.mode === 'dark';

  const colors: ThemeColors = {
    ...(isDark ? darkColors : lightColors),
    accent: settings.accentColor,
    accentLight: settings.accentColor + 'cc',
  };

  const setMode = useCallback(async (mode: 'dark' | 'light' | 'system') => {
    await storage.setThemePreference(mode);
    setSettings(prev => ({ ...prev, mode }));
  }, []);

  const setAccentColor = useCallback(async (color: string) => {
    await storage.setAccentColor(color);
    setSettings(prev => ({ ...prev, accentColor: color }));
  }, []);

  const setGlassOpacity = useCallback(async (value: number) => {
    await storage.setGlassOpacity(value);
    setSettings(prev => ({ ...prev, glassOpacity: value }));
  }, []);

  const setBlurIntensity = useCallback(async (value: number) => {
    await storage.setBlurIntensity(value);
    setSettings(prev => ({ ...prev, blurIntensity: value }));
  }, []);

  const setCornerRadius = useCallback(async (value: number) => {
    await storage.setCornerRadius(value);
    setSettings(prev => ({ ...prev, cornerRadius: value }));
  }, []);

  const setAnimationSpeed = useCallback(async (value: number) => {
    await storage.setAnimationSpeed(value);
    setSettings(prev => ({ ...prev, animationSpeed: value }));
  }, []);

  const resetSettings = useCallback(async () => {
    await Promise.all([
      storage.setThemePreference(DEFAULTS.mode),
      storage.setAccentColor(DEFAULTS.accentColor),
      storage.setGlassOpacity(DEFAULTS.glassOpacity),
      storage.setBlurIntensity(DEFAULTS.blurIntensity),
      storage.setCornerRadius(DEFAULTS.cornerRadius),
      storage.setAnimationSpeed(DEFAULTS.animationSpeed),
    ]);
    setSettings(DEFAULTS);
  }, []);

  if (!loaded) return null;

  return (
    <ThemeContext.Provider
      value={{
        ...settings,
        colors,
        isDark,
        setMode,
        setAccentColor,
        setGlassOpacity,
        setBlurIntensity,
        setCornerRadius,
        setAnimationSpeed,
        resetSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
