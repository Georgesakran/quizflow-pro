import os
from dotenv import load_dotenv 
from pymongo import MongoClient, ASCENDING, DESCENDING

# Explicitly load backend/.env variables into memory
load_dotenv() 

# Retrieve connection URI from environment variables
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "ai_flashcard_db")
client = MongoClient(MONGO_URI)

# Database Instance definition
db = client[DB_NAME]

# Collections
decks_collection = db["decks"]
cards_collection = db["cards"]
# 🟢 ADD THIS LINE TO FIX THE IMPORT ERROR:
quiz_sessions_collection = db["quiz_sessions"]

print("⚡ Initializing database optimization matrices...")

# 1. Optimize due card queries (Compound Index)
cards_collection.create_index(
    [("deck_id", ASCENDING), ("next_review", ASCENDING)],
    name="idx_deck_due_date"
)

# 2. Optimize deck ownership lookups
decks_collection.create_index(
    [("created_at", DESCENDING)], 
    name="idx_decks_chronological"
)

quiz_sessions_collection.create_index(
    [("deck_id", ASCENDING), ("created_at", DESCENDING)],
    name="idx_sessions_timeline"
)

print("✅ Performance indexes successfully mounted!")