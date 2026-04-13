"""
History route — returns session-based chat history.
GET /api/history/{session_id}
"""

import logging

from fastapi import APIRouter, HTTPException

from models.schemas import APIResponse, HistoryMessage

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/history/{session_id}", response_model=APIResponse)
async def get_history(session_id: str):
    """
    Retrieve the full chat history for a given session.

    Returns a list of {role, content, timestamp} objects ordered
    chronologically (oldest first). Returns an empty list if the
    session has no messages yet.
    """
    logger.info(f"[History] Request for session_id='{session_id}'")

    # Import here to avoid circular imports
    from routes.chat import get_session_store
    session_store = get_session_store()

    if session_id not in session_store:
        logger.info(f"[History] No history found for session_id='{session_id}'. Returning empty list.")
        return APIResponse(
            success=True,
            data=[],
            error=None,
        )

    messages = session_store[session_id]
    history = [
        HistoryMessage(
            role=msg["role"],
            content=msg["content"],
            timestamp=msg["timestamp"],
        ).model_dump()
        for msg in messages
    ]

    logger.info(f"[History] Returning {len(history)} messages for session_id='{session_id}'.")
    return APIResponse(
        success=True,
        data=history,
        error=None,
    )
