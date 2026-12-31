"use client";

import { LANGUAGES, type LanguageKey } from "@/lib/translations";

interface AccessToolbarProps {
  activeSection: string;
  selectedLang: LanguageKey;
  onSelectLang: (lang: LanguageKey) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  activeStatus: string;
}

export function AccessToolbar({
  activeSection,
  selectedLang,
  onSelectLang,
  darkMode,
  onToggleDark,
  activeStatus,
}: AccessToolbarProps) {
  return (
    <header
      className="sticky top-0 z-50 h-10 w-full px-4 sm:px-6"
      style={{
        backgroundColor: "var(--bg-window-alpha)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border-color)",
      }}
    >
      <div className="mx-auto flex h-full w-full max-w-[820px] items-center justify-between gap-3 font-mono text-[12px]">
        {/* Breadcrumb path matching maxleiter.com */}
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-[var(--gray)]"
        >
          <span className="shrink-0 text-[var(--gray)]">~</span>
          <span aria-hidden="true">/</span>
          <span className="shrink-0 font-medium text-[var(--fg)]">bis</span>
          <span aria-hidden="true">/</span>
          <span className="truncate text-[var(--gray)]">{activeSection}</span>
        </nav>

        {/* Compact trailing controls */}
        <div className="flex shrink-0 items-center gap-3">
          <span
            className="hidden items-center gap-1.5 text-[11px] sm:inline-flex"
            style={{ color: "var(--status-ok-fg)" }}
            title={activeStatus}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            <span>{activeStatus}</span>
          </span>

          <label className="sr-only" htmlFor="portal-language-select">
            Language
          </label>
          <select
            id="portal-language-select"
            value={selectedLang}
            onChange={(e) => onSelectLang(e.target.value as LanguageKey)}
            className="h-6 cursor-pointer rounded border border-transparent bg-transparent px-1.5 font-mono text-[12px] text-[var(--gray)] transition-colors hover:border-[var(--border-color)] hover:text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
            style={{ backgroundColor: "transparent" }}
          >
            {LANGUAGES.map((lang) => (
              <option
                key={lang}
                value={lang}
                style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
              >
                {lang}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--gray)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg)]"
          >
            {darkMode ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
