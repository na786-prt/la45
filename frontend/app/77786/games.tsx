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
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../../utils/api';
import useCustomFonts from '../../hooks/useFonts';

export default function AdminGamesScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [games, setGames] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingGame, setEditingGame] = useState<any>(null);
  const [name, setName] = useState('');
  const [resultTime, setResultTime] = useState('');
  const [cutoffMinutes, setCutoffMinutes] = useState('3');
  const [isActive, setIsActive] = useState(true);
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

  const handleSave = async () => {
    if (!name || !resultTime || !cutoffMinutes) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    // Validate time format HH:MM
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(resultTime)) {
      Alert.alert('Error', 'Invalid time format. Use HH:MM (e.g., 13:00)');
      return;
    }

    setLoading(true);
    try {
      if (editingGame) {
        // Update game
        await api.put(`/admin/games/${editingGame._id}`, {
          name,
          result_time: resultTime,
          cutoff_minutes_before: parseInt(cutoffMinutes),
          is_active: isActive,
        });
        Alert.alert('Success', 'Game updated successfully');
      } else {
        // Create game
        await api.post('/admin/games', {
          name,
          result_time: resultTime,
          cutoff_minutes_before: parseInt(cutoffMinutes),
        });
        Alert.alert('Success', 'Game created successfully');
      }
      
      setShowModal(false);
      resetForm();
      loadGames();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save game');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (game: any) => {
    Alert.alert(
      'Delete Game',
      `Are you sure you want to delete ${game.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/admin/games/${game._id}`);
              Alert.alert('Success', 'Game deleted');
              loadGames();
            } catch (error: any) {
              Alert.alert('Error', 'Failed to delete game');
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setEditingGame(null);
    setName('');
    setResultTime('');
    setCutoffMinutes('3');
    setIsActive(true);
  };

  const openEditModal = (game: any) => {
    setEditingGame(game);
    setName(game.name);
    setResultTime(game.result_time);
    setCutoffMinutes(game.cutoff_minutes_before.toString());
    setIsActive(game.is_active);
    setShowModal(true);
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
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>MANAGE GAMES</Text>
        <TouchableOpacity onPress={() => {
          resetForm();
          setShowModal(true);
        }}>
          <Ionicons name="add-circle" size={26} color="#00F5FF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView>
        {games.map((game) => (
          <BlurView key={game._id} intensity={14} tint="dark" style={styles.gameCard}>
            <View style={styles.gameHeader}>
              <View style={styles.gameInfo}>
                <Text style={[styles.gameName, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>{game.name}</Text>
                <Text style={styles.gameDetail}>Result: {game.result_time}</Text>
                <Text style={styles.gameDetail}>Cutoff: {game.cutoff_minutes_before} min before</Text>
              </View>
              <View style={[styles.statusBadge, game.is_active ? styles.statusActive : styles.statusInactive]}>
                <Text style={[styles.statusText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{game.is_active ? 'ACTIVE' : 'INACTIVE'}</Text>
              </View>
            </View>
            <View style={styles.gameActions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => openEditModal(game)}
              >
                <Ionicons name="create" size={18} color="#00F5FF" />
                <Text style={[styles.actionButtonText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton]}
                onPress={() => handleDelete(game)}
              >
                <Ionicons name="trash" size={18} color="#FF006E" />
                <Text style={[styles.actionButtonText, styles.deleteButtonText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        ))}
      </ScrollView>

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{editingGame ? 'EDIT GAME' : 'ADD NEW GAME'}</Text>
              <TouchableOpacity onPress={() => {
                setShowModal(false);
                resetForm();
              }}>
                <Ionicons name="close" size={24} color="#00F5FF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>GAME NAME</Text>
              <TextInput
                style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                placeholder="e.g., Dear-1, Kerala-3"
                placeholderTextColor="rgba(0, 245, 255, 0.4)"
                value={name}
                onChangeText={setName}
              />

              <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>RESULT TIME (HH:MM)</Text>
              <TextInput
                style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                placeholder="e.g., 13:00, 15:00"
                placeholderTextColor="rgba(0, 245, 255, 0.4)"
                value={resultTime}
                onChangeText={setResultTime}
              />

              <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>CUTOFF MINUTES</Text>
              <TextInput
                style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                placeholder="e.g., 3"
                placeholderTextColor="rgba(0, 245, 255, 0.4)"
                value={cutoffMinutes}
                onChangeText={setCutoffMinutes}
                keyboardType="number-pad"
              />

              {editingGame && (
                <View style={styles.switchRow}>
                  <Text style={[styles.label, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>ACTIVE</Text>
                  <Switch
                    value={isActive}
                    onValueChange={setIsActive}
                    trackColor={{ false: '#222', true: '#00F5FF' }}
                    thumbColor={isActive ? '#0A0E27' : '#999'}
                  />
                </View>
              )}

              <TouchableOpacity
                style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={loading}
              >
                <LinearGradient colors={['#9D00FF', '#FF006E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveGradient}>
                  <Text style={[styles.saveButtonText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{loading ? 'SAVING...' : 'SAVE GAME'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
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
  gameCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(157, 0, 255, 0.35)',
  },
  gameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  gameInfo: {
    flex: 1,
  },
  gameName: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 4,
  },
  gameDetail: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: 'rgba(0, 245, 255, 0.25)',
    borderWidth: 1,
    borderColor: '#00F5FF',
  },
  statusInactive: {
    backgroundColor: 'rgba(255, 0, 110, 0.2)',
    borderWidth: 1,
    borderColor: '#FF006E',
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    letterSpacing: 1,
  },
  gameActions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00F5FF',
    gap: 6,
  },
  deleteButton: {
    borderColor: '#FF006E',
  },
  actionButtonText: {
    color: '#00F5FF',
    fontSize: 12,
    letterSpacing: 1,
  },
  deleteButtonText: {
    color: '#FF006E',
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
    maxHeight: '80%',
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
  label: {
    fontSize: 12,
    color: '#00F5FF',
    marginTop: 16,
    marginBottom: 8,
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
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  saveButton: {
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 24,
    marginBottom: 16,
  },
  saveGradient: { paddingVertical: 14, alignItems: 'center' },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 12,
    letterSpacing: 1,
  },
});
