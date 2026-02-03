import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function HelpScreen() {
  const router = useRouter();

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
      answer: 'Tap "ADD" button, enter amount, make UPI payment, upload screenshot with reference number. Admin will approve within 24 hours.',
    },
    {
      question: 'How long does withdrawal take?',
      answer: 'Withdrawals are processed within 24-48 hours after admin approval. Minimum withdrawal is ₹100.',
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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Help & FAQ</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.introCard}>
          <Ionicons name="help-circle" size={48} color="#8B5CF6" />
          <Text style={styles.introTitle}>How can we help you?</Text>
          <Text style={styles.introText}>
            Find answers to frequently asked questions below
          </Text>
        </View>

        {faqs.map((faq, index) => (
          <View key={index} style={styles.faqCard}>
            <View style={styles.faqQuestion}>
              <Ionicons name="help-circle-outline" size={20} color="#8B5CF6" />
              <Text style={styles.questionText}>{faq.question}</Text>
            </View>
            <Text style={styles.answerText}>{faq.answer}</Text>
          </View>
        ))}

        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Still need help?</Text>
          <Text style={styles.contactText}>
            Contact our support team
          </Text>
          <TouchableOpacity style={styles.contactButton}>
            <Ionicons name="chatbubbles" size={20} color="#fff" />
            <Text style={styles.contactButtonText}>Contact Support</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 50 }} />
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
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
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
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
  },
  introText: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  faqCard: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  questionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  answerText: {
    fontSize: 14,
    color: '#999',
    lineHeight: 20,
    marginLeft: 28,
  },
  contactCard: {
    backgroundColor: '#8B5CF6',
    marginHorizontal: 16,
    marginTop: 24,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: 'bold',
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
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
    gap: 8,
  },
  contactButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8B5CF6',
  },
});
