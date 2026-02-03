import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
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

  // Quantity states - default to 0
  const [qtySingleA, setQtySingleA] = useState(0);
  const [qtySingleB, setQtySingleB] = useState(0);
  const [qtySingleC, setQtySingleC] = useState(0);
  const [qtyDoubleAB, setQtyDoubleAB] = useState(0);
  const [qtyDoubleBC, setQtyDoubleBC] = useState(0);
  const [qtyDoubleAC, setQtyDoubleAC] = useState(0);
  const [qtyTripleABC, setQtyTripleABC] = useState(0);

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
                  quantity: item.quantity,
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

  const totalCartAmount = cart.reduce((sum, item) => sum + item.totalAmount, 0);

  const renderBetRow = (
    label: string,
    value: string,
    setValue: (val: string) => void,
    quantity: number,
    setQuantity: (val: number) => void,
    maxDigits: number,
    betType: 'single' | 'double' | 'triple',
    position: string,
    color: string
  ) => (
    <View style={styles.betCard}>
      {/* Badge and Label */}
      <View style={styles.betCardHeader}>
        <View style={[styles.positionBadge, { backgroundColor: color }]}>
          <Text style={styles.positionText}>{label}</Text>
        </View>
        <Text style={styles.betTypeLabel}>
          {betType === 'single' ? '₹11 → ₹100' : betType === 'double' ? '₹12 → ₹1K' : '₹22 → ₹10K'}
        </Text>
      </View>

      {/* Big Number Input */}
      <TextInput
        style={styles.numberInputLarge}
        value={value}
        onChangeText={(text) => {
          const cleaned = text.replace(/[^0-9]/g, '');
          if (cleaned.length <= maxDigits) {
            setValue(cleaned);
          }
        }}
        keyboardType="number-pad"
        maxLength={maxDigits}
        placeholder={'Tap to enter ' + '-'.repeat(maxDigits)}
        placeholderTextColor="#666"
      />

      {/* Quantity and Add Button Row */}
      <View style={styles.betCardFooter}>
        <View style={styles.qtySection}>
          <Text style={styles.qtyLabel}>Qty:</Text>
          <View style={styles.qtyControlLarge}>
            <TouchableOpacity
              style={styles.qtyButtonLarge}
              onPress={() => {
                if (quantity > 0) setQuantity(quantity - 1);
              }}
            >
              <Ionicons name="remove" size={20} color="#fff" />
            </TouchableOpacity>
            
            <TextInput
              style={styles.qtyInputLarge}
              value={quantity === 0 ? '' : quantity.toString()}
              onChangeText={(text) => {
                const num = parseInt(text.replace(/[^0-9]/g, '')) || 0;
                if (num >= 0 && num <= 100) {
                  setQuantity(num);
                }
              }}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0"
              placeholderTextColor="#666"
            />
            
            <TouchableOpacity
              style={styles.qtyButtonLarge}
              onPress={() => {
                if (quantity < 100) setQuantity(quantity + 1);
              }}
            >
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.addButtonLarge, quantity === 0 && styles.addButtonDisabled]}
          onPress={() => {
            if (quantity === 0) {
              Alert.alert('Select Quantity', 'Please select quantity first');
              return;
            }
            addToCart(position, betType, value, quantity);
            setValue('');
            setQuantity(0);
          }}
          disabled={quantity === 0}
        >
          <Ionicons name="add-circle" size={20} color="#fff" />
          <Text style={styles.addButtonTextLarge}>Add to Cart</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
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
            {renderBetRow('A', singleA, setSingleA, qtySingleA, setQtySingleA, 1, 'single', 'singleA', '#8B5CF6')}
            {renderBetRow('B', singleB, setSingleB, qtySingleB, setQtySingleB, 1, 'single', 'singleB', '#A78BFA')}
            {renderBetRow('C', singleC, setSingleC, qtySingleC, setQtySingleC, 1, 'single', 'singleC', '#C4B5FD')}
          </View>

          {/* DOUBLE DIGIT */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>DOUBLE DIGIT</Text>
              <Text style={styles.sectionPayout}>₹12 → ₹1,000</Text>
            </View>
            {renderBetRow('AB', doubleAB, setDoubleAB, qtyDoubleAB, setQtyDoubleAB, 2, 'double', 'doubleAB', '#8B5CF6')}
            {renderBetRow('BC', doubleBC, setDoubleBC, qtyDoubleBC, setQtyDoubleBC, 2, 'double', 'doubleBC', '#A78BFA')}
            {renderBetRow('AC', doubleAC, setDoubleAC, qtyDoubleAC, setQtyDoubleAC, 2, 'double', 'doubleAC', '#C4B5FD')}
          </View>

          {/* TRIPLE DIGIT */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>TRIPLE DIGIT</Text>
              <Text style={styles.sectionPayout}>₹22 → ₹10,000</Text>
            </View>
            <Text style={styles.sectionNote}>+ BC match: ₹500</Text>
            {renderBetRow('ABC', tripleABC, setTripleABC, qtyTripleABC, setQtyTripleABC, 3, 'triple', 'tripleABC', '#FFD700')}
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
      </KeyboardAvoidingView>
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
    marginBottom: 16,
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
  betCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  betCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  positionBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  betTypeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  numberInputLarge: {
    backgroundColor: '#0a0a0a',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#8B5CF6',
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 16,
    minHeight: 72,
  },
  betCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtySection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
  },
  qtyControlLarge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: '#8B5CF6',
    gap: 8,
  },
  qtyButtonLarge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInputLarge: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    minHeight: 40,
  },
  addButtonLarge: {
    flexDirection: 'row',
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
  },
  addButtonDisabled: {
    backgroundColor: '#555',
    opacity: 0.5,
  },
  addButtonTextLarge: {
    fontSize: 15,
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
});
