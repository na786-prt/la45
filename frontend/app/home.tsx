import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../utils/api';
import { useAuthStore } from '../store/authStore';
import useCustomFonts from '../hooks/useFonts';

interface Game {
  _id: string;
  name: string;
  result_time: string;
  cutoff_minutes_before: number;
  is_betting_open: boolean;
  cutoff_time: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const { isAdmin, clearSession } = useAuthStore();
  const fontsLoaded = useCustomFonts();
  const [games, setGames] = useState<Game[]>([]);
  const [balance, setBalance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [appControl, setAppControl] = useState<any>(null);
  const [timers, setTimers] = useState<{ [key: string]: string }>({});

  if (!fontsLoaded) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: '#DAA520', fontSize: 18, fontFamily: 'WorkSans-Regular' }}>Loading...</Text>
      </View>
    );
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      updateTimers();
    }, 1000);
    return () => clearInterval(interval);
  }, [games]);

  const loadData = async () => {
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
    }
  };

  const updateTimers = () => {
    const now = new Date();
    const newTimers: { [key: string]: string } = {};
    
    games.forEach((game) => {
      const [hours, minutes] = game.result_time.split(':').map(Number);
      const resultTime = new Date();
      resultTime.setHours(hours, minutes, 0, 0);
      
      const cutoffTime = new Date(resultTime.getTime() - game.cutoff_minutes_before * 60000);
      
      if (now < cutoffTime) {
        const diff = cutoffTime.getTime() - now.getTime();
        const hrs = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);
        newTimers[game._id] = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      } else if (now < resultTime) {
        newTimers[game._id] = 'Betting Closed';
      } else {
        newTimers[game._id] = 'Result Declared';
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

  if (appControl?.mode === 'maintenance') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.maintenanceContainer}>
          <Ionicons name="construct" size={64} color="#DAA520" />
          <Text style={styles.maintenanceTitle}>Under Maintenance</Text>
          <Text style={styles.maintenanceText}>{appControl.message}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuButton}>
          <Ionicons name="menu" size={28} color="#DAA520" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.logo}>TRIPLE WIN</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/wallet')}>
          <Text style={styles.addButtonText}>ADD ₹</Text>
        </TouchableOpacity>
      </View>

      {/* Balance Card */}
      <View style={styles.balanceCard}>
        <View style={styles.balanceContent}>
          <Text style={styles.balanceLabel}>Available Balance</Text>
          <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
        </View>
        <View style={styles.balanceDiamond}>
          <Text style={styles.diamondIcon}>◆</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            tintColor="#DAA520" 
          />
        }
      >
        {/* Game Cards */}
        {games.map((game, index) => {
          const isOpen = game.is_betting_open;
          const countdown = timers[game._id] || 'Loading...';
          
          return (
            <TouchableOpacity
              key={game._id}
              style={styles.gameCard}
              onPress={() => handleGamePress(game)}
              activeOpacity={0.8}
            >
              <View style={styles.gameCardLeft}>
                <View style={styles.diamondSmall}>
                  <Text style={styles.diamondIconSmall}>◆</Text>
                </View>
              </View>
              
              <View style={styles.gameCardMain}>
                <Text style={styles.gameName}>{game.name}</Text>
                <Text style={styles.gameResultTime}>Result: {game.result_time}</Text>
                
                {isOpen && countdown !== 'Betting Closed' && countdown !== 'Result Declared' && (
                  <View style={styles.countdownContainer}>
                    <Ionicons name="time-outline" size={14} color="#DAA520" />
                    <Text style={styles.countdownTime}>{countdown}</Text>
                  </View>
                )}
                
                {!isOpen && (
                  <Text style={styles.cutoffText}>Cut-Off: {game.cutoff_time}</Text>
                )}
              </View>

              <View style={styles.gameCardRight}>
                <View style={[styles.statusBadge, isOpen ? styles.statusOpen : styles.statusClosed]}>
                  <Text style={styles.statusText}>{isOpen ? 'OPEN' : 'CLOSED'}</Text>
                </View>
                <Ionicons 
                  name={isOpen ? "chevron-forward" : "lock-closed"} 
                  size={20} 
                  color={isOpen ? "#DAA520" : "#666"} 
                  style={{ marginTop: 8 }}
                />
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => {}}>
          <Ionicons name="home" size={24} color="#DAA520" />
          <Text style={styles.navTextActive}>Home</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navItem} onPress={() => router.push('/my-bets')}>
          <Ionicons name="game-controller-outline" size={24} color="#666" />
          <Text style={styles.navText}>Bets</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navItem} onPress={() => router.push('/wallet')}>
          <Ionicons name="wallet-outline" size={24} color="#666" />
          <Text style={styles.navText}>Wallet</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navItem} onPress={() => router.push('/settings')}>
          <Ionicons name="person-outline" size={24} color="#666" />
          <Text style={styles.navText}>More</Text>
        </TouchableOpacity>
      </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0B0F',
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
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    marginTop: 16,
  },
  maintenanceText: {
    fontSize: 16,
    fontFamily: 'WorkSans-Regular',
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
    borderBottomColor: '#DAA520',
    backgroundColor: '#0B0B0F',
  },
  menuButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  logo: {
    fontSize: 22,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    letterSpacing: 2,
  },
  addButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#DAA520',
  },
  addButtonText: {
    color: '#DAA520',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'WorkSans-Bold',
    letterSpacing: 1,
  },
  balanceCard: {
    backgroundColor: '#0B0B0F',
    marginHorizontal: 16,
    marginVertical: 16,
    padding: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DAA520',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceContent: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 12,
    fontFamily: 'WorkSans-Regular',
    color: '#999',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    letterSpacing: 1,
  },
  balanceDiamond: {
    width: 48,
    height: 48,
    backgroundColor: '#991B1B',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DAA520',
  },
  diamondIcon: {
    fontSize: 24,
    color: '#DAA520',
  },
  scrollView: {
    flex: 1,
  },
  gameCard: {
    backgroundColor: '#0B0B0F',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DAA520',
    flexDirection: 'row',
    alignItems: 'center',
  },
  gameCardLeft: {
    marginRight: 12,
  },
  diamondSmall: {
    width: 40,
    height: 40,
    backgroundColor: '#991B1B',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DAA520',
  },
  diamondIconSmall: {
    fontSize: 18,
    color: '#DAA520',
  },
  gameCardMain: {
    flex: 1,
  },
  gameName: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Anton-Regular',
    color: '#DAA520',
    marginBottom: 4,
    letterSpacing: 1,
  },
  gameResultTime: {
    fontSize: 13,
    fontFamily: 'WorkSans-Regular',
    color: '#fff',
    marginBottom: 4,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  countdownTime: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'WorkSans-Bold',
    color: '#DAA520',
    letterSpacing: 1,
  },
  cutoffText: {
    fontSize: 12,
    fontFamily: 'WorkSans-Regular',
    color: '#991B1B',
    marginTop: 4,
  },
  gameCardRight: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusOpen: {
    backgroundColor: 'transparent',
    borderColor: '#DAA520',
  },
  statusClosed: {
    backgroundColor: 'transparent',
    borderColor: '#666',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    fontFamily: 'WorkSans-Bold',
    letterSpacing: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#0B0B0F',
    borderTopWidth: 1,
    borderTopColor: '#DAA520',
    paddingBottom: 8,
    paddingTop: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  navText: {
    fontSize: 11,
    fontFamily: 'WorkSans-Regular',
    color: '#666',
    marginTop: 4,
  },
  navTextActive: {
    fontSize: 11,
    fontFamily: 'WorkSans-Bold',
    color: '#DAA520',
    marginTop: 4,
  },
});
