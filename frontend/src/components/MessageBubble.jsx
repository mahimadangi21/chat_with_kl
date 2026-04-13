import ReactMarkdown from "react-markdown";

/**
 * MessageBubble — renders a single chat message.
 *
 * Props:
 *   message: { role: "user"|"assistant", content: string, timestamp: string, sources?: string[] }
 */
export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  const formatTime = (isoOrMs) => {
    try {
      const d = new Date(isoOrMs);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <div
      className={`flex items-end gap-2 animate-slide-up ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      {/* Avatar — only for bot */}
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-base shadow-sm">
          🤖
        </div>
      )}

      <div
        className={`flex flex-col gap-1 max-w-[75%] ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        {/* Bubble */}
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
            isUser
              ? "bg-primary-600 text-white rounded-br-sm"
              : "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700 rounded-bl-sm"
          }`}
        >
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-headings:text-sm">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Sources chips (bot only) */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1 px-1">
            <span className="text-xs text-gray-400 dark:text-gray-500 mr-1">
              Sources:
            </span>
            {message.sources.map((src, idx) => (
              <span key={idx} className="source-chip">
                📄 {src}
              </span>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <span className="text-xs text-gray-400 dark:text-gray-500 px-1">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
}
