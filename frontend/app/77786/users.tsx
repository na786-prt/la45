import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import api from '../../utils/api';
import useCustomFonts from '../../hooks/useFonts';

export default function AdminUsersScreen() {
  const router = useRouter();
  const fontsLoaded = useCustomFonts();
  const [users, setUsers] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Edit balance modal
  const [editModal, setEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [newBalance, setNewBalance] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const response = await api.get('/admin/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUsers();
    setRefreshing(false);
  };

  const openEditModal = (user: any) => {
    setSelectedUser(user);
    setNewBalance(user.wallet_balance.toString());
    setReason('');
    setEditModal(true);
  };

  const handleUpdateBalance = async () => {
    if (!newBalance || isNaN(parseFloat(newBalance))) {
      Alert.alert('Error', 'Please enter a valid balance');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Error', 'Please enter a reason for the update');
      return;
    }

    setLoading(true);
    try {
      await api.post('/admin/users/update-balance', {
        user_id: selectedUser._id,
        new_balance: parseFloat(newBalance),
        reason: reason.trim()
      });
      Alert.alert('Success', `Balance updated to ₹${parseFloat(newBalance).toFixed(2)}`);
      setEditModal(false);
      loadUsers();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to update balance');
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user => 
    user.mobile?.includes(searchQuery)
  );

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
        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>MANAGE USERS</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#D4AF37" />
        <TextInput
          style={[styles.searchInput, fontsLoaded && { fontFamily: 'Rajdhani' }]}
          placeholder="Search by mobile number..."
          placeholderTextColor="#666"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFD700" />}
      >
        <View style={styles.statsRow}>
          <BlurView intensity={15} tint="dark" style={styles.statCard}>
            <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>{users.length}</Text>
            <Text style={styles.statLabel}>Total Users</Text>
          </BlurView>
          <BlurView intensity={15} tint="dark" style={styles.statCard}>
            <Text style={[styles.statValue, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
              ₹{users.reduce((sum, u) => sum + (u.wallet_balance || 0), 0).toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>Total Balance</Text>
          </BlurView>
        </View>

        {filteredUsers.map((user) => (
          <BlurView key={user._id} intensity={15} tint="dark" style={styles.userCard}>
            <View style={styles.userInfo}>
              <View style={styles.userAvatar}>
                <Ionicons name="person" size={24} color="#FFD700" />
              </View>
              <View style={styles.userDetails}>
                <Text style={[styles.userMobile, fontsLoaded && { fontFamily: 'Orbitron' }]}>{user.mobile}</Text>
                <Text style={styles.userDate}>
                  Joined: {new Date(user.created_at).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.userBalance}>
                <Text style={[styles.balanceAmount, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                  ₹{user.wallet_balance?.toFixed(2) || '0.00'}
                </Text>
                <Text style={styles.balanceLabel}>Balance</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.editButton} onPress={() => openEditModal(user)}>
              <LinearGradient
                colors={['#FFD700', '#D4AF37']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.editGradient}
              >
                <Ionicons name="create-outline" size={16} color="#000" />
                <Text style={[styles.editText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>EDIT BALANCE</Text>
              </LinearGradient>
            </TouchableOpacity>
          </BlurView>
        ))}

        {filteredUsers.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={48} color="rgba(255, 215, 0, 0.3)" />
            <Text style={styles.emptyText}>No users found</Text>
          </View>
        )}
      </ScrollView>

      {/* Edit Balance Modal */}
      <Modal visible={editModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <BlurView intensity={30} tint="dark" style={styles.modalContent}>
            <Text style={[styles.modalTitle, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>EDIT USER BALANCE</Text>
            
            {selectedUser && (
              <>
                <View style={styles.userPreview}>
                  <Ionicons name="person-circle" size={40} color="#FFD700" />
                  <View style={{ marginLeft: 12 }}>
                    <Text style={[styles.previewMobile, fontsLoaded && { fontFamily: 'Orbitron' }]}>{selectedUser.mobile}</Text>
                    <Text style={styles.previewBalance}>Current: ₹{selectedUser.wallet_balance?.toFixed(2)}</Text>
                  </View>
                </View>

                <Text style={[styles.inputLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>NEW BALANCE (₹)</Text>
                <TextInput
                  style={[styles.input, fontsLoaded && { fontFamily: 'Orbitron' }]}
                  value={newBalance}
                  onChangeText={setNewBalance}
                  keyboardType="numeric"
                  placeholder="Enter new balance"
                  placeholderTextColor="#666"
                />

                <Text style={[styles.inputLabel, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>REASON FOR UPDATE</Text>
                <TextInput
                  style={[styles.input, styles.reasonInput, fontsLoaded && { fontFamily: 'Rajdhani' }]}
                  value={reason}
                  onChangeText={setReason}
                  placeholder="e.g., Manual adjustment, Bonus, etc."
                  placeholderTextColor="#666"
                  multiline
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelButton} onPress={() => setEditModal(false)}>
                    <Text style={[styles.cancelText, fontsLoaded && { fontFamily: 'Rajdhani-Bold' }]}>CANCEL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.confirmButton, loading && { opacity: 0.5 }]} 
                    onPress={handleUpdateBalance}
                    disabled={loading}
                  >
                    <LinearGradient
                      colors={['#FFD700', '#D4AF37']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.confirmGradient}
                    >
                      <Text style={[styles.confirmText, fontsLoaded && { fontFamily: 'Orbitron-Bold' }]}>
                        {loading ? 'UPDATING...' : 'UPDATE'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </BlurView>
        </View>
      </Modal>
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(26, 26, 26, 0.8)',
    margin: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  searchInput: { flex: 1, color: '#FFD700', marginLeft: 10, fontSize: 14 },
  statsRow: { flexDirection: 'row', padding: 16, gap: 12 },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  statValue: { fontSize: 20, color: '#FFD700' },
  statLabel: { fontSize: 11, color: '#888', marginTop: 4 },
  userCard: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  userInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  userDetails: { flex: 1, marginLeft: 12 },
  userMobile: { fontSize: 16, color: '#FFFDD0' },
  userDate: { fontSize: 11, color: '#666', marginTop: 4 },
  userBalance: { alignItems: 'flex-end' },
  balanceAmount: { fontSize: 18, color: '#FFD700' },
  balanceLabel: { fontSize: 10, color: '#888', marginTop: 2 },
  editButton: { borderRadius: 8, overflow: 'hidden' },
  editGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  editText: { fontSize: 12, color: '#000', letterSpacing: 1 },
  emptyContainer: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 14, color: '#666', marginTop: 12 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  modalTitle: { fontSize: 18, color: '#FFD700', textAlign: 'center', marginBottom: 20, letterSpacing: 2 },
  userPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  previewMobile: { fontSize: 16, color: '#FFD700' },
  previewBalance: { fontSize: 12, color: '#888', marginTop: 2 },
  inputLabel: { fontSize: 12, color: '#D4AF37', marginBottom: 8, letterSpacing: 1 },
  input: {
    backgroundColor: 'rgba(26, 26, 26, 0.8)',
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 8,
    padding: 12,
    color: '#FFD700',
    fontSize: 16,
    marginBottom: 16,
  },
  reasonInput: { minHeight: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0115F',
    alignItems: 'center',
  },
  cancelText: { fontSize: 14, color: '#E0115F', letterSpacing: 1 },
  confirmButton: { flex: 1, borderRadius: 8, overflow: 'hidden' },
  confirmGradient: { paddingVertical: 14, alignItems: 'center' },
  confirmText: { fontSize: 14, color: '#000', letterSpacing: 1 },
});
