import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import api from '../utils/api';

export default function WalletScreen() {
  const router = useRouter();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState('');
  const [upiRef, setUpiRef] = useState('');
  const [screenshot, setScreenshot] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [balanceRes, txnRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/wallet/transactions'),
      ]);
      setBalance(balanceRes.data.balance);
      setTransactions(txnRes.data);
    } catch (error) {
      console.error('Failed to load wallet data:', error);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setScreenshot(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const handleAddMoney = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum < 10) {
      Alert.alert('Error', 'Minimum amount is ₹10');
      return;
    }
    if (!upiRef) {
      Alert.alert('Error', 'Please enter UPI reference number');
      return;
    }
    if (!screenshot) {
      Alert.alert('Error', 'Please upload payment screenshot');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/wallet/add-money', {
        amount: amountNum,
        upi_ref: upiRef,
        upi_screenshot_base64: screenshot,
      });
      
      if (response.data.success) {
        Alert.alert('Success', response.data.message);
        setShowAddMoney(false);
        setAmount('');
        setUpiRef('');
        setScreenshot('');
        loadData();
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum < 100) {
      Alert.alert('Error', 'Minimum withdrawal is ₹100');
      return;
    }
    if (amountNum > balance) {
      Alert.alert('Error', 'Insufficient balance');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/wallet/withdraw', {
        amount: amountNum,
      });
      
      if (response.data.success) {
        Alert.alert('Success', response.data.message);
        setShowWithdraw(false);
        setAmount('');
        loadData();
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'approved':
        return '#10B981';
      case 'pending':
        return '#F59E0B';
      case 'rejected':
        return '#EF4444';
      default:
        return '#999';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'add_money':
        return 'add-circle';
      case 'withdraw':
        return 'remove-circle';
      case 'bet_debit':
        return 'ticket';
      case 'win_credit':
        return 'trophy';
      default:
        return 'swap-horizontal';
    }
  };

  if (showAddMoney) {
    return (
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}
        >
          <ScrollView>
            <View style={styles.header}>
              <TouchableOpacity onPress={() => setShowAddMoney(false)}>
                <Ionicons name="close" size={28} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.title}>Add Money</Text>
              <View style={styles.placeholder} />
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Amount (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter amount"
                placeholderTextColor="#666"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />

              <Text style={styles.label}>UPI Reference Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter UPI ref number"
                placeholderTextColor="#666"
                value={upiRef}
                onChangeText={setUpiRef}
              />

              <Text style={styles.label}>Payment Screenshot</Text>
              <TouchableOpacity style={styles.uploadButton} onPress={pickImage}>
                <Ionicons name="cloud-upload" size={24} color="#8B5CF6" />
                <Text style={styles.uploadText}>
                  {screenshot ? 'Screenshot Uploaded' : 'Upload Screenshot'}
                </Text>
              </TouchableOpacity>
              {screenshot && (
                <Image source={{ uri: screenshot }} style={styles.previewImage} />
              )}

              <TouchableOpacity
                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                onPress={handleAddMoney}
                disabled={loading}
              >
                <Text style={styles.submitButtonText}>{loading ? 'Submitting...' : 'Submit Request'}</Text>
              </TouchableOpacity>

              <Text style={styles.info}>
                Make payment via UPI and submit the reference number with screenshot. Admin will approve within 24 hours.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  if (showWithdraw) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setShowWithdraw(false)}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Withdraw Money</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.form}>
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
          </View>

          <Text style={styles.label}>Withdrawal Amount (₹)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter amount"
            placeholderTextColor="#666"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleWithdraw}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>{loading ? 'Submitting...' : 'Request Withdrawal'}</Text>
          </TouchableOpacity>

          <Text style={styles.info}>
            Minimum withdrawal: ₹100. Admin will process within 24-48 hours.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Wallet</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.walletCard}>
        <Text style={styles.balanceLabel}>Total Balance</Text>
        <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionButton} onPress={() => setShowAddMoney(true)}>
            <Ionicons name="add-circle" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>Add Money</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonSecondary]}
            onPress={() => setShowWithdraw(true)}
          >
            <Ionicons name="cash" size={20} color="#8B5CF6" />
            <Text style={[styles.actionButtonText, styles.actionButtonTextSecondary]}>Withdraw</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        <ScrollView>
          {transactions.map((txn) => (
            <View key={txn._id} style={styles.txnCard}>
              <View style={styles.txnIcon}>
                <Ionicons name={getTypeIcon(txn.type)} size={24} color="#8B5CF6" />
              </View>
              <View style={styles.txnDetails}>
                <Text style={styles.txnType}>
                  {txn.type.replace('_', ' ').toUpperCase()}
                </Text>
                <Text style={styles.txnDate}>
                  {new Date(txn.created_at).toLocaleString()}
                </Text>
              </View>
              <View style={styles.txnRight}>
                <Text
                  style={[
                    styles.txnAmount,
                    (txn.type === 'add_money' || txn.type === 'win_credit') && styles.txnAmountPositive,
                  ]}
                >
                  {(txn.type === 'add_money' || txn.type === 'win_credit') ? '+' : '-'}₹{txn.amount}
                </Text>
                <Text style={[styles.txnStatus, { color: getStatusColor(txn.status) }]}>
                  {txn.status.toUpperCase()}
                </Text>
              </View>
            </View>
          ))}
          {transactions.length === 0 && (
            <Text style={styles.emptyText}>No transactions yet</Text>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  flex: {
    flex: 1,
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
  walletCard: {
    backgroundColor: '#1a1a1a',
    margin: 16,
    padding: 20,
    borderRadius: 16,
  },
  balanceLabel: {
    fontSize: 14,
    color: '#999',
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFD700',
    marginVertical: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#8B5CF6',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  actionButtonTextSecondary: {
    color: '#8B5CF6',
  },
  section: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  txnCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    alignItems: 'center',
  },
  txnIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8B5CF620',
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnDetails: {
    flex: 1,
    marginLeft: 12,
  },
  txnType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  txnDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  txnRight: {
    alignItems: 'flex-end',
  },
  txnAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  txnAmountPositive: {
    color: '#10B981',
  },
  txnStatus: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyText: {
    color: '#999',
    textAlign: 'center',
    marginTop: 32,
  },
  form: {
    padding: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#fff',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#8B5CF6',
    borderStyle: 'dashed',
    paddingVertical: 20,
    gap: 8,
  },
  uploadText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginTop: 12,
  },
  submitButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  info: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 18,
  },
  balanceCard: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
});
