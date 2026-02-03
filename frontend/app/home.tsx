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

  useEffect(() => {
    loadData();
  }, []);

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

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await clearSession();
          router.replace('/');
        },
      },
    ]);
  };

  const handleBet = (game: Game) => {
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
          <Ionicons name="construct" size={64} color="#FFD700" />
          <Text style={styles.maintenanceTitle}>Under Maintenance</Text>
          <Text style={styles.maintenanceText}>{appControl.message}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#8B5CF6" />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>TRIPLE WIN</Text>
            <Text style={styles.subtitle}>Play & Win Daily</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Wallet Card */}
        <View style={styles.walletCard}>
          <View style={styles.walletHeader}>
            <Text style={styles.walletLabel}>Wallet Balance</Text>
            <Ionicons name="wallet" size={24} color="#FFD700" />
          </View>
          <Text style={styles.walletAmount}>₹{balance.toFixed(2)}</Text>
          <View style={styles.walletActions}>
            <TouchableOpacity
              style={styles.walletButton}
              onPress={() => router.push('/wallet')}
              disabled={!appControl?.walletEnabled}
            >
              <Ionicons name="add-circle" size={20} color="#fff" />
              <Text style={styles.walletButtonText}>Add Money</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.walletButton, styles.walletButtonSecondary]}
              onPress={() => router.push('/wallet')}
            >
              <Ionicons name="list" size={20} color="#8B5CF6" />
              <Text style={[styles.walletButtonText, styles.walletButtonTextSecondary]}>Transactions</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Nav */}
        <View style={styles.quickNav}>
          <TouchableOpacity style={styles.quickNavItem} onPress={() => router.push('/my-bets')}>
            <Ionicons name="ticket" size={24} color="#8B5CF6" />
            <Text style={styles.quickNavText}>My Bets</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickNavItem} onPress={() => router.push('/results')}>
            <Ionicons name="trophy" size={24} color="#FFD700" />
            <Text style={styles.quickNavText}>Results</Text>
          </TouchableOpacity>
          {isAdmin && (
            <TouchableOpacity style={styles.quickNavItem} onPress={() => router.push('/77786')}>
              <Ionicons name="shield" size={24} color="#FF6B6B" />
              <Text style={styles.quickNavText}>Admin</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Games */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Lotteries</Text>
          {games.map((game) => (
            <View key={game._id} style={styles.gameCard}>
              <View style={styles.gameHeader}>
                <View>
                  <Text style={styles.gameName}>{game.name}</Text>
                  <Text style={styles.gameTime}>Result Time: {game.result_time}</Text>
                </View>
                <View style={[styles.statusBadge, game.is_betting_open ? styles.statusOpen : styles.statusClosed]}>
                  <Text style={styles.statusText}>{game.is_betting_open ? 'OPEN' : 'CLOSED'}</Text>
                </View>
              </View>
              {game.is_betting_open && (
                <Text style={styles.cutoffTime}>Closes at {game.cutoff_time}</Text>
              )}
              <TouchableOpacity
                style={[styles.betButton, !game.is_betting_open && styles.betButtonDisabled]}
                onPress={() => handleBet(game)}
                disabled={!game.is_betting_open}
              >
                <Text style={styles.betButtonText}>{game.is_betting_open ? 'Place Bet' : 'Betting Closed'}</Text>
                {game.is_betting_open && <Ionicons name="arrow-forward" size={20} color="#fff" />}
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Payout Info */}
        <View style={styles.payoutCard}>
          <Text style={styles.payoutTitle}>Payout Information</Text>
          <View style={styles.payoutRow}>
            <Text style={styles.payoutType}>Single Digit (C)</Text>
            <Text style={styles.payoutAmount}>₹11 → ₹100</Text>
          </View>
          <View style={styles.payoutRow}>
            <Text style={styles.payoutType}>Double Digit (BC)</Text>
            <Text style={styles.payoutAmount}>₹12 → ₹1,000</Text>
          </View>
          <View style={styles.payoutRow}>
            <Text style={styles.payoutType}>Triple Digit (ABC)</Text>
            <Text style={styles.payoutAmount}>₹22 → ₹10,000</Text>
          </View>
          <View style={styles.payoutRow}>
            <Text style={styles.payoutType}>Triple (BC Match)</Text>
            <Text style={styles.payoutAmount}>₹22 → ₹500</Text>
          </View>
        </View>
      </ScrollView>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  logo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  subtitle: {
    fontSize: 14,
    color: '#8B5CF6',
  },
  logoutButton: {
    padding: 8,
  },
  walletCard: {
    backgroundColor: '#1a1a1a',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#8B5CF6',
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  walletLabel: {
    fontSize: 14,
    color: '#999',
  },
  walletAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 16,
  },
  walletActions: {
    flexDirection: 'row',
    gap: 12,
  },
  walletButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  walletButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#8B5CF6',
  },
  walletButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  walletButtonTextSecondary: {
    color: '#8B5CF6',
  },
  quickNav: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  quickNavItem: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  quickNavText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  gameCard: {
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  gameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  gameName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  gameTime: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusOpen: {
    backgroundColor: '#10B981',
  },
  statusClosed: {
    backgroundColor: '#EF4444',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cutoffTime: {
    fontSize: 12,
    color: '#FFD700',
    marginBottom: 12,
  },
  betButton: {
    flexDirection: 'row',
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  betButtonDisabled: {
    backgroundColor: '#333',
  },
  betButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  payoutCard: {
    backgroundColor: '#1a1a1a',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  payoutTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 12,
  },
  payoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  payoutType: {
    fontSize: 14,
    color: '#fff',
  },
  payoutAmount: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
  },
});
