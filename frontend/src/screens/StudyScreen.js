import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, FlatList, Modal, BackHandler, Animated } from 'react-native';
import { deckAPI, cardAPI } from '../api/apiClient';

export default function StudyScreen({ route, navigation }) {
  const { deckId, deckTitle } = route.params;

  // Screen Management States
  const [loading, setLoading] = useState(true);
  const [timeline, setTimeline] = useState([]);
  const [activeView, setActiveView] = useState('timeline'); // 'timeline', 'quiz', 'scoreboard', 'review'

  // Quiz Execution States
  const [currentSession, setCurrentSession] = useState(null);
  const [quizCards, setQuizCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({}); 
  const [selectedOption, setSelectedOption] = useState(null);

  // 🌟 ANIMATION STATES FOR POP MOTION
  const cardScale = useRef(new Animated.Value(1)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;

  // Modal Control for Incomplete Sessions
  const [promptModalVisible, setPromptModalVisible] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  // End Game Result Cache
  const [quizResult, setQuizResult] = useState(null);

  // Custom Back Button Handling for Inner Views and Home Navigation
  useEffect(() => {
    const handleBackPress = () => {
      if (activeView === 'scoreboard' || activeView === 'review' || activeView === 'quiz') {
        setActiveView('timeline');
        fetchTimelineData();
        return true; 
      }
      return false; 
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', handleBackPress);

    if (activeView !== 'timeline') {
      navigation.setOptions({
        headerBackVisible: true, 
        headerLeft: undefined, 
      });

      const unsubscribeHeader = navigation.getParent()?.addListener('beforeRemove', (e) => {
        e.preventDefault();
        setActiveView('timeline');
        fetchTimelineData();
      }) || navigation.addListener('beforeRemove', (e) => {
        e.preventDefault();
        setActiveView('timeline');
        fetchTimelineData();
      });

      return () => {
        backHandler.remove();
        if (unsubscribeHeader) unsubscribeHeader();
      };
    } else {
      navigation.setOptions({
        headerLeft: undefined,
        headerBackVisible: true,
      });
    }

    return () => backHandler.remove();
  }, [activeView, navigation]);

  // Fetch the descending chronological session list
  const fetchTimelineData = async () => {
    try {
      setLoading(true);
      const response = await deckAPI.getDeckSessions(deckId); 
      
      if (response && response.data) {
        setTimeline(Array.isArray(response.data) ? response.data : response.data.timeline || []);
      } else {
        setTimeline([]);
      }
    } catch (error) {
      console.error("Timeline fetching failure:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTimelineData();
    }, [deckId])
  );

  const handleInitializeFromPool = () => {
    setPromptModalVisible(false);
    navigation.navigate('Generator', { 
      deckId: deckId, 
      deckTitle: deckTitle 
    });
  };

  const handleSessionPress = async (sessionId, status) => {
    setSelectedSessionId(sessionId);
    
    if (status === 'completed') {
      loadSessionDetails(sessionId, 'review');
    } else if (status === 'incomplete') {
      setPromptModalVisible(true);
    } else {
      loadSessionDetails(sessionId, 'quiz', 'all');
    }
  };

  const loadSessionDetails = async (sessionId, viewTarget, mode = 'all') => {
    try {
      setLoading(true);
      setPromptModalVisible(false);
      const response = await cardAPI.getSessionDetails(sessionId);
      const session = response.data;
      
      setCurrentSession(session);
      
      if (viewTarget === 'quiz') {
        const cardsWithIndexes = session.cards.map((card, index) => ({
          ...card,
          originalIndex: index,
        }));

        let cardsToPlay = cardsWithIndexes;
        let preExistingAnswers = {};

        if (mode === 'continue') {
          cardsToPlay = cardsWithIndexes.filter(c => !c.is_correct_on_last_attempt);
          cardsWithIndexes.forEach(c => {
            if (c.is_correct_on_last_attempt && c.user_last_choice) {
              preExistingAnswers[c.originalIndex] = c.user_last_choice;
            }
          });
        }
        
        setQuizCards(cardsToPlay);
        setCurrentIndex(0);
        setUserAnswers(preExistingAnswers); 
        setSelectedOption(null);
        setQuizResult(null);
        
        // Ensure standard entry state parameters
        cardScale.setValue(1);
        cardOpacity.setValue(1);
      }
      
      setActiveView(viewTarget);
    } catch (error) {
      console.error("Failed to fetch session instance payload details:", error);
    } finally {
      setLoading(false);
    }
  };

  const shuffledOptions = useMemo(() => {
    const activeCard = quizCards[currentIndex];
    if (!activeCard?.options) return [];
    return [...activeCard.options].sort(() => Math.random() - 0.5);
  }, [currentIndex, quizCards.length]); 

  // 🌟 SNAPPY SCALE AND POP SEQUENCE
  const handleOptionSelect = (option) => {
    if (selectedOption) return; 
    setSelectedOption(option);
    
    const activeCard = quizCards[currentIndex];
    const targetKey = activeCard && activeCard.originalIndex !== undefined ? activeCard.originalIndex : currentIndex;

    const updatedAnswers = {
      ...userAnswers,
      [targetKey]: option
    };
  
    setUserAnswers(updatedAnswers);
  
    if (currentIndex + 1 < quizCards.length) {
      // 1. Instantly shrink and fade out the old question card
      Animated.parallel([
        Animated.timing(cardScale, {
          toValue: 0.9,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(cardOpacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // 2. Load the next question behind the scenes
        setSelectedOption(null);
        setCurrentIndex(prev => prev + 1);

        // 3. Pop the new card back up into view with a smooth spring/bounce look
        Animated.parallel([
          Animated.spring(cardScale, {
            toValue: 1,
            friction: 6,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(cardOpacity, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]).start();
      });
    } else {
      // No more cards, head to final evaluation calculations
      setTimeout(() => {
        submitAllQuizAnswers(updatedAnswers);
      }, 250);
    }
  };

  const submitAllQuizAnswers = async (finalAnswers = userAnswers) => {
    try {
      setLoading(true);
      const response = await cardAPI.submitSessionAnswers(currentSession._id, {
        user_answers: finalAnswers
      });
      
      setQuizResult(response.data); 
      setActiveView('scoreboard');
    } catch (error) {
      console.error("Failed to sync structural evaluation payload back to server:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatSessionDate = (isoString) => {
    const d = new Date(isoString);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const hours = d.getHours().toString().padStart(2, '0');
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} at ${hours}:${minutes}`;
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.subText}>Synchronizing secure session arrays...</Text>
      </View>
    );
  }

  // --- RENDERING ROUTE A: THE RE-ENGINEERED TIMELINE ---
  if (activeView === 'timeline') {
    return (
      <View style={styles.timelineContainer}>
        <View style={styles.headerArea}>
          <Text style={styles.deckLabel}>TIMELINE RUNTIME RECORD</Text>
          <Text style={styles.deckTitle}>{deckTitle}</Text>
          
          {timeline.length > 0 && (
            <TouchableOpacity 
              style={styles.headerAiBtn}
              activeOpacity={0.8}
              onPress={handleInitializeFromPool}
            >
              <Text style={styles.headerAiBtnText}>🧠 Generate AI Cards & Session</Text>
            </TouchableOpacity>
          )}
        </View>

        {timeline.length === 0 ? (
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyStateText}>No quiz history sessions found for this deck yet.</Text>
            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#6366F1', width: '80%' }]} onPress={handleInitializeFromPool}>
              <Text style={styles.modalBtnText}>🚀 Initialize First Session</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={timeline}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ paddingBottom: 20 }}
            renderItem={({ item }) => {
              let statusStyle = styles.newBadge;
              let statusText = "NEW";

              if (item.status === 'completed') {
                statusStyle = styles.completedBadge;
                statusText = "COMPLETED";
              } else if (item.status === 'incomplete') {
                statusStyle = styles.incompleteBadge;
                statusText = `${item.accuracy}%`;
              }

              return (
                <TouchableOpacity 
                  style={styles.timelineCard} 
                  activeOpacity={0.7} 
                  onPress={() => handleSessionPress(item._id, item.status)}
                >
                  <View style={styles.cardInfo}>
                    <Text style={styles.titleText} numberOfLines={1} elipsizeMode="tail">
                      {item.title || "General Quiz Run"}
                    </Text>
                    <Text style={styles.cardSubText}>
                      {item.total_cards} items • {formatSessionDate(item.created_at)}
                    </Text>
                  </View>
                  <View style={[styles.badgeBase, statusStyle]}>
                    <Text style={styles.badgeText}>{statusText}</Text>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}

        <Modal transparent={true} visible={promptModalVisible} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Incomplete Session Detected</Text>
              <Text style={styles.modalDesc}>How would you like to process this trivia evaluation module sequence?</Text>
              
              <TouchableOpacity 
                style={[styles.modalBtn, { backgroundColor: '#6366F1' }]} 
                onPress={() => loadSessionDetails(selectedSessionId, 'quiz', 'all')}
              >
                <Text style={styles.modalBtnText}>🔄 Restart Entire Session</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalBtn, { backgroundColor: '#F59E0B' }]} 
                onPress={() => loadSessionDetails(selectedSessionId, 'quiz', 'continue')}
              >
                <Text style={styles.modalBtnText}>➡️ Continue Missed Questions</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalCancel} onPress={() => setPromptModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel Action</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // --- RENDERING ROUTE B: BLIND ACTIVE QUIZ ENGINE ---
  if (activeView === 'quiz') {
    const activeCard = quizCards[currentIndex];

    return (
      <View style={styles.quizContainer}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>EVALUATING PIPELINE: {currentIndex + 1} / {quizCards.length}</Text>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${((currentIndex + 1) / quizCards.length) * 100}%` }]} />
          </View>
        </View>

        {/* 🌟 WRAPPED MAIN CARD IN A CLEAN SPRING-SCALE ANIMATED VIEW */}
        <Animated.View style={[
          styles.quizCard, 
          {
            opacity: cardOpacity,
            transform: [{ scale: cardScale }]
          }
        ]}>
          <Text style={styles.questionText}>{activeCard?.question}</Text>
        </Animated.View>

        <View style={styles.optionsArea}>
          {shuffledOptions.map((option, idx) => {
            const isSelected = option === selectedOption;
            return (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.8}
                disabled={selectedOption !== null} // Lock options while the scale pop is running
                style={[styles.optionButton, isSelected && styles.selectedOptionBtn]}
                onPress={() => handleOptionSelect(option)}
              >
                <Text style={[styles.optionText, isSelected && styles.selectedOptionText]}>{option}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.footerSpacing} />
      </View>
    );
  }

  // --- RENDERING ROUTE C: BLIND SCOREBOARD RESULTS VIEW ---
  if (activeView === 'scoreboard') {
    return (
      <View style={styles.scoreContainer}>
        <View style={styles.scoreHeader}>
          <Text style={styles.scoreTitle}>Session Evaluation Concluded</Text>
          <Text style={styles.scoreSubDesc}>All metrics processed securely backend-side.</Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.scorePercent}>{quizResult?.accuracy}%</Text>
          <Text style={styles.scoreStatusLabel}>FINAL ACCURACY PERFORMANCE</Text>
          <View style={[styles.badgeBase, quizResult?.status === 'completed' ? styles.completedBadge : styles.incompleteBadge, { marginTop: 16 }]}>
            <Text style={styles.badgeText}>{quizResult?.status?.toUpperCase()}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.closeScoreBtn} 
          onPress={() => {
            setActiveView('timeline');
            fetchTimelineData();
          }}
        >
          <Text style={styles.closeScoreText}>Return to Deck Timeline</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- RENDERING ROUTE D: COMPLETED ROUND REVIEW HISTORY VIEW ---
  if (activeView === 'review') {
    return (
      <View style={styles.timelineContainer}>
        <View style={styles.headerArea}>
          <Text style={styles.deckLabel}>COMPLETED RECORD HISTORY STUDY</Text>
          <Text style={styles.deckTitle}>{deckTitle}</Text>
          <Text style={styles.reviewSub}>Reviewing mastered cards with absolute answers</Text>
        </View>

        <FlatList
          data={currentSession?.cards || []}
          keyExtractor={(item, index) => index.toString()}
          contentContainerStyle={{ paddingBottom: 20 }}
          renderItem={({ item }) => (
            <View style={styles.reviewCard}>
              <Text style={styles.reviewQuestion}>Q: {item.question}</Text>
              <View style={styles.answerWrapper}>
                <Text style={styles.answerLabel}>✓ Correct Answer Verification:</Text>
                <Text style={styles.answerText}>{item.correct_answer}</Text>
              </View>
            </View>
          )}
        />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  subText: { marginTop: 12, color: '#4B5563', fontWeight: '600' },
  emptyStateContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, marginBottom: 100 },
  emptyStateText: { fontSize: 15, color: '#6B7280', textAlign: 'center', marginBottom: 20, fontWeight: '500' },
  timelineContainer: { flex: 1, padding: 20, backgroundColor: '#F9FAFB' },
  headerArea: { marginTop: 10, marginBottom: 20, alignItems: 'center' }, 
  deckLabel: { fontSize: 11, fontWeight: '800', color: '#6366F1', letterSpacing: 1.5 },
  deckTitle: { fontSize: 28, fontWeight: '900', color: '#111827', marginTop: 4 },
  headerAiBtn: { backgroundColor: '#10B981', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, marginTop: 12, width: '90%', alignItems: 'center' },
  headerAiBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  reviewSub: { fontSize: 13, color: '#6B7280', marginTop: 6, textAlign: 'center' },
  timelineCard: { backgroundColor: '#FFF', padding: 18, borderRadius: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  cardInfo: { flex: 0.75, justifyContent: 'center' },
  titleText: { fontSize: 16, fontWeight: '800', color: '#1F2937', marginBottom: 4 },
  cardSubText: { fontSize: 12, color: '#6B7280', fontWeight: '500' },
  badgeBase: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, minWidth: 80, alignItems: 'center' },
  badgeText: { fontSize: 11, fontWeight: '800', color: '#FFF' },
  newBadge: { backgroundColor: '#3B82F6' },
  completedBadge: { backgroundColor: '#10B981' },
  incompleteBadge: { backgroundColor: '#F59E0B' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { backgroundColor: '#FFF', width: '100%', borderRadius: 24, padding: 24, alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 },
  modalDesc: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  modalBtn: { width: '100%', padding: 16, borderRadius: 14, alignItems: 'center', marginBottom: 10 },
  modalBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  modalCancel: { padding: 12, marginTop: 4 },
  modalCancelText: { color: '#9CA3AF', fontWeight: '700' },
  quizContainer: { flex: 1, padding: 24, justifyContent: 'space-between', backgroundColor: '#F3F4F6' },
  progressHeader: { marginTop: 40 },
  progressLabel: { fontSize: 11, fontWeight: '800', color: '#6B7280', marginBottom: 8 },
  progressBarBg: { height: 6, backgroundColor: '#E5E7EB', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#6366F1' },
  quizCard: { flex: 0.8, backgroundColor: '#FFF', borderRadius: 24, padding: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  questionText: { fontSize: 22, fontWeight: '800', color: '#111827', textAlign: 'center', lineHeight: 30 },
  optionsArea: { gap: 12, marginBottom: 20 },
  optionButton: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 16, padding: 18, alignItems: 'center' },
  optionText: { color: '#374151', fontSize: 16, fontWeight: '700' },
  selectedOptionBtn: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
  selectedOptionText: { color: '#FFF' },
  footerSpacing: { height: 20 },
  scoreContainer: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
  scoreHeader: { alignItems: 'center', marginBottom: 32 },
  scoreTitle: { fontSize: 24, fontWeight: '900', color: '#111827' },
  scoreSubDesc: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  scoreBox: { backgroundColor: '#F9FAFB', width: '100%', borderRadius: 24, padding: 40, alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  scorePercent: { fontSize: 72, fontWeight: '900', color: '#6366F1' },
  scoreStatusLabel: { fontSize: 12, fontWeight: '700', color: '#9CA3AF', letterSpacing: 1, marginTop: 8 },
  closeScoreBtn: { backgroundColor: '#111827', padding: 18, borderRadius: 16, width: '100%', alignItems: 'center', marginTop: 32 },
  closeScoreText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
  reviewCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  reviewQuestion: { fontSize: 16, fontWeight: '800', color: '#111827' },
  answerWrapper: { marginTop: 12, padding: 12, backgroundColor: '#ECFDF5', borderRadius: 10, borderWidth: 1, borderColor: '#A7F3D0' },
  answerLabel: { fontSize: 11, fontWeight: '700', color: '#047857' },
  answerText: { fontSize: 15, fontWeight: '700', color: '#065F46', marginTop: 2 }
});