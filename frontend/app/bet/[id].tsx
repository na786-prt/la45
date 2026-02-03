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

  // Input states
  const [singleA, setSingleA] = useState('');
  const [singleB, setSingleB] = useState('');
  const [singleC, setSingleC] = useState('');
  const [doubleAB, setDoubleAB] = useState('');
  const [doubleBC, setDoubleBC] = useState('');
  const [doubleAC, setDoubleAC] = useState('');
  const [tripleABC, setTripleABC] = useState('');

  // Quantity states - DEFAULT TO 0
  const [qtySingleA, setQtySingleA] = useState(0);
  const [qtySingleB, setQtySingleB] = useState(0);
  const [qtySingleC, setQtySingleC] = useState(0);
  const [qtyDoubleAB, setQtyDoubleAB] = useState(0);
  const [qtyDoubleBC, setQtyDoubleBC] = useState(0);
  const [qtyDoubleAC, setQtyDoubleAC] = useState(0);
  const [qtyTripleABC, setQtyTripleABC] = useState(0);

  // Neon breathing animation
  const glowAnim = useRef(new Animated.Value(0)).current;
  // Pulsing button animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  // Scanning animation for triple digit
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Breathing animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2000, useNativeDriver: false }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2000, useNativeDriver: false }),
      ])
    ).start();

    // Pulsing button animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    // Scanning animation (horizontal scan line)
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(scanAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const glowIntensity = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });\n  const scanPosition = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 300] });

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
    setTimeRemaining(`${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);\n  };

  const addToCart = (position: string, betType: 'single' | 'double' | 'triple', numbers: string, quantity: number) => {
    if (!numbers) {
      Alert.alert('Error', 'Please enter numbers');
      return;
    }

    if (quantity === 0) {
      Alert.alert('Error', 'Please enter quantity');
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
    isTriple: boolean = false
  ) => (
    <View style={styles.betCard}>
      <BlurView intensity={isTriple ? 25 : 15} tint=\"dark\" style={styles.betBlur}>
        <LinearGradient
          colors={isTriple 
            ? ['rgba(255, 0, 110, 0.3)', 'rgba(157, 0, 255, 0.3)']
            : ['rgba(157, 0, 255, 0.2)', 'rgba(255, 0, 110, 0.2)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.betGradient}
        >
          {/* Header */}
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

          {/* Number Input with Scanning Animation for Triple */}
          <View style={styles.numberInputContainer}>
            {isTriple && (
              <Animated.View 
                style={[
                  styles.scanLine,
                  { transform: [{ translateX: scanPosition }] }
                ]}
              />
            )}
            <Animated.View style={{ opacity: glowIntensity }}>
              <TextInput
                style={[
                  styles.numberInput,
                  isTriple && styles.numberInputPremium,
                  fontsLoaded && { fontFamily: 'Orbitron-Bold' }
                ]}
                value={value}
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^0-9]/g, '');
                  if (cleaned.length <= maxDigits) {
                    setValue(cleaned);
                  }
                }}
                keyboardType=\"number-pad\"
                maxLength={maxDigits}
                placeholder={'_'.repeat(maxDigits)}
                placeholderTextColor=\"rgba(0, 245, 255, 0.3)\"
              />
            </Animated.View>
          </View>

          {/* Quantity and Pulsing ADD Button */}
          <View style={styles.betFooter}>
            <View style={styles.qtyContainer}>
              <Text style={[styles.qtyLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
                QTY
              </Text>
              <View style={styles.qtyControls}>
                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => {
                    if (quantity > 0) setQuantity(quantity - 1);
                  }}
                >
                  <Ionicons name=\"remove\" size={16} color=\"#00F5FF\" />
                </TouchableOpacity>
                
                {/* Editable Quantity Input */}
                <TextInput
                  style={[styles.qtyInput, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}
                  value={quantity === 0 ? '' : quantity.toString()}
                  onChangeText={(text) => {
                    const num = parseInt(text.replace(/[^0-9]/g, '')) || 0;
                    if (num >= 0 && num <= 999) {
                      setQuantity(num);
                    }
                  }}
                  keyboardType=\"number-pad\"
                  maxLength={3}
                  placeholder=\"0\"
                  placeholderTextColor=\"rgba(0, 245, 255, 0.3)\"
                />
                
                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => {
                    if (quantity < 999) setQuantity(quantity + 1);
                  }}
                >
                  <Ionicons name=\"add\" size={16} color=\"#00F5FF\" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Pulsing Neon Gradient ADD Button */}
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
                  colors={['#FF006E', '#9D00FF', '#00F5FF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.addButtonGradient}
                >
                  <Text style={[styles.addButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                    ADD
                  </Text>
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
        {/* Cyberpunk Header */}
        <LinearGradient
          colors={['rgba(157, 0, 255, 0.3)', 'rgba(255, 0, 110, 0.3)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name=\"arrow-back\" size={24} color=\"#00F5FF\" />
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
          {/* Balance Card */}
          <View style={styles.balanceCardContainer}>
            <BlurView intensity={20} tint=\"dark\" style={styles.balanceCard}>
              <LinearGradient
                colors={['rgba(0, 245, 255, 0.2)', 'rgba(157, 0, 255, 0.2)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.balanceGradient}
              >
                <Text style={[styles.balanceLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
                  BALANCE
                </Text>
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

          {/* SINGLE DIGIT */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// SINGLE DIGIT
              </Text>
              <View style={styles.scanLine} />
            </View>
            {renderBetRow('A', singleA, setSingleA, qtySingleA, setQtySingleA, 1, 'single', 'singleA')}
            {renderBetRow('B', singleB, setSingleB, qtySingleB, setQtySingleB, 1, 'single', 'singleB')}
            {renderBetRow('C', singleC, setSingleC, qtySingleC, setQtySingleC, 1, 'single', 'singleC')}
          </View>

          {/* DOUBLE DIGIT */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// DOUBLE DIGIT
              </Text>
              <View style={styles.scanLine} />
            </View>
            {renderBetRow('AB', doubleAB, setDoubleAB, qtyDoubleAB, setQtyDoubleAB, 2, 'double', 'doubleAB')}
            {renderBetRow('BC', doubleBC, setDoubleBC, qtyDoubleBC, setQtyDoubleBC, 2, 'double', 'doubleBC')}
            {renderBetRow('AC', doubleAC, setDoubleAC, qtyDoubleAC, setQtyDoubleAC, 2, 'double', 'doubleAC')}
          </View>

          {/* TRIPLE DIGIT - PREMIUM SECTION */}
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
            {renderBetRow('ABC', tripleABC, setTripleABC, qtyTripleABC, setQtyTripleABC, 3, 'triple', 'tripleABC', true)}
          </View>

          <View style={{ height: cart.length > 0 ? 180 : 60 }} />
        </ScrollView>

        {/* Cyberpunk Cart Footer */}
        {cart.length > 0 && (
          <View style={styles.cartFooter}>
            <BlurView intensity={30} tint=\"dark\" style={styles.cartBlur}>
              <LinearGradient
                colors={['rgba(157, 0, 255, 0.3)', 'rgba(255, 0, 110, 0.3)']}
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
                        <Ionicons name=\"close-circle\" size={18} color=\"#FF006E\" />
                      </TouchableOpacity>
                    </View>
                  ))}\n                </ScrollView>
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
                      colors={['#FF006E', '#9D00FF']}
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 0, 110, 0.3)',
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
    color: '#FF006E',
    letterSpacing: 2,
    textShadowColor: '#FF006E',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  timerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00F5FF',
    shadowColor: '#00F5FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 5,
  },
  timer: {
    fontSize: 12,
    color: '#00F5FF',
    letterSpacing: 1,
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  balanceCardContainer: {
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  balanceCard: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.3)',
  },
  balanceGradient: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 11,
    color: '#666',
    letterSpacing: 1,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00F5FF',
    textShadowColor: '#00F5FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FF006E',
    letterSpacing: 2,
    marginBottom: 8,
  },
  scanLine: {
    height: 1,
    backgroundColor: '#FF006E',
    opacity: 0.3,
  },
  scanLineThick: {
    height: 2,
    backgroundColor: '#FF006E',
    opacity: 0.6,
  },
  sectionNote: {
    fontSize: 11,
    color: '#9D00FF',
    marginBottom: 12,
    letterSpacing: 1,
  },
  betCard: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  betBlur: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.5)',
  },
  betGradient: {
    padding: 16,
  },
  betHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  betLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  betLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00F5FF',
    letterSpacing: 2,
  },
  betPayout: {
    fontSize: 11,
    color: '#9D00FF',
  },
  premiumBadge: {
    backgroundColor: 'rgba(255, 0, 110, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FF006E',
  },
  premiumText: {
    fontSize: 9,
    color: '#FF006E',
    letterSpacing: 1,
  },
  numberInputContainer: {
    position: 'relative',
    marginBottom: 12,
    overflow: 'hidden',
    borderRadius: 8,
  },
  scanLineAnimated: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 4,
    height: '100%',
    backgroundColor: '#00F5FF',
    shadowColor: '#00F5FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    zIndex: 10,
  },
  numberInput: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#00F5FF',
    fontSize: 28,
    fontWeight: 'bold',
    color: '#00F5FF',
    textAlign: 'center',
    letterSpacing: 10,
    shadowColor: '#00F5FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
  },
  numberInputPremium: {
    borderWidth: 3,
    borderColor: '#FF006E',
    backgroundColor: 'rgba(255, 0, 110, 0.1)',
    shadowColor: '#FF006E',
    shadowRadius: 20,
  },
  betFooter: {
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
    fontSize: 11,
    color: '#666',
    letterSpacing: 1,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.3)',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  qtyButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00F5FF',
    textAlign: 'center',
    minWidth: 40,
    paddingHorizontal: 4,
  },
  addButton: {
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#FF006E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
  },
  addButtonGradient: {
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  addButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 2,
  },
  cartFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  cartBlur: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(157, 0, 255, 0.5)',
  },
  cartGradient: {
    paddingTop: 8,
  },
  cartItems: {
    maxHeight: 60,
    paddingHorizontal: 16,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.5)',
  },
  cartItemText: {
    fontSize: 10,
    color: '#00F5FF',
    letterSpacing: 1,
  },
  cartSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  cartTotal: {
    fontSize: 10,
    color: '#666',
    letterSpacing: 1,
  },
  cartTotalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#00F5FF',
    letterSpacing: 1,
    textShadowColor: '#00F5FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  placeAllButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  placeAllGradient: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  placeAllButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 2,
  },
});