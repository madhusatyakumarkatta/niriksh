"use client";

import { LANGUAGES, type LanguageKey } from "@/lib/translations";

interface AccessToolbarProps {
  selectedLang: LanguageKey;
  onSelectLang: (lang: LanguageKey) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  activeStatus: string;
}

export function AccessToolbar({
  selectedLang,
  onSelectLang,
  darkMode,
  onToggleDark,
  activeStatus,
}: AccessToolbarProps) {
  return (
    <header className="sticky top-3 z-50 mb-5">
      <div
        className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-full px-4 py-2"
        style={{
          border: "1px solid var(--border-hairline)",
          boxShadow: "var(--shadow-card)",
        }}
      >
        {/* Leading edge: concise portal identity & live status pill */}
        <div className="flex flex-wrap items-center gap-2.5 text-[13px] tracking-[-0.01em]">
          <span className="font-semibold text-[var(--text-primary)]">
            BIS Portal
          </span>
          <span className="text-[var(--text-tertiary)]">/</span>
          <span className="font-medium text-[var(--text-secondary)]">
            Government of India
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{
              background: "var(--pill-green-bg)",
              color: "var(--pill-green-fg)",
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {activeStatus}
          </span>
        </div>

        {/* Trailing edge: language picker & appearance switch */}
        <div className="flex items-center gap-3">
          <label className="sr-only" htmlFor="portal-language-select">
            Language
          </label>
          <select
            id="portal-language-select"
            value={selectedLang}
            onChange={(e) => onSelectLang(e.target.value as LanguageKey)}
            className="h-8 rounded-full px-3 text-[13px] font-medium outline-none transition-colors"
            style={{
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            onClick={onToggleDark}
            className="inline-flex h-8 items-center gap-2 rounded-full px-2.5 text-[13px] font-medium transition-colors"
            style={{
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <span>Dark</span>
            <span
              className="relative inline-flex h-4 w-7 items-center rounded-full transition-colors"
              style={{
                backgroundColor: darkMode ? "var(--accent)" : "var(--bg-grouped)",
              }}
            >
              <span
                className="inline-block h-3 w-3 rounded-full bg-white shadow-sm transition-transform"
                style={{
                  transform: darkMode ? "translateX(14px)" : "translateX(2px)",
                }}
              />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
