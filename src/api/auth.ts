// src/api/auth.ts
// Local-first offline authentication & user profile service.
import { localDb } from '../storage/localDatabase';
import type { TokenResponse, User, UserUpdate, PasswordChange } from '../types';

export const authApi = {
  async register(data: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
  }): Promise<TokenResponse> {
    const user = await localDb.updateUser({
      full_name: data.full_name,
      email: data.email,
    });
    return {
      access_token: 'local-offline-session-token',
      token_type: 'bearer',
      user,
    };
  },

  async login(data: { email: string; password: string }): Promise<TokenResponse> {
    const user = await localDb.getUser();
    return {
      access_token: 'local-offline-session-token',
      token_type: 'bearer',
      user,
    };
  },

  async getMe(): Promise<User> {
    return localDb.getUser();
  },

  async getProfile(): Promise<User> {
    return localDb.getUser();
  },

  async updateProfile(data: UserUpdate): Promise<User> {
    return localDb.updateUser(data);
  },

  async changePassword(data: PasswordChange): Promise<User> {
    return localDb.getUser();
  },
};
