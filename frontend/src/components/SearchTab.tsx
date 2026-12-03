"use client";

import { useState } from "react";
import { exportTenderDocx, searchStandards } from "@/lib/api";
import type { TranslationSet } from "@/lib/translations";
import type { EnrichedResultItem, SearchApiResponse } from "@/lib/types";

interface SearchTabProps {
  t: TranslationSet;
}

type ResultSubTab = "overview" | "normative" | "params" | "qco" | "tender";

function ResultCard({
  item,
  rank,
  t,
}: {
  item: EnrichedResultItem;
  rank: number;
  t: TranslationSet;
}) {
  const [subTab, setSubTab] = useState<ResultSubTab>("overview");
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [copiedClause, setCopiedClause] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);

  const curr = item.currency;
  const norm = item.normative;
  const params = item.parameters;
  const comp = item.compliance;
  const tender = item.tender;
  const prov = item.provenance;

  const statusRaw = curr.status || "";
  const statusDisplay = statusRaw.includes("SUPERSEDED")
    ? t.status_superseded
    : statusRaw.includes("ACTIVE")
    ? t.status_active
    : statusRaw;

  const phys = params.parameters?.physical_requirements;
  const compStrength = phys?.compressive_strength_min_mpa;
  const hasMultiGrade =
    compStrength &&
    typeof compStrength === "object" &&
    Object.values(compStrength).some((v) => v && typeof v === "object");

  async function copyClause() {
    await navigator.clipboard.writeText(tender.tender_clause_markdown || "");
    setCopiedClause(true);
    setTimeout(() => setCopiedClause(false), 1800);
  }

  async function handleExportDocx() {
    setExportingDocx(true);
    try {
      const blob = await exportTenderDocx({
        standard_version: curr.current_version || item.standard,
        tender_text: tender.tender_clause_markdown || "",
        qa_items: tender.qa_checklist || [],
        sha_digest: prov.sha256,
        sign_ts: prov.signed_at,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Tender_Spec_${(curr.current_version || "Doc").replace(/\s+/g, "_")}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingDocx(false);
    }
  }

  function handleExportMarkdown() {
    let md = "# GeM / CPWD Form Technical Tender Clause\n\n";
    md += "## Tender Specification\n";
    md += `${tender.tender_clause_markdown || ""}\n\n`;
    md += "## Actionable Site QA & Bidder Inspection Checklist\n";
    for (const chk of tender.qa_checklist || []) {
      md += `- **Step ${chk.step}**: ${chk.action}\n`;
    }
    md += "\n## Cryptographic Tamper-Evident Provenance\n";
    md += `- **Signed At:** ${prov.signed_at}\n`;
    md += `- **SHA-256 Digest:** ${prov.sha256}\n`;

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Tender_Spec_${(curr.current_version || "Doc").replace(/\s+/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <article
      className="apple-card space-y-4 rounded-2xl p-5 sm:p-6"
      style={{
        borderColor: curr.is_current
          ? "var(--border-hairline)"
          : "rgba(255, 159, 10, 0.38)",
      }}
    >
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums"
              style={{
                background: "var(--pill-neutral-bg)",
                color: "var(--text-secondary)",
              }}
            >
              #{rank}
            </span>
            <h3 className="font-mono-code text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              {item.standard}
            </h3>
            <span
              className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
              style={{
                background: curr.is_current
                  ? "var(--pill-green-bg)"
                  : "var(--pill-amber-bg)",
                color: curr.is_current
                  ? "var(--pill-green-fg)"
                  : "var(--pill-amber-fg)",
              }}
            >
              {curr.is_current
                ? `${t.badge_active} · ${curr.current_version}`
                : `${t.badge_superseded} ${curr.current_version}`}
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
              style={{
                background: comp.is_mandatory
                  ? "var(--pill-red-bg)"
                  : "var(--pill-neutral-bg)",
                color: comp.is_mandatory
                  ? "var(--pill-red-fg)"
                  : "var(--pill-neutral-fg)",
              }}
            >
              {comp.is_mandatory
                ? t.badge_qco
                : comp.legal_status || t.badge_voluntary}
            </span>
          </div>

          <span
            className="rounded-full px-3 py-1 text-[12px] font-medium tabular-nums"
            style={{
              background: "var(--bg-subtle)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            Relevance {item.score}
          </span>
        </div>

        <p className="mt-2 text-[16px] font-medium leading-snug text-[var(--text-primary)]">
          {item.title}
        </p>
      </div>

      {/* Outdated Notice */}
      {curr.is_current === false && (
        <div
          className="rounded-xl px-4 py-2.5 text-[13px] leading-relaxed"
          style={{
            background: "var(--pill-amber-bg)",
            color: "var(--pill-amber-fg)",
            border: "1px solid rgba(255, 159, 10, 0.25)",
          }}
        >
          <strong className="font-semibold">{t.notice_label}: </strong>
          {t.warning_outdated
            .replace("{std}", curr.query_id || item.standard)
            .replace("{cur}", curr.current_version || "")}
        </div>
      )}

      {curr.is_current !== false && curr.warning_message && (
        <div
          className="rounded-xl px-4 py-2.5 text-[13px] leading-relaxed"
          style={{
            background: "var(--pill-amber-bg)",
            color: "var(--pill-amber-fg)",
            border: "1px solid rgba(255, 159, 10, 0.25)",
          }}
        >
          <strong className="font-semibold">{t.notice_label}: </strong>
          {curr.warning_message}
        </div>
      )}

      {/* Apple Segmented Control */}
      <div
        className="flex flex-wrap gap-0.5 rounded-[10px] p-[3px]"
        style={{ background: "var(--bg-grouped)" }}
        role="tablist"
      >
        {(
          [
            ["overview", t.subtab_overview],
            ["normative", t.subtab_normative],
            ["params", t.subtab_params],
            ["qco", t.subtab_qco],
            ["tender", t.subtab_tender],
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

      {/* Sub-Tab 1: Overview */}
      {subTab === "overview" && (
        <div className="space-y-4">
          <div
            className="overflow-hidden rounded-xl"
            style={{
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {[
              [t.current_bureau_code, curr.current_version, true],
              [t.lifecycle_status, statusDisplay, false],
              [t.base_family, curr.base_code || item.base_code, true],
              [t.standard_type, t.standard_type_val, false],
            ].map(([label, val, mono], idx, arr) => (
              <div
                key={String(label)}
                className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-[14px]"
                style={{
                  borderBottom:
                    idx < arr.length - 1
                      ? "1px solid var(--border-hairline)"
                      : "none",
                }}
              >
                <span className="font-medium text-[var(--text-secondary)]">
                  {label}
                </span>
                <span
                  className={
                    mono
                      ? "font-mono-code font-medium text-[var(--text-primary)]"
                      : "font-medium text-[var(--text-primary)]"
                  }
                >
                  {val}
                </span>
              </div>
            ))}
          </div>

          {curr.consolidation_summary && (
            <div
              className="rounded-xl px-4 py-3 text-[13px] leading-relaxed"
              style={{
                background: "var(--pill-blue-bg)",
                color: "var(--pill-blue-fg)",
              }}
            >
              <strong className="font-semibold">{t.consolidation_summary}: </strong>
              {curr.consolidation_summary}
            </div>
          )}

          {curr.latest_amendments && curr.latest_amendments.length > 0 && (
            <div>
              <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                {t.active_amendments}
              </h4>
              <div
                className="overflow-hidden rounded-xl"
                style={{
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                {curr.latest_amendments.map((amd, idx, arr) => (
                  <div
                    key={`${amd.amendment_no}-${idx}`}
                    className="flex flex-col justify-between gap-1 px-4 py-2.5 text-[13px] sm:flex-row sm:gap-4"
                    style={{
                      borderBottom:
                        idx < arr.length - 1
                          ? "1px solid var(--border-hairline)"
                          : "none",
                    }}
                  >
                    <span className="shrink-0 font-medium text-[var(--text-secondary)]">
                      Amendment #{amd.amendment_no} ({amd.year})
                    </span>
                    <span className="text-[var(--text-primary)]">{amd.summary}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 2: Normative Tests */}
      {subTab === "normative" && (
        <div className="space-y-4">
          <div>
            <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
              {t.mandatory_tests}
            </h4>
            {norm.mandatory_test_methods && norm.mandatory_test_methods.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {norm.mandatory_test_methods.map((tm, idx) => (
                  <div
                    key={`${tm.code}-${idx}`}
                    className="rounded-xl px-3.5 py-2 text-[13px]"
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    <strong className="font-semibold text-[var(--text-primary)]">
                      {tm.code}
                    </strong>{" "}
                    <span className="text-[var(--text-primary)]">· {tm.title}</span>{" "}
                    <span className="text-[12px] text-[var(--text-secondary)]">
                      ({tm.requirement_type || "Mandatory"})
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-[var(--text-secondary)]">
                Standard testing protocols are specified directly within the parent standard.
              </p>
            )}
          </div>

          {norm.allied_codes_of_practice && norm.allied_codes_of_practice.length > 0 && (
            <div>
              <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                {t.allied_codes}
              </h4>
              <div className="flex flex-wrap gap-2">
                {norm.allied_codes_of_practice.map((al, idx) => (
                  <div
                    key={`${al.code}-${idx}`}
                    className="rounded-xl px-3.5 py-2 text-[13px]"
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    <strong className="font-semibold text-[var(--text-primary)]">
                      {al.code}
                    </strong>{" "}
                    <span className="text-[var(--text-primary)]">· {al.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {norm.feedstock_and_testing_sand && norm.feedstock_and_testing_sand.length > 0 && (
            <div>
              <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                Standard Testing Sand &amp; Feedstock Standards
              </h4>
              <div className="flex flex-wrap gap-2">
                {norm.feedstock_and_testing_sand.map((fs, idx) => (
                  <div
                    key={`${fs.code}-${idx}`}
                    className="rounded-xl px-3.5 py-2 text-[13px]"
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    <strong className="font-semibold text-[var(--text-primary)]">
                      {fs.code}
                    </strong>{" "}
                    <span className="text-[var(--text-primary)]">· {fs.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 3: Parameters */}
      {subTab === "params" && (
        <div className="space-y-4">
          {params.has_parameters ? (
            <>
              {compStrength && typeof compStrength === "object" && (
                <div>
                  <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                    Minimum Compressive Strength Requirements (MPa)
                  </h4>
                  <div
                    className="overflow-x-auto rounded-xl"
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    <table className="w-full border-collapse text-left text-[13px] tabular-nums">
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--border-strong)" }}>
                          {hasMultiGrade && (
                            <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                              Grade
                            </th>
                          )}
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                            72 Hours (3 Days) Min
                          </th>
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                            168 Hours (7 Days) Min
                          </th>
                          <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                            672 Hours (28 Days) Min
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {hasMultiGrade ? (
                          Object.entries(compStrength).map(([grade, vals]) => {
                            const v = (vals || {}) as Record<string, unknown>;
                            return (
                              <tr
                                key={grade}
                                className="last:border-b-0"
                                style={{ borderBottom: "1px solid var(--border-hairline)" }}
                              >
                                <td className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">
                                  {grade.replace(/_/g, " ").toUpperCase()}
                                </td>
                                <td className="px-3.5 py-2.5 text-[var(--text-primary)]">
                                  {String(v["72_hours_3_days"] ?? "—")} MPa
                                </td>
                                <td className="px-3.5 py-2.5 text-[var(--text-primary)]">
                                  {String(v["168_hours_7_days"] ?? "—")} MPa
                                </td>
                                <td className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">
                                  {String(v["672_hours_28_days"] ?? "—")} MPa
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td className="px-3.5 py-2.5 text-[var(--text-primary)]">
                              {String(compStrength["72_hours_3_days"] ?? "—")} MPa
                            </td>
                            <td className="px-3.5 py-2.5 text-[var(--text-primary)]">
                              {String(compStrength["168_hours_7_days"] ?? "—")} MPa
                            </td>
                            <td className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">
                              {String(compStrength["672_hours_28_days"] ?? "—")} MPa
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {phys && (
                  <div>
                    <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                      Setting Times &amp; Soundness
                    </h4>
                    <div
                      className="overflow-hidden rounded-xl"
                      style={{
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    >
                      {[
                        [
                          "Initial Setting Time (Min)",
                          `${phys.setting_time_minutes?.initial_setting_min ?? "N/A"} min`,
                        ],
                        [
                          "Final Setting Time (Max)",
                          `${phys.setting_time_minutes?.final_setting_max ?? "N/A"} min`,
                        ],
                        [
                          "Le-Chatelier Expansion (Max)",
                          `${phys.soundness?.le_chatelier_expansion_max_mm ?? "N/A"} mm`,
                        ],
                        [
                          "Autoclave Expansion (Max)",
                          `${phys.soundness?.autoclave_expansion_max_percent ?? "N/A"}%`,
                        ],
                        ...(phys.fineness_blaine_min_m2_kg !== undefined
                          ? [["Fineness (Blaine Min)", `${phys.fineness_blaine_min_m2_kg} m²/kg`]]
                          : []),
                      ].map(([lbl, val], idx, arr) => (
                        <div
                          key={lbl}
                          className="flex justify-between gap-3 px-4 py-2 text-[13px]"
                          style={{
                            borderBottom:
                              idx < arr.length - 1
                                ? "1px solid var(--border-hairline)"
                                : "none",
                          }}
                        >
                          <span className="text-[var(--text-secondary)]">{lbl}</span>
                          <code className="font-mono-code font-medium text-[var(--text-primary)]">
                            {val}
                          </code>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {params.parameters?.chemical_requirements && (
                  <div>
                    <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                      Chemical Composition Limits
                    </h4>
                    <div
                      className="overflow-hidden rounded-xl"
                      style={{
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    >
                      {Object.entries(params.parameters.chemical_requirements).map(
                        ([k, v], idx, arr) => (
                          <div
                            key={k}
                            className="flex justify-between gap-3 px-4 py-2 text-[13px]"
                            style={{
                              borderBottom:
                                idx < arr.length - 1
                                  ? "1px solid var(--border-hairline)"
                                  : "none",
                            }}
                          >
                            <span className="capitalize text-[var(--text-secondary)]">
                              {k.replace(/_/g, " ")}
                            </span>
                            <code className="font-mono-code font-medium text-[var(--text-primary)]">
                              {String(v)}
                            </code>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>

              {params.parameters?.mechanical_requirements && (
                <div>
                  <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                    Mechanical Tensile Limits
                  </h4>
                  <div
                    className="overflow-hidden rounded-xl"
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    {Object.entries(params.parameters.mechanical_requirements).map(
                      ([k, v], idx, arr) => (
                        <div
                          key={k}
                          className="flex justify-between gap-3 px-4 py-2 text-[13px]"
                          style={{
                            borderBottom:
                              idx < arr.length - 1
                                ? "1px solid var(--border-hairline)"
                                : "none",
                          }}
                        >
                          <span className="capitalize text-[var(--text-secondary)]">
                            {k.replace(/_/g, " ")}
                          </span>
                          <code className="font-mono-code font-medium text-[var(--text-primary)]">
                            {String(v)}
                          </code>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-[13px] text-[var(--text-secondary)]">
              Classification thresholds and dimensional tolerances follow standard Bureau schedules.
            </p>
          )}
        </div>
      )}

      {/* Sub-Tab 4: Statutory QCO */}
      {subTab === "qco" && (
        <div className="space-y-3">
          <div
            className="overflow-hidden rounded-xl"
            style={{
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {[
              ["Statutory Legal Status", comp.legal_status || "N/A"],
              ["Certification Scheme", comp.certification_scheme || "N/A"],
              ["Issuing Ministry", comp.issuing_ministry || "N/A"],
              [
                "Gazette S.O. Reference",
                `${comp.qco_name || "N/A"} (${comp.gazette_order_reference || "N/A"})`,
              ],
              ["Statutory Provisions", comp.statutory_provisions || "N/A"],
            ].map(([lbl, val], idx, arr) => (
              <div
                key={lbl}
                className="flex flex-col justify-between gap-1 px-4 py-2.5 text-[13px] sm:flex-row sm:gap-4"
                style={{
                  borderBottom:
                    idx < arr.length - 1
                      ? "1px solid var(--border-hairline)"
                      : "none",
                }}
              >
                <span className="shrink-0 font-medium text-[var(--text-secondary)]">
                  {lbl}
                </span>
                <span className="text-[var(--text-primary)] sm:text-right">{val}</span>
              </div>
            ))}
          </div>

          <div
            className="rounded-xl px-4 py-3 text-[13px] leading-relaxed"
            style={{
              background: "var(--pill-red-bg)",
              color: "var(--pill-red-fg)",
              border: "1px solid rgba(255, 59, 48, 0.22)",
            }}
          >
            <strong className="font-semibold">
              Statutory Warning · BIS Act 2016 (Section 29):{" "}
            </strong>
            {comp.penalties_and_consequences}
          </div>
        </div>
      )}

      {/* Sub-Tab 5: Tender & QA */}
      {subTab === "tender" && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h4 className="text-[13px] font-semibold text-[var(--text-secondary)]">
                GeM / CPWD Form Technical Tender Clause
              </h4>
              <button
                type="button"
                onClick={copyClause}
                className="rounded-full px-3 py-1 text-[12px] font-medium"
                style={{
                  background: "var(--bg-grouped)",
                  color: "var(--text-primary)",
                }}
              >
                {copiedClause ? "Copied" : "Copy Clause"}
              </button>
            </div>
            <pre
              className="font-mono-code overflow-x-auto whitespace-pre-wrap rounded-xl p-4 text-[12.5px] leading-relaxed"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {tender.tender_clause_markdown}
            </pre>
          </div>

          {/* Provenance & QR */}
          <div
            className="flex flex-wrap items-center gap-4 rounded-xl p-4"
            style={{
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <div
              className="inline-flex rounded-xl p-1.5"
              style={{
                background: "var(--qr-bg)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/png;base64,${prov.qr_base64}`}
                width={98}
                height={98}
                alt="QR Verification Code"
              />
            </div>

            <div className="min-w-[220px] flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  Cryptographic Provenance
                </span>
                <span
                  className="font-mono-code rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    background: "var(--pill-blue-bg)",
                    color: "var(--pill-blue-fg)",
                  }}
                >
                  Signed · {prov.signed_at}
                </span>
              </div>
              <div
                className="font-mono-code break-all rounded-lg px-3 py-2 text-[12px]"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              >
                SHA-256: {prov.sha256}
              </div>
            </div>
          </div>

          {/* Site QA Checklist */}
          {tender.qa_checklist && tender.qa_checklist.length > 0 && (
            <div>
              <h4 className="mb-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                Site QA &amp; Bidder Inspection Checklist
              </h4>
              <div className="space-y-2">
                {tender.qa_checklist.map((chk) => {
                  const key = String(chk.step);
                  const checked = !!checkedSteps[key];
                  return (
                    <label
                      key={key}
                      className="flex cursor-pointer items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px]"
                      style={{
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedSteps((prev) => ({
                            ...prev,
                            [key]: !prev[key],
                          }))
                        }
                        className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                      />
                      <span
                        className={
                          checked
                            ? "line-through text-[var(--text-tertiary)]"
                            : "text-[var(--text-primary)]"
                        }
                      >
                        <strong className="font-semibold">Step {chk.step}</strong> —{" "}
                        {chk.action}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Exports */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={exportingDocx}
              onClick={handleExportDocx}
              className="inline-flex h-9 items-center justify-center rounded-full px-4 text-[13px] font-medium"
              style={{
                background: "var(--bg-grouped)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {exportingDocx ? "Exporting..." : "Export DOCX"}
            </button>
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex h-9 items-center justify-center rounded-full px-4 text-[13px] font-medium"
              style={{
                background: "var(--bg-grouped)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              Export Markdown
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export function SearchTab({ t }: SearchTabProps) {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<SearchApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setError("Please enter a valid product, material, or engineering specification description.");
      return;
    }
    setLoading(true);
    try {
      const res = await searchStandards(trimmed, 5);
      setResponse(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search request failed.");
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setQuery("");
    setResponse(null);
    setError(null);
  }

  const hasMandatoryQco = response?.results?.some((r) => r.compliance?.is_mandatory);

  return (
    <section className="space-y-5">
      {/* Search Card */}
      <form onSubmit={handleSubmit} className="apple-card space-y-3.5 rounded-2xl p-5">
        <label
          htmlFor="bis-search-query"
          className="block text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]"
        >
          {t.search_label}
        </label>
        <textarea
          id="bis-search-query"
          rows={3}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search_placeholder}
          className="w-full rounded-xl p-3 text-[15px] leading-relaxed outline-none transition-shadow"
          style={{
            backgroundColor: "var(--bg-input)",
            color: "var(--text-primary)",
            border: "1px solid var(--border-strong)",
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center justify-center rounded-full px-6 text-[14px] font-medium text-white transition-opacity disabled:opacity-60"
            style={{
              backgroundColor: "var(--accent)",
              boxShadow: "0 1px 2px rgba(0, 113, 227, 0.25)",
            }}
          >
            {loading ? "Resolving standards..." : t.btn_search}
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex h-10 items-center justify-center rounded-full px-5 text-[14px] font-medium"
            style={{
              backgroundColor: "var(--bg-grouped)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {t.btn_clear}
          </button>
        </div>
      </form>

      {/* QCO Mandate Strip */}
      <div
        className="apple-card flex items-start gap-2.5 rounded-xl px-4 py-3 text-[13px] leading-relaxed text-[var(--text-secondary)]"
      >
        <span
          className="mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{
            background: "var(--pill-amber-bg)",
            color: "var(--pill-amber-fg)",
          }}
        >
          QCO Mandate
        </span>
        <span>{t.gazette_ticker}</span>
      </div>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-[14px]"
          style={{
            background: "var(--pill-amber-bg)",
            color: "var(--pill-amber-fg)",
          }}
        >
          {error}
        </div>
      )}

      {response && !response.is_valid && (
        <div
          className="rounded-xl px-4 py-3 text-[14px]"
          style={{
            background: "var(--pill-red-bg)",
            color: "var(--pill-red-fg)",
          }}
        >
          <strong className="font-semibold">Query rejected by Bureau Guardrail: </strong>
          {response.validation?.reason || "Invalid query"}. Please specify a civil engineering, building construction, or manufactured material query.
        </div>
      )}

      {response && response.is_valid && response.results.length === 0 && (
        <div
          className="rounded-xl px-4 py-3 text-[14px]"
          style={{
            background: "var(--pill-red-bg)",
            color: "var(--pill-red-fg)",
          }}
        >
          No matching Bureau of Indian Standards (BIS) records found.
        </div>
      )}

      {response && response.is_valid && response.results.length > 0 && (
        <div className="space-y-5">
          {response.vernacular_meta?.is_vernacular && (
            <div
              className="rounded-xl px-4 py-3 text-[13px]"
              style={{
                background: "var(--pill-blue-bg)",
                color: "var(--pill-blue-fg)",
              }}
            >
              <strong className="font-semibold">Multilingual Terminology Recognized: </strong>
              Detected regional terms{" "}
              <code className="font-mono-code">
                {JSON.stringify(response.vernacular_meta.detected_vernacular_terms)}
              </code>{" "}
              and normalized to standardized Bureau lexicon.
            </div>
          )}

          {/* 4-column Bento Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                {t.metric_recommended}
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                {response.results.length}
              </div>
            </div>
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                {t.metric_latency}
              </div>
              <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                {response.latency_seconds.toFixed(3)}s
              </div>
            </div>
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                {t.metric_qco}
              </div>
              <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                {hasMandatoryQco ? t.badge_active : "Standard"}
              </div>
            </div>
            <div className="apple-card rounded-2xl px-4 py-3.5">
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                {t.metric_offline}
              </div>
              <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                100% Local API
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {response.results.map((item, idx) => (
              <ResultCard key={`${item.standard}-${idx}`} item={item} rank={idx + 1} t={t} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
