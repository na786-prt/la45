import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../utils/api';
import { useAuthStore } from '../store/authStore';
import useCustomFonts from '../hooks/useFonts';

export default function SettingsScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const { clearSession } = useAuthStore();
  const [withdrawType, setWithdrawType] = useState<'upi' | 'bank'>('upi');
  const [upiId, setUpiId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSavedDetails();
  }, []);

  const loadSavedDetails = async () => {
    try {
      const response = await api.get('/wallet/saved-details');
      if (response.data) {
        setWithdrawType(response.data.withdraw_type || 'upi');
        setUpiId(response.data.upi_id || '');
        setAccountNumber(response.data.account_number || '');
        setIfscCode(response.data.ifsc_code || '');
        setAccountHolderName(response.data.account_holder_name || '');
      }
    } catch (error) {
      console.error('Failed to load withdrawal details:', error);
    }
  };

  const handleSave = async () => {
    if (withdrawType === 'upi' && !upiId) {
      Alert.alert('Error', 'Please enter a UPI ID');
      return;
    }
    if (withdrawType === 'bank' && (!accountNumber || !ifscCode || !accountHolderName)) {
      Alert.alert('Error', 'Please fill all bank details');
      return;
    }

    setLoading(true);
    try {
      await api.post('/wallet/save-details', {
        withdraw_type: withdrawType,
        upi_id: withdrawType === 'upi' ? upiId : null,
        account_number: withdrawType === 'bank' ? accountNumber : null,
        ifsc_code: withdrawType === 'bank' ? ifscCode : null,
        account_holder_name: withdrawType === 'bank' ? accountHolderName : null,
      });
      Alert.alert('Success', 'Withdrawal details saved');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save details');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await clearSession();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(212, 175, 55, 0.35)', 'rgba(183, 110, 121, 0.35)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFD700" />
        </TouchableOpacity>
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>SETTINGS</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>/// WITHDRAWAL DETAILS</Text>
            <BlurView intensity={20} tint="dark" style={styles.card}>
              <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>WITHDRAWAL TYPE</Text>
              <View style={styles.typeSelector}>
                <TouchableOpacity
                  style={[styles.typeButton, withdrawType === 'upi' && styles.typeButtonActive]}
                  onPress={() => setWithdrawType('upi')}
                >
                  <Text style={[styles.typeText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>UPI</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeButton, withdrawType === 'bank' && styles.typeButtonActive]}
                  onPress={() => setWithdrawType('bank')}
                >
                  <Text style={[styles.typeText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>BANK</Text>
                </TouchableOpacity>
              </View>

              {withdrawType === 'upi' ? (
                <>
                  <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>UPI ID</Text>
                  <TextInput
                    style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                    value={upiId}
                    onChangeText={setUpiId}
                    placeholder="yourname@upi"
                    placeholderTextColor="rgba(255, 215, 0, 0.4)"
                  />
                </>
              ) : (
                <>
                  <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>ACCOUNT HOLDER NAME</Text>
                  <TextInput
                    style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                    value={accountHolderName}
                    onChangeText={setAccountHolderName}
                    placeholder="Full name"
                    placeholderTextColor="rgba(255, 215, 0, 0.4)"
                  />

                  <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>ACCOUNT NUMBER</Text>
                  <TextInput
                    style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                    keyboardType="number-pad"
                    placeholder="1234567890"
                    placeholderTextColor="rgba(255, 215, 0, 0.4)"
                  />

                  <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>IFSC CODE</Text>
                  <TextInput
                    style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                    value={ifscCode}
                    onChangeText={setIfscCode}
                    placeholder="SBIN0001234"
                    placeholderTextColor="rgba(255, 215, 0, 0.4)"
                  />
                </>
              )}

              <TouchableOpacity
                style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={loading}
              >
                <LinearGradient
                  colors={['#FFD700', '#D4AF37']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.saveGradient}
                >
                  <Text style={[styles.saveText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                    {loading ? 'SAVING...' : 'SAVE DETAILS'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </BlurView>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>/// SUPPORT</Text>
            <TouchableOpacity style={styles.linkCard} onPress={() => router.push('/help')}>
              <Ionicons name="help-circle-outline" size={22} color="#FFD700" />
              <Text style={[styles.linkText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>HELP & FAQ</Text>
              <Ionicons name="chevron-forward" size={18} color="#FFD700" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#E0115F" />
            <Text style={[styles.logoutText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>LOGOUT</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.3)',
  },
  backButton: { padding: 8 },
  title: { fontSize: 20, color: '#FFD700', letterSpacing: 2 },
  placeholder: { width: 40 },
  keyboardView: { flex: 1 },
  content: { flex: 1 },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionTitle: { fontSize: 13, color: '#D4AF37', marginBottom: 12, letterSpacing: 2 },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.35)',
  },
  label: { fontSize: 12, color: '#D4AF37', marginTop: 12, marginBottom: 8, letterSpacing: 1 },
  input: {
    backgroundColor: 'rgba(26,26,26,0.8)',
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 8,
    padding: 12,
    color: '#FFD700',
    fontSize: 14,
  },
  typeSelector: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  typeButtonActive: { borderColor: '#FFD700', backgroundColor: 'rgba(255, 215, 0, 0.1)' },
  typeText: { fontSize: 12, color: '#D4AF37' },
  saveButton: { marginTop: 20, borderRadius: 10, overflow: 'hidden' },
  saveGradient: { paddingVertical: 14, alignItems: 'center' },
  saveText: { fontSize: 14, color: '#000', letterSpacing: 1 },
  saveButtonDisabled: { opacity: 0.6 },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  linkText: { flex: 1, fontSize: 14, color: '#FFFDD0' },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    marginHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(224, 17, 95, 0.5)',
    backgroundColor: 'rgba(224, 17, 95, 0.08)',
  },
  logoutText: { fontSize: 14, color: '#E0115F', letterSpacing: 1 },
});
