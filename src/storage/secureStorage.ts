// src/storage/secureStorage.ts
// Wrapper around expo-secure-store (native) & localStorage (web).

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
  API_BASE_URL: 'api_base_url',
  THEME_PREFERENCE: 'theme_preference',
  ACCENT_COLOR: 'accent_color',
  GLASS_OPACITY: 'glass_opacity',
  BLUR_INTENSITY: 'blur_intensity',
  CORNER_RADIUS: 'corner_radius',
  ANIMATION_SPEED: 'animation_speed',
} as const;

async function getStoredItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function setStoredItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
    } catch {}
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteStoredItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(key);
    } catch {}
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const storage = {
  // Auth token
  async getToken(): Promise<string | null> {
    return getStoredItem(KEYS.AUTH_TOKEN);
  },
  async setToken(token: string): Promise<void> {
    await setStoredItem(KEYS.AUTH_TOKEN, token);
  },
  async removeToken(): Promise<void> {
    await deleteStoredItem(KEYS.AUTH_TOKEN);
  },

  // User data (cached)
  async getUser(): Promise<string | null> {
    return getStoredItem(KEYS.USER_DATA);
  },
  async setUser(user: object): Promise<void> {
    await setStoredItem(KEYS.USER_DATA, JSON.stringify(user));
  },
  async removeUser(): Promise<void> {
    await deleteStoredItem(KEYS.USER_DATA);
  },

  // API base URL (configurable per device)
  async getApiBaseUrl(): Promise<string> {
    const stored = await getStoredItem(KEYS.API_BASE_URL);
    if (stored) return stored;
    return Platform.OS === 'web' ? 'http://127.0.0.1:8000' : 'http://10.0.2.2:8000';
  },
  async setApiBaseUrl(url: string): Promise<void> {
    await setStoredItem(KEYS.API_BASE_URL, url);
  },

  // Theme settings
  async getThemePreference(): Promise<string> {
    const stored = await getStoredItem(KEYS.THEME_PREFERENCE);
    return stored ?? 'light';
  },
  async setThemePreference(theme: string): Promise<void> {
    await setStoredItem(KEYS.THEME_PREFERENCE, theme);
  },

  async getAccentColor(): Promise<string> {
    const stored = await getStoredItem(KEYS.ACCENT_COLOR);
    return stored ?? '#4CD9AC';
  },
  async setAccentColor(color: string): Promise<void> {
    await setStoredItem(KEYS.ACCENT_COLOR, color);
  },

  async getGlassOpacity(): Promise<number> {
    const stored = await getStoredItem(KEYS.GLASS_OPACITY);
    return stored ? parseFloat(stored) : 0.85;
  },
  async setGlassOpacity(value: number): Promise<void> {
    await setStoredItem(KEYS.GLASS_OPACITY, value.toString());
  },

  async getBlurIntensity(): Promise<number> {
    const stored = await getStoredItem(KEYS.BLUR_INTENSITY);
    return stored ? parseFloat(stored) : 20;
  },
  async setBlurIntensity(value: number): Promise<void> {
    await setStoredItem(KEYS.BLUR_INTENSITY, value.toString());
  },

  async getCornerRadius(): Promise<number> {
    const stored = await getStoredItem(KEYS.CORNER_RADIUS);
    return stored ? parseFloat(stored) : 20;
  },
  async setCornerRadius(value: number): Promise<void> {
    await setStoredItem(KEYS.CORNER_RADIUS, value.toString());
  },

  async getAnimationSpeed(): Promise<number> {
    const stored = await getStoredItem(KEYS.ANIMATION_SPEED);
    return stored ? parseFloat(stored) : 1.0;
  },
  async setAnimationSpeed(value: number): Promise<void> {
    await setStoredItem(KEYS.ANIMATION_SPEED, value.toString());
  },

  // Clear all stored data on logout
  async clearAll(): Promise<void> {
    await Promise.all([
      deleteStoredItem(KEYS.AUTH_TOKEN),
      deleteStoredItem(KEYS.USER_DATA),
    ]);
  },
};
