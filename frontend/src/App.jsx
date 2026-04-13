import { useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import ChatWindow from "./components/ChatWindow";
import InputBar from "./components/InputBar";
import FileUpload from "./components/FileUpload";
import LanguageToggle from "./components/LanguageToggle";
import { sendMessage, checkHealth } from "./services/api";

const SESSION_KEY = "training_chatbot_session_id";
const DARK_MODE_KEY = "training_chatbot_dark_mode";
const LANG_KEY = "training_chatbot_language";

export default function App() {
  // ── Session ID ────────────────────────────────────────────────────────────
  const [sessionId] = useState(() => {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored) return stored;
    const newId = uuidv4();
    localStorage.setItem(SESSION_KEY, newId);
    return newId;
  });

  // ── Dark mode ─────────────────────────────────────────────────────────────
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem(DARK_MODE_KEY);
    if (stored !== null) return stored === "true";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem(DARK_MODE_KEY, String(darkMode));
  }, [darkMode]);

  // ── Language ──────────────────────────────────────────────────────────────
  const [language, setLanguage] = useState(
    () => localStorage.getItem(LANG_KEY) || "en"
  );

  // ── Messages ──────────────────────────────────────────────────────────────
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // ── Backend health ────────────────────────────────────────────────────────
  const [backendStatus, setBackendStatus] = useState("checking"); // "checking" | "online" | "offline"

  useEffect(() => {
    checkHealth().then((healthy) => {
      setBackendStatus(healthy ? "online" : "offline");
      console.log("[App] Backend status:", healthy ? "online" : "offline");
    });
  }, []);

  // ── Sidebar on mobile ─────────────────────────────────────────────────────
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ── Send message ──────────────────────────────────────────────────────────
  const handleSend = async (text) => {
    if (!text.trim() || isLoading) return;

    const userMsg = {
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    console.log("[App] Sending message:", text.slice(0, 80));

    const result = await sendMessage(text, sessionId, language);

    if (result.success && result.data) {
      const botMsg = {
        role: "assistant",
        content: result.data.answer,
        timestamp: new Date().toISOString(),
        sources: result.data.sources || [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } else {
      const errMsg = {
        role: "assistant",
        content:
          result.error ||
          "Sorry, something went wrong. Please check the backend and try again.",
        timestamp: new Date().toISOString(),
        sources: [],
      };
      setMessages((prev) => [...prev, errMsg]);
      console.error("[App] Chat error:", result.error);
    }

    setIsLoading(false);
  };

  const handleUploadSuccess = (filename) => {
    console.log("[App] Document uploaded:", filename);
    const notice = {
      role: "assistant",
      content: `✅ **"${filename}"** has been uploaded and indexed successfully!\n\nYou can now ask me questions about this document.`,
      timestamp: new Date().toISOString(),
      sources: [],
    };
    setMessages((prev) => [...prev, notice]);
  };

  // ── Status indicator color ────────────────────────────────────────────────
  const statusColor = {
    checking: "bg-yellow-400",
    online: "bg-emerald-500",
    offline: "bg-red-500",
  }[backendStatus];

  const statusLabel = {
    checking: "Connecting…",
    online: "API Online",
    offline: "API Offline",
  }[backendStatus];

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 font-sans">

      {/* ── Mobile sidebar overlay ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ─── Sidebar ──────────────────────────────────────────────────────── */}
      <aside
        className={`fixed lg:relative z-40 lg:z-auto h-full w-72
                    flex flex-col gap-5
                    bg-white dark:bg-gray-900
                    border-r border-gray-200 dark:border-gray-800
                    p-4 overflow-y-auto
                    transition-transform duration-300 ease-in-out
                    ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 pb-3 border-b border-gray-200 dark:border-gray-800">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-xl shadow-sm">
            🤖
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-900 dark:text-white leading-tight">
              Training Chatbot
            </h1>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Powered by Gemini + RAG
            </p>
          </div>
        </div>

        {/* Backend status */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${statusColor} animate-pulse`} />
          <span className="text-xs text-gray-600 dark:text-gray-400">{statusLabel}</span>
        </div>

        {/* File upload */}
        <FileUpload onUploadSuccess={handleUploadSuccess} />

        {/* Divider */}
        <div className="border-t border-gray-200 dark:border-gray-800" />

        {/* Language toggle */}
        <LanguageToggle language={language} onChange={setLanguage} />

        {/* Divider */}
        <div className="border-t border-gray-200 dark:border-gray-800" />

        {/* Session info */}
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-400 dark:text-gray-500 font-medium uppercase tracking-wide">
            Session
          </p>
          <p
            className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate"
            title={sessionId}
          >
            {sessionId.slice(0, 18)}…
          </p>
          <button
            id="clear-chat-btn"
            onClick={() => setMessages([])}
            className="mt-1 text-xs text-gray-400 hover:text-red-500 dark:hover:text-red-400 text-left transition-colors"
          >
            Clear chat history
          </button>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Footer */}
        <p className="text-[10px] text-gray-300 dark:text-gray-600 text-center">
          Internal Training Center © {new Date().getFullYear()}
        </p>
      </aside>

      {/* ─── Main area ────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header bar */}
        <header className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          {/* Mobile menu toggle */}
          <button
            id="sidebar-toggle"
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden btn-ghost p-2"
            aria-label="Toggle sidebar"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="flex-1">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Training Assistant
            </h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 hidden sm:block">
              Ask questions about your training program
            </p>
          </div>

          {/* Message count badge */}
          {messages.length > 0 && (
            <span className="hidden sm:flex items-center px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400 font-medium">
              {Math.floor(messages.length / 2)} Q&amp;As
            </span>
          )}

          {/* Dark mode toggle */}
          <button
            id="dark-mode-toggle"
            onClick={() => setDarkMode((v) => !v)}
            className="btn-ghost p-2 rounded-xl"
            aria-label="Toggle dark mode"
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? (
              <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
              </svg>
            )}
          </button>
        </header>

        {/* Chat window */}
        <ChatWindow messages={messages} isLoading={isLoading} />

        {/* Input bar */}
        <InputBar onSend={handleSend} isLoading={isLoading} language={language} />
      </main>
    </div>
  );
}
