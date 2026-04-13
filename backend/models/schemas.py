"""
Pydantic v2 schemas for request and response validation.
"""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field


# ─────────────────────────── Generic API Response ────────────────────────────

class APIResponse(BaseModel):
    """Standardized API response envelope."""
    success: bool
    data: Any = None
    error: Optional[str] = None


# ─────────────────────────── Chat ────────────────────────────────────────────

class ChatRequest(BaseModel):
    """Request body for POST /api/chat."""
    message: str = Field(..., min_length=1, description="The user's message/question.")
    session_id: str = Field(..., description="Unique session identifier (UUID).")
    language: str = Field(default="en", description="Preferred response language: en, hi, hinglish.")


class ChatResponseData(BaseModel):
    """Data payload for chat responses."""
    answer: str
    sources: list[str]
    session_id: str


# ─────────────────────────── Ingest ──────────────────────────────────────────

class IngestResponseData(BaseModel):
    """Data payload for document ingestion responses."""
    message: str
    filename: str
    chunks: int


# ─────────────────────────── History ─────────────────────────────────────────

class HistoryMessage(BaseModel):
    """A single message in a chat session's history."""
    role: str = Field(..., description="Either 'user' or 'assistant'.")
    content: str
    timestamp: str = Field(..., description="ISO 8601 timestamp string.")


class HealthResponse(BaseModel):
    """Response for the health check endpoint."""
    status: str
    version: str
