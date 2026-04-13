import logging
import os
from typing import Any

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_community.vectorstores import FAISS
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate

from config import settings
from services.embeddings import get_embeddings

logger = logging.getLogger(__name__)


def load_and_index_documents(file_path: str) -> int:
    """
    Load a PDF or TXT file, split it into chunks, embed them, and save
    (or merge into) a persisted FAISS index on disk.

    Returns:
        Number of chunks indexed.
    """
    logger.info(f"[RAG] Starting document ingestion for: {file_path}")

    # --- 1. Load document ---
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".pdf":
        loader = PyPDFLoader(file_path)
        logger.info(f"[RAG] Using PyPDFLoader for file: {file_path}")
    elif ext == ".txt":
        loader = TextLoader(file_path, encoding="utf-8")
        logger.info(f"[RAG] Using TextLoader for file: {file_path}")
    else:
        raise ValueError(f"Unsupported file type: {ext}. Only .pdf and .txt are supported.")

    documents = loader.load()
    logger.info(f"[RAG] Loaded {len(documents)} document page(s).")

    # --- 2. Split into chunks ---
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
    )
    chunks = splitter.split_documents(documents)
    logger.info(f"[RAG] Split into {len(chunks)} chunks.")

    if not chunks:
        raise ValueError("Document produced no usable chunks. Check if the file has extractable text.")

    # --- 3. Embed and index ---
    embeddings = get_embeddings()
    index_path = settings.FAISS_INDEX_PATH

    if os.path.exists(index_path):
        logger.info(f"[RAG] Existing FAISS index found at {index_path}. Merging new documents.")
        vector_store = FAISS.load_local(
            index_path,
            embeddings,
            allow_dangerous_deserialization=True,
        )
        vector_store.add_documents(chunks)
        logger.info(f"[RAG] Merged {len(chunks)} new chunks into existing index.")
    else:
        logger.info(f"[RAG] No existing index found. Creating new FAISS index.")
        vector_store = FAISS.from_documents(chunks, embeddings)
        logger.info(f"[RAG] Created new FAISS index with {len(chunks)} chunks.")

    # --- 4. Persist index ---
    os.makedirs(os.path.dirname(index_path), exist_ok=True)
    vector_store.save_local(index_path)
    logger.info(f"[RAG] FAISS index saved to: {index_path}")

    return len(chunks)


def get_rag_answer(query: str, lang: str = "en") -> dict[str, Any]:
    """
    Retrieve relevant context from the FAISS index and generate an answer
    using the Groq model.

    Returns:
        {"answer": str, "sources": list[str]}

    Raises:
        FileNotFoundError: If no FAISS index exists (no documents ingested).
    """
    index_path = settings.FAISS_INDEX_PATH
    logger.info(f"[RAG] Answering query: '{query}' | lang: {lang}")

    # --- 1. Check index exists ---
    if not os.path.exists(index_path):
        logger.warning("[RAG] No FAISS index found. Returning guidance message.")
        return {
            "answer": (
                "Please upload training documents first before asking questions. "
                "Use the upload section on the left to add PDF or text files."
            ),
            "sources": [],
        }

    # --- 2. Load FAISS index and retrieve top-k chunks ---
    embeddings = get_embeddings()
    vector_store = FAISS.load_local(
        index_path,
        embeddings,
        allow_dangerous_deserialization=True,
    )
    logger.info(f"[RAG] FAISS index loaded from: {index_path}")

    docs = vector_store.similarity_search(query, k=settings.TOP_K_RETRIEVAL)
    logger.info(f"[RAG] Retrieved {len(docs)} relevant chunks.")

    if not docs:
        return {
            "answer": (
                "I could not find relevant information in the uploaded documents. "
                "Please try rephrasing your question or upload more relevant documents."
            ),
            "sources": [],
        }

    # --- 3. Build context string ---
    context = "\n\n---\n\n".join([doc.page_content for doc in docs])

    # --- 4. Extract unique sources ---
    sources = list(
        {
            doc.metadata.get("source", "").split("/")[-1].split("\\")[-1]
            for doc in docs
            if doc.metadata.get("source")
        }
    )

    # --- 5. Build prompt and call Groq ---
    system_prompt = (
        "You are a helpful and knowledgeable assistant for an Internal Training Center. "
        "Your role is to answer questions from trainees about courses, schedules, policies, "
        "and other training-related topics. "
        "Base your answers strictly on the provided context. "
        "If the context does not contain enough information to answer the question, "
        "say so clearly and suggest the trainee contact their training coordinator. "
        "Be concise, friendly, and professional."
    )

    prompt = ChatPromptTemplate.from_messages([
        ("system", system_prompt),
        ("user", "Context from training documents:\n{context}\n\nQuestion: {query}")
    ])

    try:
        logger.info(f"[RAG] Calling Groq model: {settings.LLM_MODEL}")
        llm = ChatGroq(
            groq_api_key=settings.GROQ_API_KEY,
            model_name=settings.LLM_MODEL,
            temperature=0,
        )
        
        chain = prompt | llm
        response = chain.invoke({"context": context, "query": query})
        
        answer = response.content.strip()
        logger.info(f"[RAG] Groq response received. Answer length: {len(answer)} chars.")

        return {
            "answer": answer,
            "sources": sources,
        }
    except Exception as e:
        logger.error(f"[RAG] Error calling Groq: {e}")
        return {
            "answer": "Sorry, I encountered an error while processing your request. Please try again later.",
            "sources": [],
        }
