import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../utils/api';
import useCustomFonts from '../hooks/useFonts';

export default function ResultsScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [results, setResults] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      const response = await api.get('/results/history');
      setResults(response.data);
    } catch (error) {
      console.error('Failed to load results:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadResults();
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
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>RESULTS</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFD700" />}>
        {results.map((result) => (
          <BlurView key={result._id} intensity={14} tint="dark" style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View>
                <Text style={[styles.lotteryName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{result.lottery_name}</Text>
                <Text style={styles.resultDate}>{new Date(result.entered_at).toLocaleDateString()}</Text>
              </View>
              <Ionicons name="trophy" size={20} color="#FFD700" />
            </View>

            <View style={styles.resultBody}>
              <Text style={styles.label}>Official Number</Text>
              <Text style={[styles.officialNumber, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{result.official_number}</Text>
              
              <Text style={styles.label}>Last 3 Digits (Winning)</Text>
              <View style={styles.winningNumbersContainer}>
                {result.last_3_digits.split('').map((digit: string, index: number) => (
                  <View key={index} style={styles.digitBox}>
                    <Text style={[styles.digit, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{digit}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.payoutInfo}>
                <Text style={[styles.payoutTitle, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Winning Combinations</Text>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>ABC (Exact)</Text>
                  <Text style={styles.payoutValue}>₹10,000</Text>
                </View>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>BC (Last 2)</Text>
                  <Text style={styles.payoutValue}>₹1,000 / ₹500</Text>
                </View>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>C (Last 1)</Text>
                  <Text style={styles.payoutValue}>₹100</Text>
                </View>
              </View>
            </View>
          </BlurView>
        ))}
        {results.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={56} color="rgba(255, 215, 0, 0.4)" />
            <Text style={styles.emptyText}>No results declared yet</Text>
          </View>
        )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.3)',
  },
  backButton: { padding: 8 },
  title: {
    fontSize: 18,
    color: '#FFD700',
    letterSpacing: 1.5,
  },
  placeholder: {
    width: 40,
  },
  resultCard: {
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  lotteryName: {
    fontSize: 16,
    color: '#FFFDD0',
  },
  resultDate: {
    fontSize: 11,
    color: '#888',
    marginTop: 4,
  },
  resultBody: {
    gap: 12,
  },
  label: {
    fontSize: 12,
    color: '#D4AF37',
    marginTop: 8,
  },
  officialNumber: {
    fontSize: 16,
    color: '#FFD700',
  },
  winningNumbersContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 8,
  },
  digitBox: {
    width: 60,
    height: 60,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: {
    fontSize: 32,
    color: '#FFD700',
  },
  payoutInfo: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  payoutTitle: {
    fontSize: 12,
    color: '#D4AF37',
    marginBottom: 8,
  },
  payoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  payoutLabel: {
    fontSize: 12,
    color: '#888',
  },
  payoutValue: {
    fontSize: 12,
    color: '#FFD700',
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
