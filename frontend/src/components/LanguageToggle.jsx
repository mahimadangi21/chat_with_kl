import { useEffect, useState } from "react";

const STORAGE_KEY = "training_chatbot_language";

const LANGUAGES = [
  { code: "en",       label: "English",  flag: "🇬🇧" },
  { code: "hi",       label: "हिंदी",    flag: "🇮🇳" },
  { code: "hinglish", label: "Hinglish", flag: "🤝" },
];

/**
 * LanguageToggle — 3-way toggle for English, Hindi, and Hinglish.
 *
 * Props:
 *   language: string — current selected language code
 *   onChange: (lang: string) => void
 */
export default function LanguageToggle({ language, onChange }) {
  // Sync with localStorage on mount (parent controls state, but persist here)
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && stored !== language) {
      onChange(stored);
    }
  // Only run on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelect = (code) => {
    console.log("[LanguageToggle] Language changed to:", code);
    localStorage.setItem(STORAGE_KEY, code);
    onChange(code);
  };

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Response Language
      </h3>
      <div className="flex flex-col gap-1.5">
        {LANGUAGES.map(({ code, label, flag }) => {
          const isActive = language === code;
          return (
            <button
              key={code}
              id={`lang-toggle-${code}`}
              type="button"
              onClick={() => handleSelect(code)}
              className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-xl
                          text-sm font-medium text-left
                          transition-all duration-150
                          focus:outline-none focus:ring-2 focus:ring-primary-500
                          ${
                            isActive
                              ? "bg-primary-600 text-white shadow-sm"
                              : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                          }`}
            >
              <span className="text-base">{flag}</span>
              <span>{label}</span>
              {isActive && (
                <svg
                  className="ml-auto w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
