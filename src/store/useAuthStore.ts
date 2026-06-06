import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '../api/client';

interface AuthState {
  isAuthenticated: boolean;
  user: any | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      token: null,

      login: async (email, password) => {
        // Local Admin Override
        if (email.toLowerCase() === 'admin' && password === 'admin') {
          set({
            isAuthenticated: true,
            user: { id: 'admin', name: 'Administrator', email: 'admin', role: 'admin' },
            token: 'mock-admin-token',
          });
          return;
        }

        try {
          const response = await apiClient('/login/', {
            method: 'POST',
            // The first argument 'email' is actually the mobile number from the UI
            body: JSON.stringify({ mobile: email, password }),
          });

          const userData = response.data || response.user || response || {};

          set({
            isAuthenticated: true,
            user: {
              id: userData.id,
              name: userData.name,
              email: userData.email || email,
              phone: userData.mobile,
              role: userData.role === 'admin' ? 'admin' : 'user'
            },
            token: response.token || null,
          });
        } catch (error) {
          console.error("Login failed", error);
          throw error;
        }
      },

      signup: async (name, email, phone, password) => {
        try {
          const response = await apiClient('/register/', {
            method: 'POST',
            // Sending both phone and mobile just in case backend strictly expects one
            body: JSON.stringify({ name, email, phone, mobile: phone, password }),
          });

          const userData = response.data || response.user || response || {};

          set({
            isAuthenticated: true,
            user: {
              id: userData.id,
              name: userData.name,
              email: userData.email || email,
              phone: userData.mobile || phone,
              role: userData.role === 'admin' ? 'admin' : 'user'
            },
            token: response.token || null,
          });
        } catch (error) {
          console.error("Signup failed", error);
          throw error;
        }
      },

      logout: async () => {
        set({ isAuthenticated: false, user: null, token: null });
        await AsyncStorage.removeItem('auth-storage');
      },
    }),
    {
      name: 'auth-storage', // name of item in the storage (must be unique)
      storage: createJSONStorage(() => AsyncStorage), // (optional) by default the 'localStorage' is used
    }
  )
);
