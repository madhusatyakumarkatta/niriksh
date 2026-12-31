"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AccessToolbar } from "@/components/AccessToolbar";
import { AuditTab } from "@/components/AuditTab";
import { ComparatorTab } from "@/components/ComparatorTab";
import { RegistryTab } from "@/components/RegistryTab";
import { SearchTab } from "@/components/SearchTab";
import { VerifyTab } from "@/components/VerifyTab";
import { TRANSLATIONS, type LanguageKey } from "@/lib/translations";

type MainTabKey = "search" | "compare" | "audit" | "registry" | "verify";

const THEME_STORAGE_KEY = "bis-theme";
const THEME_EVENT = "bis-theme-change";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getThemeSnapshot(): boolean {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) !== "light";
  } catch {
    return true;
  }
}

export default function HomePage() {
  const [selectedLang, setSelectedLang] = useState<LanguageKey>("English");
  const darkMode = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => true);
  const [activeTab, setActiveTab] = useState<MainTabKey>("search");

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", darkMode ? "dark" : "light");
    root.classList.toggle("dark", darkMode);
  }, [darkMode]);

  function handleToggleDark() {
    const next = !darkMode;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      const root = document.documentElement;
      root.setAttribute("data-theme", next ? "dark" : "light");
      root.classList.toggle("dark", next);
    }
  }

  const t = TRANSLATIONS[selectedLang] || TRANSLATIONS.English;

  const tabs: ReadonlyArray<readonly [MainTabKey, string]> = [
    ["search", t.tab_search],
    ["compare", t.tab_compare],
    ["audit", t.tab_upload],
    ["registry", t.tab_registry],
    ["verify", t.tab_verify],
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]">
      <AccessToolbar
        activeSection={activeTab}
        selectedLang={selectedLang}
        onSelectLang={setSelectedLang}
        darkMode={darkMode}
        onToggleDark={handleToggleDark}
        activeStatus={t.active_status}
      />

      <div className="mx-auto flex w-full max-w-[820px] flex-1 flex-col px-4 pt-8 pb-16 sm:px-6">
        {/* Minimal Title Header */}
        <div className="mb-6">
          <p className="mb-1.5 font-mono text-[12px] text-[var(--gray)]">
            government of india · gigw 3.0
          </p>
          <h1 className="text-[clamp(1.5rem,2.4vw,1.875rem)] font-bold leading-[1.2] tracking-[-0.025em] text-[var(--fg-strong)]">
            {t.portal_title}
          </h1>
          <p className="mt-2 max-w-[64ch] text-[14.5px] leading-[1.55] text-[var(--gray)]">
            {t.portal_sub}
          </p>
        </div>

        {/* Hairline Monospace Navigation Tabs */}
        <nav
          aria-label="Primary sections"
          role="tablist"
          className="mb-8 flex gap-1 overflow-x-auto overflow-y-hidden"
          style={{ borderBottom: "1px solid var(--border-color)" }}
        >
          {tabs.map(([key, label]) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(key)}
                className="relative shrink-0 cursor-pointer whitespace-nowrap px-3 py-2 font-mono text-[12.5px] transition-colors"
                style={{
                  color: active ? "var(--fg-strong)" : "var(--gray)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 left-0 h-[1.5px]"
                    style={{ backgroundColor: "var(--fg-strong)" }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Active View */}
        <main className="flex-1">
          {activeTab === "search" && <SearchTab t={t} />}
          {activeTab === "compare" && <ComparatorTab title={t.tab_compare} />}
          {activeTab === "audit" && <AuditTab t={t} />}
          {activeTab === "registry" && <RegistryTab t={t} />}
          {activeTab === "verify" && <VerifyTab t={t} />}
        </main>

        {/* Minimal Footer */}
        <footer
          className="mt-16 pt-6 font-mono text-[12px] leading-relaxed text-[var(--gray)]"
          style={{ borderTop: "1px solid var(--border-color)" }}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="max-w-[44ch]">
              <div className="font-medium text-[var(--fg)]">
                Bureau of Indian Standards (BIS)
              </div>
              <div className="mt-1">
                Manak Bhavan, 9 Bahadur Shah Zafar Marg, New Delhi 110002.
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <a
                href="https://www.bis.gov.in"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--gray)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--fg)] hover:decoration-[var(--fg)]"
              >
                bis.gov.in
              </a>
              <a
                href="https://gem.gov.in"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--gray)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--fg)] hover:decoration-[var(--fg)]"
              >
                gem.gov.in
              </a>
              <a
                href="https://cpwd.gov.in"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--gray)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--fg)] hover:decoration-[var(--fg)]"
              >
                cpwd.gov.in
              </a>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--gray-muted)]">
            <span>BIS Act, 2016 · Digital India Initiative</span>
            <span>GIGW 3.0 Compliant</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
