# QuizFlow Pro — AI-Powered Active Learning Engine

QuizFlow Pro is a full-stack mobile learning platform engineered to transform traditional studying into a fast, interactive, AI-assisted experience. The system combines a polished React Native mobile application with a Python-powered AI backend capable of dynamically generating educational flashcards, orchestrating adaptive study sessions, and persisting real-time learning progress across devices.

The platform was designed with a strong emphasis on:
- Mobile performance optimization
- Clean architectural separation
- Real-world production patterns
- Smooth user experience transitions
- AI-driven educational automation

---

# 🚀 Core Features

## 🧠 AI-Powered Flashcard Generation

Users can provide any educational topic or prompt, and the backend AI engine communicates with OpenAI models to generate structured study decks automatically.

The generation pipeline:
- Parses raw user prompts
- Structures educational content into validated card schemas
- Streams processed payloads into MongoDB
- Instantly synchronizes new decks with the mobile client

### Example Topics
- JavaScript Async Functions
- World History
- Human Anatomy
- Cybersecurity Fundamentals

---

## ⚡ Dynamic Blind Study Engine

QuizFlow Pro features a highly responsive quiz-taking interface optimized for focus and immersion.

The study system includes:
- Sequential animated question transitions
- Blind-answer evaluation flow
- Scale-and-fade micro-interactions
- Instant feedback rendering
- Optimized React Native re-renders

The UI heavily utilizes:
- `Animated.spring`
- `Animated.parallel`
- `useRef`
- `useMemo`
- `useCallback`

to maintain fluid performance even during rapid state transitions.

---

## 📈 Chronological Session Timeline

Every quiz session is persistently tracked and synchronized with MongoDB.

Users can:
- Resume unfinished study sessions
- Review historical quiz attempts
- Track accuracy percentages
- Analyze learning consistency
- Monitor progress over time

---

## 🔒 Navigation & Lifecycle Protection

The application safely manages:
- Android hardware back-button overrides
- Navigation guards
- Mid-session interruption prevention
- Active evaluation protection

This prevents accidental exits and preserves session state integrity during active quiz runs.

---

# 🛠️ Technology Stack

## 📱 Frontend (Mobile Application)

| Layer | Technology |
|---|---|
| Framework | React Native |
| Runtime | Expo / Bare Workflow |
| Navigation | React Navigation |
| Animations | React Native Animated API |
| State Optimization | React Hooks |
| API Communication | Axios / Fetch |
| UI Architecture | Component-driven modular structure |

---

## ⚙️ Backend (AI Engine)

| Layer | Technology |
|---|---|
| Language | Python |
| Framework | FastAPI / Flask |
| AI Integration | OpenAI API |
| Database | MongoDB |
| ODM / Driver | PyMongo / ODM Layer |
| Environment Management | dotenv |
| API Pattern | RESTful Architecture |

---

# 📦 System Architecture

QuizFlow Pro follows a decoupled client-server architecture:

```text
┌──────────────────────┐
│  React Native App    │
│  (Mobile Frontend)   │
└──────────┬───────────┘
           │ REST API
           ▼
┌──────────────────────┐
│ Python AI Backend    │
│ FastAPI / Flask API  │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│      MongoDB         │
│ Persistent Storage   │
└──────────────────────┘
```

---

# 📱 Frontend Module Layout

```text
src/
├── api/
│   └── apiClient.js
└── screens/
    ├── HomeScreen.js
    ├── GeneratorScreen.js
    └── StudyScreen.js

```

---

# ⚙️ Backend Engine Layout

```text
backend/
├── main.py
├── config.py
├── models.py
├── .env
├── generator.py
└── requirements.txt
```

---

# 🔍 Technical Highlights (For Recruiters & Technical Scouts)

If you are reviewing this project to evaluate software engineering practices, architecture quality, and frontend/backend integration patterns, the following areas are highly recommended.

---

## 🎯 State & Animation Optimization

**File:** `src/screens/StudyScreen.js`

Review how the application combines:
- Native React Native `Animated` APIs
- Parallel spring animations
- Sequential state transitions
- Optimized re-rendering patterns

The quiz engine:
1. Animates the current card out
2. Updates question state
3. Injects the next question
4. Smoothly animates the next card into view

This creates a highly responsive mobile interaction layer without sacrificing performance.

---

## 🔒 Hardware Lifecycle Management

**File:** `src/screens/StudyScreen.js`

The application implements:
- Android `BackHandler`
- Navigation guards
- Protected route exits
- Session interruption prevention

This ensures users cannot accidentally lose evaluation progress during active quiz sessions.

---

## 🤖 AI Payload Processing

**File:** `backend/generator.py`

The backend generation engine demonstrates:
- Structured OpenAI prompt engineering
- Strict response validation
- Dynamic schema mapping
- Safe JSON transformation pipelines
- Persistent MongoDB synchronization

The architecture focuses on converting unstructured AI responses into reliable application-ready educational datasets.

---

## 🧩 Scalable Architecture Patterns

The project demonstrates:
- Decoupled frontend/backend communication
- Modular route separation
- Reusable service layers
- Centralized API handling
- Component-driven UI systems
- Production-style folder organization

---

# 🛠️ Local Development Setup

## 1️⃣ Backend Service Setup

Clone the repository and navigate into the backend directory:

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file inside the `backend/` directory:

```env
MONGO_URI=mongodb://localhost:27017
DB_NAME=ai_flashcard_db
OPENAI_API_KEY=your_actual_openai_api_key_here
```

Run the backend server:

```bash
python main.py
```

---

## 2️⃣ Mobile Frontend Setup

Open a new terminal window:

```bash
npm install
or
npx expo start
```

Launch the React Native application:

```bash
npm run android
```

or

```bash
npm run ios
```

---

# 🧪 Happy Path Testing Workflow

## Step 1 — Open the Dashboard

Launch the application and select an existing deck or press **Generate**.

---

## Step 2 — Generate AI Content

Inside `GeneratorScreen`:
- Enter a topic
- Submit the prompt
- Watch the backend dynamically generate a new educational deck

### Example Prompts
- JavaScript Async Functions
- Data Structures
- Operating Systems
- World Geography

---

## Step 3 — Start a Study Session

Open the generated deck and begin the quiz.

While answering:
- Observe animated transitions
- Experience blind-answer evaluation
- Watch real-time state synchronization
- Review accuracy tracking

---

# 📊 Engineering Focus Areas

This project was built to demonstrate practical knowledge in:

- Mobile application architecture
- AI-assisted systems
- Backend API engineering
- State management optimization
- React Native performance patterns
- MongoDB schema design
- Real-time UX polish
- Production-ready project organization

---

# 💡 Future Improvements

Potential future enhancements include:

- Adaptive spaced repetition algorithms
- Real-time multiplayer quiz battles
- Offline-first synchronization
- AI difficulty scaling
- Audio-based learning modes
- Instructor dashboards
- Deck sharing marketplace
- Analytics & retention metrics

---

# 📄 License

This project is intended for educational, portfolio, and technical demonstration purposes.

---

# 👨‍💻 Author

George Sakran  
Practical Software Engineer  
Full-Stack & Automation Developer