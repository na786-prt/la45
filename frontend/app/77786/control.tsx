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
import api from '../../utils/api';

export default function AdminControlScreen() {
  const router = useRouter();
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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>App Control</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Mode</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={[styles.modeButton, mode === 'normal' && styles.modeButtonActive]}
              onPress={() => setMode('normal')}
            >
              <Ionicons name="checkmark-circle" size={24} color={mode === 'normal' ? '#10B981' : '#666'} />
              <View style={styles.modeInfo}>
                <Text style={[styles.modeTitle, mode === 'normal' && styles.modeTextActive]}>Normal Mode</Text>
                <Text style={styles.modeDesc}>App is fully operational</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeButton, mode === 'maintenance' && styles.modeButtonActive]}
              onPress={() => setMode('maintenance')}
            >
              <Ionicons name="construct" size={24} color={mode === 'maintenance' ? '#FF6B6B' : '#666'} />
              <View style={styles.modeInfo}>
                <Text style={[styles.modeTitle, mode === 'maintenance' && styles.modeTextActive]}>Maintenance Mode</Text>
                <Text style={styles.modeDesc}>All operations blocked</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {mode === 'maintenance' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Maintenance Message</Text>
            <View style={styles.card}>
              <TextInput
                style={styles.messageInput}
                placeholder="Enter message to display to users..."
                placeholderTextColor="#666"
                value={message}
                onChangeText={setMessage}
                multiline
              />
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Feature Controls</Text>
          <View style={styles.card}>
            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={styles.controlTitle}>Betting</Text>
                <Text style={styles.controlDesc}>Allow users to place bets</Text>
              </View>
              <Switch
                value={bettingEnabled}
                onValueChange={setBettingEnabled}
                trackColor={{ false: '#333', true: '#8B5CF6' }}
                thumbColor={bettingEnabled ? '#fff' : '#999'}
              />
            </View>

            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={styles.controlTitle}>Wallet Operations</Text>
                <Text style={styles.controlDesc}>Allow add money requests</Text>
              </View>
              <Switch
                value={walletEnabled}
                onValueChange={setWalletEnabled}
                trackColor={{ false: '#333', true: '#8B5CF6' }}
                thumbColor={walletEnabled ? '#fff' : '#999'}
              />
            </View>

            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={styles.controlTitle}>Withdrawals</Text>
                <Text style={styles.controlDesc}>Allow withdrawal requests</Text>
              </View>
              <Switch
                value={withdrawEnabled}
                onValueChange={setWithdrawEnabled}
                trackColor={{ false: '#333', true: '#8B5CF6' }}
                thumbColor={withdrawEnabled ? '#fff' : '#999'}
              />
            </View>

            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={styles.controlTitle}>Result Entry</Text>
                <Text style={styles.controlDesc}>Allow admin to enter results</Text>
              </View>
              <Switch
                value={resultEntryEnabled}
                onValueChange={setResultEntryEnabled}
                trackColor={{ false: '#333', true: '#8B5CF6' }}
                thumbColor={resultEntryEnabled ? '#fff' : '#999'}
              />
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <Ionicons name="save" size={20} color="#fff" />
          <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Save Changes'}</Text>
        </TouchableOpacity>

        <View style={styles.warningCard}>
          <Ionicons name="warning" size={24} color="#F59E0B" />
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
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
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
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#333',
  },
  modeButtonActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#8B5CF620',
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
    color: '#8B5CF6',
  },
  modeDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  messageInput: {
    fontSize: 14,
    color: '#fff',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  controlInfo: {
    flex: 1,
  },
  controlTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  controlDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 8,
    gap: 8,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F59E0B20',
    borderWidth: 1,
    borderColor: '#F59E0B',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#F59E0B',
    lineHeight: 18,
  },
});
