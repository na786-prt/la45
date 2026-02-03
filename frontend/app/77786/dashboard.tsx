import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../../utils/api';
import { useAuthStore } from '../../store/authStore';
import useCustomFonts from '../../hooks/useFonts';

export default function AdminDashboard() {
  const router = useRouter();
  const { clearSession } = useAuthStore();
  const fontsLoaded = useCustomFonts();
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/admin/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00F5FF" />}>
        <LinearGradient
          colors={['rgba(212, 175, 55, 0.35)', 'rgba(183, 110, 121, 0.35)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <View>
            <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>ADMIN DASHBOARD</Text>
            <Text style={[styles.subtitle, fontsLoaded && { fontFamily: 'Rajdhani' }]}>TRIPLE WIN CONTROL PANEL</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={22} color="#E0115F" />
          </TouchableOpacity>
        </LinearGradient>

        {stats && (
          <View style={styles.statsContainer}>
            <BlurView intensity={16} tint="dark" style={styles.statCard}>
              <Ionicons name="people" size={30} color="#FFD700" />
              <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{stats.total_users}</Text>
              <Text style={[styles.statLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>Total Users</Text>
            </BlurView>
            <BlurView intensity={16} tint="dark" style={styles.statCard}>
              <Ionicons name="ticket" size={30} color="#50C878" />
              <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{stats.today_bets}</Text>
              <Text style={[styles.statLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>Today's Bets</Text>
            </BlurView>
            <BlurView intensity={16} tint="dark" style={styles.statCard}>
              <Ionicons name="cash" size={30} color="#D4AF37" />
              <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{stats.today_bet_amount}</Text>
              <Text style={[styles.statLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>Today's Amount</Text>
            </BlurView>
            <BlurView intensity={16} tint="dark" style={styles.statCard}>
              <Ionicons name="hourglass" size={30} color="#FFBF00" />
              <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{stats.pending_deposits}</Text>
              <Text style={[styles.statLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>Pending Deposits</Text>
            </BlurView>
            <BlurView intensity={16} tint="dark" style={styles.statCard}>
              <Ionicons name="wallet" size={30} color="#50C878" />
              <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{stats.pending_withdrawals}</Text>
              <Text style={[styles.statLabel, fontsLoaded && { fontFamily: 'Rajdhani' }]}>Pending Withdrawals</Text>
            </BlurView>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>/// QUICK ACTIONS</Text>
          
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/77786/results')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="trophy" size={22} color="#FFD700" />
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Enter Results</Text>
              <Text style={styles.actionDesc}>Declare lottery results</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFD700" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/77786/transactions')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="cash" size={22} color="#50C878" />
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Manage Transactions</Text>
              <Text style={styles.actionDesc}>Approve deposits & withdrawals</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFD700" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/77786/games')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="game-controller" size={22} color="#D4AF37" />
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Manage Games</Text>
              <Text style={styles.actionDesc}>Add/Edit lottery games</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFD700" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/77786/control')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="settings" size={22} color="#B76E79" />
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>App Control</Text>
              <Text style={styles.actionDesc}>System settings & maintenance</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFD700" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/77786/users')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="people" size={22} color="#FFD700" />
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Manage Users</Text>
              <Text style={styles.actionDesc}>View users & edit balances</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFD700" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/77786/reports')}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="bar-chart" size={22} color="#50C878" />
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Reports</Text>
              <Text style={styles.actionDesc}>Lottery & date wise reports</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFD700" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.3)',
  },
  title: {
    fontSize: 18,
    color: '#FFD700',
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 12,
    color: '#D4AF37',
    marginTop: 4,
    letterSpacing: 1,
  },
  logoutButton: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    gap: 8,
  },
  statCard: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: '48%',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.25)',
  },
  statValue: {
    fontSize: 20,
    color: '#FFD700',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#D4AF37',
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    color: '#FFD700',
    marginBottom: 12,
    letterSpacing: 2,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(26,26,26,0.8)',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  actionContent: {
    flex: 1,
    marginLeft: 16,
  },
  actionTitle: {
    fontSize: 15,
    color: '#FFFDD0',
  },
  actionDesc: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },
});
