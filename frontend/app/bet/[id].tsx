import React, { useState, useEffect, useRef } from 'react';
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
  Animated,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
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
  const [confirmModal, setConfirmModal] = useState(false);

  const [singleA, setSingleA] = useState('');
  const [singleB, setSingleB] = useState('');
  const [singleC, setSingleC] = useState('');
  const [doubleAB, setDoubleAB] = useState('');
  const [doubleBC, setDoubleBC] = useState('');
  const [doubleAC, setDoubleAC] = useState('');
  const [tripleABC, setTripleABC] = useState('');

  const [qtySingleA, setQtySingleA] = useState(0);
  const [qtySingleB, setQtySingleB] = useState(0);
  const [qtySingleC, setQtySingleC] = useState(0);
  const [qtyDoubleAB, setQtyDoubleAB] = useState(0);
  const [qtyDoubleBC, setQtyDoubleBC] = useState(0);
  const [qtyDoubleAC, setQtyDoubleAC] = useState(0);
  const [qtyTripleABC, setQtyTripleABC] = useState(0);

  // Validation error states
  const [errorDoubleAB, setErrorDoubleAB] = useState('');
  const [errorDoubleBC, setErrorDoubleBC] = useState('');
  const [errorDoubleAC, setErrorDoubleAC] = useState('');
  const [errorTripleABC, setErrorTripleABC] = useState('');
  const [errorSingleA, setErrorSingleA] = useState('');
  const [errorSingleB, setErrorSingleB] = useState('');
  const [errorSingleC, setErrorSingleC] = useState('');

  const glowAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2000, useNativeDriver: false }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2000, useNativeDriver: false }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(scanAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const glowIntensity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  const scanPosition = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 300] });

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
      setTimeRemaining('BETTING CLOSED');
      return;
    }
    
    const hrs = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    setTimeRemaining(`${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
  };

  const validateSingle = (value: string): boolean => {
    if (!value) {
      return true; // Allow empty (user hasn't typed yet)
    }
    if (!/^[0-9]$/.test(value)) {
      return false;
    }
    return true;
  };

  const validateDouble = (value: string, setError: (msg: string) => void): boolean => {
    if (!value) {
      setError('Enter 2 digits!');
      return false;
    }
    if (value.length !== 2) {
      setError('Must be exactly 2 digits (00-99)');
      return false;
    }
    setError('');
    return true;
  };

  const validateTriple = (value: string): boolean => {
    if (!value) {
      setErrorTripleABC('Enter 3 digits!');
      return false;
    }
    if (value.length !== 3) {
      setErrorTripleABC('Must be exactly 3 digits (000-999)');
      return false;
    }
    setErrorTripleABC('');
    return true;
  };

  const addToCart = (position: string, betType: 'single' | 'double' | 'triple', numbers: string, quantity: number) => {
    if (!numbers) {
      Alert.alert('Error', 'Please enter numbers');
      return;
    }

    // Validation for single digit
    if (betType === 'single') {
      if (!/^[0-9]$/.test(numbers)) {
        if (position === 'singleA') setErrorSingleA('Must be 0-9');
        if (position === 'singleB') setErrorSingleB('Must be 0-9');
        if (position === 'singleC') setErrorSingleC('Must be 0-9');
        return;
      }
      // Clear any previous error
      if (position === 'singleA') setErrorSingleA('');
      if (position === 'singleB') setErrorSingleB('');
      if (position === 'singleC') setErrorSingleC('');
    }

    // Validation for double
    if (betType === 'double') {
      let errorSetter = setErrorDoubleAB;
      if (position === 'doubleBC') errorSetter = setErrorDoubleBC;
      if (position === 'doubleAC') errorSetter = setErrorDoubleAC;
      
      if (!validateDouble(numbers, errorSetter)) {
        return;
      }
    }

    // Validation for triple
    if (betType === 'triple' && !validateTriple(numbers)) {
      return;
    }

    if (quantity === 0) {
      Alert.alert('Error', 'Please enter quantity');
      return;
    }

    const betAmounts = { single: 11, double: 12, triple: 22 };
    const potentialWins = { single: 100, double: 1000, triple: position === 'tripleABC' ? 10000 : 500 };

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

  const placeAllBets = () => {
    if (cart.length === 0) {
      Alert.alert('Empty Cart', 'Please add bets to cart first');
      return;
    }

    const totalCost = cart.reduce((sum, item) => sum + item.totalAmount, 0);

    if (balance < totalCost) {
      Alert.alert('Insufficient Balance', `You need ₹${totalCost} but have ₹${balance.toFixed(2)}`);
      return;
    }

    setConfirmModal(true);
  };

  const submitBets = async () => {
    const cartSnapshot = [...cart];
    const totalCost = cartSnapshot.reduce((sum, item) => sum + item.totalAmount, 0);
    const totalPotential = cartSnapshot.reduce((sum, item) => sum + item.potentialWin, 0);
    setLoading(true);
    try {
      for (const item of cartSnapshot) {
        await api.post('/bets/place', {
          lottery_id: id,
          bet_type: item.betType,
          numbers: item.numbers,
          quantity: item.quantity,
        });
      }

      setCart([]);
      setConfirmModal(false);
      const receiptPayload = {
        gameName: gameName || 'TRIPLE WIN',
        placedAt: new Date().toISOString(),
        betCount: cartSnapshot.length,
        totalAmount: totalCost,
        potentialWin: totalPotential,
        bets: cartSnapshot.map((item) => ({
          position: item.position,
          betType: item.betType,
          numbers: item.numbers,
          quantity: item.quantity,
          totalAmount: item.totalAmount,
          potentialWin: item.potentialWin,
        })),
      };
      const encoded = encodeURIComponent(JSON.stringify(receiptPayload));
      router.replace({ pathname: '/bet-receipt', params: { data: encoded } });
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to place bets');
    } finally {
      setLoading(false);
    }
  };

  const totalCartAmount = cart.reduce((sum, item) => sum + item.totalAmount, 0);
  const totalPotentialWin = cart.reduce((sum, item) => sum + item.potentialWin, 0);

  const renderBetRow = (
    label: string,
    value: string,
    setValue: (val: string) => void,
    quantity: number,
    setQuantity: (val: number) => void,
    maxDigits: number,
    betType: 'single' | 'double' | 'triple',
    position: string,
    isTriple: boolean = false,
    error: string = '',
    creativeLabelTop: string,
    creativeLabelBottom: string
  ) => (
    <View style={styles.betCard}>
      <BlurView intensity={isTriple ? 25 : 15} tint="dark" style={styles.betBlur}>
        <LinearGradient
          colors={isTriple 
            ? ['rgba(80, 200, 120, 0.3)', 'rgba(212, 175, 55, 0.3)']
            : ['rgba(212, 175, 55, 0.2)', 'rgba(183, 110, 121, 0.2)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.betGradient}
        >
          <View style={styles.betHeader}>
            <View style={styles.betLabelContainer}>
              <Text style={[styles.betLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                [{label}]
              </Text>
              <Text style={[styles.betPayout, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
                {betType === 'single' ? '₹11→₹100' : betType === 'double' ? '₹12→₹1K' : '₹22→₹10K'}
              </Text>
            </View>
            {isTriple && (
              <View style={styles.premiumBadge}>
                <Text style={[styles.premiumText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                  HIGH STAKES
                </Text>
              </View>
            )}
          </View>

          {/* Creative Label */}
          <Text style={[styles.creativeLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
            {creativeLabelTop}
          </Text>

          <View style={styles.numberInputContainer}>
            {isTriple && (
              <Animated.View style={[styles.scanLine, { transform: [{ translateX: scanPosition }] }]} />
            )}
            <Animated.View style={{ opacity: glowIntensity }}>
              <TextInput
                style={[
                  styles.numberInput,
                  isTriple && styles.numberInputPremium,
                  error ? styles.numberInputError : null,
                  fontsLoaded && { fontFamily: 'Orbitron-Bold' }
                ]}
                value={value}
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^0-9]/g, '');
                  if (cleaned.length <= maxDigits) {
                    setValue(cleaned);
                    // Clear error when user types
                    if (betType === 'double' && position === 'doubleAB') setErrorDoubleAB('');
                    if (betType === 'double' && position === 'doubleBC') setErrorDoubleBC('');
                    if (betType === 'double' && position === 'doubleAC') setErrorDoubleAC('');
                    if (betType === 'triple') setErrorTripleABC('');
                  }
                }}
                keyboardType="number-pad"
                maxLength={maxDigits}
                placeholder={'_'.repeat(maxDigits)}
                placeholderTextColor="rgba(255, 215, 0, 0.3)"
              />
            </Animated.View>
          </View>

          {/* Error Message */}
          {error && (
            <Text style={styles.errorText}>⚠️ {error}</Text>
          )}

          {/* Creative Bottom Label */}
          <Text style={[styles.creativeLabelSmall, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
            {creativeLabelBottom}
          </Text>

          <View style={styles.betFooter}>
            <View style={styles.qtyContainer}>
              <Text style={[styles.qtyLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>QTY</Text>
              <View style={styles.qtyControls}>
                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => { if (quantity > 0) setQuantity(quantity - 1); }}
                >
                  <Ionicons name="remove" size={16} color="#FFD700" />
                </TouchableOpacity>
                
                <TextInput
                  style={[styles.qtyInput, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}
                  value={quantity === 0 ? '' : quantity.toString()}
                  onChangeText={(text) => {
                    const num = parseInt(text.replace(/[^0-9]/g, '')) || 0;
                    if (num >= 0 && num <= 999) setQuantity(num);
                  }}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="0"
                  placeholderTextColor="rgba(255, 215, 0, 0.3)"
                />
                
                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => { if (quantity < 999) setQuantity(quantity + 1); }}
                >
                  <Ionicons name="add" size={16} color="#FFD700" />
                </TouchableOpacity>
              </View>
            </View>

            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  if (quantity === 0) {
                    Alert.alert('Error', 'Please enter quantity');
                    return;
                  }
                  addToCart(position, betType, value, quantity);
                  setValue('');
                  setQuantity(0);
                }}
              >
                <LinearGradient
                  colors={['#FFD700', '#D4AF37', '#50C878']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.addButtonGradient}
                >
                  <Text style={[styles.addButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>ADD</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </LinearGradient>
      </BlurView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <LinearGradient
          colors={['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.3)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFD700" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
              {gameName.toUpperCase()}
            </Text>
            <View style={styles.timerContainer}>
              <View style={styles.timerDot} />
              <Text style={[styles.timer, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                {timeRemaining || 'LOADING...'}
              </Text>
            </View>
          </View>
          <View style={styles.placeholder} />
        </LinearGradient>

        <ScrollView style={styles.scrollView}>
          <View style={styles.balanceCardContainer}>
            <BlurView intensity={20} tint="dark" style={styles.balanceCard}>
              <LinearGradient
                colors={['rgba(255, 215, 0, 0.2)', 'rgba(212, 175, 55, 0.2)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.balanceGradient}
              >
                <Text style={[styles.balanceLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>BALANCE</Text>
                <Animated.Text style={[
                  styles.balanceAmount, 
                  fontsLoaded && { fontFamily: 'Orbitron-Bold' },
                  { opacity: glowIntensity }
                ]}>
                  ₹{balance.toFixed(2)}
                </Animated.Text>
              </LinearGradient>
            </BlurView>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// SINGLE DIGIT
              </Text>
              <View style={styles.scanLine2} />
            </View>
            {renderBetRow('A', singleA, setSingleA, qtySingleA, setQtySingleA, 1, 'single', 'singleA', false, '', 'PICK YOUR LUCKY DIGIT ⚡', 'Choose 0-9')}
            {renderBetRow('B', singleB, setSingleB, qtySingleB, setQtySingleB, 1, 'single', 'singleB', false, '', 'PICK YOUR LUCKY DIGIT ⚡', 'Choose 0-9')}
            {renderBetRow('C', singleC, setSingleC, qtySingleC, setQtySingleC, 1, 'single', 'singleC', false, '', 'PICK YOUR LUCKY DIGIT ⚡', 'Choose 0-9')}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// DOUBLE DIGIT
              </Text>
              <View style={styles.scanLine2} />
            </View>
            {renderBetRow('AB', doubleAB, setDoubleAB, qtyDoubleAB, setQtyDoubleAB, 2, 'double', 'doubleAB', false, errorDoubleAB, 'SELECT 2-DIGIT COMBO ⚡', 'Enter 00-99 only')}
            {renderBetRow('BC', doubleBC, setDoubleBC, qtyDoubleBC, setQtyDoubleBC, 2, 'double', 'doubleBC', false, errorDoubleBC, 'SELECT 2-DIGIT COMBO ⚡', 'Enter 00-99 only')}
            {renderBetRow('AC', doubleAC, setDoubleAC, qtyDoubleAC, setQtyDoubleAC, 2, 'double', 'doubleAC', false, errorDoubleAC, 'SELECT 2-DIGIT COMBO ⚡', 'Enter 00-99 only')}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// TRIPLE DIGIT - HIGH STAKES
              </Text>
              <View style={[styles.scanLineThick, { backgroundColor: '#FF006E' }]} />
            </View>
            <Text style={[styles.sectionNote, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
              ⚡ BC MATCH BONUS: ₹500 | JACKPOT: ₹10,000
            </Text>
            {renderBetRow('ABC', tripleABC, setTripleABC, qtyTripleABC, setQtyTripleABC, 3, 'triple', 'tripleABC', true, errorTripleABC, 'JACKPOT NUMBER 💎 3-DIGITS ⚡', 'Enter 000-999 only')}
          </View>

          <View style={{ height: cart.length > 0 ? 180 : 60 }} />
        </ScrollView>

        {cart.length > 0 && (
          <View style={styles.cartFooter}>
            <BlurView intensity={30} tint="dark" style={styles.cartBlur}>
              <LinearGradient
                colors={['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.3)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.cartGradient}
              >
                <ScrollView horizontal style={styles.cartItems} showsHorizontalScrollIndicator={false}>
                  {cart.map((item) => (
                    <View key={item.id} style={styles.cartItem}>
                      <Text style={[styles.cartItemText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
                        {item.position.toUpperCase()}: {item.numbers} x{item.quantity}
                      </Text>
                      <TouchableOpacity onPress={() => removeFromCart(item.id)}>
                        <Ionicons name="close-circle" size={18} color="#E0115F" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
                <View style={styles.cartSummary}>
                  <View>
                    <Text style={[styles.cartTotal, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
                      {cart.length} BETS
                    </Text>
                    <Text style={[styles.cartTotalAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                      ₹{totalCartAmount}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.placeAllButton}
                    onPress={placeAllBets}
                    disabled={loading}
                  >
                    <LinearGradient
                      colors={['#FFD700', '#D4AF37']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.placeAllGradient}
                    >
                      <Text style={[styles.placeAllButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        {loading ? 'PLACING...' : 'EXECUTE'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </BlurView>
          </View>
        )}

        <Modal visible={confirmModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <LinearGradient
                colors={['rgba(157, 0, 255, 0.4)', 'rgba(255, 0, 110, 0.4)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.modalHeader}
              >
                <Text style={[styles.modalTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>CONFIRM BETS</Text>
                <TouchableOpacity onPress={() => setConfirmModal(false)}>
                  <Ionicons name="close" size={22} color="#FFD700" />
                </TouchableOpacity>
              </LinearGradient>

              <ScrollView style={styles.modalBody}>
                <View style={styles.modalSummary}>
                  <Text style={styles.modalLabel}>GAME</Text>
                  <Text style={[styles.modalValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{gameName || 'TRIPLE WIN'}</Text>
                </View>

                <View style={styles.modalStatsRow}>
                  <View style={styles.modalStatCard}>
                    <Text style={styles.modalStatLabel}>BETS</Text>
                    <Text style={[styles.modalStatValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{cart.length}</Text>
                  </View>
                  <View style={styles.modalStatCard}>
                    <Text style={styles.modalStatLabel}>TOTAL</Text>
                    <Text style={[styles.modalStatValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{totalCartAmount}</Text>
                  </View>
                </View>

                <View style={styles.modalList}>
                  {cart.map((item) => (
                    <View key={item.id} style={styles.modalItem}>
                      <View>
                        <Text style={[styles.modalItemText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                          {item.position.toUpperCase()} • {item.numbers} x{item.quantity}
                        </Text>
                        <Text style={styles.modalItemSub}>{item.betType.toUpperCase()} BET</Text>
                      </View>
                      <Text style={[styles.modalItemAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{item.totalAmount}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.modalTotals}>
                  <View style={styles.modalTotalRow}>
                    <Text style={styles.modalTotalLabel}>POTENTIAL WIN</Text>
                    <Text style={[styles.modalTotalValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{totalPotentialWin}</Text>
                  </View>
                  <View style={styles.modalTotalRow}>
                    <Text style={styles.modalTotalLabel}>BALANCE AFTER</Text>
                    <Text style={[styles.modalTotalValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{(balance - totalCartAmount).toFixed(2)}</Text>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancel} onPress={() => setConfirmModal(false)} disabled={loading}>
                  <Text style={[styles.modalCancelText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>CANCEL</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalConfirm, loading && styles.modalConfirmDisabled]} onPress={submitBets} disabled={loading}>
                  <LinearGradient
                    colors={['#FFD700', '#D4AF37']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modalConfirmGradient}
                  >
                    <Text style={[styles.modalConfirmText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{loading ? 'PLACING...' : 'CONFIRM'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(212, 175, 55, 0.3)' },
  backButton: { padding: 8 },
  headerCenter: { flex: 1, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#FFD700', letterSpacing: 2, textShadowColor: '#FFD700', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
  timerContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  timerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#50C878', shadowColor: '#50C878', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 5 },
  timer: { fontSize: 12, color: '#50C878', letterSpacing: 1 },
  placeholder: { width: 40 },
  scrollView: { flex: 1 },
  balanceCardContainer: { margin: 16, borderRadius: 12, overflow: 'hidden' },
  balanceCard: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.3)' },
  balanceGradient: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { fontSize: 11, color: '#888', letterSpacing: 1 },
  balanceAmount: { fontSize: 24, fontWeight: 'bold', color: '#FFD700', textShadowColor: '#FFD700', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
  section: { marginBottom: 24, paddingHorizontal: 16 },
  sectionHeader: { marginBottom: 12 },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#D4AF37', letterSpacing: 2, marginBottom: 8 },
  scanLine2: { height: 1, backgroundColor: '#D4AF37', opacity: 0.3 },
  scanLineThick: { height: 2, backgroundColor: '#FFD700', opacity: 0.6 },
  sectionNote: { fontSize: 11, color: '#D4AF37', marginBottom: 12, letterSpacing: 1 },
  betCard: { marginBottom: 12, borderRadius: 12, overflow: 'hidden' },
  betBlur: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.5)' },
  betGradient: { padding: 14 },
  betHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  betLabelContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  betLabel: { fontSize: 16, fontWeight: 'bold', color: '#FFD700', letterSpacing: 2 },
  betPayout: { fontSize: 11, color: '#D4AF37' },
  premiumBadge: { backgroundColor: 'rgba(80, 200, 120, 0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, borderWidth: 1, borderColor: '#50C878' },
  premiumText: { fontSize: 9, color: '#50C878', letterSpacing: 1 },
  creativeLabel: { fontSize: 12, color: '#D4AF37', marginBottom: 6, letterSpacing: 1 },
  creativeLabelSmall: { fontSize: 10, color: '#666', marginTop: 4, marginBottom: 8 },
  numberInputContainer: { position: 'relative', marginBottom: 4, overflow: 'hidden', borderRadius: 6 },
  scanLine: { position: 'absolute', top: 0, left: 0, width: 4, height: '100%', backgroundColor: '#FFD700', shadowColor: '#FFD700', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1, shadowRadius: 10, zIndex: 10 },
  numberInput: { backgroundColor: 'rgba(26, 26, 26, 0.8)', paddingVertical: 12, paddingHorizontal: 12, borderRadius: 6, borderWidth: 2, borderColor: '#FFD700', fontSize: 24, fontWeight: 'bold', color: '#FFD700', textAlign: 'center', letterSpacing: 8, shadowColor: '#FFD700', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 12 },
  numberInputPremium: { borderWidth: 3, borderColor: '#50C878', backgroundColor: 'rgba(80, 200, 120, 0.1)', shadowColor: '#50C878', shadowRadius: 20 },
  numberInputError: { borderColor: '#E0115F', borderWidth: 2, backgroundColor: 'rgba(224, 17, 95, 0.15)' },
  errorText: { fontSize: 11, color: '#E0115F', marginTop: 4, marginBottom: 4 },
  betFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  qtyContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyLabel: { fontSize: 11, color: '#888', letterSpacing: 1 },
  qtyControls: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(26, 26, 26, 0.8)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.3)', paddingHorizontal: 4, paddingVertical: 4 },
  qtyButton: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  qtyInput: { fontSize: 14, fontWeight: 'bold', color: '#FFD700', textAlign: 'center', width: 35, paddingHorizontal: 2 },
  addButton: { borderRadius: 8, overflow: 'hidden', shadowColor: '#FFD700', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 15 },
  addButtonGradient: { paddingVertical: 12, paddingHorizontal: 20 },
  addButtonText: { fontSize: 14, fontWeight: 'bold', color: '#000', letterSpacing: 1.5 },
  cartFooter: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  cartBlur: { borderTopWidth: 1, borderTopColor: 'rgba(212, 175, 55, 0.5)' },
  cartGradient: { paddingTop: 8 },
  cartItems: { maxHeight: 60, paddingHorizontal: 16 },
  cartItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(26, 26, 26, 0.8)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginRight: 8, gap: 8, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.5)' },
  cartItemText: { fontSize: 10, color: '#FFD700', letterSpacing: 1 },
  cartSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  cartTotal: { fontSize: 10, color: '#888', letterSpacing: 1 },
  cartTotalAmount: { fontSize: 20, fontWeight: 'bold', color: '#FFD700', letterSpacing: 1, textShadowColor: '#FFD700', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
  placeAllButton: { borderRadius: 8, overflow: 'hidden' },
  placeAllGradient: { paddingVertical: 12, paddingHorizontal: 24 },
  placeAllButtonText: { fontSize: 14, fontWeight: 'bold', color: '#000', letterSpacing: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#0D0D0D', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%', borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.2)' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  modalTitle: { fontSize: 16, color: '#FFD700', letterSpacing: 1 },
  modalBody: { padding: 16 },
  modalSummary: { marginBottom: 12 },
  modalLabel: { fontSize: 10, color: '#D4AF37', letterSpacing: 1 },
  modalValue: { fontSize: 16, color: '#FFFDD0', marginTop: 6 },
  modalStatsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  modalStatCard: { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.3)', padding: 12, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalStatLabel: { fontSize: 10, color: '#888', letterSpacing: 1 },
  modalStatValue: { fontSize: 14, color: '#FFD700', marginTop: 6 },
  modalList: { gap: 8 },
  modalItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.4)', backgroundColor: 'rgba(0,0,0,0.45)' },
  modalItemText: { fontSize: 12, color: '#FFFDD0' },
  modalItemSub: { fontSize: 10, color: '#888', marginTop: 4 },
  modalItemAmount: { fontSize: 12, color: '#FFD700' },
  modalTotals: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', gap: 8 },
  modalTotalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  modalTotalLabel: { fontSize: 10, color: '#999', letterSpacing: 1 },
  modalTotalValue: { fontSize: 12, color: '#FFD700' },
  modalActions: { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  modalCancel: { flex: 1, borderWidth: 1, borderColor: '#E0115F', borderRadius: 8, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  modalCancelText: { fontSize: 12, color: '#E0115F', letterSpacing: 1 },
  modalConfirm: { flex: 1, borderRadius: 8, overflow: 'hidden' },
  modalConfirmGradient: { paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  modalConfirmText: { fontSize: 12, color: '#000', letterSpacing: 1 },
  modalConfirmDisabled: { opacity: 0.6 },
});
