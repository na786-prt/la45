import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthState {
  sessionToken: string | null;
  sessionExpiresAt: string | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  setSession: (token: string, expiresAt: string, isAdmin: boolean) => Promise<void>;
  clearSession: () => Promise<void>;
  loadSession: () => Promise<void>;
  isSessionValid: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  sessionToken: null,
  sessionExpiresAt: null,
  isAdmin: false,
  isAuthenticated: false,
  
  setSession: async (token: string, expiresAt: string, isAdmin: boolean) => {
    await AsyncStorage.setItem('session_token', token);
    await AsyncStorage.setItem('session_expires_at', expiresAt);
    await AsyncStorage.setItem('is_admin', JSON.stringify(isAdmin));
    set({ sessionToken: token, sessionExpiresAt: expiresAt, isAdmin, isAuthenticated: true });
  },
  
  clearSession: async () => {
    await AsyncStorage.removeItem('session_token');
    await AsyncStorage.removeItem('session_expires_at');
    await AsyncStorage.removeItem('is_admin');
    set({ sessionToken: null, sessionExpiresAt: null, isAdmin: false, isAuthenticated: false });
  },
  
  loadSession: async () => {
    const token = await AsyncStorage.getItem('session_token');
    const expiresAt = await AsyncStorage.getItem('session_expires_at');
    const isAdminStr = await AsyncStorage.getItem('is_admin');
    const isAdmin = isAdminStr ? JSON.parse(isAdminStr) : false;
    
    if (token && expiresAt) {
      const expiryDate = new Date(expiresAt);
      if (expiryDate > new Date()) {
        set({ sessionToken: token, sessionExpiresAt: expiresAt, isAdmin, isAuthenticated: true });
      } else {
        // Session expired, clear it
        await AsyncStorage.removeItem('session_token');
        await AsyncStorage.removeItem('session_expires_at');
        await AsyncStorage.removeItem('is_admin');
        set({ sessionToken: null, sessionExpiresAt: null, isAdmin: false, isAuthenticated: false });
      }
    }
  },
  
  isSessionValid: async () => {
    const { sessionExpiresAt } = get();
    if (!sessionExpiresAt) return false;
    return new Date(sessionExpiresAt) > new Date();
  },
}));
