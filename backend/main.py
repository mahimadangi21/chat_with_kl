"""
Main FastAPI application entry point.
Configures CORS, registers routers, and handles startup tasks.
"""

import logging
import os
import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings

# ─────────────────────────── Logging Setup ───────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger(__name__)

# ─────────────────────────── Validate Config ─────────────────────────────────
try:
    settings.validate()
    logger.info("[Startup] Configuration validated successfully.")
except ValueError as e:
    logger.warning(f"[Startup] Configuration warning: {e}")

# ─────────────────────────── FastAPI App ─────────────────────────────────────
app = FastAPI(
    title="Internal Training Chatbot API",
    description=(
        "A RAG-powered chatbot API for answering trainee FAQs "
        "about courses, schedules, and policies using uploaded documents."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─────────────────────────── CORS ────────────────────────────────────────────
allowed_origins = [
    settings.FRONTEND_URL,
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
logger.info(f"[Startup] CORS configured for origin: {settings.FRONTEND_URL}")

# ─────────────────────────── Startup Event ───────────────────────────────────

@app.on_event("startup")
async def on_startup():
    """Create required directories and log startup information."""
    dirs_to_create = [settings.UPLOAD_FOLDER, settings.VECTOR_STORE_DIR]
    for directory in dirs_to_create:
        os.makedirs(directory, exist_ok=True)
        logger.info(f"[Startup] Ensured directory exists: {directory}")

    logger.info("[Startup] Training Chatbot API is ready.")
    logger.info(f"[Startup] LLM Model: {settings.LLM_MODEL}")
    logger.info(f"[Startup] Embedding Model: {settings.EMBEDDING_MODEL}")
    logger.info(f"[Startup] FAISS Index Path: {settings.FAISS_INDEX_PATH}")
    logger.info(f"[Startup] Upload Folder: {settings.UPLOAD_FOLDER}")


# ─────────────────────────── Routers ─────────────────────────────────────────
from routes.ingest import router as ingest_router
from routes.chat import router as chat_router
from routes.history import router as history_router

app.include_router(ingest_router, prefix="/api", tags=["Ingest"])
app.include_router(chat_router, prefix="/api", tags=["Chat"])
app.include_router(history_router, prefix="/api", tags=["History"])
logger.info("[Startup] All routers registered.")

# ─────────────────────────── Health Check ────────────────────────────────────

@app.get("/api/health", tags=["Health"])
async def health_check():
    """Health check endpoint — confirms the API is running."""
    return {
        "success": True,
        "data": {
            "status": "healthy",
            "version": "1.0.0",
        },
        "error": None,
    }


# ─────────────────────────── Run ─────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    logger.info("[Main] Starting Uvicorn server...")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
