import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

interface CartItem {
  id: string;
  betType: string;
  position: string;
  numbers: string;
  quantity: number;
  betAmount: number;
  totalAmount: number;
  potentialWin: number;
}

export default function BetScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [betType, setBetType] = useState<'single' | 'double' | 'triple'>('single');
  const [numbers, setNumbers] = useState('');
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const response = await api.get('/wallet/balance');
      setBalance(response.data.balance);
    } catch (error) {
      console.error('Failed to load balance:', error);
    }
  };

  const getBetAmount = () => {
    return betType === 'single' ? 11 : betType === 'double' ? 12 : 22;
  };

  const getPotentialWin = () => {
    return betType === 'single' ? 100 : betType === 'double' ? 1000 : 10000;
  };

  const handlePlaceBet = async () => {
    const betAmount = getBetAmount();
    
    if (!numbers || numbers.length === 0) {
      Alert.alert('Error', 'Please enter your numbers');
      return;
    }

    if (betType === 'single' && numbers.length !== 1) {
      Alert.alert('Error', 'Please enter exactly 1 digit');
      return;
    }

    if (betType === 'double' && numbers.length !== 2) {
      Alert.alert('Error', 'Please enter exactly 2 digits');
      return;
    }

    if (betType === 'triple' && numbers.length !== 3) {
      Alert.alert('Error', 'Please enter exactly 3 digits');
      return;
    }

    if (!/^\d+$/.test(numbers)) {
      Alert.alert('Error', 'Please enter only digits');
      return;
    }

    if (balance < betAmount) {
      Alert.alert('Insufficient Balance', 'Please add money to your wallet first');
      return;
    }

    Alert.alert(
      'Confirm Bet',
      `Place bet on ${numbers} for ₹${betAmount}?\nPotential Win: ₹${getPotentialWin()}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await api.post('/bets/place', {
                lottery_id: id,
                bet_type: betType,
                numbers: numbers,
              });
              
              if (response.data.success) {
                Alert.alert(
                  'Bet Placed!',
                  `Your bet has been placed successfully.\nNew Balance: ₹${response.data.new_balance}`,
                  [
                    {
                      text: 'OK',
                      onPress: () => router.back(),
                    },
                  ]
                );
              }
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.detail || 'Failed to place bet');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const renderNumberPad = () => {
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
    return (
      <View style={styles.numberPad}>
        {digits.map((digit) => (
          <TouchableOpacity
            key={digit}
            style={styles.numberButton}
            onPress={() => {
              const maxLength = betType === 'single' ? 1 : betType === 'double' ? 2 : 3;
              if (numbers.length < maxLength) {
                setNumbers(numbers + digit);
              }
            }}
          >
            <Text style={styles.numberButtonText}>{digit}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={[styles.numberButton, styles.clearButton]}
          onPress={() => setNumbers('')}
        >
          <Ionicons name="backspace" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Place Your Bet</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Balance */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Available Balance</Text>
          <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
        </View>

        {/* Bet Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Bet Type</Text>
          <View style={styles.betTypeContainer}>
            <TouchableOpacity
              style={[styles.betTypeCard, betType === 'single' && styles.betTypeCardActive]}
              onPress={() => {
                setBetType('single');
                setNumbers('');
              }}
            >
              <Text style={[styles.betTypeTitle, betType === 'single' && styles.betTypeTextActive]}>Single</Text>
              <Text style={[styles.betTypeDesc, betType === 'single' && styles.betTypeTextActive]}>Last Digit (C)</Text>
              <Text style={styles.betTypeAmount}>₹11 → ₹100</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.betTypeCard, betType === 'double' && styles.betTypeCardActive]}
              onPress={() => {
                setBetType('double');
                setNumbers('');
              }}
            >
              <Text style={[styles.betTypeTitle, betType === 'double' && styles.betTypeTextActive]}>Double</Text>
              <Text style={[styles.betTypeDesc, betType === 'double' && styles.betTypeTextActive]}>Last 2 Digits (BC)</Text>
              <Text style={styles.betTypeAmount}>₹12 → ₹1K</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.betTypeCard, betType === 'triple' && styles.betTypeCardActive]}
              onPress={() => {
                setBetType('triple');
                setNumbers('');
              }}
            >
              <Text style={[styles.betTypeTitle, betType === 'triple' && styles.betTypeTextActive]}>Triple</Text>
              <Text style={[styles.betTypeDesc, betType === 'triple' && styles.betTypeTextActive]}>All 3 Digits (ABC)</Text>
              <Text style={styles.betTypeAmount}>₹22 → ₹10K</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Number Input */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Enter Your Numbers</Text>
          <View style={styles.numberDisplay}>
            <Text style={styles.numberDisplayText}>{numbers || '---'}</Text>
          </View>
          <Text style={styles.hint}>
            {betType === 'single' && 'Enter 1 digit (0-9)'}
            {betType === 'double' && 'Enter 2 digits (00-99)'}
            {betType === 'triple' && 'Enter 3 digits (000-999)'}
          </Text>
        </View>

        {/* Number Pad */}
        {renderNumberPad()}

        {/* Bet Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Bet Amount:</Text>
            <Text style={styles.summaryValue}>₹{getBetAmount()}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Potential Win:</Text>
            <Text style={[styles.summaryValue, styles.winAmount]}>₹{getPotentialWin()}</Text>
          </View>
          {betType === 'triple' && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Partial Win (BC):</Text>
              <Text style={[styles.summaryValue, styles.partialWin]}>₹500</Text>
            </View>
          )}
        </View>

        {/* Place Bet Button */}
        <TouchableOpacity
          style={[styles.placeBetButton, loading && styles.placeBetButtonDisabled]}
          onPress={handlePlaceBet}
          disabled={loading}
        >
          <Text style={styles.placeBetButtonText}>{loading ? 'Placing Bet...' : 'Place Bet'}</Text>
        </TouchableOpacity>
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
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  placeholder: {
    width: 40,
  },
  balanceCard: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#999',
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  betTypeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  betTypeCard: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#333',
    alignItems: 'center',
  },
  betTypeCardActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#8B5CF620',
  },
  betTypeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  betTypeDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  betTypeTextActive: {
    color: '#8B5CF6',
  },
  betTypeAmount: {
    fontSize: 14,
    color: '#FFD700',
    marginTop: 8,
    fontWeight: '600',
  },
  numberDisplay: {
    backgroundColor: '#1a1a1a',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#8B5CF6',
  },
  numberDisplayText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 8,
  },
  hint: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
  },
  numberPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  numberButton: {
    width: '30%',
    aspectRatio: 1.5,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButton: {
    backgroundColor: '#EF4444',
  },
  numberButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  summaryCard: {
    backgroundColor: '#1a1a1a',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#999',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  winAmount: {
    color: '#10B981',
  },
  partialWin: {
    color: '#F59E0B',
  },
  placeBetButton: {
    backgroundColor: '#8B5CF6',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  placeBetButtonDisabled: {
    opacity: 0.5,
  },
  placeBetButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
});
