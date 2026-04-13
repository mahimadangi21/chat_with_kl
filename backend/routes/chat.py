"""
Chat route — handles user messages and returns RAG-powered answers.
POST /api/chat
"""

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from models.schemas import APIResponse, ChatRequest, ChatResponseData
from services.language_service import process_answer_for_user, process_query_for_rag
from services.rag_service import get_rag_answer

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory session history store: {session_id: [{"role": str, "content": str, "timestamp": str}]}
_session_store: dict[str, list[dict]] = {}


@router.post("/chat", response_model=APIResponse)
async def chat(request: ChatRequest):
    """
    Process a user message via RAG and return the chatbot's answer.

    - Detects message language.
    - Translates Hindi queries to English for embedding (if needed).
    - Retrieves relevant context from FAISS.
    - Generates answer via Gemini.
    - Translates answer back to Hindi if needed.
    - Stores conversation in in-memory session store.
    - Returns answer, sources, and session_id.
    """
    logger.info(
        f"[Chat] New message | session_id='{request.session_id}' | "
        f"lang='{request.language}' | message='{request.message[:80]}'"
    )

    # --- 1. Pre-process query for RAG (translate if Hindi) ---
    try:
        processed_query, detected_lang = process_query_for_rag(request.message, request.language)
        logger.info(f"[Chat] Processed query for RAG | detected_lang='{detected_lang}'")
    except Exception as e:
        logger.error(f"[Chat] Language processing error: {e}")
        processed_query = request.message
        detected_lang = "en"

    # --- 2. Get RAG answer ---
    try:
        rag_result = get_rag_answer(processed_query, detected_lang)
        answer_en = rag_result["answer"]
        sources = rag_result["sources"]
        logger.info(f"[Chat] RAG answer received. Sources: {sources}")
    except Exception as e:
        logger.error(f"[Chat] RAG service error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate answer: {str(e)}")

    # --- 3. Post-process answer (translate back if original was Hindi) ---
    try:
        final_answer = process_answer_for_user(answer_en, detected_lang)
    except Exception as e:
        logger.error(f"[Chat] Answer post-processing error: {e}. Using English answer.")
        final_answer = answer_en

    # --- 4. Store in session history ---
    timestamp = datetime.now(timezone.utc).isoformat()
    if request.session_id not in _session_store:
        _session_store[request.session_id] = []
        logger.info(f"[Chat] Created new session: '{request.session_id}'")

    _session_store[request.session_id].append({
        "role": "user",
        "content": request.message,
        "timestamp": timestamp,
    })
    _session_store[request.session_id].append({
        "role": "assistant",
        "content": final_answer,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })

    logger.info(f"[Chat] Session '{request.session_id}' now has {len(_session_store[request.session_id])} messages.")

    return APIResponse(
        success=True,
        data=ChatResponseData(
            answer=final_answer,
            sources=sources,
            session_id=request.session_id,
        ).model_dump(),
        error=None,
    )


def get_session_store() -> dict[str, list[dict]]:
    """Expose the session store for use in other routes (e.g., history)."""
    return _session_store
