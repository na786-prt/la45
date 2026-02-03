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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Results</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#8B5CF6" />}>
        {results.map((result) => (
          <View key={result._id} style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View>
                <Text style={styles.lotteryName}>{result.lottery_name}</Text>
                <Text style={styles.resultDate}>{new Date(result.entered_at).toLocaleDateString()}</Text>
              </View>
              <Ionicons name="trophy" size={24} color="#FFD700" />
            </View>

            <View style={styles.resultBody}>
              <Text style={styles.label}>Official Number</Text>
              <Text style={styles.officialNumber}>{result.official_number}</Text>
              
              <Text style={styles.label}>Last 3 Digits (Winning)</Text>
              <View style={styles.winningNumbersContainer}>
                {result.last_3_digits.split('').map((digit: string, index: number) => (
                  <View key={index} style={styles.digitBox}>
                    <Text style={styles.digit}>{digit}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.payoutInfo}>
                <Text style={styles.payoutTitle}>Winning Combinations:</Text>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>ABC (Exact): </Text>
                  <Text style={styles.payoutValue}>₹10,000</Text>
                </View>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>BC (Last 2): </Text>
                  <Text style={styles.payoutValue}>₹1,000 or ₹500</Text>
                </View>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>C (Last 1): </Text>
                  <Text style={styles.payoutValue}>₹100</Text>
                </View>
              </View>
            </View>
          </View>
        ))}
        {results.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color="#666" />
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
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  placeholder: {
    width: 40,
  },
  resultCard: {
    backgroundColor: '#1a1a1a',
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  lotteryName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  resultDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  resultBody: {
    gap: 12,
  },
  label: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
  },
  officialNumber: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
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
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  payoutInfo: {
    backgroundColor: '#0a0a0a',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  payoutTitle: {
    fontSize: 12,
    color: '#FFD700',
    fontWeight: '600',
    marginBottom: 8,
  },
  payoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  payoutLabel: {
    fontSize: 12,
    color: '#999',
  },
  payoutValue: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 64,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
});
