import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../../utils/api';
import { useAuthStore } from '../../store/authStore';
import useCustomFonts from '../../hooks/useFonts';

export default function AdminLoginScreen() {
  const router = useRouter();
  const { setSession } = useAuthStore();
  const fontsLoaded = useCustomFonts();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/admin-login', { username, password });
      if (response.data.success) {
        await setSession(response.data.session_token, true);
        router.replace('/77786/dashboard');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Ionicons name="shield-checkmark" size={40} color="#00F5FF" />
            </View>
            <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>ADMIN ACCESS</Text>
            <Text style={[styles.subtitle, fontsLoaded && { fontFamily: 'Rajdhani' }]}>TRIPLE WIN CONTROL NODE</Text>
          </View>

          <BlurView intensity={18} tint="dark" style={styles.form}>
            <TextInput
              style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
              placeholder="Username"
              placeholderTextColor="rgba(0, 245, 255, 0.4)"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
            <TextInput
              style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
              placeholder="Password"
              placeholderTextColor="rgba(0, 245, 255, 0.4)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              <LinearGradient
                colors={['#9D00FF', '#FF006E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={[styles.buttonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                  {loading ? 'LOGGING IN...' : 'LOGIN'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </BlurView>

          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={[styles.backText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconBadge: {
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  title: {
    fontSize: 24,
    color: '#FF006E',
    marginTop: 16,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 12,
    color: '#00F5FF',
    marginTop: 6,
    letterSpacing: 1,
  },
  form: {
    gap: 14,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.4)',
  },
  input: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00F5FF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#00F5FF',
  },
  button: {
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 8,
  },
  buttonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    letterSpacing: 1,
  },
  backButton: {
    alignItems: 'center',
    marginTop: 24,
  },
  backText: {
    color: '#666',
    fontSize: 12,
  },
});
