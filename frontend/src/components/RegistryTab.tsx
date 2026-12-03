"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchRegistry } from "@/lib/api";
import type { TranslationSet } from "@/lib/translations";
import type { RegistryRecord } from "@/lib/types";

interface RegistryTabProps {
  t: TranslationSet;
}

export function RegistryTab({ t }: RegistryTabProps) {
  const [registry, setRegistry] = useState<Record<string, RegistryRecord>>({});
  const [query, setQuery] = useState("");
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRegistry()
      .then((res) => setRegistry(res))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load registry."))
      .finally(() => setLoading(false));
  }, []);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.entries(registry).filter(([code, info]) => {
      if (!q) return true;
      return (
        code.toLowerCase().includes(q) ||
        (info.title || "").toLowerCase().includes(q)
      );
    });
  }, [registry, query]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.022em] text-[var(--text-primary)]">
          {t.tab_registry}
        </h2>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Browse active, superseded, and consolidated Indian Standards along with gazette amendment history.
        </p>
      </div>

      <div>
        <label htmlFor="registry-filter" className="sr-only">
          Filter Registry
        </label>
        <input
          id="registry-filter"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by code or keyword — e.g. IS 269, IS 383, cement, rebar, concrete"
          className="h-11 w-full rounded-xl px-4 text-[14px] outline-none"
          style={{
            backgroundColor: "var(--bg-input)",
            color: "var(--text-primary)",
            border: "1px solid var(--border-strong)",
            boxShadow: "var(--shadow-sm)",
          }}
        />
      </div>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-[14px]"
          style={{
            background: "var(--pill-red-bg)",
            color: "var(--pill-red-fg)",
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="apple-card rounded-2xl p-6 text-[14px] text-[var(--text-secondary)]">
          Loading BIS standards registry...
        </div>
      ) : (
        <div className="space-y-2.5">
          {entries.map(([code, info]) => {
            const isOpen = openCode === code;
            const isActive = info.status === "ACTIVE";
            const statusDisplay = info.status?.includes("SUPERSEDED")
              ? t.status_superseded
              : info.status?.includes("ACTIVE")
              ? t.status_active
              : info.status;

            return (
              <div key={code} className="apple-card overflow-hidden rounded-2xl">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenCode(isOpen ? null : code)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--bg-surface-hover)]"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-code text-[15px] font-semibold text-[var(--text-primary)]">
                      {code}
                    </span>
                    <span className="text-[14px] font-medium text-[var(--text-secondary)]">
                      {info.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
                      style={{
                        background: isActive ? "var(--pill-green-bg)" : "var(--pill-amber-bg)",
                        color: isActive ? "var(--pill-green-fg)" : "var(--pill-amber-fg)",
                      }}
                    >
                      {isActive ? t.badge_active : t.badge_superseded}
                    </span>
                    <span className="text-[13px] font-medium text-[var(--text-tertiary)]">
                      {isOpen ? "−" : "+"}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div
                    className="space-y-3 px-5 py-4 text-[14px]"
                    style={{ borderTop: "1px solid var(--border-hairline)" }}
                  >
                    <div
                      className="overflow-hidden rounded-xl"
                      style={{
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    >
                      <div
                        className="flex justify-between gap-4 px-4 py-2.5"
                        style={{ borderBottom: "1px solid var(--border-hairline)" }}
                      >
                        <span className="text-[var(--text-secondary)]">{t.current_active_version}</span>
                        <code className="font-mono-code text-[13px] font-semibold text-[var(--text-primary)]">
                          {info.current_version}
                        </code>
                      </div>
                      <div className="flex justify-between gap-4 px-4 py-2.5">
                        <span className="text-[var(--text-secondary)]">{t.lifecycle_status}</span>
                        <span className="font-medium text-[var(--text-primary)]">{statusDisplay}</span>
                      </div>
                    </div>

                    {info.consolidation_summary && (
                      <p className="leading-relaxed text-[var(--text-secondary)]">
                        <strong className="font-semibold text-[var(--text-primary)]">
                          {t.consolidation_summary}:{" "}
                        </strong>
                        {info.consolidation_summary}
                      </p>
                    )}

                    {info.historical_versions && info.historical_versions.length > 0 && (
                      <div>
                        <h4 className="mb-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">
                          {t.historical_superseded}
                        </h4>
                        <ul className="space-y-1 text-[13px] text-[var(--text-secondary)]">
                          {info.historical_versions.map((h) => (
                            <li key={h.code}>
                              <code className="font-mono-code font-medium text-[var(--text-primary)]">
                                {h.code}
                              </code>{" "}
                              {h.title ? `(${h.title})` : ""} — {t.superseded_by}{" "}
                              <code className="font-mono-code text-[var(--text-primary)]">
                                {h.superseded_by}
                              </code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {info.latest_amendments && info.latest_amendments.length > 0 && (
                      <div>
                        <h4 className="mb-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">
                          {t.gazette_amendments}
                        </h4>
                        <ul className="space-y-1 text-[13px] text-[var(--text-secondary)]">
                          {info.latest_amendments.map((a, idx) => (
                            <li key={`${a.amendment_no}-${idx}`}>
                              <strong className="font-semibold text-[var(--text-primary)]">
                                Amendment #{a.amendment_no} ({a.year}):
                              </strong>{" "}
                              {a.summary}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
