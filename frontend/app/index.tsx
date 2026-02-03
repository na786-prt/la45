import React, { useEffect, useState, useRef } from 'react';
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
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../utils/api';
import { useAuthStore } from '../store/authStore';
import useCustomFonts from '../hooks/useFonts';

export default function AuthScreen() {
  const router = useRouter();
  const { loadSession, setSession, isAuthenticated } = useAuthStore();
  const fontsLoaded = useCustomFonts();
  
  const [step, setStep] = useState<'phone' | 'otp' | 'create-mpin' | 'login-mpin'>('phone');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [mpin, setMpin] = useState('');
  const [confirmMpin, setConfirmMpin] = useState('');
  const [loading, setLoading] = useState(false);

  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2000, useNativeDriver: false }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2000, useNativeDriver: false }),
      ])
    ).start();
  }, []);

  const glowIntensity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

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
        // OTP verified successfully, move to next step
        if (response.data.has_mpin) {
          setStep('login-mpin');
        } else {
          setStep('create-mpin');
        }
      } else {
        Alert.alert('Error', response.data.message || 'Invalid OTP');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMPIN = async () => {
    if (mpin.length !== 6) {
      Alert.alert('Error', 'MPIN must be 6 digits');
      return;
    }
    if (mpin !== confirmMpin) {
      Alert.alert('Error', 'MPINs do not match');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post('/auth/create-mpin', { mobile, mpin });
      if (response.data.success && response.data.session_token) {
        setSession(response.data.session_token, response.data.is_admin || false);
        Alert.alert('Success', 'MPIN created successfully');
        router.replace('/home');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create MPIN');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginMPIN = async () => {
    if (mpin.length !== 6) {
      Alert.alert('Error', 'MPIN must be 6 digits');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post('/auth/login-mpin', { mobile, mpin });
      if (response.data.success && response.data.session_token) {
        setSession(response.data.session_token, response.data.is_admin || false);
        router.replace('/home');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Cyberpunk Header */}
          <Animated.View style={[styles.logoContainer, { opacity: glowIntensity }]}>
            <Text style={[styles.logo, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
              TRIPLE WIN
            </Text>
            <Text style={[styles.tagline, fontsLoaded && { fontFamily: 'Orbitron' }]}>
              /// AUTHORIZATION PROTOCOL
            </Text>
          </Animated.View>

          {/* Phone Number Step */}
          {step === 'phone' && (
            <View style={styles.formCard}>
              <BlurView intensity={20} tint="dark" style={styles.blur}>
                <LinearGradient
                  colors={['rgba(212, 175, 55, 0.2)', 'rgba(183, 110, 121, 0.2)']}
                  style={styles.gradient}
                >
                  <Text style={[styles.stepTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                    [STEP 1] MOBILE
                  </Text>
                  <Text style={[styles.stepDesc, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                    Enter your registered mobile number
                  </Text>
                  
                  <Animated.View style={{ opacity: glowIntensity }}>
                    <TextInput
                      style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                      value={mobile}
                      onChangeText={setMobile}
                      placeholder="10-digit mobile"
                      placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      keyboardType="phone-pad"
                      maxLength={10}
                    />
                  </Animated.View>

                  <TouchableOpacity
                    style={styles.button}
                    onPress={handleSendOTP}
                    disabled={loading}
                  >
                    <LinearGradient
                      colors={['#9D00FF', '#FF006E']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.buttonGradient}
                    >
                      <Text style={[styles.buttonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        {loading ? 'SENDING...' : 'SEND OTP'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </LinearGradient>
              </BlurView>
            </View>
          )}

          {/* OTP Step */}
          {step === 'otp' && (
            <View style={styles.formCard}>
              <BlurView intensity={20} tint="dark" style={styles.blur}>
                <LinearGradient
                  colors={['rgba(212, 175, 55, 0.2)', 'rgba(183, 110, 121, 0.2)']}
                  style={styles.gradient}
                >
                  <Text style={[styles.stepTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                    [STEP 2] OTP
                  </Text>
                  <Text style={[styles.stepDesc, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                    Enter the 6-digit OTP sent to {mobile}
                  </Text>
                  
                  <Animated.View style={{ opacity: glowIntensity }}>
                    <TextInput
                      style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}
                      value={otp}
                      onChangeText={setOtp}
                      placeholder="_ _ _ _ _ _"
                      placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </Animated.View>

                  <TouchableOpacity
                    style={styles.button}
                    onPress={handleVerifyOTP}
                    disabled={loading}
                  >
                    <LinearGradient
                      colors={['#9D00FF', '#FF006E']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.buttonGradient}
                    >
                      <Text style={[styles.buttonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        {loading ? 'VERIFYING...' : 'VERIFY OTP'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => setStep('phone')} style={styles.backButton}>
                    <Text style={[styles.backText, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ← BACK
                    </Text>
                  </TouchableOpacity>
                </LinearGradient>
              </BlurView>
            </View>
          )}

          {/* Create MPIN Step */}
          {step === 'create-mpin' && (
            <View style={styles.formCard}>
              <BlurView intensity={20} tint="dark" style={styles.blur}>
                <LinearGradient
                  colors={['rgba(212, 175, 55, 0.2)', 'rgba(183, 110, 121, 0.2)']}
                  style={styles.gradient}
                >
                  <Text style={[styles.stepTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                    [STEP 3] CREATE MPIN
                  </Text>
                  <Text style={[styles.stepDesc, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                    Set a 6-digit MPIN for quick login
                  </Text>
                  
                  <Animated.View style={{ opacity: glowIntensity }}>
                    <TextInput
                      style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}
                      value={mpin}
                      onChangeText={setMpin}
                      placeholder="Enter MPIN"
                      placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      keyboardType="number-pad"
                      maxLength={6}
                      secureTextEntry
                    />
                    <TextInput
                      style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}
                      value={confirmMpin}
                      onChangeText={setConfirmMpin}
                      placeholder="Confirm MPIN"
                      placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      keyboardType="number-pad"
                      maxLength={6}
                      secureTextEntry
                    />
                  </Animated.View>

                  <TouchableOpacity
                    style={styles.button}
                    onPress={handleCreateMPIN}
                    disabled={loading}
                  >
                    <LinearGradient
                      colors={['#9D00FF', '#FF006E']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.buttonGradient}
                    >
                      <Text style={[styles.buttonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        {loading ? 'CREATING...' : 'CREATE MPIN'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </LinearGradient>
              </BlurView>
            </View>
          )}

          {/* Login MPIN Step */}
          {step === 'login-mpin' && (
            <View style={styles.formCard}>
              <BlurView intensity={20} tint="dark" style={styles.blur}>
                <LinearGradient
                  colors={['rgba(212, 175, 55, 0.2)', 'rgba(183, 110, 121, 0.2)']}
                  style={styles.gradient}
                >
                  <Text style={[styles.stepTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                    [LOGIN] MPIN
                  </Text>
                  <Text style={[styles.stepDesc, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                    Enter your 6-digit MPIN
                  </Text>
                  
                  <Animated.View style={{ opacity: glowIntensity }}>
                    <TextInput
                      style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}
                      value={mpin}
                      onChangeText={setMpin}
                      placeholder="_ _ _ _ _ _"
                      placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      keyboardType="number-pad"
                      maxLength={6}
                      secureTextEntry
                    />
                  </Animated.View>

                  <TouchableOpacity
                    style={styles.button}
                    onPress={handleLoginMPIN}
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

                  <TouchableOpacity onPress={() => setStep('phone')} style={styles.backButton}>
                    <Text style={[styles.backText, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ← USE DIFFERENT NUMBER
                    </Text>
                  </TouchableOpacity>
                </LinearGradient>
              </BlurView>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 4,
    textShadowColor: '#FFD700',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 12,
    color: '#D4AF37',
    letterSpacing: 2,
  },
  formCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  blur: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
  },
  gradient: {
    padding: 24,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 2,
    marginBottom: 8,
  },
  stepDesc: {
    fontSize: 13,
    color: '#D4AF37',
    marginBottom: 24,
  },
  input: {
    backgroundColor: 'rgba(26, 26, 26, 0.8)',
    borderWidth: 2,
    borderColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    fontSize: 18,
    color: '#FFD700',
    marginBottom: 16,
    textAlign: 'center',
    letterSpacing: 4,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  button: {
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 8,
  },
  buttonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
    letterSpacing: 2,
  },
  backButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  backText: {
    fontSize: 12,
    color: '#888888',
    letterSpacing: 1,
  },
});