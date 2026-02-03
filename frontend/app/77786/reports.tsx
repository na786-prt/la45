import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../../utils/api';
import useCustomFonts from '../../hooks/useFonts';

export default function AdminReportsScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [reports, setReports] = useState<any>(null);
  const [games, setGames] = useState<any[]>([]);
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dateFilter, setDateFilter] = useState('today');

  useEffect(() => {
    loadGames();
    loadReports();
  }, []);

  useEffect(() => {
    loadReports();
  }, [selectedGame, dateFilter]);

  const loadGames = async () => {
    try {
      const response = await api.get('/admin/games');
      setGames(response.data);
    } catch (error) {
      console.error('Failed to load games:', error);
    }
  };

  const loadReports = async () => {
    try {
      const params: any = {};
      if (selectedGame) params.lottery_id = selectedGame;
      
      // Date filtering
      const today = new Date();
      const ist = new Date(today.getTime() + (5.5 * 60 * 60 * 1000));
      
      if (dateFilter === 'today') {
        params.date_from = ist.toISOString().split('T')[0];
        params.date_to = ist.toISOString().split('T')[0];
      } else if (dateFilter === 'week') {
        const weekAgo = new Date(ist.getTime() - 7 * 24 * 60 * 60 * 1000);
        params.date_from = weekAgo.toISOString().split('T')[0];
      } else if (dateFilter === 'month') {
        const monthAgo = new Date(ist.getTime() - 30 * 24 * 60 * 60 * 1000);
        params.date_from = monthAgo.toISOString().split('T')[0];
      }
      
      const response = await api.get('/admin/reports/bets', { params });
      setReports(response.data);
    } catch (error) {
      console.error('Failed to load reports:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.3)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFD700" />
        </TouchableOpacity>
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>REPORTS</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFD700" />}
      >
        {/* Date Filter */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>DATE RANGE</Text>
          <View style={styles.filterRow}>
            {['today', 'week', 'month', 'all'].map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[styles.filterButton, dateFilter === filter && styles.filterButtonActive]}
                onPress={() => setDateFilter(filter)}
              >
                <Text style={[styles.filterText, dateFilter === filter && styles.filterTextActive]}>
                  {filter.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Game Filter */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>LOTTERY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.gameFilter}>
            <TouchableOpacity
              style={[styles.gameButton, !selectedGame && styles.gameButtonActive]}
              onPress={() => setSelectedGame(null)}
            >
              <Text style={[styles.gameText, !selectedGame && styles.gameTextActive]}>ALL</Text>
            </TouchableOpacity>
            {games.map((game) => (
              <TouchableOpacity
                key={game._id}
                style={[styles.gameButton, selectedGame === game._id && styles.gameButtonActive]}
                onPress={() => setSelectedGame(game._id)}
              >
                <Text style={[styles.gameText, selectedGame === game._id && styles.gameTextActive]}>
                  {game.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Summary Cards */}
        {reports && (
          <>
            <View style={styles.summaryRow}>
              <BlurView intensity={15} tint="dark" style={styles.summaryCard}>
                <Ionicons name="ticket" size={28} color="#FFD700" />
                <Text style={[styles.summaryValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                  {reports.total_bets}
                </Text>
                <Text style={styles.summaryLabel}>Total Bets</Text>
              </BlurView>
              <BlurView intensity={15} tint="dark" style={styles.summaryCard}>
                <Ionicons name="cash" size={28} color="#50C878" />
                <Text style={[styles.summaryValue, { color: '#50C878' }, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                  ₹{reports.total_amount?.toFixed(0) || 0}
                </Text>
                <Text style={styles.summaryLabel}>Total Amount</Text>
              </BlurView>
            </View>
            
            <View style={styles.summaryRow}>
              <BlurView intensity={15} tint="dark" style={styles.summaryCard}>
                <Ionicons name="trophy" size={28} color="#E0115F" />
                <Text style={[styles.summaryValue, { color: '#E0115F' }, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                  ₹{reports.total_win_amount?.toFixed(0) || 0}
                </Text>
                <Text style={styles.summaryLabel}>Total Payouts</Text>
              </BlurView>
              <BlurView intensity={15} tint="dark" style={[styles.summaryCard, { borderColor: reports.profit >= 0 ? '#50C878' : '#E0115F' }]}>
                <Ionicons name="trending-up" size={28} color={reports.profit >= 0 ? '#50C878' : '#E0115F'} />
                <Text style={[styles.summaryValue, { color: reports.profit >= 0 ? '#50C878' : '#E0115F' }, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                  ₹{Math.abs(reports.profit || 0).toFixed(0)}
                </Text>
                <Text style={styles.summaryLabel}>{reports.profit >= 0 ? 'Profit' : 'Loss'}</Text>
              </BlurView>
            </View>

            {/* Lottery Wise Breakdown */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// LOTTERY WISE BREAKDOWN
              </Text>
              
              {Object.entries(reports.lottery_stats || {}).map(([lottery, stats]: [string, any]) => (
                <BlurView key={lottery} intensity={15} tint="dark" style={styles.lotteryCard}>
                  <View style={styles.lotteryHeader}>
                    <Text style={[styles.lotteryName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{lottery}</Text>
                    <View style={styles.lotteryBadge}>
                      <Text style={styles.lotteryBadgeText}>{stats.total_bets} BETS</Text>
                    </View>
                  </View>
                  
                  <View style={styles.lotteryStats}>
                    <View style={styles.lotteryStat}>
                      <Text style={styles.lotteryStatLabel}>Amount</Text>
                      <Text style={[styles.lotteryStatValue, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                        ₹{stats.total_amount?.toFixed(0)}
                      </Text>
                    </View>
                    <View style={styles.lotteryStat}>
                      <Text style={styles.lotteryStatLabel}>Payouts</Text>
                      <Text style={[styles.lotteryStatValue, { color: '#E0115F' }, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                        ₹{stats.total_win?.toFixed(0)}
                      </Text>
                    </View>
                    <View style={styles.lotteryStat}>
                      <Text style={styles.lotteryStatLabel}>Profit</Text>
                      <Text style={[
                        styles.lotteryStatValue, 
                        { color: (stats.total_amount - stats.total_win) >= 0 ? '#50C878' : '#E0115F' },
                        fontsLoaded && { fontFamily: 'Orbitron' }
                      ]}>
                        ₹{(stats.total_amount - stats.total_win).toFixed(0)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.statusRow}>
                    <View style={styles.statusItem}>
                      <View style={[styles.statusDot, { backgroundColor: '#FFBF00' }]} />
                      <Text style={styles.statusText}>Pending: {stats.pending}</Text>
                    </View>
                    <View style={styles.statusItem}>
                      <View style={[styles.statusDot, { backgroundColor: '#50C878' }]} />
                      <Text style={styles.statusText}>Won: {stats.won}</Text>
                    </View>
                    <View style={styles.statusItem}>
                      <View style={[styles.statusDot, { backgroundColor: '#E0115F' }]} />
                      <Text style={styles.statusText}>Lost: {stats.lost}</Text>
                    </View>
                  </View>
                </BlurView>
              ))}

              {Object.keys(reports.lottery_stats || {}).length === 0 && (
                <View style={styles.emptyContainer}>
                  <Ionicons name="document-text-outline" size={48} color="rgba(255, 215, 0, 0.3)" />
                  <Text style={styles.emptyText}>No data for selected filters</Text>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.3)',
  },
  backButton: { padding: 8 },
  title: { fontSize: 18, color: '#FFD700', letterSpacing: 1.5 },
  placeholder: { width: 40 },
  filterSection: { padding: 16, paddingBottom: 8 },
  filterLabel: { fontSize: 12, color: '#D4AF37', marginBottom: 10, letterSpacing: 1 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  filterButtonActive: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
  },
  filterText: { fontSize: 12, color: '#888' },
  filterTextActive: { color: '#FFD700' },
  gameFilter: { flexDirection: 'row' },
  gameButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#444',
    marginRight: 8,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  gameButtonActive: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
  },
  gameText: { fontSize: 12, color: '#888' },
  gameTextActive: { color: '#FFD700' },
  summaryRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 12, marginBottom: 12 },
  summaryCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  summaryValue: { fontSize: 20, color: '#FFD700', marginTop: 8 },
  summaryLabel: { fontSize: 11, color: '#888', marginTop: 4 },
  section: { padding: 16 },
  sectionTitle: { fontSize: 13, color: '#D4AF37', marginBottom: 12, letterSpacing: 2 },
  lotteryCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  lotteryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  lotteryName: { fontSize: 16, color: '#FFFDD0' },
  lotteryBadge: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  lotteryBadgeText: { fontSize: 10, color: '#FFD700', letterSpacing: 1 },
  lotteryStats: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  lotteryStat: { alignItems: 'center' },
  lotteryStatLabel: { fontSize: 10, color: '#666' },
  lotteryStatValue: { fontSize: 16, color: '#FFD700', marginTop: 4 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  statusItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 11, color: '#888' },
  emptyContainer: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 14, color: '#666', marginTop: 12 },
});
