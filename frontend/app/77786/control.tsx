import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../../utils/api';
import useCustomFonts from '../../hooks/useFonts';

export default function AdminControlScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [mode, setMode] = useState('normal');
  const [message, setMessage] = useState('');
  const [bettingEnabled, setBettingEnabled] = useState(true);
  const [walletEnabled, setWalletEnabled] = useState(true);
  const [withdrawEnabled, setWithdrawEnabled] = useState(true);
  const [resultEntryEnabled, setResultEntryEnabled] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadControl();
  }, []);

  const loadControl = async () => {
    try {
      const response = await api.get('/admin/app-control');
      const data = response.data;
      setMode(data.mode || 'normal');
      setMessage(data.message || '');
      setBettingEnabled(data.bettingEnabled ?? true);
      setWalletEnabled(data.walletEnabled ?? true);
      setWithdrawEnabled(data.withdrawEnabled ?? true);
      setResultEntryEnabled(data.resultEntryEnabled ?? true);
    } catch (error) {
      console.error('Failed to load control:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.post('/admin/app-control', {
        mode,
        message,
        bettingEnabled,
        walletEnabled,
        withdrawEnabled,
        resultEntryEnabled,
      });
      Alert.alert('Success', 'App control settings updated');
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(157, 0, 255, 0.3)', 'rgba(255, 0, 110, 0.3)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#00F5FF" />
        </TouchableOpacity>
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>APP CONTROL</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>APP MODE</Text>
          <BlurView intensity={16} tint="dark" style={styles.card}>
            <TouchableOpacity
              style={[styles.modeButton, mode === 'normal' && styles.modeButtonActive]}
              onPress={() => setMode('normal')}
            >
              <Ionicons name="checkmark-circle" size={22} color={mode === 'normal' ? '#00F5FF' : '#666'} />
              <View style={styles.modeInfo}>
                <Text style={[styles.modeTitle, mode === 'normal' && styles.modeTextActive, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Normal Mode</Text>
                <Text style={styles.modeDesc}>App is fully operational</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeButton, mode === 'maintenance' && styles.modeButtonActive]}
              onPress={() => setMode('maintenance')}
            >
              <Ionicons name="construct" size={22} color={mode === 'maintenance' ? '#FF006E' : '#666'} />
              <View style={styles.modeInfo}>
                <Text style={[styles.modeTitle, mode === 'maintenance' && styles.modeTextActive, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Maintenance Mode</Text>
                <Text style={styles.modeDesc}>All operations blocked</Text>
              </View>
            </TouchableOpacity>
          </BlurView>
        </View>

        {mode === 'maintenance' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>MAINTENANCE MESSAGE</Text>
            <BlurView intensity={16} tint="dark" style={styles.card}>
              <TextInput
                style={styles.messageInput}
                placeholder="Enter message to display to users..."
                placeholderTextColor="rgba(0, 245, 255, 0.4)"
                value={message}
                onChangeText={setMessage}
                multiline
              />
            </BlurView>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>FEATURE CONTROLS</Text>
          <BlurView intensity={16} tint="dark" style={styles.card}>
            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={[styles.controlTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Betting</Text>
                <Text style={styles.controlDesc}>Allow users to place bets</Text>
              </View>
              <Switch
                value={bettingEnabled}
                onValueChange={setBettingEnabled}
                trackColor={{ false: '#222', true: '#00F5FF' }}
                thumbColor={bettingEnabled ? '#0A0E27' : '#999'}
              />
            </View>

            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={[styles.controlTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Wallet Operations</Text>
                <Text style={styles.controlDesc}>Allow add money requests</Text>
              </View>
              <Switch
                value={walletEnabled}
                onValueChange={setWalletEnabled}
                trackColor={{ false: '#222', true: '#00F5FF' }}
                thumbColor={walletEnabled ? '#0A0E27' : '#999'}
              />
            </View>

            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={[styles.controlTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Withdrawals</Text>
                <Text style={styles.controlDesc}>Allow withdrawal requests</Text>
              </View>
              <Switch
                value={withdrawEnabled}
                onValueChange={setWithdrawEnabled}
                trackColor={{ false: '#222', true: '#00F5FF' }}
                thumbColor={withdrawEnabled ? '#0A0E27' : '#999'}
              />
            </View>

            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={[styles.controlTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Result Entry</Text>
                <Text style={styles.controlDesc}>Allow admin to enter results</Text>
              </View>
              <Switch
                value={resultEntryEnabled}
                onValueChange={setResultEntryEnabled}
                trackColor={{ false: '#222', true: '#00F5FF' }}
                thumbColor={resultEntryEnabled ? '#0A0E27' : '#999'}
              />
            </View>
          </BlurView>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <LinearGradient colors={['#9D00FF', '#FF006E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveGradient}>
            <Ionicons name="save" size={18} color="#fff" />
            <Text style={[styles.saveButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}> {loading ? 'SAVING...' : 'SAVE CHANGES'}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.warningCard}>
          <Ionicons name="warning" size={22} color="#FF006E" />
          <Text style={styles.warningText}>
            These settings affect all users. Use maintenance mode only when necessary.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 0, 110, 0.3)',
  },
  backButton: { padding: 8 },
  title: {
    fontSize: 18,
    color: '#FF006E',
    letterSpacing: 1.5,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    color: '#FF006E',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.25)',
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modeButtonActive: {
    borderColor: '#00F5FF',
    backgroundColor: 'rgba(0, 245, 255, 0.08)',
  },
  modeInfo: {
    flex: 1,
    marginLeft: 12,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  modeTextActive: {
    color: '#00F5FF',
  },
  modeDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  messageInput: {
    fontSize: 14,
    color: '#00F5FF',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  controlInfo: {
    flex: 1,
  },
  controlTitle: {
    fontSize: 16,
    color: '#fff',
  },
  controlDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  saveButton: {
    borderRadius: 10,
    overflow: 'hidden',
    marginHorizontal: 16,
  },
  saveGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 12,
    letterSpacing: 1,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255, 0, 110, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 0, 110, 0.6)',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#FF006E',
    lineHeight: 18,
  },
});
