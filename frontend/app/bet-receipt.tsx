import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import useCustomFonts from '../hooks/useFonts';

export default function BetReceiptScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ data?: string }>();
  const fontsLoaded = useCustomFonts();
  const [receipt, setReceipt] = useState<any>(null);
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (params.data) {
      try {
        const decoded = JSON.parse(decodeURIComponent(params.data));
        setReceipt(decoded);
      } catch (e) {
        setReceipt(null);
      }
    }
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, [params.data]);

  if (!receipt) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={64} color="rgba(255, 215, 0, 0.4)" />
          <Text style={styles.emptyTitle}>NO RECEIPT</Text>
          <Text style={styles.emptyText}>Your bet receipt will appear here after placing bets.</Text>
          <TouchableOpacity style={styles.goHomeButton} onPress={() => router.replace('/home')}>
            <LinearGradient colors={['#FFD700', '#D4AF37']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goHomeGradient}>
              <Text style={styles.goHomeText}>GO HOME</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(212, 175, 55, 0.3)', 'rgba(183, 110, 121, 0.3)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.placeholder} />
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>BET RECEIPT</Text>
        <TouchableOpacity onPress={() => router.replace('/home')} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#FFD700" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.successContainer}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={64} color="#50C878" />
            </View>
            <Text style={[styles.successTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>BETS PLACED!</Text>
            <Text style={styles.successSubtitle}>Your bets have been successfully submitted</Text>
          </View>

          <BlurView intensity={20} tint="dark" style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>GAME</Text>
              <Text style={[styles.summaryValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{receipt.gameName}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>PLACED AT</Text>
              <Text style={[styles.summaryValue, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{new Date(receipt.placedAt).toLocaleString()}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>BETS</Text>
                <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{receipt.betCount}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>TOTAL</Text>
                <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{receipt.totalAmount}</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>POTENTIAL</Text>
                <Text style={[styles.statValueGreen, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{receipt.potentialWin}</Text>
              </View>
            </View>
          </BlurView>

          <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>/// BET DETAILS</Text>
          {receipt.bets && receipt.bets.map((bet: any, index: number) => (
            <BlurView key={index} intensity={15} tint="dark" style={styles.betCard}>
              <View style={styles.betHeader}>
                <Text style={[styles.betPosition, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{bet.position.toUpperCase()}</Text>
                <View style={styles.betTypeBadge}>
                  <Text style={styles.betTypeText}>{bet.betType.toUpperCase()}</Text>
                </View>
              </View>
              <View style={styles.betDetails}>
                <View style={styles.betDetailRow}>
                  <Text style={styles.betDetailLabel}>Numbers</Text>
                  <Text style={[styles.betNumbers, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{bet.numbers}</Text>
                </View>
                <View style={styles.betDetailRow}>
                  <Text style={styles.betDetailLabel}>Quantity</Text>
                  <Text style={styles.betDetailValue}>x{bet.quantity}</Text>
                </View>
                <View style={styles.betDetailRow}>
                  <Text style={styles.betDetailLabel}>Amount</Text>
                  <Text style={[styles.betAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>₹{bet.totalAmount}</Text>
                </View>
              </View>
            </BlurView>
          ))}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.footerButton} onPress={() => router.push('/my-bets')}>
          <Text style={[styles.footerButtonText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>MY BETS</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.footerButtonPrimary} onPress={() => router.replace('/home')}>
          <LinearGradient colors={['#FFD700', '#D4AF37']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.footerButtonGradient}>
            <Text style={[styles.footerButtonPrimaryText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>GO HOME</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(212, 175, 55, 0.3)' },
  placeholder: { width: 40 },
  title: { fontSize: 18, color: '#FFD700', letterSpacing: 2 },
  closeButton: { padding: 8 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },
  successContainer: { alignItems: 'center', marginBottom: 24 },
  successIcon: { marginBottom: 12 },
  successTitle: { fontSize: 24, color: '#50C878', letterSpacing: 2 },
  successSubtitle: { fontSize: 12, color: '#888', marginTop: 8 },
  summaryCard: { borderRadius: 16, padding: 16, borderWidth: 1, borderColor: 'rgba(255, 215, 0, 0.3)', marginBottom: 24 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  summaryLabel: { fontSize: 11, color: '#888', letterSpacing: 1 },
  summaryValue: { fontSize: 14, color: '#FFD700' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { alignItems: 'center' },
  statLabel: { fontSize: 10, color: '#888', letterSpacing: 1 },
  statValue: { fontSize: 18, color: '#FFD700', marginTop: 4 },
  statValueGreen: { fontSize: 18, color: '#50C878', marginTop: 4 },
  sectionTitle: { fontSize: 13, color: '#D4AF37', marginBottom: 12, letterSpacing: 2 },
  betCard: { borderRadius: 12, padding: 14, borderWidth: 1, borderColor: 'rgba(212, 175, 55, 0.3)', marginBottom: 10 },
  betHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  betPosition: { fontSize: 14, color: '#FFD700' },
  betTypeBadge: { backgroundColor: 'rgba(212, 175, 55, 0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  betTypeText: { fontSize: 10, color: '#D4AF37', letterSpacing: 1 },
  betDetails: { gap: 6 },
  betDetailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  betDetailLabel: { fontSize: 12, color: '#888' },
  betDetailValue: { fontSize: 12, color: '#FFFDD0' },
  betNumbers: { fontSize: 16, color: '#FFD700', letterSpacing: 4 },
  betAmount: { fontSize: 14, color: '#50C878' },
  footer: { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: 'rgba(212, 175, 55, 0.3)' },
  footerButton: { flex: 1, paddingVertical: 14, borderRadius: 10, borderWidth: 1, borderColor: '#D4AF37', alignItems: 'center' },
  footerButtonText: { fontSize: 14, color: '#D4AF37', letterSpacing: 1 },
  footerButtonPrimary: { flex: 1, borderRadius: 10, overflow: 'hidden' },
  footerButtonGradient: { paddingVertical: 14, alignItems: 'center' },
  footerButtonPrimaryText: { fontSize: 14, color: '#000', letterSpacing: 1 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 20, color: '#FFD700', marginTop: 16, letterSpacing: 2 },
  emptyText: { fontSize: 12, color: '#888', marginTop: 8, textAlign: 'center' },
  goHomeButton: { marginTop: 24, borderRadius: 10, overflow: 'hidden' },
  goHomeGradient: { paddingVertical: 14, paddingHorizontal: 32 },
  goHomeText: { fontSize: 12, color: '#000', letterSpacing: 1 },
});
