"""
Language detection and translation service.
Supports English, Hindi, and Hinglish using langdetect + Groq.
"""

import logging
from langdetect import detect, LangDetectException
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate

from config import settings

logger = logging.getLogger(__name__)


def detect_language(text: str) -> str:
    """
    Detect the language of the input text.

    Returns:
        "hi"       — Hindi
        "en"       — English
        "hinglish" — Detected as English but contains Devanagari chars or mixed script
        Defaults to "en" on failure.
    """
    try:
        # Check for Devanagari characters (Hindi script) in text
        devanagari_chars = sum(1 for c in text if "\u0900" <= c <= "\u097F")
        total_chars = len(text.strip())

        if total_chars == 0:
            return "en"

        devanagari_ratio = devanagari_chars / total_chars

        # If more than 30% Devanagari → pure Hindi
        if devanagari_ratio > 0.30:
            logger.info(f"[Language] Detected pure Hindi (Devanagari ratio: {devanagari_ratio:.2f})")
            return "hi"

        # If some Devanagari mixed with Latin → Hinglish
        if 0 < devanagari_chars <= total_chars * 0.30:
            logger.info(f"[Language] Detected Hinglish (mixed script, Devanagari ratio: {devanagari_ratio:.2f})")
            return "hinglish"

        # Use langdetect for purely Latin-script text
        detected = detect(text)
        logger.info(f"[Language] langdetect result: {detected}")

        if detected == "hi":
            return "hi"

        return "en"

    except LangDetectException as e:
        logger.warning(f"[Language] langdetect failed: {e}. Defaulting to 'en'.")
        return "en"
    except Exception as e:
        logger.error(f"[Language] Unexpected error in detect_language: {e}. Defaulting to 'en'.")
        return "en"


def _call_groq_llm(prompt_text: str) -> str:
    """Helper to call Groq LLM for translation tasks."""
    try:
        llm = ChatGroq(
            groq_api_key=settings.GROQ_API_KEY,
            model_name=settings.LLM_MODEL,
            temperature=0,
        )
        response = llm.invoke(prompt_text)
        return response.content.strip()
    except Exception as e:
        logger.error(f"[Language] Groq call failed: {e}")
        raise e


def translate_to_english(text: str) -> str:
    """
    Translate Hindi text to English using Groq.
    Used before embedding Hindi queries.
    """
    try:
        logger.info(f"[Language] Translating Hindi to English: '{text[:60]}...'")
        prompt = (
            f"Translate the following Hindi text to English. "
            f"Provide only the translation, no explanations:\n\n{text}"
        )
        translated = _call_groq_llm(prompt)
        logger.info(f"[Language] Translation result: '{translated[:60]}...'")
        return translated
    except Exception as e:
        logger.error(f"[Language] Translation to English failed: {e}. Using original text.")
        return text


def translate_to_hindi(text: str) -> str:
    """
    Translate English text to Hindi using Groq.
    Used to return answers in Hindi when the user asked in Hindi.
    """
    try:
        logger.info(f"[Language] Translating English to Hindi: '{text[:60]}...'")
        prompt = (
            f"Translate the following English text to Hindi (Devanagari script). "
            f"Provide only the translation, no explanations:\n\n{text}"
        )
        translated = _call_groq_llm(prompt)
        logger.info(f"[Language] Hindi translation complete.")
        return translated
    except Exception as e:
        logger.error(f"[Language] Translation to Hindi failed: {e}. Returning English answer.")
        return text


def process_query_for_rag(query: str, requested_lang: str = "en") -> tuple[str, str]:
    """
    Pre-process a user query for RAG retrieval.

    - If query is Hindi, translate to English for embedding.
    - If Hinglish, keep as-is.
    - Returns (processed_query, detected_language).
    """
    detected_lang = detect_language(query)
    logger.info(f"[Language] Detected language: '{detected_lang}' | Requested language: '{requested_lang}'")

    if detected_lang == "hi":
        english_query = translate_to_english(query)
        return english_query, "hi"
    else:
        return query, detected_lang


def process_answer_for_user(answer: str, original_lang: str) -> str:
    """
    Post-process a RAG answer based on the original detected language.

    - If original_lang is "hi", translate answer back to Hindi.
    - If "hinglish", answer is returned as-is.
    - If "en", answer is returned as-is.
    """
    if original_lang == "hi":
        logger.info("[Language] Translating answer back to Hindi.")
        return translate_to_hindi(answer)
    logger.info(f"[Language] No translation needed for lang: '{original_lang}'.")
    return answer
