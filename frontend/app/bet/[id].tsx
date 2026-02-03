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
import useCustomFonts from '../../hooks/useFonts';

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
  const fontsLoaded = useCustomFonts();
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

  if (!fontsLoaded) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: '#DAA520', fontSize: 18 }}>Loading...</Text>
      </View>
    );
  }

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
    position: string
  ) => (
    <View style={styles.betCard}>
      {/* Header */}
      <View style={styles.betCardHeader}>
        <View style={styles.labelContainer}>
          <Text style={styles.positionLabel}>{label}</Text>
          <Text style={styles.betPayout}>
            {betType === 'single' ? '₹11 → ₹100' : betType === 'double' ? '₹12 → ₹1K' : '₹22 → ₹10K'}
          </Text>
        </View>
      </View>

      {/* Number Input */}
      <TextInput
        style={styles.numberInput}
        value={value}
        onChangeText={(text) => {
          const cleaned = text.replace(/[^0-9]/g, '');
          if (cleaned.length <= maxDigits) {
            setValue(cleaned);
          }
        }}
        keyboardType="number-pad"
        maxLength={maxDigits}
        placeholder={'-'.repeat(maxDigits)}
        placeholderTextColor="#555"
      />

      {/* Footer with Quantity and Add Button */}
      <View style={styles.betCardFooter}>
        <View style={styles.qtyContainer}>
          <Text style={styles.qtyLabel}>Qty:</Text>
          <View style={styles.qtyControls}>
            <TouchableOpacity
              style={styles.qtyButton}
              onPress={() => {
                if (quantity > 1) setQuantity(quantity - 1);
              }}
            >
              <Ionicons name="remove" size={16} color="#DAA520" />
            </TouchableOpacity>
            
            <Text style={styles.qtyValue}>{quantity}</Text>
            
            <TouchableOpacity
              style={styles.qtyButton}
              onPress={() => {
                if (quantity < 100) setQuantity(quantity + 1);
              }}
            >
              <Ionicons name="add" size={16} color="#DAA520" />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            addToCart(position, betType, value, quantity);
            setValue('');
            setQuantity(1);
          }}
        >
          <Text style={styles.addButtonText}>ADD TO CART</Text>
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#DAA520" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.title}>{gameName}</Text>
            <View style={styles.timerContainer}>
              <Ionicons name="time-outline" size={14} color="#DAA520" />
              <Text style={styles.timer}>{timeRemaining || 'Loading...'}</Text>
            </View>
          </View>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.scrollView}>
          {/* Balance Card */}
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Balance</Text>
            <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
          </View>

          {/* SINGLE DIGIT */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>SINGLE DIGIT</Text>
            </View>
            {renderBetRow('A', singleA, setSingleA, qtySingleA, setQtySingleA, 1, 'single', 'singleA')}
            {renderBetRow('B', singleB, setSingleB, qtySingleB, setQtySingleB, 1, 'single', 'singleB')}
            {renderBetRow('C', singleC, setSingleC, qtySingleC, setQtySingleC, 1, 'single', 'singleC')}
          </View>

          {/* DOUBLE DIGIT */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>DOUBLE DIGIT</Text>
            </View>
            {renderBetRow('AB', doubleAB, setDoubleAB, qtyDoubleAB, setQtyDoubleAB, 2, 'double', 'doubleAB')}
            {renderBetRow('BC', doubleBC, setDoubleBC, qtyDoubleBC, setQtyDoubleBC, 2, 'double', 'doubleBC')}
            {renderBetRow('AC', doubleAC, setDoubleAC, qtyDoubleAC, setQtyDoubleAC, 2, 'double', 'doubleAC')}
          </View>

          {/* TRIPLE DIGIT */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>TRIPLE DIGIT</Text>
            </View>
            <Text style={styles.sectionNote}>+ BC match: ₹500 bonus</Text>
            {renderBetRow('ABC', tripleABC, setTripleABC, qtyTripleABC, setQtyTripleABC, 3, 'triple', 'tripleABC')}
          </View>

          <View style={{ height: cart.length > 0 ? 180 : 60 }} />
        </ScrollView>

        {/* Cart Footer */}
        {cart.length > 0 && (
          <View style={styles.cartFooter}>
            <ScrollView horizontal style={styles.cartItems} showsHorizontalScrollIndicator={false}>
              {cart.map((item) => (
                <View key={item.id} style={styles.cartItem}>
                  <Text style={styles.cartItemText}>
                    {item.position.toUpperCase()}: {item.numbers} x{item.quantity}
                  </Text>
                  <TouchableOpacity onPress={() => removeFromCart(item.id)}>
                    <Ionicons name="close-circle" size={18} color="#991B1B" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <View style={styles.cartSummary}>
              <View>
                <Text style={styles.cartTotal}>{cart.length} bet(s)</Text>
                <Text style={styles.cartTotalAmount}>₹{totalCartAmount}</Text>
              </View>
              <TouchableOpacity
                style={[styles.placeAllButton, loading && styles.placeAllButtonDisabled]}
                onPress={placeAllBets}
                disabled={loading}
              >
                <Text style={styles.placeAllButtonText}>
                  {loading ? 'PLACING...' : 'PLACE ALL BETS'}
                </Text>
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
    backgroundColor: '#0B0B0F',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#DAA520',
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
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    letterSpacing: 1,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  timer: {
    fontSize: 13,
    fontFamily: 'WorkSans-Bold',
    color: '#DAA520',
    letterSpacing: 0.5,
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  balanceCard: {
    backgroundColor: '#0B0B0F',
    margin: 16,
    padding: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#DAA520',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 12,
    fontFamily: 'WorkSans-Regular',
    color: '#999',
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    letterSpacing: 1,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    letterSpacing: 1.5,
  },
  sectionNote: {
    fontSize: 11,
    fontFamily: 'WorkSans-Regular',
    color: '#991B1B',
    marginBottom: 12,
  },
  betCard: {
    backgroundColor: '#0B0B0F',
    borderRadius: 4,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DAA520',
  },
  betCardHeader: {
    marginBottom: 12,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  positionLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    letterSpacing: 2,
  },
  betPayout: {
    fontSize: 12,
    fontFamily: 'WorkSans-Bold',
    color: '#999',
  },
  numberInput: {
    backgroundColor: '#000',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#DAA520',
    fontSize: 28,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 12,
  },
  betCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyLabel: {
    fontSize: 12,
    fontFamily: 'WorkSans-Bold',
    color: '#999',
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#DAA520',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  qtyButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: {
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'WorkSans-Bold',
    color: '#DAA520',
    minWidth: 32,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: 'transparent',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#DAA520',
  },
  addButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'WorkSans-Bold',
    color: '#DAA520',
    letterSpacing: 1,
  },
  cartFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0B0B0F',
    borderTopWidth: 1,
    borderTopColor: '#DAA520',
    paddingTop: 8,
  },
  cartItems: {
    maxHeight: 60,
    paddingHorizontal: 16,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 4,
    marginRight: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#DAA520',
  },
  cartItemText: {
    fontSize: 11,
    fontFamily: 'WorkSans-Regular',
    color: '#DAA520',
  },
  cartSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  cartTotal: {
    fontSize: 11,
    fontFamily: 'WorkSans-Regular',
    color: '#999',
  },
  cartTotalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    letterSpacing: 1,
  },
  placeAllButton: {
    backgroundColor: '#DAA520',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 4,
  },
  placeAllButtonDisabled: {
    opacity: 0.5,
  },
  placeAllButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#0B0B0F',
    letterSpacing: 1,
  },
});
