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
    <section className="space-y-5">
      <div>
        <h2 className="font-mono text-[14px] font-semibold text-[var(--fg-strong)]">
          {t.tab_registry}/
        </h2>
        <p className="mt-1 text-[13.5px] text-[var(--gray)]">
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
          placeholder="filter by code or keyword (e.g. IS 269, IS 383, cement, rebar)"
          className="field-input h-9 w-full px-3 font-mono text-[13px]"
        />
      </div>

      {error && <div className="notice notice-err">{error}</div>}

      {loading ? (
        <div className="panel p-5 font-mono text-[12.5px] text-[var(--gray)]">
          loading registry...
        </div>
      ) : (
        <ul
          className="divide-y divide-[var(--border-color)] border-y border-[var(--border-color)]"
        >
          {entries.length === 0 ? (
            <li className="py-4 font-mono text-[12.5px] text-[var(--gray)]">
              no matching standards.
            </li>
          ) : (
            entries.map(([code, info]) => {
              const isOpen = openCode === code;
              const isActive = info.status === "ACTIVE";
              const statusDisplay = info.status?.includes("SUPERSEDED")
                ? t.status_superseded
                : info.status?.includes("ACTIVE")
                ? t.status_active
                : info.status;

              return (
                <li key={code}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenCode(isOpen ? null : code)}
                    className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-baseline justify-between gap-3 px-2 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-0.5">
                      <span className="font-mono-code shrink-0 text-[13px] font-medium text-[var(--fg-strong)] sm:w-28">
                        {code}
                      </span>
                      <span className="text-[13.5px] text-[var(--gray)]">
                        {info.title}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className={isActive ? "tag tag-ok" : "tag tag-warn"}>
                        {isActive ? t.badge_active : t.badge_superseded}
                      </span>
                      <span className="w-3 text-center font-mono text-[12px] text-[var(--gray)]">
                        {isOpen ? "−" : "+"}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div
                      className="space-y-3 py-3 pl-3 text-[13px] sm:pl-32"
                      style={{ borderTop: "1px dashed var(--border-color)" }}
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <span className="font-mono text-[11px] text-[var(--gray)]">
                            {t.current_active_version}
                          </span>
                          <div className="font-mono-code text-[var(--fg-strong)]">
                            {info.current_version}
                          </div>
                        </div>
                        <div>
                          <span className="font-mono text-[11px] text-[var(--gray)]">
                            {t.lifecycle_status}
                          </span>
                          <div className="text-[var(--fg-strong)]">{statusDisplay}</div>
                        </div>
                      </div>

                      {info.consolidation_summary && (
                        <p className="leading-relaxed text-[var(--gray)]">
                          <span className="font-medium text-[var(--fg)]">
                            {t.consolidation_summary}:{" "}
                          </span>
                          {info.consolidation_summary}
                        </p>
                      )}

                      {info.historical_versions && info.historical_versions.length > 0 && (
                        <div>
                          <h4 className="mb-1 font-mono text-[11.5px] text-[var(--gray)]">
                            {t.historical_superseded}/
                          </h4>
                          <ul className="space-y-1 text-[12.5px] text-[var(--gray)]">
                            {info.historical_versions.map((h) => (
                              <li key={h.code}>
                                <code className="font-mono-code text-[var(--fg)]">
                                  {h.code}
                                </code>{" "}
                                {h.title ? `(${h.title})` : ""} — {t.superseded_by}{" "}
                                <code className="font-mono-code text-[var(--fg)]">
                                  {h.superseded_by}
                                </code>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {info.latest_amendments && info.latest_amendments.length > 0 && (
                        <div>
                          <h4 className="mb-1 font-mono text-[11.5px] text-[var(--gray)]">
                            {t.gazette_amendments}/
                          </h4>
                          <ul className="space-y-1 text-[12.5px] text-[var(--gray)]">
                            {info.latest_amendments.map((a, idx) => (
                              <li key={`${a.amendment_no}-${idx}`}>
                                <span className="font-mono text-[var(--fg)]">
                                  amd.{a.amendment_no} ({a.year}):
                                </span>{" "}
                                {a.summary}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </section>
  );
}
