import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import useCustomFonts from '../hooks/useFonts';

interface ReceiptBet {
  position: string;
  betType: string;
  numbers: string;
  quantity: number;
  totalAmount: number;
  potentialWin: number;
}

interface ReceiptPayload {
  gameName: string;
  placedAt: string;
  betCount: number;
  totalAmount: number;
  potentialWin: number;
  bets: ReceiptBet[];
}

export default function BetReceiptScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const { data } = useLocalSearchParams<{ data?: string }>();
  const [receipt, setReceipt] = useState<ReceiptPayload | null>(null);

  useEffect(() => {
    if (!data) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(data));
      setReceipt(parsed);
    } catch (error) {
      setReceipt(null);
    }
  }, [data]);

  if (!receipt) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="document-text" size={48} color="#00F5FF" />
          <Text style={[styles.emptyTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>NO RECEIPT</Text>
          <Text style={styles.emptyText}>Your bet receipt will appear here after placing bets.</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/home')}>
            <LinearGradient colors={['#9D00FF', '#FF006E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryGradient}>
              <Text style={[styles.primaryButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>GO HOME</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(157, 0, 255, 0.3)', 'rgba(255, 0, 110, 0.3)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.replace('/home')} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#00F5FF" />
        </TouchableOpacity>
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>BET RECEIPT</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView style={styles.scrollView}>
        <BlurView intensity={18} tint="dark" style={styles.receiptCard}>
          <View style={styles.receiptHeader}>
            <Text style={[styles.gameName, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{receipt.gameName}</Text>
            <Text style={styles.timestamp}>{new Date(receipt.placedAt).toLocaleString()}</Text>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>BETS</Text>
              <Text style={[styles.summaryValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{receipt.betCount}</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>TOTAL</Text>
              <Text style={[styles.summaryValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{receipt.totalAmount}</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>POTENTIAL</Text>
              <Text style={[styles.summaryValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{receipt.potentialWin}</Text>
            </View>
          </View>

          <View style={styles.listSection}>
            <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>/// BET DETAILS</Text>
            {receipt.bets.map((bet, index) => (
              <View key={`${bet.position}-${index}`} style={styles.betRow}>
                <View>
                  <Text style={[styles.betText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>
                    {bet.position.toUpperCase()} • {bet.numbers} x{bet.quantity}
                  </Text>
                  <Text style={styles.betSub}>{bet.betType.toUpperCase()} BET</Text>
                </View>
                <Text style={[styles.betAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{bet.totalAmount}</Text>
              </View>
            ))}
          </View>
        </BlurView>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push('/my-bets')}>
            <Text style={[styles.secondaryButtonText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>MY BETS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/home')}>
            <LinearGradient colors={['#9D00FF', '#FF006E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryGradient}>
              <Text style={[styles.primaryButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>GO HOME</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0E27' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 0, 110, 0.3)',
  },
  backButton: { padding: 8 },
  title: { fontSize: 18, color: '#FF006E', letterSpacing: 1.5 },
  placeholder: { width: 40 },
  scrollView: { flex: 1 },
  receiptCard: {
    margin: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.3)',
  },
  receiptHeader: { marginBottom: 16 },
  gameName: { fontSize: 18, color: '#00F5FF' },
  timestamp: { fontSize: 12, color: '#999', marginTop: 6 },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  summaryBox: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.4)',
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: 10, color: '#666', letterSpacing: 1 },
  summaryValue: { fontSize: 12, color: '#00F5FF', marginTop: 6 },
  listSection: { marginTop: 8 },
  sectionTitle: { fontSize: 12, color: '#FF006E', letterSpacing: 1.5, marginBottom: 8 },
  betRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.4)',
    backgroundColor: 'rgba(0,0,0,0.45)',
    marginBottom: 8,
  },
  betText: { fontSize: 12, color: '#fff' },
  betSub: { fontSize: 10, color: '#666', marginTop: 4 },
  betAmount: { fontSize: 12, color: '#00F5FF' },
  actionRow: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginTop: 8 },
  secondaryButton: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00F5FF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  secondaryButtonText: { fontSize: 12, color: '#00F5FF', letterSpacing: 1 },
  primaryButton: { flex: 1, borderRadius: 10, overflow: 'hidden' },
  primaryGradient: { paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { fontSize: 12, color: '#fff', letterSpacing: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, color: '#00F5FF', marginTop: 16, letterSpacing: 2 },
  emptyText: { fontSize: 12, color: '#999', marginTop: 8, textAlign: 'center' },
});
