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

function subscribeSystemDark(callback: () => void) {
  const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
  mql?.addEventListener("change", callback);
  return () => mql?.removeEventListener("change", callback);
}

function getSystemDarkSnapshot() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

export default function HomePage() {
  const [selectedLang, setSelectedLang] = useState<LanguageKey>("English");
  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    () => false
  );
  const [darkOverride, setDarkOverride] = useState<boolean | null>(null);
  const darkMode = darkOverride ?? systemDark;
  const [activeTab, setActiveTab] = useState<MainTabKey>("search");

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  const t = TRANSLATIONS[selectedLang] || TRANSLATIONS.English;

  return (
    <>
      <div className="apple-ambient-bg" aria-hidden="true" />
      <div className="apple-ambient-grid" aria-hidden="true" />
      <div className="relative z-10 mx-auto w-full max-w-[980px] flex-1 px-4 pt-3 pb-14 sm:px-8">
      <AccessToolbar
        selectedLang={selectedLang}
        onSelectLang={setSelectedLang}
        darkMode={darkMode}
        onToggleDark={() => setDarkOverride(!darkMode)}
        activeStatus={t.active_status}
      />

      {/* Large Title Masthead */}
      <div className="pb-4 pt-1">
        <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-tertiary)]">
          Ministry of Consumer Affairs · GIGW 3.0
        </div>
        <h1 className="text-[clamp(1.75rem,2.6vw,2.125rem)] font-bold leading-[1.18] tracking-[-0.028em] text-[var(--text-primary)]">
          {t.portal_title}
        </h1>
        <p className="mt-1.5 max-w-[68ch] text-[16px] leading-[1.48] tracking-[-0.008em] text-[var(--text-secondary)]">
          {t.portal_sub}
        </p>
      </div>

      {/* Concentric Liquid Glass Navigation Pill Bar */}
      <nav
        aria-label="Primary sections"
        className="liquid-glass mb-6 flex gap-1 overflow-x-auto rounded-[14px] p-1"
        style={{
          border: "1px solid var(--border-hairline)",
          boxShadow: "var(--shadow-sm)",
        }}
        role="tablist"
      >
        {(
          [
            ["search", t.tab_search],
            ["compare", t.tab_compare],
            ["audit", t.tab_upload],
            ["registry", t.tab_registry],
            ["verify", t.tab_verify],
          ] as const
        ).map(([key, label]) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(key)}
              className="flex-1 whitespace-nowrap rounded-[10px] px-4 py-2 text-[14px] tracking-[-0.008em] transition-all"
              style={{
                background: active ? "var(--bg-surface)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                fontWeight: active ? 600 : 500,
                boxShadow: active ? "var(--shadow-pill)" : "none",
              }}
            >
              {label}
            </button>
          );
        })}
      </nav>

      {/* Active View */}
      <main>
        {activeTab === "search" && <SearchTab t={t} />}
        {activeTab === "compare" && <ComparatorTab title={t.tab_compare} />}
        {activeTab === "audit" && <AuditTab t={t} />}
        {activeTab === "registry" && <RegistryTab t={t} />}
        {activeTab === "verify" && <VerifyTab t={t} />}
      </main>

      {/* Minimal Institutional Footer */}
      <footer
        className="mt-14 pt-6 text-[12.5px] leading-relaxed text-[var(--text-tertiary)]"
        style={{ borderTop: "1px solid var(--border-hairline)" }}
      >
        <div className="mb-4 flex flex-wrap justify-between gap-6">
          <div className="max-w-[440px]">
            <div className="mb-1 text-[13px] font-semibold text-[var(--text-primary)]">
              Bureau of Indian Standards (BIS)
            </div>
            <div>
              Manak Bhavan, 9 Bahadur Shah Zafar Marg, New Delhi 110002. Engineered for standard compliance, public procurement transparency, and quality assurance.
            </div>
          </div>

          <div className="space-y-1">
            <div className="mb-1 text-[13px] font-semibold text-[var(--text-primary)]">
              Statutory Portals
            </div>
            <div>
              <a
                href="https://www.bis.gov.in"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline"
              >
                Bureau of Indian Standards
              </a>
            </div>
            <div>
              <a
                href="https://gem.gov.in"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline"
              >
                Government e-Marketplace (GeM)
              </a>
            </div>
            <div>
              <a
                href="https://cpwd.gov.in"
                target="_blank"
                rel="noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline"
              >
                Central Public Works Department
              </a>
            </div>
          </div>

          <div className="space-y-1">
            <div className="mb-1 text-[13px] font-semibold text-[var(--text-primary)]">
              Compliance Framework
            </div>
            <div>Digital India Initiative</div>
            <div>BIS Act, 2016</div>
            <div>GIGW 3.0 &amp; Open Standards</div>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 pt-3.5 text-[12px]"
          style={{ borderTop: "1px solid var(--border-hairline)" }}
        >
          <div>
            © Bureau of Indian Standards, Ministry of Consumer Affairs, Food &amp; Public Distribution.
          </div>
          <div>GIGW 3.0 Compliant</div>
        </div>
      </footer>
      </div>
    </>
  );
}
