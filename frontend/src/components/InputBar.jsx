import { useEffect, useRef, useState } from "react";

const SpeechRecognitionAPI =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

/**
 * InputBar — text input, send button, and voice-to-text mic button.
 *
 * Props:
 *   onSend: (message: string) => void
 *   isLoading: boolean
 *   language: string — used as speech recognition language hint
 */
export default function InputBar({ onSend, isLoading, language }) {
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [listenError, setListenError] = useState("");
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);

  // Map app language to BCP-47 speech recognition locale
  const getSpeechLocale = () => {
    if (language === "hi") return "hi-IN";
    if (language === "hinglish") return "hi-IN";
    return "en-IN";
  };

  const handleSend = () => {
    const msg = inputValue.trim();
    if (!msg || isLoading) return;
    onSend(msg);
    setInputValue("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startListening = () => {
    if (!SpeechRecognitionAPI) {
      setListenError("Voice input is not supported in this browser.");
      return;
    }
    setListenError("");

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = getSpeechLocale();
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      console.log("[Voice] Speech recognition started.");
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log("[Voice] Transcript received:", transcript);
      setInputValue((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setIsListening(false);
    };

    recognition.onerror = (event) => {
      console.error("[Voice] Speech recognition error:", event.error);
      setListenError(
        event.error === "not-allowed"
          ? "Microphone permission denied."
          : "Voice recognition failed. Try again."
      );
      setIsListening(false);
    };

    recognition.onend = () => {
      console.log("[Voice] Speech recognition ended.");
      setIsListening(false);
    };

    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const canSend = inputValue.trim().length > 0 && !isLoading;

  return (
    <div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3">
      {/* Error message */}
      {listenError && (
        <p className="text-xs text-red-500 mb-2 animate-fade-in">{listenError}</p>
      )}

      <div className="flex items-end gap-2">
        {/* Text input */}
        <div className="flex-1 relative">
          <textarea
            id="chat-input"
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            rows={1}
            placeholder={
              isListening
                ? "Listening... speak now"
                : isLoading
                ? "Waiting for response..."
                : "Ask about courses, schedules, policies..."
            }
            className="w-full resize-none rounded-xl border border-gray-200 dark:border-gray-700
                       bg-gray-50 dark:bg-gray-800
                       text-gray-900 dark:text-gray-100
                       px-4 py-2.5 pr-4 text-sm
                       placeholder:text-gray-400 dark:placeholder:text-gray-500
                       focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                       disabled:opacity-60 disabled:cursor-not-allowed
                       transition-all duration-150
                       max-h-32 overflow-y-auto"
            style={{ lineHeight: "1.5" }}
          />
        </div>

        {/* Mic button */}
        {SpeechRecognitionAPI && (
          <button
            id="mic-btn"
            type="button"
            onClick={isListening ? stopListening : startListening}
            disabled={isLoading}
            title={isListening ? "Stop listening" : "Voice input"}
            className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center
                        transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1
                        disabled:opacity-50 disabled:cursor-not-allowed
                        ${
                          isListening
                            ? "bg-red-500 hover:bg-red-600 focus:ring-red-400 text-white animate-pulse"
                            : "bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 focus:ring-gray-300 text-gray-600 dark:text-gray-400"
                        }`}
          >
            {isListening ? (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            )}
          </button>
        )}

        {/* Send button */}
        <button
          id="send-btn"
          type="button"
          onClick={handleSend}
          disabled={!canSend}
          title="Send message"
          className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center
                     bg-primary-600 hover:bg-primary-700 active:bg-primary-800
                     text-white transition-all duration-150
                     focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1
                     disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          )}
        </button>
      </div>

      {/* Listening status */}
      {isListening && (
        <p className="text-xs text-red-500 mt-1.5 animate-fade-in flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block animate-ping" />
          Listening... speak your question
        </p>
      )}
    </div>
  );
}
