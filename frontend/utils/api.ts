import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL + '/api';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('session_token');
  if (token) {
    config.headers.authorization = token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Clear invalid session
      await AsyncStorage.removeItem('session_token');
      await AsyncStorage.removeItem('session_expires_at');
      await AsyncStorage.removeItem('is_admin');
      // Navigate to login would be handled by the component
    }
    return Promise.reject(error);
  }
);

export default api;
