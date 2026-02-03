import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../utils/api';
import { useAuthStore } from '../store/authStore';

export default function AuthScreen() {
  const router = useRouter();
  const { loadSession, setSession, isAuthenticated } = useAuthStore();
  
  const [step, setStep] = useState<'phone' | 'otp' | 'create-mpin' | 'login-mpin'>('phone');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [mpin, setMpin] = useState('');
  const [confirmMpin, setConfirmMpin] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSession().then(() => {
      if (isAuthenticated) {
        router.replace('/home');
      }
    });
  }, []);

  const handleSendOTP = async () => {
    if (mobile.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit mobile number');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post('/auth/send-otp', { mobile });
      if (response.data.success) {
        Alert.alert('OTP Sent', `Mock OTP: ${response.data.mock_otp}`);
        setStep('otp');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit OTP');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post('/auth/verify-otp', { mobile, otp });
      if (response.data.success) {
        if (response.data.has_mpin) {
          setStep('login-mpin');
        } else {
          setStep('create-mpin');
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMPIN = async () => {
    if (mpin.length !== 4) {
      Alert.alert('Error', 'MPIN must be 4 digits');
      return;
    }
    if (mpin !== confirmMpin) {
      Alert.alert('Error', 'MPINs do not match');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post('/auth/create-mpin', { mobile, mpin });
      if (response.data.success) {
        await setSession(response.data.session_token, false);
        router.replace('/home');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create MPIN');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginMPIN = async () => {
    if (mpin.length !== 4) {
      Alert.alert('Error', 'MPIN must be 4 digits');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post('/auth/login-mpin', { mobile, mpin });
      if (response.data.success) {
        await setSession(response.data.session_token, response.data.is_admin);
        router.replace('/home');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Invalid MPIN');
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
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.logo}>TRIPLE WIN</Text>
            <Text style={styles.tagline}>Real Money Lottery</Text>
          </View>

          {step === 'phone' && (
            <View style={styles.form}>
              <Text style={styles.label}>Enter Mobile Number</Text>
              <View style={styles.inputContainer}>
                <Text style={styles.prefix}>+91</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Mobile Number"
                  placeholderTextColor="#666"
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleSendOTP}
                disabled={loading}
              >
                <Text style={styles.buttonText}>{loading ? 'Sending...' : 'Send OTP'}</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'otp' && (
            <View style={styles.form}>
              <Text style={styles.label}>Enter OTP</Text>
              <Text style={styles.hint}>Sent to +91 {mobile}</Text>
              <TextInput
                style={styles.inputFull}
                placeholder="6-digit OTP"
                placeholderTextColor="#666"
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                maxLength={6}
              />
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleVerifyOTP}
                disabled={loading}
              >
                <Text style={styles.buttonText}>{loading ? 'Verifying...' : 'Verify OTP'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setStep('phone')} style={styles.backButton}>
                <Text style={styles.backText}>Change Number</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'create-mpin' && (
            <View style={styles.form}>
              <Text style={styles.label}>Create 4-digit MPIN</Text>
              <TextInput
                style={styles.inputFull}
                placeholder="Enter MPIN"
                placeholderTextColor="#666"
                value={mpin}
                onChangeText={setMpin}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
              />
              <TextInput
                style={styles.inputFull}
                placeholder="Confirm MPIN"
                placeholderTextColor="#666"
                value={confirmMpin}
                onChangeText={setConfirmMpin}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
              />
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleCreateMPIN}
                disabled={loading}
              >
                <Text style={styles.buttonText}>{loading ? 'Creating...' : 'Create MPIN'}</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 'login-mpin' && (
            <View style={styles.form}>
              <Text style={styles.label}>Enter MPIN</Text>
              <Text style={styles.hint}>+91 {mobile}</Text>
              <TextInput
                style={styles.inputFull}
                placeholder="4-digit MPIN"
                placeholderTextColor="#666"
                value={mpin}
                onChangeText={setMpin}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
              />
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleLoginMPIN}
                disabled={loading}
              >
                <Text style={styles.buttonText}>{loading ? 'Logging in...' : 'Login'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setStep('phone')} style={styles.backButton}>
                <Text style={styles.backText}>Change Number</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.disclaimer}>
            <Ionicons name="information-circle-outline" size={16} color="#999" />
            <Text style={styles.disclaimerText}>
              Not affiliated with government lottery. Results based on publicly available outcomes. Play responsibly.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  form: {
    gap: 16,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  hint: {
    fontSize: 14,
    color: '#999',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 16,
  },
  prefix: {
    fontSize: 16,
    color: '#fff',
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
    paddingVertical: 16,
  },
  inputFull: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: '#fff',
  },
  button: {
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
    marginTop: 16,
  },
  backText: {
    color: '#8B5CF6',
    fontSize: 14,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 32,
    gap: 8,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    color: '#999',
    lineHeight: 18,
  },
});
