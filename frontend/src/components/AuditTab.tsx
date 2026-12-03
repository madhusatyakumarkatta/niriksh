"use client";

import { useState } from "react";
import { auditDocument } from "@/lib/api";
import type { TranslationSet } from "@/lib/translations";
import type { AuditApiResponse } from "@/lib/types";

interface AuditTabProps {
  t: TranslationSet;
}

type AuditSubTab = "detected" | "outdated" | "missing" | "recommended";

export function AuditTab({ t }: AuditTabProps) {
  const [report, setReport] = useState<AuditApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<AuditSubTab>("detected");
  const [dragOver, setDragOver] = useState(false);

  async function processFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const res = await auditDocument(file);
      setReport(res);
      setSubTab("detected");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Document processing failed.");
    } finally {
      setLoading(false);
    }
  }

  function downloadAuditTxt() {
    if (!report) return;
    const blob = new Blob([report.report_text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = report.filename.includes(".")
      ? report.filename.slice(0, report.filename.lastIndexOf("."))
      : report.filename;
    a.href = url;
    a.download = `BIS_Compliance_Audit_${baseName}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.022em] text-[var(--text-primary)]">
          {t.upload_title}
        </h2>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          {t.upload_desc}
        </p>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          processFile(e.dataTransfer.files?.[0]);
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl px-6 py-10 text-center transition-colors"
        style={{
          background: dragOver ? "var(--pill-blue-bg)" : "var(--bg-surface)",
          border: `1.5px dashed ${dragOver ? "var(--accent)" : "var(--border-strong)"}`,
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          className="sr-only"
          onChange={(e) => processFile(e.target.files?.[0])}
        />
        <span className="text-[15px] font-semibold text-[var(--text-primary)]">
          {loading ? t.upload_analyzing : t.upload_btn}
        </span>
        <span className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Drag and drop or click to browse local files (PDF, DOCX, TXT)
        </span>
      </label>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-[14px]"
          style={{
            background: "var(--pill-red-bg)",
            color: "var(--pill-red-fg)",
            border: "1px solid rgba(255, 59, 48, 0.22)",
          }}
        >
          {error}
        </div>
      )}

      {report && (
        <div className="space-y-5">
          {/* Bento Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                Pages / Sections
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                {report.total_pages}
              </div>
            </div>
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                Words Analyzed
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                {report.total_words.toLocaleString()}
              </div>
            </div>
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                IS Codes Detected
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                {report.detected_is_codes.length}
              </div>
            </div>
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                Analysis Latency
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                {report.extraction_time.toFixed(2)}s
              </div>
            </div>
          </div>

          {/* Compliance Gaps */}
          {report.compliance_gaps.length > 0 && (
            <div className="space-y-2.5">
              {report.compliance_gaps.map((gap, idx) => {
                const isCritical = gap.severity === "CRITICAL";
                const isHigh = gap.severity === "HIGH";
                return (
                  <div
                    key={`${gap.type}-${idx}`}
                    className="rounded-xl px-4 py-3 text-[14px] leading-relaxed"
                    style={{
                      background: isCritical
                        ? "var(--pill-red-bg)"
                        : isHigh
                        ? "var(--pill-amber-bg)"
                        : "var(--pill-blue-bg)",
                      color: isCritical
                        ? "var(--pill-red-fg)"
                        : isHigh
                        ? "var(--pill-amber-fg)"
                        : "var(--pill-blue-fg)",
                    }}
                  >
                    {isCritical && <strong className="font-semibold">Critical Compliance Gap: </strong>}
                    {isHigh && <strong className="font-semibold">High Priority: </strong>}
                    {gap.message}
                  </div>
                );
              })}
            </div>
          )}

          {/* Segmented Sub-Tabs */}
          <div
            className="flex flex-wrap gap-1 rounded-[10px] p-[3px]"
            style={{ background: "var(--bg-grouped)" }}
            role="tablist"
          >
            {(
              [
                ["detected", `Detected IS Codes (${report.detected_is_codes.length})`],
                ["outdated", `Outdated (${report.outdated_codes.length})`],
                ["missing", `Missing Normative (${report.missing_normative.length})`],
                ["recommended", `Recommendations (${report.recommended_standards.length})`],
              ] as const
            ).map(([key, label]) => {
              const active = subTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(key)}
                  className="flex-1 whitespace-nowrap rounded-[7px] px-3 py-1.5 text-[13px] transition-all"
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
          </div>

          {/* Tab Panels */}
          {subTab === "detected" && (
            <div className="space-y-2.5">
              {report.detected_is_codes.length > 0 ? (
                report.detected_is_codes.map((code, idx) => (
                  <div
                    key={`${code.standard_id}-${idx}`}
                    className="apple-card rounded-2xl p-4"
                    style={{
                      borderColor: code.is_current
                        ? "var(--border-hairline)"
                        : "rgba(255, 159, 10, 0.35)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums"
                          style={{
                            background: "var(--pill-neutral-bg)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          #{idx + 1}
                        </span>
                        <span className="font-mono-code text-[16px] font-semibold text-[var(--text-primary)]">
                          {code.standard_id}
                          {code.year ? `:${code.year}` : ""}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
                          style={{
                            background: code.is_current
                              ? "var(--pill-green-bg)"
                              : "var(--pill-amber-bg)",
                            color: code.is_current
                              ? "var(--pill-green-fg)"
                              : "var(--pill-amber-fg)",
                          }}
                        >
                          {code.is_current
                            ? `${t.badge_active} · ${code.current_version}`
                            : `${t.badge_superseded} ${code.current_version}`}
                        </span>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[12px] font-medium"
                        style={{
                          background: "var(--bg-subtle)",
                          color: "var(--text-secondary)",
                          border: "1px solid var(--border-hairline)",
                        }}
                      >
                        {code.currency_status}
                      </span>
                    </div>
                    <p
                      className="mt-2.5 pl-3 text-[13px] text-[var(--text-secondary)]"
                      style={{ borderLeft: "2px solid var(--border-strong)" }}
                    >
                      &ldquo;...{code.line_context}...&rdquo;
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-[14px] text-[var(--text-secondary)]">
                  No IS code references were detected in this document.
                </p>
              )}
            </div>
          )}

          {subTab === "outdated" && (
            <div className="space-y-3">
              {report.outdated_codes.length > 0 ? (
                <>
                  <div
                    className="rounded-xl px-4 py-3 text-[14px]"
                    style={{
                      background: "var(--pill-amber-bg)",
                      color: "var(--pill-amber-fg)",
                    }}
                  >
                    <strong className="font-semibold">Tender Quality Alert: </strong>
                    Referenced standards below have been superseded. Replace outdated revisions to prevent procurement disputes.
                  </div>
                  {report.outdated_codes.map((code, idx) => (
                    <div
                      key={`${code.standard_id}-${idx}`}
                      className="apple-card rounded-2xl p-4"
                      style={{ borderColor: "rgba(255, 159, 10, 0.35)" }}
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className="font-mono-code text-[16px] font-semibold"
                          style={{ color: "var(--pill-amber-fg)" }}
                        >
                          {code.standard_id}
                          {code.year ? `:${code.year}` : ""}
                        </span>
                        <span className="text-[var(--text-tertiary)]">→</span>
                        <span
                          className="font-mono-code text-[16px] font-semibold"
                          style={{ color: "var(--pill-green-fg)" }}
                        >
                          {code.current_version}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
                          style={{
                            background: "var(--pill-green-bg)",
                            color: "var(--pill-green-fg)",
                          }}
                        >
                          Recommended Revision
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
                        {code.warning}
                      </p>
                    </div>
                  ))}
                </>
              ) : (
                <div
                  className="rounded-xl px-4 py-3 text-[14px]"
                  style={{
                    background: "var(--pill-green-bg)",
                    color: "var(--pill-green-fg)",
                  }}
                >
                  <strong className="font-semibold">All Clear: </strong>
                  All detected IS codes appear current and active. No superseded standards found.
                </div>
              )}
            </div>
          )}

          {subTab === "missing" && (
            <div className="space-y-2.5">
              {report.missing_normative.length > 0 ? (
                <>
                  <div
                    className="rounded-xl px-4 py-3 text-[14px]"
                    style={{
                      background: "var(--pill-red-bg)",
                      color: "var(--pill-red-fg)",
                    }}
                  >
                    <strong className="font-semibold">Completeness Alert: </strong>
                    Mandatory test methods required by the referenced standards are omitted from the document.
                  </div>
                  {report.missing_normative.map((nm, idx) => (
                    <div
                      key={`${nm.missing_code}-${idx}`}
                      className="apple-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-[14px]">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
                          style={{
                            background: "var(--pill-red-bg)",
                            color: "var(--pill-red-fg)",
                          }}
                        >
                          Missing
                        </span>
                        <strong className="font-semibold text-[var(--text-primary)]">
                          {nm.missing_code}
                        </strong>
                        <span className="text-[var(--text-secondary)]">· {nm.missing_title}</span>
                      </div>
                      <span className="text-[12px] text-[var(--text-secondary)]">
                        Required by <strong>{nm.parent_standard}</strong> · {nm.type}
                      </span>
                    </div>
                  ))}
                </>
              ) : (
                <div
                  className="rounded-xl px-4 py-3 text-[14px]"
                  style={{
                    background: "var(--pill-green-bg)",
                    color: "var(--pill-green-fg)",
                  }}
                >
                  <strong className="font-semibold">Normative Check Passed: </strong>
                  No missing mandatory normative references detected.
                </div>
              )}
            </div>
          )}

          {subTab === "recommended" && (
            <div className="space-y-3">
              {report.recommended_standards.length > 0 ? (
                report.recommended_standards.map((rec, idx) => (
                  <div key={`${rec.query}-${idx}`} className="space-y-2">
                    <div
                      className="rounded-xl px-4 py-2.5 text-[13px]"
                      style={{
                        background: "var(--pill-blue-bg)",
                        color: "var(--pill-blue-fg)",
                      }}
                    >
                      <strong className="font-semibold">Extracted Query: </strong>
                      &ldquo;{rec.query}&rdquo;
                    </div>
                    {rec.recommendations.map((r, rIdx) => (
                      <div
                        key={`${r.standard}-${rIdx}`}
                        className="apple-card ml-3 rounded-2xl px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code text-[15px] font-semibold text-[var(--text-primary)]">
                              {r.standard}
                            </span>
                            {r.is_mandatory && (
                              <span
                                className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
                                style={{
                                  background: "var(--pill-red-bg)",
                                  color: "var(--pill-red-fg)",
                                }}
                              >
                                Mandatory QCO
                              </span>
                            )}
                          </div>
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums"
                            style={{
                              background: "var(--bg-subtle)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            Score {r.score}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                          {r.title}
                        </p>
                      </div>
                    ))}
                  </div>
                ))
              ) : (
                <p className="text-[14px] text-[var(--text-secondary)]">
                  No additional recommendations needed for this document.
                </p>
              )}
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={downloadAuditTxt}
              className="inline-flex h-10 items-center justify-center rounded-full px-5 text-[14px] font-medium"
              style={{
                background: "var(--bg-grouped)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              Download Compliance Audit Report (.txt)
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
