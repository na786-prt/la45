import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../utils/api';
import useCustomFonts from '../hooks/useFonts';

export default function MyBetsScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [bets, setBets] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadBets();
  }, []);

  const loadBets = async () => {
    try {
      const response = await api.get('/bets/my-bets');
      setBets(response.data);
    } catch (error) {
      console.error('Failed to load bets:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBets();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'win':
      case 'partial_win':
        return '#10B981';
      case 'loss':
        return '#EF4444';
      case 'pending':
        return '#F59E0B';
      default:
        return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'win':
      case 'partial_win':
        return 'trophy';
      case 'loss':
        return 'close-circle';
      case 'pending':
        return 'time';
      default:
        return 'help-circle';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(157, 0, 255, 0.3)', 'rgba(255, 0, 110, 0.3)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#00F5FF" />
        </TouchableOpacity>
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>MY BETS</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00F5FF" />}>
        {bets.map((bet) => (
          <BlurView key={bet._id} intensity={14} tint="dark" style={styles.betCard}>
            <View style={styles.betHeader}>
              <View>
                <Text style={[styles.lotteryName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{bet.lottery_name}</Text>
                <Text style={styles.betDate}>{new Date(bet.created_at).toLocaleDateString()}</Text>
              </View>
              <View style={[styles.statusBadge, { borderColor: getStatusColor(bet.status) }]}
              >
                <Ionicons name={getStatusIcon(bet.status)} size={14} color={getStatusColor(bet.status)} />
                <Text style={[styles.statusText, { color: getStatusColor(bet.status) }]}>{bet.status.replace('_', ' ').toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.betDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Bet Type</Text>
                <Text style={[styles.detailValue, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{bet.bet_type.toUpperCase()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Numbers</Text>
                <Text style={[styles.numbers, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{bet.numbers}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Bet Amount</Text>
                <Text style={styles.detailValue}>₹{bet.bet_amount}</Text>
              </View>
              {bet.status !== 'pending' && bet.winning_digits && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Result</Text>
                  <Text style={[styles.resultNumbers, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{bet.winning_digits}</Text>
                </View>
              )}
              {bet.win_amount > 0 && (
                <View style={styles.winRow}>
                  <Text style={[styles.winLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>You Won</Text>
                  <Text style={[styles.winAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{bet.win_amount}</Text>
                </View>
              )}
            </View>
          </BlurView>
        ))}
        {bets.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="ticket-outline" size={56} color="rgba(0, 245, 255, 0.4)" />
            <Text style={styles.emptyText}>No bets placed yet</Text>
          </View>
        )}
      </ScrollView>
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
  backButton: { padding: 8 },
  title: {
    fontSize: 18,
    color: '#FF006E',
    letterSpacing: 1.5,
  },
  placeholder: {
    width: 40,
  },
  betCard: {
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.35)',
  },
  betHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  lotteryName: {
    fontSize: 16,
    color: '#fff',
  },
  betDate: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  betDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#999',
  },
  detailValue: {
    fontSize: 13,
    color: '#fff',
  },
  numbers: {
    fontSize: 18,
    color: '#00F5FF',
    letterSpacing: 4,
  },
  resultNumbers: {
    fontSize: 18,
    color: '#FF006E',
    letterSpacing: 4,
  },
  winRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  winLabel: {
    fontSize: 14,
    color: '#00F5FF',
  },
  winAmount: {
    fontSize: 18,
    color: '#00F5FF',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 64,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    marginTop: 16,
  },
});
