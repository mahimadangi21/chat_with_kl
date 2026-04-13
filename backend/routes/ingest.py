"""
Ingest route — handles file upload and document indexing.
POST /api/ingest
"""

import logging
import os
import shutil

from fastapi import APIRouter, File, HTTPException, UploadFile

from config import settings
from models.schemas import APIResponse, IngestResponseData
from services.rag_service import load_and_index_documents

logger = logging.getLogger(__name__)

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".txt"}


@router.post("/ingest", response_model=APIResponse)
async def ingest_document(file: UploadFile = File(...)):
    """
    Upload a PDF or TXT file and index it into the FAISS vector store.

    - Validates file extension.
    - Saves file to uploads/ directory.
    - Calls RAG service to load, chunk, embed, and index the document.
    - Returns chunk count on success.
    """
    logger.info(f"[Ingest] Received upload request: filename='{file.filename}', content_type='{file.content_type}'")

    # --- 1. Validate file extension ---
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided.")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        logger.warning(f"[Ingest] Rejected file with unsupported extension: '{ext}'")
        return APIResponse(
            success=False,
            data=None,
            error=f"Unsupported file type '{ext}'. Only .pdf and .txt files are accepted.",
        )

    # --- 2. Ensure uploads directory exists ---
    os.makedirs(settings.UPLOAD_FOLDER, exist_ok=True)

    # --- 3. Save file to disk ---
    save_path = os.path.join(settings.UPLOAD_FOLDER, file.filename)
    try:
        with open(save_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        logger.info(f"[Ingest] File saved to: {save_path}")
    except Exception as e:
        logger.error(f"[Ingest] Failed to save file: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to save uploaded file: {str(e)}")

    # --- 4. Index the document ---
    try:
        chunk_count = load_and_index_documents(save_path)
        logger.info(f"[Ingest] Successfully indexed '{file.filename}' into {chunk_count} chunks.")
    except ValueError as e:
        logger.error(f"[Ingest] Indexing error for '{file.filename}': {e}")
        return APIResponse(
            success=False,
            data=None,
            error=str(e),
        )
    except Exception as e:
        logger.error(f"[Ingest] Unexpected error during indexing: {e}")
        raise HTTPException(status_code=500, detail=f"Document indexing failed: {str(e)}")

    return APIResponse(
        success=True,
        data=IngestResponseData(
            message="Indexed successfully",
            filename=file.filename,
            chunks=chunk_count,
        ).model_dump(),
        error=None,
    )
