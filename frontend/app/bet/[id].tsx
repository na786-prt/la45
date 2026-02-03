import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';

interface CartItem {
  id: string;
  betType: 'single' | 'double' | 'triple';
  position: string;
  numbers: string;
  quantity: number;
  betAmount: number;
  totalAmount: number;
  potentialWin: number;
}

interface BetInput {
  position: string;
  value: string;
  maxDigits: number;
}

export default function BetScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [balance, setBalance] = useState(0);
  const [gameName, setGameName] = useState('');
  const [cutoffTime, setCutoffTime] = useState('');
  const [timeRemaining, setTimeRemaining] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Input states
  const [singleA, setSingleA] = useState('');
  const [singleB, setSingleB] = useState('');
  const [singleC, setSingleC] = useState('');
  const [doubleAB, setDoubleAB] = useState('');
  const [doubleBC, setDoubleBC] = useState('');
  const [doubleAC, setDoubleAC] = useState('');
  const [tripleABC, setTripleABC] = useState('');

  // Quantity states
  const [qtySingleA, setQtySingleA] = useState(1);
  const [qtySingleB, setQtySingleB] = useState(1);
  const [qtySingleC, setQtySingleC] = useState(1);
  const [qtyDoubleAB, setQtyDoubleAB] = useState(1);
  const [qtyDoubleBC, setQtyDoubleBC] = useState(1);
  const [qtyDoubleAC, setQtyDoubleAC] = useState(1);
  const [qtyTripleABC, setQtyTripleABC] = useState(1);

  // Modal state
  const [showKeypad, setShowKeypad] = useState(false);
  const [currentInput, setCurrentInput] = useState<BetInput | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      updateTimeRemaining();
    }, 1000);
    return () => clearInterval(timer);
  }, [cutoffTime]);

  const loadData = async () => {
    try {
      const [balanceRes, gamesRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/games/active'),
      ]);
      setBalance(balanceRes.data.balance);
      
      const game = gamesRes.data.find((g: any) => g._id === id);
      if (game) {
        setGameName(game.name);
        setCutoffTime(game.cutoff_time);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const updateTimeRemaining = () => {
    if (!cutoffTime) return;
    
    const now = new Date();
    const [hours, minutes] = cutoffTime.split(':').map(Number);
    const cutoff = new Date();
    cutoff.setHours(hours, minutes, 0, 0);
    
    const diff = cutoff.getTime() - now.getTime();
    if (diff <= 0) {
      setTimeRemaining('Betting Closed');
      return;
    }
    
    const hrs = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    setTimeRemaining(`${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
  };

  const openKeypad = (position: string, currentValue: string, maxDigits: number) => {
    setCurrentInput({ position, value: currentValue, maxDigits });
    setShowKeypad(true);
  };

  const handleKeypadInput = (digit: string) => {
    if (!currentInput) return;
    
    const newValue = currentInput.value + digit;
    if (newValue.length <= currentInput.maxDigits) {
      setCurrentInput({ ...currentInput, value: newValue });
    }
  };

  const handleKeypadBackspace = () => {
    if (!currentInput) return;
    setCurrentInput({ ...currentInput, value: currentInput.value.slice(0, -1) });
  };

  const handleKeypadDone = () => {
    if (!currentInput) return;
    
    const { position, value } = currentInput;
    
    switch (position) {
      case 'singleA': setSingleA(value); break;
      case 'singleB': setSingleB(value); break;
      case 'singleC': setSingleC(value); break;
      case 'doubleAB': setDoubleAB(value); break;
      case 'doubleBC': setDoubleBC(value); break;
      case 'doubleAC': setDoubleAC(value); break;
      case 'tripleABC': setTripleABC(value); break;
    }
    
    setShowKeypad(false);
    setCurrentInput(null);
  };

  const adjustQuantity = (position: string, delta: number) => {
    const adjust = (current: number) => Math.max(1, Math.min(100, current + delta));
    
    switch (position) {
      case 'singleA': setQtySingleA(adjust(qtySingleA)); break;
      case 'singleB': setQtySingleB(adjust(qtySingleB)); break;
      case 'singleC': setQtySingleC(adjust(qtySingleC)); break;
      case 'doubleAB': setQtyDoubleAB(adjust(qtyDoubleAB)); break;
      case 'doubleBC': setQtyDoubleBC(adjust(qtyDoubleBC)); break;
      case 'doubleAC': setQtyDoubleAC(adjust(qtyDoubleAC)); break;
      case 'tripleABC': setQtyTripleABC(adjust(qtyTripleABC)); break;
    }
  };

  const addToCart = (position: string, betType: 'single' | 'double' | 'triple', numbers: string, quantity: number) => {
    if (!numbers) {
      Alert.alert('Error', 'Please enter numbers');
      return;
    }

    const betAmounts = { single: 11, double: 12, triple: 22 };
    const potentialWins = { 
      single: 100, 
      double: 1000, 
      triple: position === 'tripleABC' ? 10000 : 500 
    };

    const betAmount = betAmounts[betType];
    const totalAmount = betAmount * quantity;
    const potentialWin = potentialWins[betType] * quantity;

    const cartItem: CartItem = {
      id: Date.now().toString(),
      betType,
      position,
      numbers,
      quantity,
      betAmount,
      totalAmount,
      potentialWin,
    };

    setCart([...cart, cartItem]);
    Alert.alert('Added!', `${position.toUpperCase()}: ${numbers} x${quantity} added to cart`);
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const placeAllBets = async () => {
    if (cart.length === 0) {
      Alert.alert('Empty Cart', 'Please add bets to cart first');
      return;
    }

    const totalCost = cart.reduce((sum, item) => sum + item.totalAmount, 0);
    
    if (balance < totalCost) {
      Alert.alert('Insufficient Balance', `You need ₹${totalCost} but have ₹${balance.toFixed(2)}`);
      return;
    }

    Alert.alert(
      'Confirm Bets',
      `Place ${cart.length} bet(s) for total ₹${totalCost}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setLoading(true);
            try {
              for (const item of cart) {
                await api.post('/bets/place', {
                  lottery_id: id,
                  bet_type: item.betType,
                  numbers: item.numbers,
                });
              }
              
              Alert.alert('Success!', `All ${cart.length} bets placed successfully!`, [
                { text: 'OK', onPress: () => router.back() }
              ]);
              setCart([]);
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.detail || 'Failed to place bets');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const renderBetRow = (
    label: string,
    position: string,
    value: string,
    quantity: number,
    maxDigits: number,
    betType: 'single' | 'double' | 'triple',
    color: string
  ) => (
    <View style={styles.betRow}>
      <View style={[styles.positionBadge, { backgroundColor: color }]}>
        <Text style={styles.positionText}>{label}</Text>
      </View>
      
      <TouchableOpacity
        style={styles.numberInput}
        onPress={() => openKeypad(position, value, maxDigits)}
      >
        <Text style={styles.numberInputText}>{value || '-'.repeat(maxDigits)}</Text>
      </TouchableOpacity>

      <View style={styles.qtyControl}>
        <TouchableOpacity
          style={styles.qtyButton}
          onPress={() => adjustQuantity(position, -1)}
        >
          <Ionicons name="remove" size={16} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.qtyText}>{quantity}</Text>
        <TouchableOpacity
          style={styles.qtyButton}
          onPress={() => adjustQuantity(position, 1)}
        >
          <Ionicons name="add" size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => addToCart(position, betType, value, quantity)}
      >
        <Text style={styles.addButtonText}>Add</Text>
      </TouchableOpacity>
    </View>
  );

  const totalCartAmount = cart.reduce((sum, item) => sum + item.totalAmount, 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{gameName}</Text>
          <Text style={styles.timer}>⏱ {timeRemaining || 'Loading...'}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Balance</Text>
          <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
        </View>

        {/* SINGLE DIGIT */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>SINGLE DIGIT</Text>
            <Text style={styles.sectionPayout}>₹11 → ₹100</Text>
          </View>
          {renderBetRow('A', 'singleA', singleA, qtySingleA, 1, 'single', '#8B5CF6')}
          {renderBetRow('B', 'singleB', singleB, qtySingleB, 1, 'single', '#A78BFA')}
          {renderBetRow('C', 'singleC', singleC, qtySingleC, 1, 'single', '#C4B5FD')}
        </View>

        {/* DOUBLE DIGIT */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>DOUBLE DIGIT</Text>
            <Text style={styles.sectionPayout}>₹12 → ₹1,000</Text>
          </View>
          {renderBetRow('AB', 'doubleAB', doubleAB, qtyDoubleAB, 2, 'double', '#8B5CF6')}
          {renderBetRow('BC', 'doubleBC', doubleBC, qtyDoubleBC, 2, 'double', '#A78BFA')}
          {renderBetRow('AC', 'doubleAC', doubleAC, qtyDoubleAC, 2, 'double', '#C4B5FD')}
        </View>

        {/* TRIPLE DIGIT */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>TRIPLE DIGIT</Text>
            <Text style={styles.sectionPayout}>₹22 → ₹10,000</Text>
          </View>
          <Text style={styles.sectionNote}>+ BC match: ₹500</Text>
          {renderBetRow('ABC', 'tripleABC', tripleABC, qtyTripleABC, 3, 'triple', '#FFD700')}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Cart Footer */}
      {cart.length > 0 && (
        <View style={styles.cartFooter}>
          <ScrollView horizontal style={styles.cartItems} showsHorizontalScrollIndicator={false}>
            {cart.map((item) => (
              <View key={item.id} style={styles.cartItem}>
                <Text style={styles.cartItemText}>{item.position.toUpperCase()}: {item.numbers} x{item.quantity}</Text>
                <TouchableOpacity onPress={() => removeFromCart(item.id)}>
                  <Ionicons name="close-circle" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
          <View style={styles.cartSummary}>
            <Text style={styles.cartTotal}>{cart.length} bet(s) | Total: ₹{totalCartAmount}</Text>
            <TouchableOpacity
              style={[styles.placeAllButton, loading && styles.placeAllButtonDisabled]}
              onPress={placeAllBets}
              disabled={loading}
            >
              <Text style={styles.placeAllButtonText}>{loading ? 'Placing...' : 'Place All Bets'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Keypad Modal */}
      <Modal visible={showKeypad} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.keypadContainer}>
            <View style={styles.keypadHeader}>
              <Text style={styles.keypadTitle}>Enter {currentInput?.position.toUpperCase()}</Text>
              <TouchableOpacity onPress={() => setShowKeypad(false)}>
                <Ionicons name="close" size={28} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.keypadDisplay}>
              <Text style={styles.keypadDisplayText}>
                {currentInput?.value || '-'.repeat(currentInput?.maxDigits || 1)}
              </Text>
            </View>

            <View style={styles.keypadGrid}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
                <TouchableOpacity
                  key={digit}
                  style={styles.keypadButton}
                  onPress={() => handleKeypadInput(digit)}
                >
                  <Text style={styles.keypadButtonText}>{digit}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[styles.keypadButton, styles.keypadBackspace]}
                onPress={handleKeypadBackspace}
              >
                <Ionicons name="backspace" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.keypadButton, styles.keypadDone]}
                onPress={handleKeypadDone}
              >
                <Text style={styles.keypadButtonText}>✓</Text>
              </TouchableOpacity>
            </View>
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
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  timer: {
    fontSize: 14,
    color: '#8B5CF6',
    marginTop: 4,
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  balanceCard: {
    backgroundColor: '#1a1a1a',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#999',
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  sectionPayout: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
  },
  sectionNote: {
    fontSize: 12,
    color: '#F59E0B',
    marginBottom: 12,
  },
  betRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  positionBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  numberInput: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#8B5CF6',
  },
  numberInputText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    letterSpacing: 4,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 4,
  },
  qtyButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginHorizontal: 8,
    minWidth: 24,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  cartFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1a1a1a',
    borderTopWidth: 2,
    borderTopColor: '#FFD700',
    paddingTop: 8,
  },
  cartItems: {
    maxHeight: 60,
    paddingHorizontal: 16,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a0a0a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    gap: 8,
  },
  cartItemText: {
    fontSize: 12,
    color: '#fff',
  },
  cartSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  cartTotal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  placeAllButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  placeAllButtonDisabled: {
    opacity: 0.5,
  },
  placeAllButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0a0a0a',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'flex-end',
  },
  keypadContainer: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  keypadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  keypadTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  keypadDisplay: {
    padding: 32,
    alignItems: 'center',
  },
  keypadDisplayText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 12,
  },
  keypadGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  keypadButton: {
    width: '30%',
    aspectRatio: 1.5,
    backgroundColor: '#333',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keypadBackspace: {
    backgroundColor: '#EF4444',
  },
  keypadDone: {
    backgroundColor: '#10B981',
  },
  keypadButtonText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
});
