import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Linking,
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
  const [users, setUsers] = useState<any[]>([]);
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dateFilter, setDateFilter] = useState('today');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    loadGames();
    loadUsers();
    loadReports();
  }, []);

  useEffect(() => {
    loadReports();
  }, [selectedGame, selectedUser, dateFilter]);

  const loadGames = async () => {
    try {
      const response = await api.get('/admin/games');
      setGames(response.data);
    } catch (error) {
      console.error('Failed to load games:', error);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await api.get('/admin/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  };

  const loadReports = async () => {
    try {
      const params: any = {};
      if (selectedGame) params.lottery_id = selectedGame;
      if (selectedUser) params.user_id = selectedUser;
      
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

  const downloadCSV = async () => {
    setDownloading(true);
    try {
      const params: any = {};
      if (selectedGame) params.lottery_id = selectedGame;
      if (selectedUser) params.user_id = selectedUser;
      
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
      
      // Create query string
      const queryString = Object.keys(params).map(key => `${key}=${params[key]}`).join('&');
      const url = `/api/admin/reports/export/csv?${queryString}`;
      
      // For web, open in new tab
      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      Alert.alert('Success', 'CSV report downloaded successfully!');
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Error', 'Failed to download report. Try again.');
    } finally {
      setDownloading(false);
    }
  };

  const downloadPDF = async () => {
    setDownloading(true);
    try {
      // Generate PDF content as HTML
      let html = `
        <html>
        <head>
          <style>
            body { font-family: Arial; padding: 20px; background: #000; color: #FFD700; }
            h1 { color: #FFD700; text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 11px; }
            th, td { border: 1px solid #FFD700; padding: 8px; text-align: left; }
            th { background: #1a1a1a; font-weight: bold; }
            .summary { margin-top: 30px; padding: 20px; background: #1a1a1a; border-radius: 10px; }
            .profit { color: #50C878; }
            .loss { color: #E0115F; }
            h2 { color: #FFD700; margin-top: 30px; }
          </style>
        </head>
        <body>
          <h1>TRIPLE WIN - Bet Report</h1>
          <p>Generated: ${new Date().toLocaleString()}</p>
          <p>Filter: ${dateFilter.toUpperCase()}</p>
          
          <div class="summary">
            <h2>Summary</h2>
            <p>Total Bets: ${reports?.total_bets || 0}</p>
            <p>Total Amount: ₹${reports?.total_amount?.toFixed(2) || 0}</p>
            <p>Total Payouts: ₹${reports?.total_win_amount?.toFixed(2) || 0}</p>
            <p class="${(reports?.profit || 0) >= 0 ? 'profit' : 'loss'}">
              Profit/Loss: ₹${Math.abs(reports?.profit || 0).toFixed(2)} ${(reports?.profit || 0) >= 0 ? '(Profit)' : '(Loss)'}
            </p>
          </div>

          <h2>Bet Type Breakdown</h2>
          <table>
            <tr><th>Type</th><th>Quantity</th><th>Amount</th><th>Payouts</th><th>Profit</th></tr>
            <tr>
              <td>Single (A,B,C)</td>
              <td>${reports?.bet_type_stats?.single?.quantity || 0}</td>
              <td>₹${reports?.bet_type_stats?.single?.amount?.toFixed(2) || 0}</td>
              <td>₹${reports?.bet_type_stats?.single?.win?.toFixed(2) || 0}</td>
              <td>₹${reports?.bet_type_stats?.single?.profit?.toFixed(2) || 0}</td>
            </tr>
            <tr>
              <td>Double (AB,BC,AC)</td>
              <td>${reports?.bet_type_stats?.double?.quantity || 0}</td>
              <td>₹${reports?.bet_type_stats?.double?.amount?.toFixed(2) || 0}</td>
              <td>₹${reports?.bet_type_stats?.double?.win?.toFixed(2) || 0}</td>
              <td>₹${reports?.bet_type_stats?.double?.profit?.toFixed(2) || 0}</td>
            </tr>
            <tr>
              <td>Triple (ABC)</td>
              <td>${reports?.bet_type_stats?.triple?.quantity || 0}</td>
              <td>₹${reports?.bet_type_stats?.triple?.amount?.toFixed(2) || 0}</td>
              <td>₹${reports?.bet_type_stats?.triple?.win?.toFixed(2) || 0}</td>
              <td>₹${reports?.bet_type_stats?.triple?.profit?.toFixed(2) || 0}</td>
            </tr>
          </table>

          <h2>Detailed Bets List</h2>
          <table>
            <tr>
              <th>User Mobile</th>
              <th>Date/Time</th>
              <th>Lottery</th>
              <th>Type</th>
              <th>Numbers</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Win Amount</th>
            </tr>
            ${(reports?.bets || []).map((bet: any) => `
              <tr>
                <td>${bet.user_mobile || 'N/A'}</td>
                <td>${bet.created_at ? new Date(bet.created_at).toLocaleString('en-IN') : 'N/A'}</td>
                <td>${bet.lottery_name || 'N/A'}</td>
                <td>${bet.bet_type || 'N/A'}</td>
                <td style="font-weight:bold;">${bet.numbers || 'N/A'}</td>
                <td>₹${bet.bet_amount || 0}</td>
                <td>${bet.status ? bet.status.toUpperCase() : 'N/A'}</td>
                <td>${bet.win_amount > 0 ? '₹' + bet.win_amount : '-'}</td>
              </tr>
            `).join('')}
          </table>
        </body>
        </html>
      `;
      
      // Open print dialog for PDF
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.print();
      }
      
      Alert.alert('Success', 'PDF report opened for printing!');
    } catch (error) {
      console.error('PDF error:', error);
      Alert.alert('Error', 'Failed to generate PDF. Try again.');
    } finally {
      setDownloading(false);
    }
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
        {/* Download Buttons */}
        <View style={styles.downloadSection}>
          <TouchableOpacity 
            style={[styles.downloadButton, downloading && { opacity: 0.5 }]} 
            onPress={downloadCSV}
            disabled={downloading}
          >
            <LinearGradient
              colors={['#50C878', '#3da861']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.downloadGradient}
            >
              <Ionicons name="document-text" size={18} color="#000" />
              <Text style={[styles.downloadText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                DOWNLOAD CSV
              </Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.downloadButton, downloading && { opacity: 0.5 }]} 
            onPress={downloadPDF}
            disabled={downloading}
          >
            <LinearGradient
              colors={['#E0115F', '#b80e4d']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.downloadGradient}
            >
              <Ionicons name="print" size={18} color="#fff" />
              <Text style={[styles.downloadText, { color: '#fff' }, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                PRINT PDF
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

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

        {/* User Filter */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>USER</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.gameFilter}>
            <TouchableOpacity
              style={[styles.gameButton, !selectedUser && styles.gameButtonActive]}
              onPress={() => setSelectedUser(null)}
            >
              <Text style={[styles.gameText, !selectedUser && styles.gameTextActive]}>ALL USERS</Text>
            </TouchableOpacity>
            {users.slice(0, 20).map((user) => (
              <TouchableOpacity
                key={user._id}
                style={[styles.gameButton, selectedUser === user._id && styles.gameButtonActive]}
                onPress={() => setSelectedUser(user._id)}
              >
                <Text style={[styles.gameText, selectedUser === user._id && styles.gameTextActive]}>
                  {user.mobile}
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

            {/* Bet Type Breakdown */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// BET TYPE BREAKDOWN
              </Text>
              
              {/* Single Digit */}
              <BlurView intensity={15} tint="dark" style={styles.betTypeCard}>
                <View style={styles.betTypeHeader}>
                  <View style={styles.betTypeIcon}>
                    <Text style={styles.betTypeIconText}>1</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.betTypeName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>SINGLE DIGIT</Text>
                    <Text style={styles.betTypeSubtitle}>A, B, C positions</Text>
                  </View>
                  <View style={styles.betTypeQuantity}>
                    <Text style={[styles.quantityValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                      {reports.bet_type_stats?.single?.quantity || 0}
                    </Text>
                    <Text style={styles.quantityLabel}>BETS</Text>
                  </View>
                </View>
                <View style={styles.betTypeStats}>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Amount</Text>
                    <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ₹{reports.bet_type_stats?.single?.amount?.toFixed(0) || 0}
                    </Text>
                  </View>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Payouts</Text>
                    <Text style={[styles.statValue, { color: '#E0115F' }, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ₹{reports.bet_type_stats?.single?.win?.toFixed(0) || 0}
                    </Text>
                  </View>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Profit</Text>
                    <Text style={[
                      styles.statValue, 
                      { color: (reports.bet_type_stats?.single?.profit || 0) >= 0 ? '#50C878' : '#E0115F' },
                      fontsLoaded && { fontFamily: 'Orbitron' }
                    ]}>
                      ₹{reports.bet_type_stats?.single?.profit?.toFixed(0) || 0}
                    </Text>
                  </View>
                </View>
                {/* Popular Numbers Breakdown */}
                {['A', 'B', 'C'].map((position) => {
                  const numbers = reports.bet_type_stats?.single?.numbers?.[position] || [];
                  if (numbers.length === 0) return null;
                  
                  return (
                    <View key={position} style={styles.numbersBreakdown}>
                      <Text style={[styles.numbersTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        Position {position} ({reports.bet_type_stats?.single?.types?.[position] || 0} bets)
                      </Text>
                      <View style={styles.numbersList}>
                        {numbers.slice(0, 10).map(([num, count], idx) => (
                          <View key={idx} style={styles.numberItem}>
                            <View style={styles.numberBadge}>
                              <Text style={styles.numberText}>{num}</Text>
                            </View>
                            <Text style={styles.numberCount}>{count}×</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })}
              </BlurView>

              {/* Double Digit */}
              <BlurView intensity={15} tint="dark" style={styles.betTypeCard}>
                <View style={styles.betTypeHeader}>
                  <View style={[styles.betTypeIcon, { backgroundColor: 'rgba(212, 175, 55, 0.3)' }]}>
                    <Text style={styles.betTypeIconText}>2</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.betTypeName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>DOUBLE DIGIT</Text>
                    <Text style={styles.betTypeSubtitle}>AB, BC, AC combinations</Text>
                  </View>
                  <View style={styles.betTypeQuantity}>
                    <Text style={[styles.quantityValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                      {reports.bet_type_stats?.double?.quantity || 0}
                    </Text>
                    <Text style={styles.quantityLabel}>BETS</Text>
                  </View>
                </View>
                <View style={styles.betTypeStats}>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Amount</Text>
                    <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ₹{reports.bet_type_stats?.double?.amount?.toFixed(0) || 0}
                    </Text>
                  </View>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Payouts</Text>
                    <Text style={[styles.statValue, { color: '#E0115F' }, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ₹{reports.bet_type_stats?.double?.win?.toFixed(0) || 0}
                    </Text>
                  </View>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Profit</Text>
                    <Text style={[
                      styles.statValue, 
                      { color: (reports.bet_type_stats?.double?.profit || 0) >= 0 ? '#50C878' : '#E0115F' },
                      fontsLoaded && { fontFamily: 'Orbitron' }
                    ]}>
                      ₹{reports.bet_type_stats?.double?.profit?.toFixed(0) || 0}
                    </Text>
                  </View>
                </View>
                {/* Popular Numbers Breakdown */}
                {['AB', 'BC', 'AC'].map((position) => {
                  const numbers = reports.bet_type_stats?.double?.numbers?.[position] || [];
                  if (numbers.length === 0) return null;
                  
                  return (
                    <View key={position} style={styles.numbersBreakdown}>
                      <Text style={[styles.numbersTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        Position {position} ({reports.bet_type_stats?.double?.types?.[position] || 0} bets)
                      </Text>
                      <View style={styles.numbersList}>
                        {numbers.slice(0, 10).map(([num, count], idx) => (
                          <View key={idx} style={styles.numberItem}>
                            <View style={styles.numberBadge}>
                              <Text style={styles.numberText}>{num}</Text>
                            </View>
                            <Text style={styles.numberCount}>{count}×</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })}
              </BlurView>

              {/* Triple Digit */}
              <BlurView intensity={15} tint="dark" style={styles.betTypeCard}>
                <View style={styles.betTypeHeader}>
                  <View style={[styles.betTypeIcon, { backgroundColor: 'rgba(80, 200, 120, 0.3)', borderColor: '#50C878' }]}>
                    <Text style={[styles.betTypeIconText, { color: '#50C878' }]}>3</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.betTypeName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>TRIPLE DIGIT</Text>
                    <Text style={styles.betTypeSubtitle}>ABC exact match</Text>
                  </View>
                  <View style={styles.betTypeQuantity}>
                    <Text style={[styles.quantityValue, { color: '#50C878' }, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                      {reports.bet_type_stats?.triple?.quantity || 0}
                    </Text>
                    <Text style={styles.quantityLabel}>BETS</Text>
                  </View>
                </View>
                <View style={styles.betTypeStats}>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Amount</Text>
                    <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ₹{reports.bet_type_stats?.triple?.amount?.toFixed(0) || 0}
                    </Text>
                  </View>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Payouts</Text>
                    <Text style={[styles.statValue, { color: '#E0115F' }, fontsLoaded && { fontFamily: 'Orbitron' }]}>
                      ₹{reports.bet_type_stats?.triple?.win?.toFixed(0) || 0}
                    </Text>
                  </View>
                  <View style={styles.betTypeStat}>
                    <Text style={styles.statLabel}>Profit</Text>
                    <Text style={[
                      styles.statValue, 
                      { color: (reports.bet_type_stats?.triple?.profit || 0) >= 0 ? '#50C878' : '#E0115F' },
                      fontsLoaded && { fontFamily: 'Orbitron' }
                    ]}>
                      ₹{reports.bet_type_stats?.triple?.profit?.toFixed(0) || 0}
                    </Text>
                  </View>
                </View>
                {/* Popular Numbers Breakdown */}
                {(() => {
                  const numbers = reports.bet_type_stats?.triple?.numbers?.ABC || [];
                  if (numbers.length === 0) return null;
                  
                  return (
                    <View style={styles.numbersBreakdown}>
                      <Text style={[styles.numbersTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                        Position ABC ({reports.bet_type_stats?.triple?.types?.ABC || 0} bets)
                      </Text>
                      <View style={styles.numbersList}>
                        {numbers.slice(0, 10).map(([num, count], idx) => (
                          <View key={idx} style={styles.numberItem}>
                            <View style={[styles.numberBadge, { minWidth: 50 }]}>
                              <Text style={styles.numberText}>{num}</Text>
                            </View>
                            <Text style={styles.numberCount}>{count}×</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })()}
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

            {/* Detailed Bets Table */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                /// DETAILED BETS LIST
              </Text>
              
              {reports.bets && reports.bets.length > 0 ? (
                <View style={styles.tableContainer}>
                  {/* Table Header */}
                  <View style={styles.tableHeader}>
                    <Text style={[styles.tableHeaderText, { flex: 1.2 }]}>USER</Text>
                    <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>DATE/TIME</Text>
                    <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>LOTTERY</Text>
                    <Text style={[styles.tableHeaderText, { flex: 1 }]}>TYPE</Text>
                    <Text style={[styles.tableHeaderText, { flex: 1 }]}>NUMBERS</Text>
                    <Text style={[styles.tableHeaderText, { flex: 0.8 }]}>AMOUNT</Text>
                    <Text style={[styles.tableHeaderText, { flex: 1 }]}>STATUS</Text>
                    <Text style={[styles.tableHeaderText, { flex: 0.8 }]}>WIN</Text>
                  </View>
                  
                  {/* Table Rows */}
                  {reports.bets.map((bet: any, index: number) => (
                    <BlurView key={bet._id || index} intensity={10} tint="dark" style={styles.tableRow}>
                      <Text style={[styles.tableCell, { flex: 1.2 }]}>{bet.user_mobile || 'N/A'}</Text>
                      <Text style={[styles.tableCell, { flex: 1.5 }]}>
                        {bet.created_at ? new Date(bet.created_at).toLocaleString('en-IN', { 
                          day: '2-digit', 
                          month: '2-digit', 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        }) : 'N/A'}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 1.5 }]}>{bet.lottery_name || 'N/A'}</Text>
                      <Text style={[styles.tableCell, { flex: 1 }]}>{bet.bet_type || 'N/A'}</Text>
                      <Text style={[styles.tableCell, { flex: 1, color: '#FFD700', fontWeight: 'bold' }]}>
                        {bet.numbers || 'N/A'}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 0.8 }]}>₹{bet.bet_amount || 0}</Text>
                      <Text style={[
                        styles.tableCell, 
                        { flex: 1 },
                        bet.status === 'pending' && { color: '#FFBF00' },
                        (bet.status === 'win' || bet.status === 'partial_win') && { color: '#50C878' },
                        bet.status === 'lost' && { color: '#E0115F' }
                      ]}>
                        {bet.status ? bet.status.toUpperCase() : 'N/A'}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 0.8, color: '#50C878' }]}>
                        {bet.win_amount > 0 ? `₹${bet.win_amount}` : '-'}
                      </Text>
                    </BlurView>
                  ))}
                  
                  <View style={styles.tableSummary}>
                    <Text style={styles.tableSummaryText}>
                      Showing {reports.bets.length} bets (Total: {reports.total_bets})
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.emptyContainer}>
                  <Ionicons name="receipt-outline" size={48} color="rgba(255, 215, 0, 0.3)" />
                  <Text style={styles.emptyText}>No bets found for selected filters</Text>
                </View>
              )}
            </View>
          </>
        )}
        
        <View style={{ height: 40 }} />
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
  downloadSection: { flexDirection: 'row', padding: 16, gap: 12 },
  downloadButton: { flex: 1, borderRadius: 10, overflow: 'hidden' },
  downloadGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 8 },
  downloadText: { fontSize: 12, color: '#000', letterSpacing: 1 },
  filterSection: { padding: 16, paddingTop: 0, paddingBottom: 8 },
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
  betTypeCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  betTypeHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  betTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    borderWidth: 1,
    borderColor: '#FFD700',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  betTypeIconText: { fontSize: 18, color: '#FFD700', fontWeight: 'bold' },
  betTypeName: { fontSize: 16, color: '#FFFDD0' },
  betTypeSubtitle: { fontSize: 11, color: '#888', marginTop: 2 },
  betTypeQuantity: { alignItems: 'center' },
  quantityValue: { fontSize: 24, color: '#FFD700' },
  quantityLabel: { fontSize: 9, color: '#888', letterSpacing: 1 },
  betTypeStats: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  betTypeStat: { alignItems: 'center' },
  statLabel: { fontSize: 10, color: '#666' },
  statValue: { fontSize: 16, color: '#FFD700', marginTop: 4 },
  positionRow: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  positionBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  positionText: { fontSize: 11, color: '#D4AF37', letterSpacing: 1 },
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
  
  // Number breakdown styles
  numbersBreakdown: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 215, 0, 0.2)',
  },
  numbersTitle: {
    fontSize: 12,
    color: '#FFD700',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  numbersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  numberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
    gap: 6,
  },
  numberBadge: {
    minWidth: 28,
    alignItems: 'center',
  },
  numberText: {
    fontSize: 13,
    color: '#FFD700',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  numberCount: {
    fontSize: 11,
    color: '#D4AF37',
    fontWeight: '600',
  },
  
  // Table styles
  tableContainer: {
    marginTop: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  tableHeaderText: {
    fontSize: 10,
    color: '#FFD700',
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  tableCell: {
    fontSize: 11,
    color: '#CCCCCC',
  },
  tableSummary: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 8,
    alignItems: 'center',
  },
  tableSummaryText: {
    fontSize: 12,
    color: '#D4AF37',
    fontWeight: '600',
  },
});
