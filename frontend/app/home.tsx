import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../utils/api';
import { useAuthStore } from '../store/authStore';
import useCustomFonts from '../hooks/useFonts';
import InstallPrompt from './components/InstallPrompt';
import { useServiceWorker } from '../hooks/usePWA';

interface Game {
  _id: string;
  name: string;
  result_time: string;
  cutoff_minutes_before: number;
  is_betting_open: boolean;
  cutoff_time: string;
  countdown_seconds?: number;
}

// Skeleton component for loading states
const SkeletonCard = ({ height, width, borderRadius = 8 }: { height: number; width: number; borderRadius?: number }) => {
  const [opacity, setOpacity] = useState(0.3);
  
  useEffect(() => {
    const animation = Animated.timing(
      new Animated.Value(0.3),
      { toValue: 0.7, duration: 800, useNativeDriver: true }
    );
    animation.start();
    return () => animation.stop();
  }, []);
  
  return (
    <Animated.View
      style={[
        { height, width, borderRadius, backgroundColor: '#FFD700' },
        { opacity }
      ]}
    />
  );
};

export default function HomeScreen() {
  const router = useRouter();
  const { isAdmin, clearSession } = useAuthStore();
  const fontsLoaded = useCustomFonts();
  const [games, setGames] = useState<Game[]>([]);
  const [balance, setBalance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [appControl, setAppControl] = useState<any>(null);
  const [timers, setTimers] = useState<{ [key: string]: string }>({});
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Register service worker for PWA
  useServiceWorker();

  useEffect(() => {
    loadData();
    // Show install prompt after 10 seconds on web
    if (Platform.OS === 'web') {
      const timer = setTimeout(() => {
        setShowInstallPrompt(true);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      updateTimers();
    }, 1000);
    return () => clearInterval(interval);
  }, [games]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [gamesRes, balanceRes, controlRes] = await Promise.all([
        api.get('/games/active'),
        api.get('/wallet/balance'),
        api.get('/app-control'),
      ]);
      setGames(gamesRes.data);
      setBalance(balanceRes.data.balance);
      setAppControl(controlRes.data);
    } catch (error: any) {
      console.error('Failed to load data:', error);
      const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to load data. Please try again.';
      Alert.alert('Connection Error', errorMessage, [
        { text: 'Retry', onPress: () => loadData() },
        { text: 'Cancel', style: 'cancel' }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const updateTimers = () => {
    const newTimers: { [key: string]: string } = {};
    
    games.forEach((game) => {
      // Use backend-provided countdown_seconds for accurate countdown
      if (game.countdown_seconds !== undefined) {
        if (game.countdown_seconds <= 0) {
          newTimers[game._id] = 'BETTING CLOSED';
        } else {
          const hrs = Math.floor(game.countdown_seconds / 3600);
          const mins = Math.floor((game.countdown_seconds % 3600) / 60);
          const secs = game.countdown_seconds % 60;
          newTimers[game._id] = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
      } else {
        // Fallback to old logic if countdown_seconds not available
        if (!game.is_betting_open) {
          newTimers[game._id] = 'BETTING CLOSED';
          return;
        }
        
        if (game.cutoff_time) {
          const now = new Date();
          const [hours, minutes] = game.cutoff_time.split(':').map(Number);
          
          const cutoffTime = new Date();
          cutoffTime.setHours(hours, minutes, 0, 0);
          
          if (now < cutoffTime) {
            const diff = cutoffTime.getTime() - now.getTime();
            const hrs = Math.floor(diff / (1000 * 60 * 60));
            const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const secs = Math.floor((diff % (1000 * 60)) / 1000);
            newTimers[game._id] = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
          } else {
            newTimers[game._id] = 'BETTING CLOSED';
          }
        } else {
          newTimers[game._id] = 'LOADING...';
        }
      }
    });
    
    setTimers(newTimers);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleGamePress = (game: Game) => {
    if (appControl?.mode === 'maintenance') {
      Alert.alert('Maintenance', appControl.message || 'App is under maintenance');
      return;
    }
    if (!appControl?.bettingEnabled) {
      Alert.alert('Betting Disabled', 'Betting is currently disabled');
      return;
    }
    if (!game.is_betting_open) {
      Alert.alert('Betting Closed', 'Betting is closed for this draw');
      return;
    }
    router.push(`/bet/${game._id}`);
  };

  const handleQuickBet = () => {
    const openGame = games.find((game) => game.is_betting_open);
    if (!openGame) {
      Alert.alert('No Active Bets', 'No betting open at the moment');
      return;
    }
    handleGamePress(openGame);
  };

  if (appControl?.mode === 'maintenance') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.maintenanceContainer}>
          <Ionicons name="construct" size={64} color="#FFD700" />
          <Text style={[styles.maintenanceTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
            SYSTEM MAINTENANCE
          </Text>
          <Text style={styles.maintenanceText}>{appControl.message}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Cyberpunk Header */}
        <LinearGradient
          colors={['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.3)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <View style={styles.placeholder} />
          
          <Text style={[styles.logo, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
            TRIPLE WIN
          </Text>
          
          <TouchableOpacity style={styles.resultsButton} onPress={() => router.push('/results')}>
            <Ionicons name="trophy-outline" size={24} color="#FFD700" />
          </TouchableOpacity>
        </LinearGradient>

        {/* Glassmorphic Balance Card */}
        <View style={styles.balanceCardContainer}>
          <BlurView intensity={20} tint="dark" style={styles.balanceCard}>
            <LinearGradient
              colors={['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.2)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.balanceGradient}
            >
              <View style={styles.balanceContent}>
                <Text style={[styles.balanceLabel, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                  AVAILABLE BALANCE
                </Text>
                <Text 
                  style={[
                    styles.balanceAmount, 
                    fontsLoaded && { fontFamily: 'Orbitron-Bold' }
                  ]}
                >
                  ₹{balance.toFixed(2)}
                </Text>
              </View>
              <View style={styles.balanceDeco}>
                <View style={styles.hexagon}>
                  <Text style={styles.hexagonText}>◆</Text>
                </View>
              </View>
            </LinearGradient>
          </BlurView>
        </View>

        <ScrollView
          style={styles.scrollView}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              tintColor="#FFD700" 
            />
          }
        >
          {/* Quick Actions */}
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => router.push('/wallet?action=deposit')}
            >
              <BlurView intensity={16} tint="dark" style={styles.quickActionBlur}>
                <LinearGradient
                  colors={['rgba(255, 215, 0, 0.25)', 'rgba(212, 175, 55, 0.25)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.quickActionGradient}
                >
                  <Ionicons name="add-circle" size={18} color="#FFD700" />
                  <Text style={[styles.quickActionText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>ADD</Text>
                </LinearGradient>
              </BlurView>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => router.push('/wallet?action=withdraw')}
            >
              <BlurView intensity={16} tint="dark" style={styles.quickActionBlur}>
                <LinearGradient
                  colors={['rgba(183, 110, 121, 0.25)', 'rgba(212, 175, 55, 0.25)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.quickActionGradient}
                >
                  <Ionicons name="arrow-up-circle" size={18} color="#B76E79" />
                  <Text style={[styles.quickActionText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>WITHDRAW</Text>
                </LinearGradient>
              </BlurView>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={handleQuickBet}
            >
              <BlurView intensity={16} tint="dark" style={styles.quickActionBlur}>
                <LinearGradient
                  colors={['rgba(80, 200, 120, 0.25)', 'rgba(212, 175, 55, 0.25)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.quickActionGradient}
                >
                  <Ionicons name="flash" size={18} color="#50C878" />
                  <Text style={[styles.quickActionText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>BET NOW</Text>
                </LinearGradient>
              </BlurView>
            </TouchableOpacity>
          </View>

          {/* Mission Cards */}
          <View style={styles.missionsHeader}>
            <Text style={[styles.missionsTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
              /// ACTIVE MISSIONS
            </Text>
            <View style={styles.scanLine} />
          </View>

          {isLoading ? (
            // Skeleton loading cards
            Array.from({ length: 4 }).map((_, index) => (
              <View key={index} style={styles.missionCard}>
                <BlurView intensity={15} tint="dark" style={styles.missionBlur}>
                  <LinearGradient
                    colors={['rgba(50, 50, 50, 0.3)', 'rgba(30, 30, 30, 0.3)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.missionGradient}
                  >
                    <View style={styles.missionContent}>
                      <View style={styles.missionLeft}>
                        <View style={styles.missionIcon}>
                          <Text style={styles.missionIconText}>{String(index + 1).padStart(2, '0')}</Text>
                        </View>
                      </View>
                      <View style={styles.missionMain}>
                        <SkeletonCard height={20} width={100} borderRadius={4} />
                        <SkeletonCard height={16} width={60} borderRadius={4} style={{ marginTop: 8 }} />
                        <SkeletonCard height={24} width={120} borderRadius={4} style={{ marginTop: 8 }} />
                      </View>
                      <View style={styles.missionRight}>
                        <SkeletonCard height={24} width={70} borderRadius={4} />
                      </View>
                    </View>
                  </LinearGradient>
                </BlurView>
              </View>
            ))
          ) : (
            games.map((game, index) => {
              const isOpen = game.is_betting_open;
              const countdown = timers[game._id] || 'LOADING...';
              
              return (
                <TouchableOpacity
                key={game._id}
                style={styles.missionCard}
                onPress={() => handleGamePress(game)}
                activeOpacity={0.8}
              >
                <BlurView intensity={15} tint="dark" style={styles.missionBlur}>
                  <LinearGradient
                    colors={isOpen 
                      ? ['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.3)']
                      : ['rgba(50, 50, 50, 0.3)', 'rgba(30, 30, 30, 0.3)']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.missionGradient}
                  >
                    <View style={styles.missionContent}>
                      <View style={styles.missionLeft}>
                        <View style={[styles.missionIcon, isOpen && styles.missionIconActive]}>
                          <Text style={styles.missionIconText}>
                            {String(index + 1).padStart(2, '0')}
                          </Text>
                        </View>
                      </View>
                      
                      <View style={styles.missionMain}>
                        <Text style={[
                          styles.missionName, 
                          fontsLoaded && { fontFamily: 'Orbitron-Bold' }
                        ]}>
                          {game.name.toUpperCase()}
                        </Text>
                        <Text style={[styles.missionTime, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                          RESULT: {game.result_time}
                        </Text>
                        
                        {isOpen && countdown !== 'BETTING CLOSED' && countdown !== 'RESULT DECLARED' && (
                          <View style={styles.countdownContainer}>
                            <View style={styles.countdownDot} />
                            <Text style={[
                              styles.countdownTime, 
                              fontsLoaded && { fontFamily: 'Orbitron-Bold' }
                            ]}>
                              {countdown}
                            </Text>
                          </View>
                        )}
                        
                        {!isOpen && (
                          <Text style={[styles.cutoffText, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                            CUTOFF: {game.cutoff_time}
                          </Text>
                        )}
                      </View>

                      <View style={styles.missionRight}>
                        <View style={[
                          styles.statusBadge, 
                          isOpen ? styles.statusOpen : styles.statusClosed
                        ]}>
                          <Text style={[
                            styles.statusText, 
                            fontsLoaded && { fontFamily: 'Orbitron-Bold' }
                          ]}>
                            {isOpen ? 'ACTIVE' : 'LOCKED'}
                          </Text>
                        </View>
                        <Ionicons 
                          name={isOpen ? "chevron-forward" : "lock-closed-outline"} 
                          size={20} 
                          color={isOpen ? "#FFD700" : "#555"} 
                          style={{ marginTop: 8 }}
                        />
                      </View>
                    </View>
                  </LinearGradient>
                </BlurView>
              </TouchableOpacity>
            )})
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Bottom Nav */}
        <BlurView intensity={30} tint="dark" style={styles.bottomNav}>
          <LinearGradient
            colors={['rgba(212, 175, 55, 0.2)', 'transparent']}
            style={styles.bottomNavGradient}
          >
            <TouchableOpacity style={styles.navItem} onPress={() => {}}>
              <Ionicons name="home" size={24} color="#FFD700" />
              <Text style={[styles.navTextActive, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                HOME
              </Text>
              <View style={styles.navActiveBar} />
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.navItem} onPress={() => router.push('/my-bets')}>
              <Ionicons name="ticket-outline" size={24} color="#888" />
              <Text style={[styles.navText, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                BETS
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.navItem} onPress={() => router.push('/wallet')}>
              <Ionicons name="wallet-outline" size={24} color="#888" />
              <Text style={[styles.navText, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                WALLET
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.navItem} onPress={() => router.push('/settings')}>
              <Ionicons name="person-outline" size={24} color="#888" />
              <Text style={[styles.navText, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                PROFILE
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </BlurView>
      </SafeAreaView>

      {/* PWA Install Prompt */}
      {Platform.OS === 'web' && showInstallPrompt && (
        <InstallPrompt onDismiss={() => setShowInstallPrompt(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  safeArea: {
    flex: 1,
  },
  maintenanceContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  maintenanceTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 16,
    textShadowColor: '#FFD700',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  maintenanceText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.3)',
  },
  menuButton: {
    padding: 8,
  },
  resultsButton: {
    padding: 8,
  },
  logo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 3,
    textShadowColor: '#FFD700',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  addButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  addButtonGradient: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  balanceCardContainer: {
    marginHorizontal: 16,
    marginVertical: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  balanceCard: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.4)',
  },
  balanceGradient: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceContent: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 11,
    color: '#D4AF37',
    marginBottom: 8,
    letterSpacing: 2,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
    textShadowColor: '#FFD700',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  balanceDeco: {
    marginLeft: 16,
  },
  hexagon: {
    width: 50,
    height: 50,
    backgroundColor: 'rgba(212, 175, 55, 0.3)',
    borderWidth: 2,
    borderColor: '#D4AF37',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '45deg' }],
  },
  hexagonText: {
    fontSize: 20,
    color: '#FFD700',
    transform: [{ rotate: '-45deg' }],
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  quickActionCard: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  quickActionBlur: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.25)',
  },
  quickActionGradient: {
    paddingVertical: 10,
    alignItems: 'center',
    gap: 4,
  },
  quickActionText: {
    fontSize: 10,
    color: '#FFFDD0',
    letterSpacing: 1,
  },
  scrollView: {
    flex: 1,
  },
  missionsHeader: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  missionsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFD700',
    letterSpacing: 2,
    marginBottom: 8,
  },
  scanLine: {
    height: 1,
    backgroundColor: '#D4AF37',
    opacity: 0.3,
  },
  missionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  missionBlur: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
  },
  missionGradient: {
    padding: 16,
  },
  missionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  missionLeft: {
    marginRight: 12,
  },
  missionIcon: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#555',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  missionIconActive: {
    borderColor: '#FFD700',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  missionIconText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  missionMain: {
    flex: 1,
  },
  missionName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 4,
    letterSpacing: 1,
  },
  missionTime: {
    fontSize: 12,
    color: '#D4AF37',
    marginBottom: 4,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  countdownDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#50C878',
    marginRight: 8,
    shadowColor: '#50C878',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 5,
  },
  countdownTime: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#50C878',
    letterSpacing: 1,
  },
  cutoffText: {
    fontSize: 11,
    color: '#E0115F',
    marginTop: 4,
  },
  missionRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusOpen: {
    backgroundColor: 'rgba(80, 200, 120, 0.1)',
    borderColor: '#50C878',
    shadowColor: '#50C878',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  statusClosed: {
    backgroundColor: 'rgba(100, 100, 100, 0.1)',
    borderColor: '#555',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#50C878',
    letterSpacing: 1,
  },
  bottomNav: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.3)',
    paddingBottom: 8,
    paddingTop: 8,
  },
  bottomNavGradient: {
    flexDirection: 'row',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    position: 'relative',
  },
  navText: {
    fontSize: 9,
    color: '#666',
    marginTop: 4,
    letterSpacing: 1,
  },
  navTextActive: {
    fontSize: 9,
    color: '#FFD700',
    marginTop: 4,
    letterSpacing: 1,
  },
  navActiveBar: {
    position: 'absolute',
    bottom: 0,
    width: 30,
    height: 2,
    backgroundColor: '#FFD700',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 5,
  },
});
