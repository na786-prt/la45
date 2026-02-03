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
import api from '../../utils/api';

export default function AdminResultsScreen() {
  const router = useRouter();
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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Enter Results</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView>
        <Text style={styles.instructions}>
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
              <Text style={styles.gameName}>{game.name}</Text>
              <Text style={styles.gameTime}>Result Time: {game.result_time}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#FFD700" />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Enter Result</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={28} color="#fff" />
              </TouchableOpacity>
            </View>

            {selectedGame && (
              <View style={styles.modalBody}>
                <View style={styles.gameInfoCard}>
                  <Text style={styles.label}>Game</Text>
                  <Text style={styles.value}>{selectedGame.name}</Text>
                </View>

                <Text style={styles.label}>Official Lottery Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter full lottery number"
                  placeholderTextColor="#666"
                  value={officialNumber}
                  onChangeText={setOfficialNumber}
                  keyboardType="number-pad"
                />
                <Text style={styles.hint}>Last 3 digits will be used for settlement</Text>

                {officialNumber.length >= 3 && (
                  <View style={styles.previewCard}>
                    <Text style={styles.previewLabel}>Last 3 Digits (Winning):</Text>
                    <View style={styles.digitsContainer}>
                      {officialNumber.slice(-3).padStart(3, '0').split('').map((digit, index) => (
                        <View key={index} style={styles.digitBox}>
                          <Text style={styles.digit}>{digit}</Text>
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
                  <Text style={styles.submitButtonText}>{loading ? 'Submitting...' : 'Submit Result'}</Text>
                </TouchableOpacity>

                <Text style={styles.warning}>
                  ⚠️ This action will settle all bets and credit winnings automatically. Cannot be undone.
                </Text>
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
  instructions: {
    fontSize: 14,
    color: '#999',
    padding: 16,
    lineHeight: 20,
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
  },
  gameInfo: {
    flex: 1,
  },
  gameName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  gameTime: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    minHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalBody: {
    padding: 16,
  },
  gameInfoCard: {
    backgroundColor: '#0a0a0a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  input: {
    backgroundColor: '#0a0a0a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#fff',
    marginTop: 8,
  },
  hint: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  previewCard: {
    backgroundColor: '#0a0a0a',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    alignItems: 'center',
  },
  previewLabel: {
    fontSize: 14,
    color: '#FFD700',
    marginBottom: 12,
  },
  digitsContainer: {
    flexDirection: 'row',
    gap: 12,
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
  submitButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  warning: {
    fontSize: 12,
    color: '#F59E0B',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 18,
  },
});
