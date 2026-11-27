// src/context/AuthContext.tsx
// Manages authentication state, login/logout, and session restoration.

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { router } from 'expo-router';
import { authApi } from '../api/auth';
import { storage } from '../storage/secureStorage';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (
    full_name: string,
    email: string,
    password: string,
    confirm_password: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  });

  // Restore session from secure store on app launch
  useEffect(() => {
    restoreSession();
  }, []);

  async function restoreSession() {
    try {
      const token = await storage.getToken();
      const userJson = await storage.getUser();

      if (token && userJson) {
        const user = JSON.parse(userJson) as User;
        setState({ user, token, isLoading: false, isAuthenticated: true });
        try {
          const freshUser = await authApi.getMe();
          await storage.setUser(freshUser);
          setState(prev => ({ ...prev, user: freshUser }));
        } catch (_) {}
      } else {
        // Standalone offline mode: auto-initialize local personal profile
        const localUser = await authApi.getMe();
        const localToken = 'local-offline-session-token';
        await storage.setToken(localToken);
        await storage.setUser(localUser);
        setState({
          user: localUser,
          token: localToken,
          isLoading: false,
          isAuthenticated: true,
        });
      }
    } catch {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }

  const login = useCallback(async (email: string, password: string) => {
    const response = await authApi.login({ email, password });
    await storage.setToken(response.access_token);
    await storage.setUser(response.user);
    setState({
      user: response.user,
      token: response.access_token,
      isLoading: false,
      isAuthenticated: true,
    });
    router.replace('/(tabs)/dashboard');
  }, []);

  const register = useCallback(
    async (
      full_name: string,
      email: string,
      password: string,
      confirm_password: string
    ) => {
      const response = await authApi.register({
        full_name,
        email,
        password,
        confirm_password,
      });
      await storage.setToken(response.access_token);
      await storage.setUser(response.user);
      setState({
        user: response.user,
        token: response.access_token,
        isLoading: false,
        isAuthenticated: true,
      });
      router.replace('/(tabs)/dashboard');
    },
    []
  );

  const logout = useCallback(async () => {
    await storage.clearAll();
    setState({ user: null, token: null, isLoading: false, isAuthenticated: false });
    router.replace('/(auth)/login');
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const user = await authApi.getMe();
      await storage.setUser(user);
      setState(prev => ({ ...prev, user }));
    } catch (_) {}
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
