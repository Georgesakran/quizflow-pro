import os
from openai import OpenAI
from pydantic import BaseModel, Field
from typing import List

# --- 1. UPDATED THE STRUCTURE FOR THE AI TRIVIA DATA ---
class TriviaQuizItem(BaseModel):
    question: str = Field(..., description="A clear, high-yield multiple-choice trivia question.")
    options: List[str] = Field(..., description="List of EXACTLY 4 distinct choices/options for the question.")
    correct_answer: str = Field(..., description="The string that matches the exact correct option from the options list.")

class TriviaGenerationResponse(BaseModel):
    cards: List[TriviaQuizItem] = Field(..., description="A collection of generated multiple-choice quiz questions.")


def generate_flashcards_from_text(text_content: str, count: int = 5) -> List[TriviaQuizItem]:
    """
    Leverages OpenAI's Structured Outputs feature to extract high-yield multiple-choice trivia quiz cards 
    from raw study material. Ensures safe, deterministic JSON responses matching our schema.
    """
    # Initialize client (will automatically draw from OPENAI_API_KEY env variable)
    client = OpenAI()
    
    # --- 2. UPDATED SYSTEM PROMPT WITH STRICT MULTIPLE-CHOICE RULES ---
    system_prompt = (
        "You are an expert educational assistant specializing in creating high-yield multiple-choice trivia questions.\n"
        f"Your task is to analyze the user's study text and distill it into exactly {count} quiz questions.\n\n"
        "Strict Rules:\n"
        "1. Each question must have exactly 4 logical options.\n"
        "2. Only ONE of those 4 options must be entirely correct.\n"
        "3. The 'correct_answer' field must exactly match the string representation of the correct choice found inside your options array.\n"
        "4. Make the incorrect options plausible but definitively wrong based on the context."
    )

    try:
        # Using gpt-4o-mini: exceptionally fast, inexpensive, and fully supports Structured Outputs
        completion = client.beta.chat.completions.parse(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Analyze this material and generate the multiple-choice quiz cards:\n\n{text_content}"}
            ],
            response_format=TriviaGenerationResponse,
        )
        
        # The parsed output is automatically converted into our Pydantic object safely
        parsed_response = completion.choices[0].message.parsed
        return parsed_response.cards if parsed_response else []
        
    except Exception as e:
        # Fallback error handling for bad keys, network issues, or limits
        print(f"OpenAI Generation Error: {str(e)}")
        raise e