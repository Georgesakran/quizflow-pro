import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, Keyboard, TouchableWithoutFeedback, ScrollView } from 'react-native';
import { deckAPI } from '../api/apiClient';

export default function GeneratorScreen({ route, navigation }) {
  // Destructured both deckId and deckTitle safely from navigation parameters
  const { deckId, deckTitle } = route.params;

  // State Management Hooks
  const [sessionTitle, setSessionTitle] = useState(''); // ⭐ NEW STATE FOR TITLE
  const [textMaterial, setTextMaterial] = useState('');
  const [cardCount, setCardCount] = useState('5');
  const [generating, setGenerating] = useState(false);
  const [errorLog, setErrorLog] = useState('');

  const handleAISubmit = async () => {
    if (!sessionTitle.trim()) {
      setErrorLog('Please enter a descriptive quiz topic title.');
      return;
    }

    if (textMaterial.trim().length < 10) {
      setErrorLog('Please paste a more substantial study text (minimum 10 characters).');
      return;
    }

    const countInt = parseInt(cardCount, 10);
    if (isNaN(countInt) || countInt < 1 || countInt > 20) {
      setErrorLog('Please specify a deck increment count between 1 and 20.');
      return;
    }

    try {
      Keyboard.dismiss();
      setErrorLog('');
      setGenerating(true);

      // ⭐ BUNDLED PAYLOAD OBJECT: Matches FastAPI's backend GenerateRequest Schema exactly
      const payload = {
        text: textMaterial.trim(),
        count: countInt,
        title: sessionTitle.trim()
      };

      // Trigger the upgraded backend API endpoint, passing the structured payload
      const response = await deckAPI.generateAICards(deckId, payload);
      
      alert(`🎉 Success! ${response.data.message || 'Cards generated successfully.'}`);
      navigation.goBack(); // Return control cleanly back to StudyScreen timeline
    } catch (error) {
      console.error("AI card composition failure:", error);
      const serverErrorMessage = error.response?.data?.detail || 'Verify your backend terminal logs and OpenAI API token variable configuration.';
      setErrorLog(`Generation Error: ${serverErrorMessage}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      {/* ScrollView wrapper prevents layout distortion or clipping when the native keyboard pops open */}
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        
        {/* --- ⭐ NEW: TOPIC TITLE SELECTION VIEW CONTAINER --- */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>🏷️ Quiz Topic Title</Text>
          <Text style={styles.subLabel}>
            Provide a clean title for this specific run instance (e.g., Real Madrid Legends, El Clásico Trivia).
          </Text>
          <TextInput
            style={styles.titleInput}
            placeholder="Enter quiz topic name..."
            placeholderTextColor="#9CA3AF"
            value={sessionTitle}
            onChangeText={setSessionTitle}
            editable={!generating}
            autoCapitalize="words"
          />
        </View>

        {/* --- SOURCE MATERIAL CONTEXT INPUT --- */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>🧠 Paste Study Material / Text Notes</Text>
          <Text style={styles.subLabel}>
            Paste documentation, code reference models, or conceptual paragraphs here. Our AI will automatically extract high-yield active recall questions.
          </Text>
          <TextInput
            style={styles.textArea}
            placeholder="Example: The core concept of a REST API is that resources are identified by URIs, and operations are performed using standard HTTP methods like GET, POST, PUT, and DELETE..."
            placeholderTextColor="#9CA3AF"
            value={textMaterial}
            onChangeText={setTextMaterial}
            multiline={true}
            numberOfLines={8}
            editable={!generating}
          />
        </View>

        {/* --- COUNT OPERATION INPUT --- */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>🔢 Card Volume Count</Text>
          <TextInput
            style={styles.countInput}
            value={cardCount}
            onChangeText={setCardCount}
            keyboardType="number-pad"
            maxLength={2}
            editable={!generating}
          />
          <Text style={styles.countHint}>Max 20 cards per batch generation operation.</Text>
        </View>

        {errorLog ? <Text style={styles.errorBanner}>{errorLog}</Text> : null}

        {/* --- ACTION PROCESSING HANDLER PANEL --- */}
        <View style={styles.actionContainer}>
          {generating ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="large" color="#10B981" />
              <Text style={styles.loaderText}>OpenAI is reading material and generating structured models...</Text>
            </View>
          ) : (
            <TouchableOpacity style={styles.generateBtn} onPress={handleAISubmit}>
              <Text style={styles.generateBtnText}>✨ Generate & Insert Flashcards</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#F9FAFB' },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '700', color: '#1F2937', marginBottom: 6 },
  subLabel: { fontSize: 13, color: '#6B7280', marginBottom: 10, lineHeight: 18 },
  // ⭐ STYLING FOR THE NEW TOPIC INPUT CONTAINER
  titleInput: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#374151',
    fontWeight: '500'
  },
  textArea: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
    height: 150,
    fontSize: 15,
    textAlignVertical: 'top',
    color: '#374151'
  },
  countInput: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 10,
    width: 60,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    color: '#1F2937'
  },
  countHint: { fontSize: 12, color: '#9CA3AF', marginTop: 4 },
  errorBanner: { backgroundColor: '#FEF2F2', borderColor: '#FEE2E2', borderWidth: 1, color: '#DC2626', padding: 12, borderRadius: 8, fontSize: 13, fontWeight: '500', marginBottom: 16, lineHeight: 18 },
  actionContainer: { marginTop: 10, paddingBottom: 20 },
  generateBtn: { backgroundColor: '#10B981', padding: 16, borderRadius: 12, alignItems: 'center', shadowColor: '#10B981', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  generateBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  loaderBox: { alignItems: 'center', paddingVertical: 12 },
  loaderText: { marginTop: 12, color: '#059669', fontWeight: '600', fontSize: 14, textAlign: 'center', paddingHorizontal: 16 }
});