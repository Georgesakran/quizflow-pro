//apiClient.js
import axios from 'axios';

// Use your Mac's explicit local network IP address so physical test devices can connect!
const BASE_URL = 'http://192.168.31.111:8000'; 

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const deckAPI = {
  getDecks: () => apiClient.get('/decks'),
  createDeck: (title, description) => apiClient.post('/decks', { title, description }),
  updateDeck: (deckId, title, description) => apiClient.put(`/decks/${deckId}`, { title, description }),
  deleteDeck: (deckId) => apiClient.delete(`/decks/${deckId}`),
  
  getDueCards: (deckId) => apiClient.get(`/decks/${deckId}/due`),
  
  // 🟢 FIXED: Changed axiosInstance to apiClient to match your top configuration variable!
  generateAICards: (deckId, payload) => apiClient.post(`/decks/${deckId}/generate`, payload),

  // Gets all quiz cards sorted into lists (new_cards, due_cards, completed_cards)
  getDashboardCards: (deckId) => apiClient.get(`/decks/${deckId}/dashboard-cards`),

  // Gets all historical generated quiz session structures linked to a target deck
  getDeckSessions: (deckId) => apiClient.get(`/decks/${deckId}/sessions`),
};

export const cardAPI = {
  submitQuizAnswer: (cardId, selectedAnswer) => 
    apiClient.post(`/cards/${cardId}/quiz-review`, { selected_answer: selectedAnswer }),

  getSessionDetails: (sessionId) => apiClient.get(`/sessions/${sessionId}`),

  submitSessionAnswers: (sessionId, payload) => apiClient.post(`/sessions/${sessionId}/submit`, payload),
};

export default apiClient;