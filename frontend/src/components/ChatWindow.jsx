import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

/**
 * TypingIndicator — animated 3-dot ellipsis while waiting for API.
 */
function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      {/* Bot avatar */}
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-base shadow-sm">
        🤖
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm flex items-center gap-1.5">
        <span
          className="typing-dot"
          style={{ animationDelay: "0s" }}
        />
        <span
          className="typing-dot"
          style={{ animationDelay: "0.2s" }}
        />
        <span
          className="typing-dot"
          style={{ animationDelay: "0.4s" }}
        />
      </div>
    </div>
  );
}

/**
 * ChatWindow — the main scrollable message list.
 *
 * Props:
 *   messages: Array of message objects
 *   isLoading: boolean — show typing indicator
 */
export default function ChatWindow({ messages, isLoading }) {
  const bottomRef = useRef(null);

  // Auto-scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const isEmpty = messages.length === 0 && !isLoading;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
      {/* Empty state */}
      {isEmpty && (
        <div className="flex flex-col items-center justify-center h-full gap-4 text-center animate-fade-in">
          <div className="text-6xl">🤖</div>
          <div className="max-w-xs">
            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Training Center Assistant
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              Upload a document and ask anything about your training program!
            </p>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mt-2">
            {[
              "What courses are available?",
              "What are the training hours?",
              "How do I enroll?",
            ].map((q) => (
              <span
                key={q}
                className="px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium border border-primary-200 dark:border-primary-800"
              >
                {q}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Message list */}
      {messages.map((msg, idx) => (
        <MessageBubble key={idx} message={msg} />
      ))}

      {/* Typing indicator */}
      {isLoading && <TypingIndicator />}

      {/* Scroll anchor */}
      <div ref={bottomRef} />
    </div>
  );
}
