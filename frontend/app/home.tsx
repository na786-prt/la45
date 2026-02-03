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
import { LinearGradient } from 'expo-linear-gradient';
import api from '../utils/api';
import { useAuthStore } from '../store/authStore';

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
  const [games, setGames] = useState<Game[]>([]);
  const [balance, setBalance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [appControl, setAppControl] = useState<any>(null);
  const [selectedTab, setSelectedTab] = useState<'single' | 'double' | 'triple'>('single');
  const [timers, setTimers] = useState<{ [key: string]: string }>({});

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

  const getGradientColors = (index: number): [string, string] => {
    const gradients: [string, string][] = [
      ['#8B5CF6', '#EC4899'], // Purple to Pink
      ['#6366F1', '#8B5CF6'], // Indigo to Purple
      ['#A855F7', '#EC4899'], // Purple to Pink
      ['#7C3AED', '#DB2777'], // Violet to Pink
    ];
    return gradients[index % gradients.length];
  };

  if (appControl?.mode === 'maintenance') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.maintenanceContainer}>
          <Ionicons name="construct" size={64} color="#FFD700" />
          <Text style={styles.maintenanceTitle}>Under Maintenance</Text>
          <Text style={styles.maintenanceText}>{appControl.message}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuButton}>
          <Ionicons name="menu" size={28} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.logoContainer}>
            <Text style={styles.logo}>Triple Win</Text>
            <Text style={styles.crown}>👑</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={() => router.push('/wallet')}>
          <Text style={styles.addButtonText}>ADD</Text>
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'single' && styles.tabActive]}
          onPress={() => setSelectedTab('single')}
        >
          <Text style={[styles.tabText, selectedTab === 'single' && styles.tabTextActive]}>Single</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'double' && styles.tabActive]}
          onPress={() => setSelectedTab('double')}
        >
          <Text style={[styles.tabText, selectedTab === 'double' && styles.tabTextActive]}>Double</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'triple' && styles.tabActive]}
          onPress={() => setSelectedTab('triple')}
        >
          <Text style={[styles.tabText, selectedTab === 'triple' && styles.tabTextActive]}>Triple</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#8B5CF6" />}
      >
        {/* Game Cards */}
        {games.map((game, index) => {
          const [color1, color2] = getGradientColors(index);
          const isOpen = game.is_betting_open;
          const countdown = timers[game._id] || 'Loading...';
          
          return (
            <TouchableOpacity
              key={game._id}
              style={styles.gameCardWrapper}
              onPress={() => handleGamePress(game)}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={[color1, color2]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gameCard}
              >
                <View style={styles.gameCardContent}>
                  <View style={styles.gameInfo}>
                    <Text style={styles.gameName}>{game.name}</Text>
                    <Text style={styles.gameResultTime}>Result at {game.result_time}</Text>
                    
                    {isOpen && countdown !== 'Betting Closed' && countdown !== 'Result Declared' && (
                      <View style={styles.countdownContainer}>
                        <Text style={styles.countdownLabel}>Result in </Text>
                        <Text style={styles.countdownTime}>{countdown}</Text>
                      </View>
                    )}
                    
                    {!isOpen && (
                      <Text style={styles.cutoffText}>Bet Cut-Off {game.cutoff_time}</Text>
                    )}
                  </View>

                  <View style={styles.gameStatus}>
                    <View style={styles.crownContainer}>
                      <Text style={styles.crownIcon}>👑</Text>
                    </View>
                    <View style={[styles.statusBadge, isOpen ? styles.statusOpen : styles.statusClosed]}>
                      <Text style={styles.statusText}>{isOpen ? 'OPEN' : 'CLOSED'}</Text>
                    </View>
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => {}}>
          <Ionicons name="home" size={24} color="#EC4899" />
          <Text style={styles.navTextActive}>Home</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navItem} onPress={() => router.push('/my-bets')}>
          <Ionicons name="game-controller-outline" size={24} color="#999" />
          <Text style={styles.navText}>Games</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navItem} onPress={() => router.push('/wallet')}>
          <Ionicons name="wallet-outline" size={24} color="#999" />
          <Text style={styles.navText}>Wallet</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.navItem} onPress={() => {
          if (isAdmin) {
            router.push('/77786/dashboard');
          } else {
            router.push('/results');
          }
        }}>
          <Ionicons name="person-outline" size={24} color="#999" />
          <Text style={styles.navText}>More</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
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
    color: '#fff',
    marginTop: 16,
  },
  maintenanceText: {
    fontSize: 16,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  menuButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  crown: {
    fontSize: 20,
  },
  addButton: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A78BFA',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  tabActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
  },
  tabTextActive: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  gameCardWrapper: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  gameCard: {
    padding: 20,
    borderRadius: 16,
  },
  gameCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  gameInfo: {
    flex: 1,
  },
  gameName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  gameResultTime: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 8,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  countdownLabel: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
  },
  countdownTime: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 1,
  },
  cutoffText: {
    fontSize: 14,
    color: '#FFD700',
    marginTop: 4,
  },
  gameStatus: {
    alignItems: 'flex-end',
  },
  crownContainer: {
    marginBottom: 12,
  },
  crownIcon: {
    fontSize: 48,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusOpen: {
    backgroundColor: '#10B981',
  },
  statusClosed: {
    backgroundColor: '#6B7280',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#0a0a0a',
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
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
    color: '#999',
    marginTop: 4,
  },
  navTextActive: {
    fontSize: 11,
    color: '#EC4899',
    marginTop: 4,
    fontWeight: '600',
  },
});
