import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TextInput, TouchableOpacity, ActivityIndicator, Modal, Alert } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { deckAPI } from '../api/apiClient';

export default function HomeScreen({ navigation }) {
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Create Modal State
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');

  // Edit / Action Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const isFocused = useIsFocused();

  const fetchDecks = async () => {
    try {
      setLoading(true);
      const response = await deckAPI.getDecks();
      setDecks(response.data);
    } catch (error) {
      console.error("Error retrieving decks from backend:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchDecks();
    }
  }, [isFocused]);

  const handleCreateDeck = async () => {
    if (!newTitle.trim()) return;
    try {
      await deckAPI.createDeck(newTitle, newDescription);
      setNewTitle('');
      setNewDescription('');
      setCreateModalVisible(false);
      fetchDecks();
    } catch (error) {
      console.error("Failed to commit new deck:", error);
    }
  };

  const handleOpenEditModal = (deck) => {
    setSelectedDeckId(deck._id);
    setEditTitle(deck.title);
    setEditDescription(deck.description || '');
    setEditModalVisible(true);
  };

  const handleUpdateDeck = async () => {
    if (!editTitle.trim()) return;
    try {
      // Calls your API update endpoint
      await deckAPI.updateDeck(selectedDeckId, editTitle, editDescription);
      setEditModalVisible(false);
      fetchDecks();
    } catch (error) {
      console.error("Failed to update chosen deck details:", error);
    }
  };

  const handleDeleteDeck = () => {
    Alert.alert(
      "Delete Deck",
      "Are you absolutely sure you want to delete this deck? All associated session records will be permanently removed.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive", 
          onPress: async () => {
            try {
              // Calls your API delete endpoint
              await deckAPI.deleteDeck(selectedDeckId);
              setEditModalVisible(false);
              fetchDecks();
            } catch (error) {
              console.error("Failed to delete chosen deck:", error);
            }
          } 
        }
      ]
    );
  };

  const renderDeckItem = ({ item }) => (
    <View style={styles.deckCard}>
      <View style={styles.deckHeaderRow}>
        <View style={styles.deckInfo}>
          <Text style={styles.deckTitle}>{item.title}</Text>
          <Text style={styles.deckDesc} numberOfLines={2}>
            {item.description || "No description provided."}
          </Text>
        </View>
        
        {/* Elegant Edit Settings Button */}
        <TouchableOpacity 
          style={styles.editActionTrigger} 
          onPress={() => handleOpenEditModal(item)}
          activeOpacity={0.6}
        >
          <Text style={styles.editIconText}>✏️</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.actionRow}>
        <TouchableOpacity 
          style={styles.openDeckBtn} 
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Study', { deckId: item._id, deckTitle: item.title })}
        >
          <Text style={styles.openDeckBtnText}>Open Deck Timeline ➔</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading && decks.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Loading your study decks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.mainHeader}>
        <Text style={styles.mainTitle}>My Study Decks</Text>
        <Text style={styles.mainSubtitle}>Select a deck to manage sessions and take quizzes</Text>
      </View>

      <FlatList
        data={decks}
        keyExtractor={(item) => item._id}
        renderItem={renderDeckItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No study decks found.</Text>
            <Text style={styles.emptySub}>Tap the plus button below to create your very first deck!</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => setCreateModalVisible(true)}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* CREATE DECK MODAL */}
      <Modal visible={createModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>Create New Deck</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Deck Title (e.g., Computer Science)"
              placeholderTextColor="#9CA3AF"
              value={newTitle}
              onChangeText={setNewTitle}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="What is this deck about? (optional)"
              placeholderTextColor="#9CA3AF"
              value={newDescription}
              onChangeText={setNewDescription}
              multiline={true}
              numberOfLines={3}
            />

            <View style={styles.modalActionGroup}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setCreateModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleCreateDeck}>
                <Text style={styles.saveBtnText}>Create Deck</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* EDIT / MANAGE DECK MODAL */}
      <Modal visible={editModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>Manage Deck Settings</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Update Deck Title"
              placeholderTextColor="#9CA3AF"
              value={editTitle}
              onChangeText={setEditTitle}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Update Description (optional)"
              placeholderTextColor="#9CA3AF"
              value={editDescription}
              onChangeText={setEditDescription}
              multiline={true}
              numberOfLines={3}
            />

            <View style={styles.modalActionGroup}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleUpdateDeck}>
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            {/* Global Context Dangerous Removal Trigger */}
            <TouchableOpacity 
              style={styles.deleteDeckBtn} 
              onPress={handleDeleteDeck}
              activeOpacity={0.8}
            >
              <Text style={styles.deleteDeckBtnText}>🗑️ Permanently Delete Deck</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#4B5563', fontWeight: '600' },
  
  mainHeader: { marginTop: 50, paddingHorizontal: 20, marginBottom: 10 },
  mainTitle: { fontSize: 28, fontWeight: '900', color: '#111827' },
  mainSubtitle: { fontSize: 14, color: '#6B7280', marginTop: 4 },

  listContainer: { padding: 16, paddingBottom: 100 },
  deckCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  deckHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  deckInfo: { flex: 0.9 },
  deckTitle: { fontSize: 20, fontWeight: '800', color: '#1F2937', marginBottom: 6 },
  deckDesc: { fontSize: 14, color: '#6B7280', lineHeight: 20 },
  
  editActionTrigger: { padding: 6, borderRadius: 8, backgroundColor: '#F3F4F6' },
  editIconText: { fontSize: 14 },

  actionRow: { width: '100%' },
  openDeckBtn: { 
    backgroundColor: '#6366F1', 
    paddingVertical: 12, 
    borderRadius: 12, 
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%'
  },
  openDeckBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    backgroundColor: '#111827',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#FFF', fontSize: 32, fontWeight: '300', marginTop: -2 },
  
  emptyContainer: { alignItems: 'center', marginTop: 80, paddingHorizontal: 32 },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 6 },
  emptySub: { fontSize: 14, color: '#9CA3AF', textAlign: 'center', lineHeight: 20 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#FFF', borderRadius: 24, padding: 24, alignItems: 'center' },
  modalHeader: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 20 },
  input: { width: '100%', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 14, marginBottom: 16, fontSize: 15, color: '#111827', backgroundColor: '#F9FAFB' },
  textArea: { height: 90, textAlignVertical: 'top' },
  modalActionGroup: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', gap: 12, marginTop: 8 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F3F4F6' },
  saveBtn: { backgroundColor: '#6366F1' },
  cancelBtnText: { color: '#4B5563', fontWeight: '700', fontSize: 15 },
  saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },

  divider: { height: 1, backgroundColor: '#E5E7EB', width: '100%', marginVertical: 20 },
  deleteDeckBtn: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FEE2E2', width: '100%', padding: 14, borderRadius: 12, alignItems: 'center' },
  deleteDeckBtnText: { color: '#EF4444', fontWeight: '700', fontSize: 15 }
});