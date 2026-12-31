"use client";

import { useState } from "react";
import { auditDocument } from "@/lib/api";
import type { TranslationSet } from "@/lib/translations";
import type { AuditApiResponse } from "@/lib/types";

interface AuditTabProps {
  t: TranslationSet;
}

type AuditSubTab = "detected" | "outdated" | "missing" | "recommended";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function sanitizeDownloadName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^[._-]+|[._-]+$/g, "").slice(0, 80) || "report";
}

export function AuditTab({ t }: AuditTabProps) {
  const [report, setReport] = useState<AuditApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<AuditSubTab>("detected");
  const [dragOver, setDragOver] = useState(false);

  async function processFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("File exceeds maximum allowed size of 10 MB.");
      return;
    }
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
    a.download = `BIS_Compliance_Audit_${sanitizeDownloadName(baseName)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-mono text-[14px] font-semibold text-[var(--fg-strong)]">
          {t.upload_title}/
        </h2>
        <p className="mt-1 text-[13.5px] text-[var(--gray)]">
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
        className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--radius)] px-6 py-9 text-center transition-colors"
        style={{
          backgroundColor: dragOver ? "var(--bg-hover)" : "var(--bg-subtle)",
          border: `1px dashed ${dragOver ? "var(--fg)" : "var(--border-strong)"}`,
        }}
      >
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          className="sr-only"
          onChange={(e) => processFile(e.target.files?.[0])}
        />
        <span className="font-mono text-[13px] font-medium text-[var(--fg-strong)]">
          {loading ? t.upload_analyzing : t.upload_btn}
        </span>
        <span className="mt-1 font-mono text-[11.5px] text-[var(--gray)]">
          drop or browse local file (.pdf, .docx, .txt)
        </span>
      </label>

      {error && <div className="notice notice-err">{error}</div>}

      {report && (
        <div className="space-y-5">
          {/* Hairline 4-column Summary Strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)] sm:grid-cols-4 sm:divide-y-0">
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">pages</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold text-[var(--fg-strong)] tabular-nums">
                {report.total_pages}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">words</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold text-[var(--fg-strong)] tabular-nums">
                {report.total_words.toLocaleString()}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">is codes</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold text-[var(--fg-strong)] tabular-nums">
                {report.detected_is_codes.length}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">latency</div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold text-[var(--fg-strong)] tabular-nums">
                {report.extraction_time.toFixed(2)}s
              </div>
            </div>
          </div>

          {/* Compliance Gaps */}
          {report.compliance_gaps.length > 0 && (
            <div className="space-y-2">
              {report.compliance_gaps.map((gap, idx) => {
                const isCritical = gap.severity === "CRITICAL";
                const isHigh = gap.severity === "HIGH";
                return (
                  <div
                    key={`${gap.type}-${idx}`}
                    className={`notice ${
                      isCritical ? "notice-err" : isHigh ? "notice-warn" : "notice-info"
                    }`}
                  >
                    {isCritical && <strong className="font-semibold">Critical Compliance Gap: </strong>}
                    {isHigh && <strong className="font-semibold">High Priority: </strong>}
                    {gap.message}
                  </div>
                );
              })}
            </div>
          )}

          {/* Hairline Sub-Tabs */}
          <div
            className="flex gap-1 overflow-x-auto overflow-y-hidden"
            style={{ borderBottom: "1px solid var(--border-color)" }}
            role="tablist"
          >
            {(
              [
                ["detected", `detected (${report.detected_is_codes.length})`],
                ["outdated", `outdated (${report.outdated_codes.length})`],
                ["missing", `missing (${report.missing_normative.length})`],
                ["recommended", `recommended (${report.recommended_standards.length})`],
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
                  className="relative shrink-0 cursor-pointer whitespace-nowrap px-2.5 py-1.5 font-mono text-[12px] transition-colors"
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
          </div>

          {/* Tab Panels */}
          {subTab === "detected" && (
            <div>
              {report.detected_is_codes.length > 0 ? (
                <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                  {report.detected_is_codes.map((code, idx) => (
                    <li key={`${code.standard_id}-${idx}`} className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11.5px] text-[var(--gray-muted)] tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-mono-code text-[14px] font-semibold text-[var(--fg-strong)]">
                            {code.standard_id}
                            {code.year ? `:${code.year}` : ""}
                          </span>
                          <span className={code.is_current ? "tag tag-ok" : "tag tag-warn"}>
                            {code.is_current
                              ? `${t.badge_active} · ${code.current_version}`
                              : `${t.badge_superseded} ${code.current_version}`}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--gray)]">
                          {code.currency_status}
                        </span>
                      </div>
                      <p
                        className="mt-2 pl-3 text-[12.5px] text-[var(--gray)]"
                        style={{ borderLeft: "1.5px solid var(--border-strong)" }}
                      >
                        &ldquo;...{code.line_context}...&rdquo;
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13.5px] text-[var(--gray)]">
                  No IS code references were detected in this document.
                </p>
              )}
            </div>
          )}

          {subTab === "outdated" && (
            <div className="space-y-3">
              {report.outdated_codes.length > 0 ? (
                <>
                  <div className="notice notice-warn">
                    <strong className="font-semibold">Tender Quality Alert: </strong>
                    Referenced standards below have been superseded. Replace outdated revisions to prevent procurement disputes.
                  </div>
                  <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                    {report.outdated_codes.map((code, idx) => (
                      <li key={`${code.standard_id}-${idx}`} className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className="font-mono-code text-[14px] font-semibold"
                            style={{ color: "var(--status-warn-fg)" }}
                          >
                            {code.standard_id}
                            {code.year ? `:${code.year}` : ""}
                          </span>
                          <span className="text-[var(--gray)]">→</span>
                          <span
                            className="font-mono-code text-[14px] font-semibold"
                            style={{ color: "var(--status-ok-fg)" }}
                          >
                            {code.current_version}
                          </span>
                          <span className="tag tag-ok">recommended</span>
                        </div>
                        <p className="mt-1 text-[13px] text-[var(--gray)]">
                          {code.warning}
                        </p>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="notice notice-ok">
                  <strong className="font-semibold">All Clear: </strong>
                  All detected IS codes appear current and active. No superseded standards found.
                </div>
              )}
            </div>
          )}

          {subTab === "missing" && (
            <div className="space-y-3">
              {report.missing_normative.length > 0 ? (
                <>
                  <div className="notice notice-err">
                    <strong className="font-semibold">Completeness Alert: </strong>
                    Mandatory test methods required by the referenced standards are omitted from the document.
                  </div>
                  <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                    {report.missing_normative.map((nm, idx) => (
                      <li
                        key={`${nm.missing_code}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tag tag-err">missing</span>
                          <code className="font-mono-code font-semibold text-[var(--fg-strong)]">
                            {nm.missing_code}
                          </code>
                          <span className="text-[var(--fg)]">{nm.missing_title}</span>
                        </div>
                        <span className="font-mono text-[11.5px] text-[var(--gray)]">
                          req by {nm.parent_standard} · {nm.type}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="notice notice-ok">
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
                    <div className="notice notice-info font-mono text-[12px]">
                      query: &ldquo;{rec.query}&rdquo;
                    </div>
                    <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)] ml-3">
                      {rec.recommendations.map((r, rIdx) => (
                        <li key={`${r.standard}-${rIdx}`} className="px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <code className="font-mono-code text-[13.5px] font-semibold text-[var(--fg-strong)]">
                                {r.standard}
                              </code>
                              {r.is_mandatory && (
                                <span className="tag tag-err">qco</span>
                              )}
                            </div>
                            <span className="font-mono text-[11.5px] text-[var(--gray)] tabular-nums">
                              score:{r.score}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] text-[var(--gray)]">
                            {r.title}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              ) : (
                <p className="text-[13.5px] text-[var(--gray)]">
                  No additional recommendations needed for this document.
                </p>
              )}
            </div>
          )}

          <div className="pt-1">
            <button type="button" onClick={downloadAuditTxt} className="btn-secondary">
              download audit report (.txt)
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
