import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../../utils/api';
import useCustomFonts from '../../hooks/useFonts';

export default function AdminResultsScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [games, setGames] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedGame, setSelectedGame] = useState<any>(null);
  const [officialNumber, setOfficialNumber] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadGames();
  }, []);

  const loadGames = async () => {
    try {
      const response = await api.get('/admin/games');
      setGames(response.data);
    } catch (error) {
      console.error('Failed to load games:', error);
    }
  };

  const handleEnterResult = async () => {
    if (!officialNumber || officialNumber.length < 3) {
      Alert.alert('Error', 'Please enter a valid official number (at least 3 digits)');
      return;
    }

    if (!/^\d+$/.test(officialNumber)) {
      Alert.alert('Error', 'Official number must contain only digits');
      return;
    }

    const last3 = officialNumber.slice(-3).padStart(3, '0');

    Alert.alert(
      'Confirm Result',
      `Game: ${selectedGame.name}\nOfficial Number: ${officialNumber}\nLast 3 Digits: ${last3}\n\nThis will settle all bets. Continue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await api.post('/admin/enter-result', {
                lottery_id: selectedGame._id,
                official_number: officialNumber,
              });
              
              if (response.data.success) {
                Alert.alert('Success', `Result entered! Last 3 digits: ${response.data.last_3_digits}`);
                setShowModal(false);
                setOfficialNumber('');
                setSelectedGame(null);
              }
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.detail || 'Failed to enter result');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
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
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>ENTER RESULTS</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView>
        <Text style={[styles.instructions, fontsLoaded && { fontFamily: 'Rajdhani' }]}>
          Select a lottery game below to enter the official result number. The last 3 digits will be used to settle all bets automatically.
        </Text>

        {games.filter(g => g.is_active).map((game) => (
          <TouchableOpacity
            key={game._id}
            style={styles.gameCard}
            onPress={() => {
              setSelectedGame(game);
              setShowModal(true);
            }}
          >
            <View style={styles.gameInfo}>
              <Text style={[styles.gameName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{game.name}</Text>
              <Text style={styles.gameTime}>Result Time: {game.result_time}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#00F5FF" />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>ENTER RESULT</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color="#00F5FF" />
              </TouchableOpacity>
            </View>

            {selectedGame && (
              <View style={styles.modalBody}>
                <BlurView intensity={12} tint="dark" style={styles.gameInfoCard}>
                  <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>GAME</Text>
                  <Text style={[styles.value, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{selectedGame.name}</Text>
                </BlurView>

                <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>OFFICIAL LOTTERY NUMBER</Text>
                <TextInput
                  style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                  placeholder="Enter full lottery number"
                  placeholderTextColor="rgba(0, 245, 255, 0.4)"
                  value={officialNumber}
                  onChangeText={setOfficialNumber}
                  keyboardType="number-pad"
                />
                <Text style={styles.hint}>Last 3 digits will be used for settlement</Text>

                {officialNumber.length >= 3 && (
                  <View style={styles.previewCard}>
                    <Text style={[styles.previewLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>LAST 3 DIGITS (WINNING)</Text>
                    <View style={styles.digitsContainer}>
                      {officialNumber.slice(-3).padStart(3, '0').split('').map((digit, index) => (
                        <View key={index} style={styles.digitBox}>
                          <Text style={[styles.digit, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{digit}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                  onPress={handleEnterResult}
                  disabled={loading}
                >
                  <LinearGradient colors={['#9D00FF', '#FF006E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.submitGradient}>
                    <Text style={[styles.submitButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{loading ? 'SUBMITTING...' : 'SUBMIT RESULT'}</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <View style={styles.warningRow}>
                  <Ionicons name="warning" size={18} color="#FF006E" />
                  <Text style={styles.warning}>
                    This action will settle all bets and credit winnings automatically. Cannot be undone.
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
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
    fontSize: 16,
    color: '#FF006E',
    letterSpacing: 1.5,
  },
  placeholder: {
    width: 40,
  },
  instructions: {
    fontSize: 14,
    color: '#00F5FF',
    padding: 16,
    lineHeight: 20,
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.5)',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.35)',
  },
  gameInfo: {
    flex: 1,
  },
  gameName: {
    fontSize: 16,
    color: '#fff',
  },
  gameTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0A0E27',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    minHeight: '80%',
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.2)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  modalTitle: {
    fontSize: 16,
    color: '#FF006E',
    letterSpacing: 1,
  },
  modalBody: {
    padding: 16,
  },
  gameInfoCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 245, 255, 0.3)',
  },
  label: {
    fontSize: 12,
    color: '#00F5FF',
    marginBottom: 4,
  },
  value: {
    fontSize: 18,
    color: '#00F5FF',
  },
  input: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00F5FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#00F5FF',
    marginTop: 8,
  },
  hint: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  previewCard: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.4)',
  },
  previewLabel: {
    fontSize: 14,
    color: '#FF006E',
    marginBottom: 12,
    letterSpacing: 1,
  },
  digitsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  digitBox: {
    width: 60,
    height: 60,
    backgroundColor: 'rgba(0, 245, 255, 0.2)',
    borderWidth: 1,
    borderColor: '#00F5FF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: {
    fontSize: 32,
    color: '#00F5FF',
  },
  submitButton: {
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 24,
  },
  submitGradient: { paddingVertical: 14, alignItems: 'center' },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 12,
    letterSpacing: 1,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 16,
  },
  warning: {
    fontSize: 12,
    color: '#FF006E',
    lineHeight: 18,
    flex: 1,
  },
});
