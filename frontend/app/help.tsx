import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import useCustomFonts from '../hooks/useFonts';

export default function HelpScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();

  const faqs = [
    {
      question: 'How do I place a bet?',
      answer: 'Select a lottery game from the home screen, choose your numbers, set quantity, and tap "Add to Cart". Review your bets and tap "Place All Bets" to confirm.',
    },
    {
      question: 'When is the bet cutoff time?',
      answer: 'Betting closes 3 minutes before the result time for each lottery. Check the countdown timer on each game card.',
    },
    {
      question: 'How do I add money to my wallet?',
      answer: 'Open Wallet → Add Money, pay to the shown UPI ID, then submit the amount and UTR/transaction ID. Admin will approve shortly.',
    },
    {
      question: 'How long does withdrawal take?',
      answer: 'Withdrawals are processed within 24-48 hours after admin approval. Minimum withdrawal is ₹300 with a 3% fee.',
    },
    {
      question: 'What are the bet types?',
      answer: 'Single (₹11 → ₹100), Double (₹12 → ₹1,000), Triple (₹22 → ₹10,000 for ABC match or ₹500 for BC match)',
    },
    {
      question: 'How are winnings calculated?',
      answer: 'Single: Last digit matches. Double: Last 2 digits match. Triple: All 3 digits match (₹10,000) or last 2 digits match (₹500). Your quantity multiplies the winning amount.',
    },
    {
      question: 'When are results declared?',
      answer: 'Results are declared at fixed times: Dear-1 (1:00 PM), Kerala-3 (3:00 PM), Dear-6 (6:00 PM), Dear-8 (8:00 PM)',
    },
    {
      question: 'Is my money safe?',
      answer: 'Yes, all transactions are secured. Your wallet balance is maintained separately and only deducted when you place bets.',
    },
    {
      question: 'Can I cancel a bet?',
      answer: 'No, once a bet is placed, it cannot be cancelled. Please review carefully before confirming.',
    },
    {
      question: 'What if I forget my MPIN?',
      answer: 'You can reset your MPIN by verifying your mobile number with OTP.',
    },
  ];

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
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>HELP & FAQ</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView style={styles.content}>
        <BlurView intensity={16} tint="dark" style={styles.introCard}>
          <Ionicons name="help-circle" size={40} color="#00F5FF" />
          <Text style={[styles.introTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>Need Assistance?</Text>
          <Text style={[styles.introText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
            Find answers to frequently asked questions below
          </Text>
        </BlurView>

        {faqs.map((faq, index) => (
          <BlurView key={index} intensity={12} tint="dark" style={styles.faqCard}>
            <View style={styles.faqQuestion}>
              <Ionicons name="help-circle-outline" size={18} color="#00F5FF" />
              <Text style={[styles.questionText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{faq.question}</Text>
            </View>
            <Text style={[styles.answerText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>{faq.answer}</Text>
          </BlurView>
        ))}

        <LinearGradient colors={['rgba(157, 0, 255, 0.3)', 'rgba(0, 245, 255, 0.25)']} style={styles.contactCard}>
          <Text style={[styles.contactTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>Still need help?</Text>
          <Text style={[styles.contactText, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
            Contact our support team
          </Text>
          <TouchableOpacity style={styles.contactButton}>
            <Ionicons name="chatbubbles" size={18} color="#0A0E27" />
            <Text style={[styles.contactButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>CONTACT SUPPORT</Text>
          </TouchableOpacity>
        </LinearGradient>

        <View style={{ height: 50 }} />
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
  content: {
    flex: 1,
  },
  introCard: {
    alignItems: 'center',
    padding: 32,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.3)',
  },
  introTitle: {
    fontSize: 18,
    color: '#00F5FF',
    marginTop: 16,
  },
  introText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  faqCard: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.35)',
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    color: '#fff',
  },
  answerText: {
    fontSize: 14,
    color: '#999',
    lineHeight: 20,
    marginLeft: 28,
  },
  contactCard: {
    marginHorizontal: 16,
    marginTop: 24,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.3)',
  },
  contactTitle: {
    fontSize: 16,
    color: '#fff',
  },
  contactText: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginTop: 8,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00F5FF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
    gap: 8,
  },
  contactButtonText: {
    fontSize: 12,
    color: '#0A0E27',
    letterSpacing: 1,
  },
});
