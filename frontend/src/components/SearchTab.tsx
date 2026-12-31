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
      const safeVer = (curr.current_version || "Doc").replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 80);
      a.download = `Tender_Spec_${safeVer}.docx`;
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
    const safeVer = (curr.current_version || "Doc").replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 80);
    a.download = `Tender_Spec_${safeVer}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <article
      className="panel space-y-4 p-4 sm:p-5"
      style={{
        borderColor: curr.is_current
          ? "var(--border-color)"
          : "var(--status-warn-border)",
      }}
    >
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12px] text-[var(--gray-muted)] tabular-nums">
              {String(rank).padStart(2, "0")}
            </span>
            <h3 className="font-mono-code text-[16px] font-semibold tracking-[-0.01em] text-[var(--fg-strong)]">
              {item.standard}
            </h3>
            <span className={curr.is_current ? "tag tag-ok" : "tag tag-warn"}>
              {curr.is_current
                ? `${t.badge_active} · ${curr.current_version}`
                : `${t.badge_superseded} ${curr.current_version}`}
            </span>
            <span className={comp.is_mandatory ? "tag tag-err" : "tag"}>
              {comp.is_mandatory
                ? t.badge_qco
                : comp.legal_status || t.badge_voluntary}
            </span>
          </div>

          <span className="font-mono text-[12px] text-[var(--gray)] tabular-nums">
            score:{item.score}
          </span>
        </div>

        <p className="mt-1.5 text-[14.5px] leading-snug text-[var(--fg)]">
          {item.title}
        </p>
      </div>

      {/* Outdated Notice */}
      {curr.is_current === false && (
        <div className="notice notice-warn">
          <strong className="font-semibold">{t.notice_label}: </strong>
          {t.warning_outdated
            .replace("{std}", curr.query_id || item.standard)
            .replace("{cur}", curr.current_version || "")}
        </div>
      )}

      {curr.is_current !== false && curr.warning_message && (
        <div className="notice notice-warn">
          <strong className="font-semibold">{t.notice_label}: </strong>
          {curr.warning_message}
        </div>
      )}

      {/* Minimal Hairline Sub-Tabs */}
      <div
        className="flex gap-1 overflow-x-auto overflow-y-hidden"
        style={{ borderBottom: "1px solid var(--border-color)" }}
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

      {/* Sub-Tab 1: Overview */}
      {subTab === "overview" && (
        <div className="space-y-4">
          <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
            {[
              [t.current_bureau_code, curr.current_version, true],
              [t.lifecycle_status, statusDisplay, false],
              [t.base_family, curr.base_code || item.base_code, true],
              [t.standard_type, t.standard_type_val, false],
            ].map(([label, val, mono]) => (
              <div
                key={String(label)}
                className="flex items-baseline justify-between gap-4 px-3.5 py-2 text-[13px]"
              >
                <span className="text-[var(--gray)]">{label}</span>
                <span
                  className={
                    mono
                      ? "font-mono-code text-[var(--fg-strong)]"
                      : "text-[var(--fg-strong)]"
                  }
                >
                  {val}
                </span>
              </div>
            ))}
          </div>

          {curr.consolidation_summary && (
            <div className="notice notice-info">
              <strong className="font-semibold">{t.consolidation_summary}: </strong>
              {curr.consolidation_summary}
            </div>
          )}

          {curr.latest_amendments && curr.latest_amendments.length > 0 && (
            <div>
              <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                {t.active_amendments}/
              </h4>
              <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                {curr.latest_amendments.map((amd, idx) => (
                  <div
                    key={`${amd.amendment_no}-${idx}`}
                    className="flex flex-col justify-between gap-1 px-3.5 py-2 text-[13px] sm:flex-row sm:gap-4"
                  >
                    <span className="shrink-0 font-mono text-[12px] text-[var(--gray)]">
                      amd.{amd.amendment_no} ({amd.year})
                    </span>
                    <span className="text-[var(--fg)]">{amd.summary}</span>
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
            <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
              {t.mandatory_tests}/
            </h4>
            {norm.mandatory_test_methods && norm.mandatory_test_methods.length > 0 ? (
              <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                {norm.mandatory_test_methods.map((tm, idx) => (
                  <li
                    key={`${tm.code}-${idx}`}
                    className="flex flex-wrap items-baseline justify-between gap-2 px-3.5 py-2 text-[13px]"
                  >
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <code className="font-mono-code font-medium text-[var(--fg-strong)]">
                        {tm.code}
                      </code>
                      <span className="text-[var(--fg)]">{tm.title}</span>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--gray)]">
                      {tm.requirement_type || "Mandatory"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-[var(--gray)]">
                Standard testing protocols are specified directly within the parent standard.
              </p>
            )}
          </div>

          {norm.allied_codes_of_practice && norm.allied_codes_of_practice.length > 0 && (
            <div>
              <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                {t.allied_codes}/
              </h4>
              <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                {norm.allied_codes_of_practice.map((al, idx) => (
                  <li
                    key={`${al.code}-${idx}`}
                    className="flex flex-wrap items-baseline gap-2.5 px-3.5 py-2 text-[13px]"
                  >
                    <code className="font-mono-code font-medium text-[var(--fg-strong)]">
                      {al.code}
                    </code>
                    <span className="text-[var(--fg)]">{al.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {norm.feedstock_and_testing_sand && norm.feedstock_and_testing_sand.length > 0 && (
            <div>
              <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                feedstock &amp; testing sand/
              </h4>
              <ul className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                {norm.feedstock_and_testing_sand.map((fs, idx) => (
                  <li
                    key={`${fs.code}-${idx}`}
                    className="flex flex-wrap items-baseline gap-2.5 px-3.5 py-2 text-[13px]"
                  >
                    <code className="font-mono-code font-medium text-[var(--fg-strong)]">
                      {fs.code}
                    </code>
                    <span className="text-[var(--fg)]">{fs.title}</span>
                  </li>
                ))}
              </ul>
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
                  <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                    compressive strength min (MPa)/
                  </h4>
                  <div className="overflow-x-auto border border-[var(--border-color)] rounded-[var(--radius)]">
                    <table className="w-full border-collapse text-left text-[13px] tabular-nums">
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                          {hasMultiGrade && (
                            <th className="px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--gray)]">
                              grade
                            </th>
                          )}
                          <th className="px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--gray)]">
                            72h (3d)
                          </th>
                          <th className="px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--gray)]">
                            168h (7d)
                          </th>
                          <th className="px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--gray)]">
                            672h (28d)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-color)]">
                        {hasMultiGrade ? (
                          Object.entries(compStrength).map(([grade, vals]) => {
                            const v = (vals || {}) as Record<string, unknown>;
                            return (
                              <tr key={grade}>
                                <td className="px-3.5 py-2 font-mono text-[12px] font-medium text-[var(--fg-strong)]">
                                  {grade.replace(/_/g, " ").toUpperCase()}
                                </td>
                                <td className="px-3.5 py-2 font-mono text-[var(--fg)]">
                                  {String(v["72_hours_3_days"] ?? "—")} MPa
                                </td>
                                <td className="px-3.5 py-2 font-mono text-[var(--fg)]">
                                  {String(v["168_hours_7_days"] ?? "—")} MPa
                                </td>
                                <td className="px-3.5 py-2 font-mono font-semibold text-[var(--fg-strong)]">
                                  {String(v["672_hours_28_days"] ?? "—")} MPa
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td className="px-3.5 py-2 font-mono text-[var(--fg)]">
                              {String(compStrength["72_hours_3_days"] ?? "—")} MPa
                            </td>
                            <td className="px-3.5 py-2 font-mono text-[var(--fg)]">
                              {String(compStrength["168_hours_7_days"] ?? "—")} MPa
                            </td>
                            <td className="px-3.5 py-2 font-mono font-semibold text-[var(--fg-strong)]">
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
                    <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                      setting times &amp; soundness/
                    </h4>
                    <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                      {[
                        [
                          "Initial Setting (Min)",
                          `${phys.setting_time_minutes?.initial_setting_min ?? "N/A"} min`,
                        ],
                        [
                          "Final Setting (Max)",
                          `${phys.setting_time_minutes?.final_setting_max ?? "N/A"} min`,
                        ],
                        [
                          "Le-Chatelier (Max)",
                          `${phys.soundness?.le_chatelier_expansion_max_mm ?? "N/A"} mm`,
                        ],
                        [
                          "Autoclave (Max)",
                          `${phys.soundness?.autoclave_expansion_max_percent ?? "N/A"}%`,
                        ],
                        ...(phys.fineness_blaine_min_m2_kg !== undefined
                          ? [["Fineness (Blaine Min)", `${phys.fineness_blaine_min_m2_kg} m²/kg`]]
                          : []),
                      ].map(([lbl, val]) => (
                        <div
                          key={lbl}
                          className="flex justify-between gap-3 px-3.5 py-2 text-[13px]"
                        >
                          <span className="text-[var(--gray)]">{lbl}</span>
                          <code className="font-mono-code text-[var(--fg-strong)]">
                            {val}
                          </code>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {params.parameters?.chemical_requirements && (
                  <div>
                    <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                      chemical composition limits/
                    </h4>
                    <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                      {Object.entries(params.parameters.chemical_requirements).map(
                        ([k, v]) => (
                          <div
                            key={k}
                            className="flex justify-between gap-3 px-3.5 py-2 text-[13px]"
                          >
                            <span className="capitalize text-[var(--gray)]">
                              {k.replace(/_/g, " ")}
                            </span>
                            <code className="font-mono-code text-[var(--fg-strong)]">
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
                  <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                    mechanical tensile limits/
                  </h4>
                  <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                    {Object.entries(params.parameters.mechanical_requirements).map(
                      ([k, v]) => (
                        <div
                          key={k}
                          className="flex justify-between gap-3 px-3.5 py-2 text-[13px]"
                        >
                          <span className="capitalize text-[var(--gray)]">
                            {k.replace(/_/g, " ")}
                          </span>
                          <code className="font-mono-code text-[var(--fg-strong)]">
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
            <p className="text-[13px] text-[var(--gray)]">
              Classification thresholds and dimensional tolerances follow standard Bureau schedules.
            </p>
          )}
        </div>
      )}

      {/* Sub-Tab 4: Statutory QCO */}
      {subTab === "qco" && (
        <div className="space-y-3">
          <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
            {[
              ["Statutory Legal Status", comp.legal_status || "N/A"],
              ["Certification Scheme", comp.certification_scheme || "N/A"],
              ["Issuing Ministry", comp.issuing_ministry || "N/A"],
              [
                "Gazette S.O. Reference",
                `${comp.qco_name || "N/A"} (${comp.gazette_order_reference || "N/A"})`,
              ],
              ["Statutory Provisions", comp.statutory_provisions || "N/A"],
            ].map(([lbl, val]) => (
              <div
                key={lbl}
                className="flex flex-col justify-between gap-1 px-3.5 py-2 text-[13px] sm:flex-row sm:gap-4"
              >
                <span className="shrink-0 text-[var(--gray)]">{lbl}</span>
                <span className="text-[var(--fg-strong)] sm:text-right">{val}</span>
              </div>
            ))}
          </div>

          <div className="notice notice-err">
            <strong className="font-semibold">
              BIS Act 2016 (Section 29):{" "}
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
              <h4 className="font-mono text-[12px] text-[var(--gray)]">
                tender clause (GeM / CPWD)/
              </h4>
              <button
                type="button"
                onClick={copyClause}
                className="btn-secondary !h-7 !px-2.5 !text-[11px]"
              >
                {copiedClause ? "copied" : "copy"}
              </button>
            </div>
            <pre
              className="font-mono-code overflow-x-auto whitespace-pre-wrap rounded-[var(--radius)] p-3.5 text-[12px] leading-relaxed"
              style={{
                backgroundColor: "var(--bg-subtle)",
                color: "var(--fg)",
                border: "1px solid var(--border-color)",
              }}
            >
              {tender.tender_clause_markdown}
            </pre>
          </div>

          {/* Provenance & QR */}
          <div className="panel-subtle flex flex-wrap items-center gap-4 p-3.5">
            <div
              className="inline-flex rounded p-1"
              style={{
                backgroundColor: "var(--qr-bg)",
                border: "1px solid var(--border-color)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/png;base64,${prov.qr_base64}`}
                width={88}
                height={88}
                alt="QR Verification Code"
              />
            </div>

            <div className="min-w-[200px] flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[12px] text-[var(--fg-strong)]">
                  provenance
                </span>
                <span className="tag tag-info">
                  {prov.mode === "hmac-sha256" ? "hmac-signed" : "checksum"} · {prov.signed_at}
                </span>
              </div>
              <div
                className="font-mono-code break-all rounded px-2.5 py-1.5 text-[11.5px]"
                style={{
                  backgroundColor: "var(--bg)",
                  border: "1px solid var(--border-color)",
                  color: "var(--fg)",
                }}
              >
                sha256: {prov.sha256}
              </div>
            </div>
          </div>

          {/* Site QA Checklist */}
          {tender.qa_checklist && tender.qa_checklist.length > 0 && (
            <div>
              <h4 className="mb-2 font-mono text-[12px] text-[var(--gray)]">
                site qa checklist/
              </h4>
              <div className="divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)]">
                {tender.qa_checklist.map((chk) => {
                  const key = String(chk.step);
                  const checked = !!checkedSteps[key];
                  return (
                    <label
                      key={key}
                      className="flex cursor-pointer items-start gap-2.5 px-3.5 py-2 text-[13px] transition-colors hover:bg-[var(--bg-hover)]"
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
                        className="mt-1 h-3.5 w-3.5 accent-[var(--fg)]"
                      />
                      <span
                        className={
                          checked
                            ? "line-through text-[var(--gray-muted)]"
                            : "text-[var(--fg)]"
                        }
                      >
                        <span className="font-mono text-[12px] text-[var(--gray)]">
                          {chk.step}.
                        </span>{" "}
                        {chk.action}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Exports */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={exportingDocx}
              onClick={handleExportDocx}
              className="btn-secondary !h-8 !text-[12px]"
            >
              {exportingDocx ? "exporting..." : "export .docx"}
            </button>
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="btn-secondary !h-8 !text-[12px]"
            >
              export .md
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
    <section className="space-y-6">
      {/* Search Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <label
          htmlFor="bis-search-query"
          className="block font-mono text-[12px] text-[var(--gray)]"
        >
          {t.search_label}
        </label>
        <textarea
          id="bis-search-query"
          rows={3}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search_placeholder}
          className="field-input w-full px-3.5 py-2.5 text-[14.5px] leading-relaxed"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "searching..." : t.btn_search}
          </button>
          <button type="button" onClick={handleClear} className="btn-secondary">
            {t.btn_clear}
          </button>
        </div>
      </form>

      {/* QCO Mandate Strip */}
      <div
        className="flex items-start gap-2.5 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[var(--gray)]"
        style={{
          border: "1px solid var(--border-color)",
          borderRadius: "var(--radius)",
          backgroundColor: "var(--bg-subtle)",
        }}
      >
        <span className="tag tag-warn mt-0.5 shrink-0">qco</span>
        <span>{t.gazette_ticker}</span>
      </div>

      {error && <div className="notice notice-warn">{error}</div>}

      {response && !response.is_valid && (
        <div className="notice notice-err">
          <strong className="font-semibold">Query rejected by Bureau Guardrail: </strong>
          {response.validation?.reason || "Invalid query"}. Please specify a civil engineering, building construction, or manufactured material query.
        </div>
      )}

      {response && response.is_valid && response.results.length === 0 && (
        <div className="notice notice-err">
          No matching Bureau of Indian Standards (BIS) records found.
        </div>
      )}

      {response && response.is_valid && response.results.length > 0 && (
        <div className="space-y-5">
          {response.vernacular_meta?.is_vernacular && (
            <div className="notice notice-info">
              <strong className="font-semibold">Multilingual Terminology Recognized: </strong>
              Detected regional terms{" "}
              <code className="font-mono-code">
                {JSON.stringify(response.vernacular_meta.detected_vernacular_terms)}
              </code>{" "}
              and normalized to standardized Bureau lexicon.
            </div>
          )}

          {/* Hairline 4-column Summary Strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border-color)] border border-[var(--border-color)] rounded-[var(--radius)] sm:grid-cols-4 sm:divide-y-0">
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">
                {t.metric_recommended}
              </div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold text-[var(--fg-strong)] tabular-nums">
                {response.results.length}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">
                {t.metric_latency}
              </div>
              <div className="mt-0.5 font-mono text-[18px] font-semibold text-[var(--fg-strong)] tabular-nums">
                {response.latency_seconds.toFixed(3)}s
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">
                {t.metric_qco}
              </div>
              <div className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--fg-strong)]">
                {hasMandatoryQco ? t.badge_active : "Standard"}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[11px] text-[var(--gray)]">
                {t.metric_offline}
              </div>
              <div className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--fg-strong)]">
                Local API
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-mono text-[12px] text-[var(--gray)]">results/</h2>
            {response.results.map((item, idx) => (
              <ResultCard key={`${item.standard}-${idx}`} item={item} rank={idx + 1} t={t} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
