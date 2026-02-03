import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Animated,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import api from '../utils/api';
import useCustomFonts from '../hooks/useFonts';

// Status Timeline Component
const StatusTimeline = ({ status, type }: { status: string; type: 'deposit' | 'withdrawal' }) => {
  const steps = type === 'deposit' 
    ? ['SUBMITTED', 'REVIEWING', 'APPROVED']
    : ['SUBMITTED', 'PROCESSING', 'COMPLETED'];
  
  const getStepStatus = (step: string, index: number) => {
    if (status === 'pending') {
      return index === 0 ? 'completed' : index === 1 ? 'active' : 'pending';
    }
    if (status === 'approved' || status === 'completed') {
      return 'completed';
    }
    if (status === 'rejected') {
      return index === 0 ? 'completed' : index === 1 ? 'rejected' : 'pending';
    }
    return 'pending';
  };

  return (
    <View style={timelineStyles.container}>
      {steps.map((step, index) => {
        const stepStatus = getStepStatus(step, index);
        return (
          <View key={step} style={timelineStyles.stepContainer}>
            <View style={timelineStyles.stepRow}>
              <View style={[
                timelineStyles.dot,
                stepStatus === 'completed' && timelineStyles.dotCompleted,
                stepStatus === 'active' && timelineStyles.dotActive,
                stepStatus === 'rejected' && timelineStyles.dotRejected,
              ]}>
                {stepStatus === 'completed' && (
                  <Ionicons name="checkmark" size={10} color="#0A0E27" />
                )}
                {stepStatus === 'active' && (
                  <View style={timelineStyles.activePulse} />
                )}
                {stepStatus === 'rejected' && (
                  <Ionicons name="close" size={10} color="#fff" />
                )}
              </View>
              {index < steps.length - 1 && (
                <View style={[
                  timelineStyles.line,
                  stepStatus === 'completed' && timelineStyles.lineCompleted,
                ]} />
              )}
            </View>
            <Text style={[
              timelineStyles.label,
              stepStatus === 'completed' && timelineStyles.labelCompleted,
              stepStatus === 'active' && timelineStyles.labelActive,
              stepStatus === 'rejected' && timelineStyles.labelRejected,
            ]}>
              {step}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

const timelineStyles = StyleSheet.create({
  container: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 8 },
  stepContainer: { alignItems: 'center', flex: 1 },
  stepRow: { flexDirection: 'row', alignItems: 'center', width: '100%', justifyContent: 'center' },
  dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(102, 102, 102, 0.5)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#555', zIndex: 1 },
  dotCompleted: { backgroundColor: '#50C878', borderColor: '#50C878' },
  dotActive: { backgroundColor: 'rgba(255, 191, 0, 0.3)', borderColor: '#FFBF00', borderWidth: 2 },
  dotRejected: { backgroundColor: '#E0115F', borderColor: '#E0115F' },
  activePulse: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFBF00' },
  line: { position: 'absolute', left: '60%', right: '-40%', height: 2, backgroundColor: '#333', zIndex: 0 },
  lineCompleted: { backgroundColor: '#50C878' },
  label: { fontSize: 8, color: '#666', marginTop: 6, letterSpacing: 0.5, textAlign: 'center' },
  labelCompleted: { color: '#50C878' },
  labelActive: { color: '#FFBF00' },
  labelRejected: { color: '#E0115F' },
});

export default function WalletScreen() {
  const router = useRouter();
  const { action } = useLocalSearchParams<{ action?: string }>();
  const fontsLoaded = useCustomFonts();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [pendingRequests, setPendingRequests] = useState({ deposits: [], withdrawals: [] });
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Deposit modal
  const [depositModal, setDepositModal] = useState(false);
  const [upiSettings, setUpiSettings] = useState({ upi_id: null, upi_qr_base64: null });
  const [depositAmount, setDepositAmount] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  
  // Withdraw modal
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [withdrawType, setWithdrawType] = useState('upi');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [upiId, setUpiId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [saveDetails, setSaveDetails] = useState(false);
  
  const glowAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const openedAction = useRef(false);
  const autoRefreshInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2000, useNativeDriver: false }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2000, useNativeDriver: false }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const glowIntensity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });

  useEffect(() => {
    loadData();
    
    // Auto-refresh every 30 seconds when there are pending requests
    autoRefreshInterval.current = setInterval(() => {
      loadData();
    }, 30000);
    
    return () => {
      if (autoRefreshInterval.current) {
        clearInterval(autoRefreshInterval.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!action || openedAction.current) return;
    openedAction.current = true;
    if (action === 'deposit') {
      openDepositModal();
    }
    if (action === 'withdraw') {
      openWithdrawModal();
    }
  }, [action]);

  const loadData = async () => {
    try {
      const [balanceRes, transactionsRes, pendingRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/wallet/transactions'),
        api.get('/wallet/pending-requests'),
      ]);
      setBalance(balanceRes.data.balance);
      setTransactions(transactionsRes.data);
      setPendingRequests(pendingRes.data);
    } catch (error) {
      console.error('Failed to load wallet data:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const copyToClipboard = async (text: string) => {
    await Clipboard.setStringAsync(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openDepositModal = async () => {
    try {
      const res = await api.get('/wallet/upi-settings');
      setUpiSettings(res.data);
      setDepositModal(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to load UPI settings');
    }
  };

  const submitDeposit = async () => {
    if (!depositAmount || parseFloat(depositAmount) < 300) {
      Alert.alert('Error', 'Minimum deposit is ₹300');
      return;
    }
    if (!utrNumber || utrNumber.length < 10) {
      Alert.alert('Error', 'Please enter valid UTR number');
      return;
    }

    try {
      await api.post('/wallet/deposit-request', {
        amount: parseFloat(depositAmount),
        utr_number: utrNumber,
      });
      Alert.alert('Success', 'Deposit request submitted! Admin will approve soon.');
      setDepositModal(false);
      setDepositAmount('');
      setUtrNumber('');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit request');
    }
  };

  const openWithdrawModal = async () => {
    try {
      const res = await api.get('/wallet/saved-details');
      if (res.data) {
        setWithdrawType(res.data.withdraw_type || 'upi');
        setUpiId(res.data.upi_id || '');
        setAccountNumber(res.data.account_number || '');
        setIfscCode(res.data.ifsc_code || '');
        setAccountHolderName(res.data.account_holder_name || '');
      }
      setWithdrawModal(true);
    } catch (error) {
      setWithdrawModal(true);
    }
  };

  const submitWithdraw = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) < 300) {
      Alert.alert('Error', 'Minimum withdrawal is ₹300');
      return;
    }

    const amount = parseFloat(withdrawAmount);
    const fee = amount * 0.03;
    const total = amount + fee;

    if (withdrawType === 'upi' && !upiId) {
      Alert.alert('Error', 'Please enter UPI ID');
      return;
    }

    if (withdrawType === 'bank' && (!accountNumber || !ifscCode || !accountHolderName)) {
      Alert.alert('Error', 'Please fill all bank details');
      return;
    }

    try {
      const res = await api.post('/wallet/withdraw-request', {
        amount,
        withdraw_type: withdrawType,
        upi_id: withdrawType === 'upi' ? upiId : null,
        account_number: withdrawType === 'bank' ? accountNumber : null,
        ifsc_code: withdrawType === 'bank' ? ifscCode : null,
        account_holder_name: withdrawType === 'bank' ? accountHolderName : null,
        save_details: saveDetails,
      });
      Alert.alert('Success', `Withdrawal request submitted!\nAmount: ₹${amount}\nFee: ₹${fee.toFixed(2)}\nTotal: ₹${total.toFixed(2)}`);
      setWithdrawModal(false);
      setWithdrawAmount('');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to submit request');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['rgba(157, 0, 255, 0.3)', 'rgba(255, 0, 110, 0.3)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#00F5FF" />
        </TouchableOpacity>
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>WALLET</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#00F5FF"
            colors={['#00F5FF', '#FF006E']}
          />
        }
      >
        {/* Balance Card */}
        <View style={styles.balanceCardContainer}>
          <BlurView intensity={25} tint="dark" style={styles.balanceCard}>
            <LinearGradient
              colors={['rgba(0, 245, 255, 0.3)', 'rgba(157, 0, 255, 0.3)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.balanceGradient}
            >
              <View>
                <Text style={[styles.balanceLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
                  AVAILABLE BALANCE
                </Text>
                <Animated.Text style={[
                  styles.balanceAmount,
                  fontsLoaded && { fontFamily: 'Orbitron-Bold' },
                  { opacity: glowIntensity }
                ]}>
                  ₹{balance.toFixed(2)}
                </Animated.Text>
              </View>
              <View style={styles.balanceDiamond}>
                <Text style={styles.diamondIcon}>◆</Text>
              </View>
            </LinearGradient>
          </BlurView>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity style={styles.actionButton} onPress={openDepositModal}>
            <LinearGradient
              colors={['#FFD700', '#D4AF37']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.actionGradient}
            >
              <Ionicons name="add-circle" size={28} color="#fff" />
              <Text style={[styles.actionText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                ADD MONEY
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={openWithdrawModal}>
            <LinearGradient
              colors={['#FF006E', '#9D00FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.actionGradient}
            >
              <Ionicons name="cash-outline" size={28} color="#fff" />
              <Text style={[styles.actionText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                WITHDRAW
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Pending Requests with Timeline */}
        {(pendingRequests.deposits.length > 0 || pendingRequests.withdrawals.length > 0) && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// PENDING REQUESTS
              </Text>
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              </Animated.View>
            </View>
            {pendingRequests.deposits.map((req: any) => (
              <View key={req._id} style={styles.requestCard}>
                <BlurView intensity={15} tint="dark" style={styles.requestBlur}>
                  <View style={styles.requestHeader}>
                    <View style={styles.requestIconContainer}>
                      <Ionicons name="arrow-down-circle" size={24} color="#00F5FF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.requestType, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        DEPOSIT REQUEST
                      </Text>
                      <Text style={[styles.requestAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        ₹{req.amount}
                      </Text>
                    </View>
                    <View style={styles.pendingBadge}>
                      <Text style={styles.pendingBadgeText}>PENDING</Text>
                    </View>
                  </View>
                  <StatusTimeline status={req.status} type="deposit" />
                  <View style={styles.requestDetails}>
                    <Text style={styles.requestUtr}>UTR: {req.utr_number}</Text>
                    <Text style={styles.requestDate}>
                      {new Date(req.created_at).toLocaleString()}
                    </Text>
                  </View>
                </BlurView>
              </View>
            ))}
            {pendingRequests.withdrawals.map((req: any) => (
              <View key={req._id} style={styles.requestCard}>
                <BlurView intensity={15} tint="dark" style={styles.requestBlur}>
                  <View style={styles.requestHeader}>
                    <View style={[styles.requestIconContainer, { backgroundColor: 'rgba(255, 0, 110, 0.2)' }]}>
                      <Ionicons name="arrow-up-circle" size={24} color="#FF006E" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.requestType, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        WITHDRAWAL REQUEST
                      </Text>
                      <Text style={[styles.requestAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        ₹{req.amount}
                      </Text>
                      <Text style={styles.requestFee}>Fee: ₹{req.fee?.toFixed(2) || '0.00'}</Text>
                    </View>
                    <View style={[styles.pendingBadge, { backgroundColor: 'rgba(157, 0, 255, 0.2)', borderColor: '#9D00FF' }]}>
                      <Text style={[styles.pendingBadgeText, { color: '#9D00FF' }]}>PENDING</Text>
                    </View>
                  </View>
                  <StatusTimeline status={req.status} type="withdrawal" />
                  <View style={styles.requestDetails}>
                    <Text style={styles.requestUtr}>
                      {req.withdraw_type === 'upi' ? `UPI: ${req.upi_id}` : `Bank: ****${req.account_number?.slice(-4)}`}
                    </Text>
                    <Text style={styles.requestDate}>
                      {new Date(req.created_at).toLocaleString()}
                    </Text>
                  </View>
                </BlurView>
              </View>
            ))}
          </View>
        )}

        {/* Transaction History */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
            /// TRANSACTION HISTORY
          </Text>
          {transactions.length === 0 ? (
            <Text style={styles.emptyText}>No transactions yet</Text>
          ) : (
            transactions.slice(0, 10).map((txn: any, idx) => {
              const isCredit = ['deposit', 'win_credit'].includes(txn.type);
              const iconName = txn.type === 'deposit'
                ? 'arrow-down-circle'
                : txn.type === 'withdrawal'
                  ? 'arrow-up-circle'
                  : txn.type === 'win_credit'
                    ? 'trophy'
                    : 'game-controller';
              const color = isCredit ? '#00F5FF' : '#FF006E';

              return (
                <View key={idx} style={styles.txnCard}>
                  <BlurView intensity={10} tint="dark" style={styles.txnBlur}>
                    <View style={styles.txnContent}>
                      <Ionicons name={iconName} size={20} color={color} />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.txnType, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                          {txn.type.replace('_', ' ').toUpperCase()}
                        </Text>
                        <Text style={styles.txnDate}>
                          {new Date(txn.created_at).toLocaleDateString()}
                        </Text>
                      </View>
                      <Text style={[styles.txnAmount, { color }]}> {isCredit ? '+' : '-'}₹{txn.amount}</Text>
                    </View>
                  </BlurView>
                </View>
              );
            })
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Deposit Modal */}
      <Modal visible={depositModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <BlurView intensity={30} tint="dark" style={styles.modalBlur}>
            <View style={styles.modalContent}>
              <LinearGradient
                colors={['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.3)']}
                style={styles.modalGradient}
              >
                <Text style={[styles.modalTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                  ADD MONEY
                </Text>

                {upiSettings.upi_id ? (
                  <>
                    <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                      PAY TO THIS UPI ID:
                    </Text>
                    <TouchableOpacity 
                      style={[styles.upiBox, copied && styles.upiBoxCopied]}
                      onPress={() => copyToClipboard(upiSettings.upi_id)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.upiId, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                        {upiSettings.upi_id}
                      </Text>
                      <View style={styles.copyButton}>
                        <Ionicons 
                          name={copied ? "checkmark-circle" : "copy-outline"} 
                          size={24} 
                          color={copied ? "#50C878" : "#FFD700"} 
                        />
                        <Text style={[styles.copyText, copied && styles.copyTextSuccess]}>
                          {copied ? 'COPIED!' : 'TAP TO COPY'}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {upiSettings.upi_qr_base64 && (
                      <View style={styles.qrSection}>
                        <Text style={[styles.qrLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                          OR SCAN QR CODE:
                        </Text>
                        <View style={styles.qrContainer}>
                          <Image 
                            source={{ uri: `data:image/png;base64,${upiSettings.upi_qr_base64}` }}
                            style={styles.qrImage}
                            resizeMode="contain"
                          />
                        </View>
                      </View>
                    )}

                    <View style={styles.instructionBox}>
                      <Ionicons name="information-circle" size={20} color="#D4AF37" />
                      <Text style={styles.instructionText}>
                        1. Copy UPI ID or scan QR{'\n'}
                        2. Pay using any UPI app{'\n'}
                        3. Note down the UTR/Transaction ID{'\n'}
                        4. Enter details below to submit request
                      </Text>
                    </View>

                    <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                      ENTER AMOUNT (MIN ₹300):
                    </Text>
                    <TextInput
                      style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                      value={depositAmount}
                      onChangeText={setDepositAmount}
                      keyboardType="number-pad"
                      placeholder="300"
                      placeholderTextColor="rgba(0, 245, 255, 0.3)"
                    />

                    <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                      ENTER UTR NUMBER:
                    </Text>
                    <TextInput
                      style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                      value={utrNumber}
                      onChangeText={setUtrNumber}
                      placeholder="UTR/Transaction ID"
                      placeholderTextColor="rgba(0, 245, 255, 0.3)"
                    />

                    <TouchableOpacity style={styles.submitButton} onPress={submitDeposit}>
                      <LinearGradient
                        colors={['#FFD700', '#D4AF37']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.submitGradient}
                      >
                        <Text style={[styles.submitText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                          SUBMIT REQUEST
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </>
                ) : (
                  <View style={styles.noUpiContainer}>
                    <Ionicons name="warning" size={48} color="#FF006E" />
                    <Text style={styles.errorText}>Admin UPI not configured yet!</Text>
                    <Text style={styles.errorSubText}>Please contact support or try again later.</Text>
                  </View>
                )}

                <TouchableOpacity style={styles.closeButton} onPress={() => setDepositModal(false)}>
                  <Text style={[styles.closeText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>CLOSE</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          </BlurView>
        </View>
      </Modal>

      {/* Withdraw Modal */}
      <Modal visible={withdrawModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <BlurView intensity={30} tint="dark" style={styles.modalBlur}>
            <ScrollView style={styles.modalScroll}>
              <View style={styles.modalContent}>
                <LinearGradient
                  colors={['rgba(255, 0, 110, 0.3)', 'rgba(157, 0, 255, 0.3)']}
                  style={styles.modalGradient}
                >
                  <Text style={[styles.modalTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                    WITHDRAW MONEY
                  </Text>

                  <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                    AMOUNT (MIN ₹300 + 3% FEE):
                  </Text>
                  <TextInput
                    style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                    value={withdrawAmount}
                    onChangeText={setWithdrawAmount}
                    keyboardType="number-pad"
                    placeholder="300"
                    placeholderTextColor="rgba(0, 245, 255, 0.3)"
                  />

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
                      <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        UPI ID:
                      </Text>
                      <TextInput
                        style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                        value={upiId}
                        onChangeText={setUpiId}
                        placeholder="yourname@upi"
                        placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      />
                    </>
                  ) : (
                    <>
                      <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        ACCOUNT HOLDER NAME:
                      </Text>
                      <TextInput
                        style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                        value={accountHolderName}
                        onChangeText={setAccountHolderName}
                        placeholder="Full Name"
                        placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      />

                      <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        ACCOUNT NUMBER:
                      </Text>
                      <TextInput
                        style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                        value={accountNumber}
                        onChangeText={setAccountNumber}
                        keyboardType="number-pad"
                        placeholder="123456789"
                        placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      />

                      <Text style={[styles.modalLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        IFSC CODE:
                      </Text>
                      <TextInput
                        style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                        value={ifscCode}
                        onChangeText={setIfscCode}
                        placeholder="SBIN0001234"
                        placeholderTextColor="rgba(0, 245, 255, 0.3)"
                      />
                    </>
                  )}

                  <TouchableOpacity 
                    style={styles.saveCheckbox}
                    onPress={() => setSaveDetails(!saveDetails)}
                  >
                    <Ionicons 
                      name={saveDetails ? "checkbox" : "square-outline"} 
                      size={20} 
                      color="#00F5FF" 
                    />
                    <Text style={[styles.saveText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
                      Save details for future
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.submitButton} onPress={submitWithdraw}>
                    <LinearGradient
                      colors={['#FF006E', '#9D00FF']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.submitGradient}
                    >
                      <Text style={[styles.submitText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        SUBMIT REQUEST
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.closeButton} onPress={() => setWithdrawModal(false)}>
                    <Text style={[styles.closeText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>CLOSE</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            </ScrollView>
          </BlurView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(212, 175, 55, 0.3)' },
  backButton: { padding: 8 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#FFD700', letterSpacing: 2 },
  placeholder: { width: 40 },
  scrollView: { flex: 1 },
  balanceCardContainer: { margin: 16, borderRadius: 12, overflow: 'hidden' },
  balanceCard: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.5)' },
  balanceGradient: { padding: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { fontSize: 11, color: '#D4AF37', marginBottom: 8, letterSpacing: 2 },
  balanceAmount: { fontSize: 36, fontWeight: 'bold', color: '#FFD700', textShadowColor: '#FFD700', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 15 },
  balanceDiamond: { width: 50, height: 50, backgroundColor: 'rgba(212, 175, 55, 0.3)', borderWidth: 2, borderColor: '#D4AF37', borderRadius: 8, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  diamondIcon: { fontSize: 24, color: '#FFD700', transform: [{ rotate: '-45deg' }] },
  actionsContainer: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 24 },
  actionButton: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  actionGradient: { padding: 16, alignItems: 'center', gap: 8 },
  actionText: { fontSize: 12, color: '#000', letterSpacing: 1 },
  section: { paddingHorizontal: 16, marginBottom: 24 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 14, color: '#FFD700', letterSpacing: 2 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(80, 200, 120, 0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#50C878' },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#50C878', marginRight: 6 },
  liveText: { fontSize: 10, color: '#50C878', fontWeight: 'bold', letterSpacing: 1 },
  requestCard: { marginBottom: 12, borderRadius: 12, overflow: 'hidden' },
  requestBlur: { borderRadius: 12, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.3)', padding: 16 },
  requestHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  requestIconContainer: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255, 215, 0, 0.2)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  requestType: { fontSize: 12, color: '#999', letterSpacing: 1 },
  requestAmount: { fontSize: 20, color: '#FFD700', marginTop: 2 },
  requestFee: { fontSize: 10, color: '#666', marginTop: 2 },
  pendingBadge: { backgroundColor: 'rgba(255, 191, 0, 0.2)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: '#FFBF00' },
  pendingBadgeText: { fontSize: 10, color: '#FFBF00', fontWeight: 'bold', letterSpacing: 1 },
  requestDetails: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.1)' },
  requestUtr: { fontSize: 11, color: '#888' },
  requestDate: { fontSize: 10, color: '#555' },
  txnCard: { marginBottom: 8, borderRadius: 8, overflow: 'hidden' },
  txnBlur: { borderRadius: 8, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.3)' },
  txnContent: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  txnType: { fontSize: 12, color: '#FFFDD0', marginBottom: 2 },
  txnDate: { fontSize: 10, color: '#666' },
  txnAmount: { fontSize: 14, fontWeight: 'bold' },
  emptyText: { color: '#666', textAlign: 'center', marginTop: 20 },
  modalOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.9)' },
  modalBlur: { flex: 1, justifyContent: 'center', padding: 16 },
  modalScroll: { flex: 1 },
  modalContent: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.5)' },
  modalGradient: { padding: 20 },
  modalTitle: { fontSize: 20, color: '#FFD700', marginBottom: 20, textAlign: 'center', letterSpacing: 2 },
  modalLabel: { fontSize: 12, color: '#D4AF37', marginBottom: 8, marginTop: 12 },
  upiBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(26, 26, 26, 0.8)', padding: 16, borderRadius: 12, borderWidth: 2, borderColor: '#FFD700', marginBottom: 12 },
  upiBoxCopied: { borderColor: '#50C878', backgroundColor: 'rgba(80, 200, 120, 0.1)' },
  upiId: { fontSize: 14, color: '#FFD700', flex: 1 },
  copyButton: { alignItems: 'center', marginLeft: 12 },
  copyText: { fontSize: 8, color: '#D4AF37', marginTop: 4, letterSpacing: 1 },
  copyTextSuccess: { color: '#50C878' },
  qrSection: { marginVertical: 16 },
  qrLabel: { fontSize: 12, color: '#D4AF37', marginBottom: 12, textAlign: 'center' },
  qrContainer: { alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12, alignSelf: 'center' },
  qrImage: { width: 180, height: 180 },
  instructionBox: { flexDirection: 'row', backgroundColor: 'rgba(212, 175, 55, 0.1)', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.3)', marginVertical: 16 },
  instructionText: { fontSize: 11, color: '#D4AF37', marginLeft: 12, flex: 1, lineHeight: 18 },
  noUpiContainer: { alignItems: 'center', paddingVertical: 32 },
  errorSubText: { color: '#666', fontSize: 12, marginTop: 8 },
  input: { backgroundColor: 'rgba(26, 26, 26, 0.8)', borderWidth: 1, borderColor: '#FFD700', borderRadius: 8, padding: 12, color: '#FFD700', fontSize: 14 },
  typeSelector: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  typeButton: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#555', alignItems: 'center' },
  typeButtonActive: { borderColor: '#FFD700', backgroundColor: 'rgba(255, 215, 0, 0.1)' },
  typeText: { fontSize: 12, color: '#D4AF37' },
  saveCheckbox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  saveText: { fontSize: 12, color: '#999' },
  submitButton: { marginTop: 20, borderRadius: 8, overflow: 'hidden' },
  submitGradient: { padding: 14, alignItems: 'center' },
  submitText: { fontSize: 14, color: '#000', letterSpacing: 1 },
  closeButton: { marginTop: 12, padding: 12, alignItems: 'center' },
  closeText: { fontSize: 12, color: '#888' },
  errorText: { color: '#E0115F', textAlign: 'center', marginVertical: 12, fontSize: 14 },
});
