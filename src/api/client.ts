// src/api/client.ts
// Axios client with JWT injection, auto-retry, logging, and error normalization.

import axios, {
  AxiosInstance,
  InternalAxiosRequestConfig,
  AxiosResponse,
  AxiosError,
} from 'axios';
import { storage } from '../storage/secureStorage';

let apiInstance: AxiosInstance | null = null;

// Creates (or re-creates) the axios instance with the stored base URL.
export async function getApiClient(): Promise<AxiosInstance> {
  const baseURL = await storage.getApiBaseUrl();

  if (apiInstance && (apiInstance.defaults.baseURL === baseURL)) {
    return apiInstance;
  }

  apiInstance = axios.create({
    baseURL,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  // Request interceptor — attach JWT token automatically
  apiInstance.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      const token = await storage.getToken();
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      if (__DEV__) {
        console.log(`[API] → ${config.method?.toUpperCase()} ${config.url}`, config.params ?? '');
      }
      return config;
    },
    (error: AxiosError) => Promise.reject(error)
  );

  // Response interceptor — log, normalize errors
  apiInstance.interceptors.response.use(
    (response: AxiosResponse) => {
      if (__DEV__) {
        console.log(`[API] ← ${response.status} ${response.config.url}`);
      }
      return response;
    },
    async (error: AxiosError) => {
      const status = error.response?.status;

      if (status === 401) {
        // Token expired — clear auth data
        await storage.clearAll();
        // The AuthContext will detect missing token on next render
      }

      const message =
        (error.response?.data as any)?.detail ||
        error.message ||
        'An unknown error occurred';

      if (__DEV__) {
        console.error(`[API] ✗ ${status} ${error.config?.url}: ${message}`);
      }

      return Promise.reject(new Error(message));
    }
  );

  return apiInstance;
}

// Helper: force rebuild of client (called after API URL changes in settings)
export function resetApiClient(): void {
  apiInstance = null;
}
