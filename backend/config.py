"""
Configuration settings for the Training Chatbot backend.
Loads environment variables and defines constants.
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()


class Settings:
    """Application settings loaded from environment variables."""

    # --- Groq API ---
    # We read from GEMINI_API_KEY because the .env uses that name currently,
    # but we treat it as the Groq key as per the transition.
    GROQ_API_KEY: str = os.getenv("GEMINI_API_KEY") or os.getenv("GROQ_API_KEY", "")

    # --- Paths ---
    FAISS_INDEX_PATH: str = "./vector_store/faiss_index"
    UPLOAD_FOLDER: str = "./uploads"
    VECTOR_STORE_DIR: str = "./vector_store"

    # --- RAG Parameters ---
    CHUNK_SIZE: int = 500
    CHUNK_OVERLAP: int = 50
    TOP_K_RETRIEVAL: int = 5

    # --- Language Support ---
    SUPPORTED_LANGUAGES: list[str] = ["en", "hi", "hinglish"]

    # --- Model Names ---
    LLM_MODEL: str = "llama-3.3-70b-versatile"
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"

    # --- CORS ---
    FRONTEND_URL: str = "http://localhost:5173"

    def validate(self):
        """Validate that required settings are present."""
        if not self.GROQ_API_KEY:
            raise ValueError(
                "API Key not found. Please set GEMINI_API_KEY or GROQ_API_KEY in your .env file. "
                "Even though we are using Groq, the key is currently expected in GEMINI_API_KEY for compatibility."
            )


settings = Settings()
