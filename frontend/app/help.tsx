import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import useCustomFonts from '../hooks/useFonts';

export default function HelpScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();

  const faqs = [
    {
      question: 'How do I place a bet?',
      answer: 'Go to the Home screen, select an active game, enter your numbers and quantity, then add to cart and place your bets.',
    },
    {
      question: 'What are the payout rates?',
      answer: 'Single digit (A/B/C): ₹11 bet → ₹100 win. Double digit (AB/BC/AC): ₹12 bet → ₹1,000 win. Triple digit (ABC): ₹22 bet → ₹10,000 win (exact match) or ₹500 (BC match).',
    },
    {
      question: 'How do I deposit money?',
      answer: 'Go to Wallet > Add Money. Pay to the displayed UPI ID, then enter the amount and UTR number. Your deposit will be credited after admin approval.',
    },
    {
      question: 'How do I withdraw money?',
      answer: 'Go to Wallet > Withdraw. Enter amount (minimum ₹300) and select UPI or Bank. A 3% fee applies. Withdrawals are processed after admin approval.',
    },
    {
      question: 'When are results declared?',
      answer: 'Results are declared daily after the lottery draw time. Check the Results page for the latest winning numbers.',
    },
    {
      question: 'How long does deposit/withdrawal take?',
      answer: 'Deposits and withdrawals are manually processed by admin. Typically within 24 hours.',
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(212, 175, 55, 0.35)', 'rgba(183, 110, 121, 0.35)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFD700" />
        </TouchableOpacity>
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>HELP & FAQ</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView style={styles.content}>
        <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>/// FREQUENTLY ASKED QUESTIONS</Text>

        {faqs.map((faq, index) => (
          <BlurView key={index} intensity={15} tint="dark" style={styles.faqCard}>
            <View style={styles.questionRow}>
              <Ionicons name="help-circle" size={20} color="#FFD700" />
              <Text style={[styles.question, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{faq.question}</Text>
            </View>
            <Text style={styles.answer}>{faq.answer}</Text>
          </BlurView>
        ))}

        <View style={styles.contactSection}>
          <Text style={[styles.sectionTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>/// NEED MORE HELP?</Text>
          <BlurView intensity={20} tint="dark" style={styles.contactCard}>
            <Ionicons name="mail-outline" size={32} color="#FFD700" />
            <Text style={[styles.contactText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Contact Support</Text>
            <Text style={styles.contactEmail}>support@triplewin.com</Text>
          </BlurView>
        </View>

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
  content: { flex: 1, padding: 16 },
  sectionTitle: { fontSize: 13, color: '#D4AF37', marginBottom: 16, marginTop: 8, letterSpacing: 2 },
  faqCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  questionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  question: { fontSize: 14, color: '#FFFDD0', flex: 1 },
  answer: { fontSize: 13, color: '#888', lineHeight: 20 },
  contactSection: { marginTop: 16 },
  contactCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.35)',
  },
  contactText: { fontSize: 16, color: '#FFFDD0', marginTop: 12 },
  contactEmail: { fontSize: 14, color: '#FFD700', marginTop: 8 },
});
