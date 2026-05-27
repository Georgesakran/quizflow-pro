from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from bson import ObjectId
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict
from pydantic import BaseModel, Field
from enum import Enum

# Import our custom database configs and generator engine
from config import decks_collection, cards_collection, quiz_sessions_collection
from models import DeckModel, calculate_next_review
from generator import generate_flashcards_from_text

app = FastAPI(
    title="AI Trivia Quiz System API",
    description="Backend routing managing spaced repetition metrics and historical quiz session timelines",
    version="2.0.0"
)

# Enable CORS so your React Native frontend can reach the endpoints seamlessly
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Helper function to convert MongoDB ObjectIds to plain strings securely
def serialize_doc(doc) -> dict:
    if not doc:
        return None
    doc["_id"] = str(doc["_id"])
    return doc


@app.get("/")
def read_root():
    return {"status": "healthy", "message": "Upgraded Session-Based AI Trivia Backend is operational!"}


# --- DECK ENDPOINTS ---

@app.post("/decks", response_model=DeckModel, status_code=201)
def create_deck(deck: DeckModel):
    deck_dict = deck.model_dump(by_alias=True, exclude={"id"})
    result = decks_collection.insert_one(deck_dict)
    inserted_deck = decks_collection.find_one({"_id": result.inserted_id})
    return serialize_doc(inserted_deck)


@app.get("/decks", response_model=List[DeckModel])
def get_decks():
    decks = []
    for doc in decks_collection.find():
        decks.append(serialize_doc(doc))
    return decks


# 🟢 NEW: Update Deck Profile Details (Title & Description)
@app.put("/decks/{deck_id}")
def update_deck(deck_id: str, title: str = Body(..., embed=True), description: Optional[str] = Body("", embed=True)):
    try:
        result = decks_collection.update_one(
            {"_id": ObjectId(deck_id)},
            {"$set": {"title": title.strip(), "description": description.strip()}}
        )
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Target study deck volume not found")
        
        updated_deck = decks_collection.find_one({"_id": ObjectId(deck_id)})
        return {"success": True, "deck": serialize_doc(updated_deck)}
    except Exception as e:
        if isinstance(e, HTTPException): raise e
        raise HTTPException(status_code=400, detail="Invalid deck validation tracking standard format")


# 🟢 NEW: Delete Deck and Cascading Clear of Linked Cards and Sessions
@app.delete("/decks/{deck_id}")
def delete_deck(deck_id: str):
    try:
        # 1. Clear out the primary asset block container
        deck_result = decks_collection.delete_one({"_id": ObjectId(deck_id)})
        if deck_result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Requested study deck volume absent")
        
        # 2. Cascading deletion of underlying child assets to prevent structural orphans
        cards_deleted = cards_collection.delete_many({"deck_id": deck_id})
        sessions_deleted = quiz_sessions_collection.delete_many({"deck_id": deck_id})
        
        return {
            "success": True,
            "message": "Deck and matching generated dependencies wiped successfully.",
            "purged_counts": {
                "cards": cards_deleted.deleted_count,
                "sessions": sessions_deleted.deleted_count
            }
        }
    except Exception as e:
        if isinstance(e, HTTPException): raise e
        raise HTTPException(status_code=400, detail="Mismatched string parameters parsing database tracking context")


# --- RE-ENGINEERED PYDANTIC SCHEMAS ---

class SessionStatus(str, Enum):
    NEW = "new"
    INCOMPLETE = "incomplete"
    COMPLETED = "completed"


class SessionCardSchema(BaseModel):
    card_id: str = Field(..., description="Reference ID to target persistent asset card document")
    question: str = Field(..., description="The quiz question text")
    options: List[str] = Field(..., description="List of possible options shuffled on client side")
    correct_answer: str = Field(..., description="The matching clean absolute correct answer string")
    
    is_correct_on_last_attempt: bool = False
    user_last_choice: Optional[str] = None


class QuizSessionModel(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    deck_id: str
    title: str = Field(default="General Trivia", description="Custom descriptive topic for this session")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: SessionStatus = SessionStatus.NEW
    accuracy: int = Field(0, ge=0, le=100)
    cards: List[SessionCardSchema] = []

    class Config:
        populate_by_name = True


class SessionSummaryResponse(BaseModel):
    id: str = Field(..., alias="_id")
    title: str
    created_at: datetime
    status: SessionStatus
    accuracy: int
    total_cards: int

    class Config:
        populate_by_name = True


class QuizSubmissionPayload(BaseModel):
    user_answers: Dict[str, str]


# --- UPGRADED CHRONOLOGICAL TIMELINE ENDPOINTS ---

@app.get("/decks/{deck_id}/sessions", response_model=List[SessionSummaryResponse])
def get_deck_sessions_timeline(deck_id: str):
    timeline = []
    cursor = quiz_sessions_collection.find({"deck_id": deck_id}).sort("created_at", -1)
    
    for doc in cursor:
        serialized = serialize_doc(doc)
        timeline.append(SessionSummaryResponse(
            _id=serialized["_id"],
            title=serialized.get("title", "General Trivia Round"),
            created_at=doc["created_at"],
            status=doc["status"],
            accuracy=doc["accuracy"],
            total_cards=len(doc.get("cards", []))
        ))
    return timeline


@app.get("/sessions/{session_id}", response_model=QuizSessionModel)
def get_quiz_session_details(session_id: str):
    try:
        session_doc = quiz_sessions_collection.find_one({"_id": ObjectId(session_id)})
        if not session_doc:
            raise HTTPException(status_code=404, detail="Requested quiz evaluation session context absent")
        return serialize_doc(session_doc)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid Session ID payload specification format")


# --- BLIND AGGREGATE EVALUATION ROUTER ENGINE ---

@app.post("/sessions/{session_id}/submit")
def submit_blind_quiz_results(session_id: str, payload: QuizSubmissionPayload):
    try:
        session_doc = quiz_sessions_collection.find_one({"_id": ObjectId(session_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed payload identifier key mapping format")
        
    if not session_doc:
        raise HTTPException(status_code=404, detail="Target session index element missing")

    session = QuizSessionModel(**serialize_doc(session_doc))
    correct_count = 0
    total_cards = len(session.cards)

    if total_cards == 0:
        raise HTTPException(status_code=422, detail="Process processing aborted: Empty system card matrix sequence elements")

    for index, card in enumerate(session.cards):
        user_choice = payload.user_answers.get(str(index))
        card.user_last_choice = user_choice

        is_correct = (user_choice == card.correct_answer)
        card.is_correct_on_last_attempt = is_correct

        if is_correct:
            correct_count += 1

        cards_collection.update_one(
            {"_id": ObjectId(card.card_id)},
            {
                "$inc": {
                    "correct_count": 1 if is_correct else 0,
                    "failed_count": 0 if is_correct else 1,
                    "review_count": 1
                }
            }
        )

    final_accuracy = int(round((correct_count / total_cards) * 100))
    session.accuracy = final_accuracy
    session.status = SessionStatus.COMPLETED if final_accuracy == 100 else SessionStatus.INCOMPLETE

    updated_dict = session.model_dump(by_alias=True, exclude={"id"})
    quiz_sessions_collection.update_one({"_id": ObjectId(session_id)}, {"$set": updated_dict})

    return {
        "success": True,
        "status": session.status,
        "accuracy": session.accuracy,
        "correct_count": correct_count
    }


# --- AI QUIZ TIMELINE INJECTION GENERATION ENGINE ---

class GenerateRequest(BaseModel):
    text: str = Field(..., min_length=10, description="The study material source text")
    count: Optional[int] = Field(5, ge=1, le=20, description="Number of quiz cards to generate")
    title: Optional[str] = Field("General Trivia", description="User-defined title for this generator segment")


@app.post("/decks/{deck_id}/generate", status_code=201)
def generate_ai_cards(deck_id: str, payload: GenerateRequest):
    if not decks_collection.find_one({"_id": ObjectId(deck_id)}):
        raise HTTPException(status_code=404, detail="Target core database deck volume not found")
        
    try:
        ai_cards = generate_flashcards_from_text(text_content=payload.text, count=payload.count)
        session_cards_bundle = []
        
        for card_item in ai_cards:
            base_card_data = {
                "deck_id": deck_id,
                "question": card_item.question,
                "options": card_item.options,
                "correct_answer": card_item.correct_answer,
                "correct_count": 0,
                "failed_count": 0,
                "review_count": 0
            }
            card_result = cards_collection.insert_one(base_card_data)
            base_card_id = str(card_result.inserted_id)

            session_cards_bundle.append(SessionCardSchema(
                card_id=base_card_id,
                question=card_item.question,
                options=card_item.options,
                correct_answer=card_item.correct_answer,
                is_correct_on_last_attempt=False,
                user_last_choice=None
            ))
            
        new_session = QuizSessionModel(
            deck_id=deck_id,
            title=payload.title.strip() if payload.title else "General Trivia Round",
            status=SessionStatus.NEW,
            accuracy=0,
            cards=session_cards_bundle
        )
        
        session_dict = new_session.model_dump(by_alias=True, exclude={"id"})
        session_result = quiz_sessions_collection.insert_one(session_dict)
        inserted_session = quiz_sessions_collection.find_one({"_id": session_result.inserted_id})

        return {
            "success": True, 
            "message": f"Successfully generated session with {len(session_cards_bundle)} trivia quiz cards.", 
            "session": serialize_doc(inserted_session)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OpenAI workflow integration validation error: {str(e)}")


@app.delete("/purge-database")
def purge_entire_database():
    try:
        decks_deleted = decks_collection.delete_many({})
        cards_deleted = cards_collection.delete_many({})
        sessions_deleted = quiz_sessions_collection.delete_many({})
        
        return {
            "success": True,
            "message": "Database completely wiped out!",
            "purged_records": {
                "decks": decks_deleted.deleted_count,
                "cards": cards_deleted.deleted_count,
                "quiz_sessions": sessions_deleted.deleted_count
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database purge failed: {str(e)}")