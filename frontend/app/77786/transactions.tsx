import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

export default function AdminTransactionsScreen() {
  const router = useRouter();
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'deposits' | 'withdrawals'>('deposits');
  const [selectedTxn, setSelectedTxn] = useState<any>(null);
  const [adminNote, setAdminNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const [depositsRes, withdrawalsRes] = await Promise.all([
        api.get('/admin/pending-deposits'),
        api.get('/admin/pending-withdrawals'),
      ]);
      setDeposits(depositsRes.data);
      setWithdrawals(withdrawalsRes.data);
    } catch (error) {
      console.error('Failed to load transactions:', error);
    }
  };

  const handleTransaction = async (action: 'approve' | 'reject') => {
    if (!selectedTxn) return;

    setLoading(true);
    try {
      const response = await api.post('/admin/approve-transaction', {
        transaction_id: selectedTxn._id,
        action,
        admin_note: adminNote,
      });
      
      if (response.data.success) {
        Alert.alert('Success', response.data.message);
        setSelectedTxn(null);
        setAdminNote('');
        loadTransactions();
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to process transaction');
    } finally {
      setLoading(false);
    }
  };

  const renderTransactionCard = (txn: any, type: 'deposit' | 'withdrawal') => (
    <TouchableOpacity
      key={txn._id}
      style={styles.txnCard}
      onPress={() => setSelectedTxn(txn)}
    >
      <View style={styles.txnHeader}>
        <View>
          <Text style={styles.txnMobile}>{txn.user_mobile}</Text>
          <Text style={styles.txnDate}>{new Date(txn.created_at).toLocaleString()}</Text>
        </View>
        <Text style={styles.txnAmount}>₹{txn.amount}</Text>
      </View>
      {type === 'deposit' && txn.upi_ref && (
        <Text style={styles.txnDetail}>UPI Ref: {txn.upi_ref}</Text>
      )}
      <TouchableOpacity
        style={styles.viewButton}
        onPress={() => setSelectedTxn(txn)}
      >
        <Text style={styles.viewButtonText}>View Details</Text>
        <Ionicons name="chevron-forward" size={16} color="#8B5CF6" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Transactions</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'deposits' && styles.tabActive]}
          onPress={() => setActiveTab('deposits')}
        >
          <Text style={[styles.tabText, activeTab === 'deposits' && styles.tabTextActive]}>
            Deposits ({deposits.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'withdrawals' && styles.tabActive]}
          onPress={() => setActiveTab('withdrawals')}
        >
          <Text style={[styles.tabText, activeTab === 'withdrawals' && styles.tabTextActive]}>
            Withdrawals ({withdrawals.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView>
        {activeTab === 'deposits' && deposits.map(txn => renderTransactionCard(txn, 'deposit'))}
        {activeTab === 'withdrawals' && withdrawals.map(txn => renderTransactionCard(txn, 'withdrawal'))}
        
        {((activeTab === 'deposits' && deposits.length === 0) || (activeTab === 'withdrawals' && withdrawals.length === 0)) && (
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-circle-outline" size={64} color="#666" />
            <Text style={styles.emptyText}>No pending transactions</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={!!selectedTxn} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Transaction Details</Text>
              <TouchableOpacity onPress={() => setSelectedTxn(null)}>
                <Ionicons name="close" size={28} color="#fff" />
              </TouchableOpacity>
            </View>

            {selectedTxn && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>User Mobile:</Text>
                  <Text style={styles.detailValue}>{selectedTxn.user_mobile}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount:</Text>
                  <Text style={styles.detailValue}>₹{selectedTxn.amount}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Type:</Text>
                  <Text style={styles.detailValue}>{selectedTxn.type.replace('_', ' ').toUpperCase()}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date:</Text>
                  <Text style={styles.detailValue}>{new Date(selectedTxn.created_at).toLocaleString()}</Text>
                </View>

                {selectedTxn.type === 'add_money' && (
                  <>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>UPI Reference:</Text>
                      <Text style={styles.detailValue}>{selectedTxn.upi_ref}</Text>
                    </View>
                    {selectedTxn.upi_screenshot_base64 && (
                      <View style={styles.screenshotContainer}>
                        <Text style={styles.detailLabel}>Payment Screenshot:</Text>
                        <Image
                          source={{ uri: selectedTxn.upi_screenshot_base64 }}
                          style={styles.screenshot}
                        />
                      </View>
                    )}
                  </>
                )}

                <Text style={styles.noteLabel}>Admin Note (Optional):</Text>
                <TextInput
                  style={styles.noteInput}
                  placeholder="Add a note..."
                  placeholderTextColor="#666"
                  value={adminNote}
                  onChangeText={setAdminNote}
                  multiline
                />

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.approveButton, loading && styles.actionButtonDisabled]}
                    onPress={() => handleTransaction('approve')}
                    disabled={loading}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.rejectButton, loading && styles.actionButtonDisabled]}
                    onPress={() => handleTransaction('reject')}
                    disabled={loading}
                  >
                    <Ionicons name="close-circle" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#333',
  },
  tabActive: {
    borderBottomColor: '#8B5CF6',
  },
  tabText: {
    fontSize: 14,
    color: '#999',
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#8B5CF6',
  },
  txnCard: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
  },
  txnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  txnMobile: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  txnDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  txnAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10B981',
  },
  txnDetail: {
    fontSize: 12,
    color: '#999',
    marginBottom: 8,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  viewButtonText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 64,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalBody: {
    padding: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  detailLabel: {
    fontSize: 14,
    color: '#999',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  screenshotContainer: {
    marginTop: 16,
  },
  screenshot: {
    width: '100%',
    height: 300,
    borderRadius: 8,
    marginTop: 8,
  },
  noteLabel: {
    fontSize: 14,
    color: '#999',
    marginTop: 16,
    marginBottom: 8,
  },
  noteInput: {
    backgroundColor: '#0a0a0a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#fff',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  approveButton: {
    backgroundColor: '#10B981',
  },
  rejectButton: {
    backgroundColor: '#EF4444',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
