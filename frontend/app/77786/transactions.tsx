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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../utils/api';
import useCustomFonts from '../../hooks/useFonts';

type TabKey = 'deposits' | 'withdrawals' | 'upi';

export default function AdminTransactionsScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('deposits');
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [selectedType, setSelectedType] = useState<'deposit' | 'withdrawal' | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [upiSettings, setUpiSettings] = useState({ upi_id: '', upi_qr_base64: '' });
  const [savingUpi, setSavingUpi] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [depositsRes, withdrawalsRes, upiRes] = await Promise.all([
        api.get('/admin/deposit-requests'),
        api.get('/admin/withdrawal-requests'),
        api.get('/admin/upi-settings'),
      ]);
      setDeposits(depositsRes.data || []);
      setWithdrawals(withdrawalsRes.data || []);
      setUpiSettings({
        upi_id: upiRes.data?.upi_id || '',
        upi_qr_base64: upiRes.data?.upi_qr_base64 || '',
      });
    } catch (error) {
      console.error('Failed to load admin wallet data:', error);
    }
  };

  const openRequest = (req: any, type: 'deposit' | 'withdrawal') => {
    setSelectedRequest(req);
    setSelectedType(type);
    setAdminNote('');
    setTransactionId('');
  };

  const handleRequestAction = async (action: 'approve' | 'reject') => {
    if (!selectedRequest || !selectedType) return;

    setLoading(true);
    try {
      if (selectedType === 'deposit') {
        const response = await api.post('/admin/deposit-approve', {
          request_id: selectedRequest._id,
          action,
          admin_note: adminNote,
        });
        Alert.alert('Success', response.data.message || 'Deposit updated');
      } else {
        const response = await api.post('/admin/withdrawal-approve', {
          request_id: selectedRequest._id,
          action,
          transaction_id: transactionId || null,
          admin_note: adminNote,
        });
        Alert.alert('Success', response.data.message || 'Withdrawal updated');
      }
      setSelectedRequest(null);
      setSelectedType(null);
      await loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to process request');
    } finally {
      setLoading(false);
    }
  };

  const saveUpiSettings = async () => {
    if (!upiSettings.upi_id) {
      Alert.alert('Error', 'Please enter UPI ID');
      return;
    }
    setSavingUpi(true);
    try {
      await api.post('/admin/upi-settings', {
        upi_id: upiSettings.upi_id,
        upi_qr_base64: upiSettings.upi_qr_base64 || null,
      });
      Alert.alert('Success', 'UPI settings saved');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save UPI settings');
    } finally {
      setSavingUpi(false);
    }
  };

  const renderStatus = (status: string) => {
    const color = status === 'approved' ? '#00F5FF' : status === 'rejected' ? '#FF006E' : '#9D00FF';
    return (
      <View style={[styles.statusPill, { borderColor: color }]}
        >
        <Text style={[styles.statusText, { color }]}>{status.toUpperCase()}</Text>
      </View>
    );
  };

  const renderDepositCard = (req: any) => (
    <TouchableOpacity key={req._id} style={styles.card} onPress={() => openRequest(req, 'deposit')}>
      <BlurView intensity={12} tint="dark" style={styles.cardBlur}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.cardTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{req.mobile}</Text>
            <Text style={styles.cardSub}>{new Date(req.created_at).toLocaleString()}</Text>
          </View>
          <Text style={styles.cardAmount}>₹{req.amount}</Text>
        </View>
        <Text style={styles.cardDetail}>UTR: {req.utr_number}</Text>
        {renderStatus(req.status)}
      </BlurView>
    </TouchableOpacity>
  );

  const renderWithdrawalCard = (req: any) => (
    <TouchableOpacity key={req._id} style={styles.card} onPress={() => openRequest(req, 'withdrawal')}>
      <BlurView intensity={12} tint="dark" style={styles.cardBlur}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.cardTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{req.mobile}</Text>
            <Text style={styles.cardSub}>{new Date(req.created_at).toLocaleString()}</Text>
          </View>
          <Text style={[styles.cardAmount, { color: '#FF006E' }]}>₹{req.amount}</Text>
        </View>
        <Text style={styles.cardDetail}>{req.withdraw_type === 'upi' ? `UPI: ${req.upi_id}` : `Bank: ${req.account_number}`}</Text>
        {renderStatus(req.status)}
      </BlurView>
    </TouchableOpacity>
  );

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
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>WALLET OPS</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <View style={styles.tabs}>
        {(['deposits', 'withdrawals', 'upi'] as TabKey[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
              {tab === 'deposits' ? `DEPOSITS (${deposits.length})` : tab === 'withdrawals' ? `WITHDRAWALS (${withdrawals.length})` : 'UPI CONFIG'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scrollView}>
        {activeTab === 'deposits' && (
          deposits.length ? deposits.map(renderDepositCard) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="checkmark-circle-outline" size={56} color="rgba(0, 245, 255, 0.4)" />
              <Text style={styles.emptyText}>No deposit requests</Text>
            </View>
          )
        )}
        {activeTab === 'withdrawals' && (
          withdrawals.length ? withdrawals.map(renderWithdrawalCard) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="checkmark-circle-outline" size={56} color="rgba(0, 245, 255, 0.4)" />
              <Text style={styles.emptyText}>No withdrawal requests</Text>
            </View>
          )
        )}
        {activeTab === 'upi' && (
          <View style={styles.upiCard}>
            <BlurView intensity={14} tint="dark" style={styles.cardBlur}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>DEPOSIT UPI SETTINGS</Text>
              <Text style={styles.inputLabel}>UPI ID</Text>
              <TextInput
                style={styles.input}
                value={upiSettings.upi_id}
                onChangeText={(text) => setUpiSettings((prev) => ({ ...prev, upi_id: text }))}
                placeholder="merchant@upi"
                placeholderTextColor="rgba(0, 245, 255, 0.4)"
              />
              <Text style={styles.inputLabel}>UPI QR (Base64, optional)</Text>
              <TextInput
                style={[styles.input, styles.qrInput]}
                value={upiSettings.upi_qr_base64}
                onChangeText={(text) => setUpiSettings((prev) => ({ ...prev, upi_qr_base64: text }))}
                placeholder="Paste base64 string"
                placeholderTextColor="rgba(0, 245, 255, 0.4)"
                multiline
              />
              <TouchableOpacity style={[styles.saveButton, savingUpi && styles.saveButtonDisabled]} onPress={saveUpiSettings} disabled={savingUpi}>
                <LinearGradient colors={['#9D00FF', '#FF006E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveGradient}>
                  <Text style={[styles.saveText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{savingUpi ? 'SAVING...' : 'SAVE SETTINGS'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </BlurView>
          </View>
        )}
        <View style={{ height: 24 }} />
      </ScrollView>

      <Modal visible={!!selectedRequest} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>REQUEST DETAILS</Text>
              <TouchableOpacity onPress={() => setSelectedRequest(null)}>
                <Ionicons name="close" size={24} color="#00F5FF" />
              </TouchableOpacity>
            </View>

            {selectedRequest && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Mobile</Text>
                  <Text style={styles.detailValue}>{selectedRequest.mobile}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount</Text>
                  <Text style={styles.detailValue}>₹{selectedRequest.amount}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Text style={styles.detailValue}>{selectedRequest.status}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>{new Date(selectedRequest.created_at).toLocaleString()}</Text>
                </View>
                {selectedType === 'deposit' && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>UTR</Text>
                    <Text style={styles.detailValue}>{selectedRequest.utr_number}</Text>
                  </View>
                )}
                {selectedType === 'withdrawal' && (
                  <>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Type</Text>
                      <Text style={styles.detailValue}>{selectedRequest.withdraw_type}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Fee</Text>
                      <Text style={styles.detailValue}>₹{selectedRequest.fee?.toFixed ? selectedRequest.fee.toFixed(2) : selectedRequest.fee}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Total Deduction</Text>
                      <Text style={styles.detailValue}>₹{selectedRequest.total_deduction}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{selectedRequest.withdraw_type === 'upi' ? 'UPI ID' : 'Account'}</Text>
                      <Text style={styles.detailValue}>{selectedRequest.withdraw_type === 'upi' ? selectedRequest.upi_id : selectedRequest.account_number}</Text>
                    </View>
                    {selectedRequest.withdraw_type === 'bank' && (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>IFSC</Text>
                        <Text style={styles.detailValue}>{selectedRequest.ifsc_code}</Text>
                      </View>
                    )}
                  </>
                )}

                {selectedType === 'withdrawal' && (
                  <>
                    <Text style={styles.inputLabel}>Transaction ID (optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={transactionId}
                      onChangeText={setTransactionId}
                      placeholder="UTR/Reference"
                      placeholderTextColor="rgba(0, 245, 255, 0.4)"
                    />
                  </>
                )}

                <Text style={styles.inputLabel}>Admin Note (optional)</Text>
                <TextInput
                  style={[styles.input, styles.noteInput]}
                  value={adminNote}
                  onChangeText={setAdminNote}
                  placeholder="Add a note..."
                  placeholderTextColor="rgba(0, 245, 255, 0.4)"
                  multiline
                />

                {selectedRequest.status === 'pending' ? (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.approveButton, loading && styles.actionButtonDisabled]}
                      onPress={() => handleRequestAction('approve')}
                      disabled={loading}
                    >
                      <Ionicons name="checkmark-circle" size={18} color="#fff" />
                      <Text style={styles.actionButtonText}>APPROVE</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.rejectButton, loading && styles.actionButtonDisabled]}
                      onPress={() => handleRequestAction('reject')}
                      disabled={loading}
                    >
                      <Ionicons name="close-circle" size={18} color="#fff" />
                      <Text style={styles.actionButtonText}>REJECT</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text style={styles.processedText}>This request is already processed.</Text>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0E27' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 0, 110, 0.3)',
  },
  backButton: { padding: 8 },
  title: { fontSize: 18, color: '#FF006E', letterSpacing: 1.5 },
  placeholder: { width: 40 },
  tabs: { flexDirection: 'row', paddingHorizontal: 12, marginTop: 12 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  tabActive: { borderBottomColor: '#00F5FF' },
  tabText: { fontSize: 12, color: '#999' },
  tabTextActive: { color: '#00F5FF' },
  scrollView: { flex: 1, marginTop: 8 },
  card: { marginHorizontal: 16, marginBottom: 12, borderRadius: 12, overflow: 'hidden' },
  cardBlur: { padding: 16, borderWidth: 1, borderColor: 'rgba(157, 0, 255, 0.35)', borderRadius: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  cardTitle: { fontSize: 16, color: '#fff' },
  cardSub: { fontSize: 11, color: '#666', marginTop: 4 },
  cardAmount: { fontSize: 18, color: '#00F5FF', fontWeight: 'bold' },
  cardDetail: { fontSize: 12, color: '#00F5FF', marginBottom: 8 },
  statusPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: { fontSize: 10, letterSpacing: 1 },
  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyText: { color: '#666', marginTop: 12 },
  upiCard: { marginHorizontal: 16, marginTop: 12, borderRadius: 16, overflow: 'hidden' },
  sectionTitle: { fontSize: 13, color: '#FF006E', marginBottom: 12, letterSpacing: 1.5 },
  inputLabel: { fontSize: 12, color: '#00F5FF', marginTop: 12, marginBottom: 8 },
  input: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: '#00F5FF',
    borderRadius: 8,
    padding: 12,
    color: '#00F5FF',
  },
  qrInput: { minHeight: 120, textAlignVertical: 'top' },
  saveButton: { marginTop: 16, borderRadius: 10, overflow: 'hidden' },
  saveGradient: { paddingVertical: 12, alignItems: 'center' },
  saveText: { color: '#fff', fontSize: 13, letterSpacing: 1 },
  saveButtonDisabled: { opacity: 0.6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#0A0E27',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.2)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: { fontSize: 16, color: '#FF006E', letterSpacing: 1 },
  modalBody: { padding: 16 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  detailLabel: { fontSize: 12, color: '#666' },
  detailValue: { fontSize: 12, color: '#fff' },
  noteInput: { minHeight: 80, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 8 },
  actionButtonDisabled: { opacity: 0.6 },
  approveButton: { backgroundColor: '#9D00FF' },
  rejectButton: { backgroundColor: '#FF006E' },
  actionButtonText: { color: '#fff', fontSize: 12, letterSpacing: 1 },
  processedText: { color: '#00F5FF', textAlign: 'center', marginTop: 16 },
});
