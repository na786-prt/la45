import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthState {
  sessionToken: string | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  setSession: (token: string, isAdmin: boolean) => Promise<void>;
  clearSession: () => Promise<void>;
  loadSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  sessionToken: null,
  isAdmin: false,
  isAuthenticated: false,
  
  setSession: async (token: string, isAdmin: boolean) => {
    await AsyncStorage.setItem('session_token', token);
    await AsyncStorage.setItem('is_admin', JSON.stringify(isAdmin));
    set({ sessionToken: token, isAdmin, isAuthenticated: true });
  },
  
  clearSession: async () => {
    await AsyncStorage.removeItem('session_token');
    await AsyncStorage.removeItem('is_admin');
    set({ sessionToken: null, isAdmin: false, isAuthenticated: false });
  },
  
  loadSession: async () => {
    const token = await AsyncStorage.getItem('session_token');
    const isAdminStr = await AsyncStorage.getItem('is_admin');
    const isAdmin = isAdminStr ? JSON.parse(isAdminStr) : false;
    
    if (token) {
      set({ sessionToken: token, isAdmin, isAuthenticated: true });
    }
  },
}));
