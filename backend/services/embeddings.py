import logging
from langchain_huggingface import HuggingFaceEmbeddings
from config import settings

logger = logging.getLogger(__name__)


def get_embeddings() -> HuggingFaceEmbeddings:
    """
    Returns a HuggingFaceEmbeddings instance configured with
    the local sentence-transformers model.
    """
    try:
        logger.info(f"[Embeddings] Initializing HuggingFaceEmbeddings with model={settings.EMBEDDING_MODEL}")
        embeddings = HuggingFaceEmbeddings(
            model_name=settings.EMBEDDING_MODEL,
        )
        logger.info("[Embeddings] Successfully initialized embeddings instance.")
        return embeddings
    except Exception as e:
        logger.error(f"[Embeddings] Failed to initialize embeddings: {e}")
        raise RuntimeError(f"Could not initialize HuggingFace Embeddings: {e}") from e
