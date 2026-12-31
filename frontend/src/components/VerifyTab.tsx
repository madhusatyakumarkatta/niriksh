"use client";

import { useState } from "react";
import { verifyIntegrity } from "@/lib/api";
import type { TranslationSet } from "@/lib/translations";
import type { VerifyApiResponse } from "@/lib/types";

interface VerifyTabProps {
  t: TranslationSet;
}

export function VerifyTab({ t }: VerifyTabProps) {
  const [text, setText] = useState("");
  const [expectedHash, setExpectedHash] = useState("");
  const [result, setResult] = useState<VerifyApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setWarning(null);
    if (!text.trim()) {
      setWarning("Please paste document text to compute the hash.");
      return;
    }
    setLoading(true);
    try {
      const res = await verifyIntegrity(text, expectedHash.trim() || undefined);
      setResult(res);
    } catch (err) {
      setWarning(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  async function copyHash(hash: string) {
    await navigator.clipboard.writeText(hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-mono text-[14px] font-semibold text-[var(--fg-strong)]">
          {t.verify_title}/
        </h2>
        <p className="mt-1 text-[13.5px] text-[var(--gray)]">
          {t.verify_desc}
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label
            htmlFor="verify-doc-text"
            className="mb-1.5 block font-mono text-[12px] text-[var(--gray)]"
          >
            {t.verify_input_label}
          </label>
          <textarea
            id="verify-doc-text"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste tender clause, compliance report, or any document text here..."
            className="field-input w-full px-3.5 py-2.5 text-[14px] leading-relaxed"
          />
        </div>

        <div>
          <label
            htmlFor="verify-expected-hash"
            className="mb-1.5 block font-mono text-[12px] text-[var(--gray)]"
          >
            {t.verify_hash_label}
          </label>
          <input
            id="verify-expected-hash"
            type="text"
            value={expectedHash}
            onChange={(e) => setExpectedHash(e.target.value)}
            placeholder="e.g. A1B2C3D4E5F6... (64 hex characters)"
            className="field-input font-mono-code h-9 w-full px-3 text-[12.5px]"
          />
        </div>

        <div>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "computing..." : t.verify_btn}
          </button>
        </div>

        {warning && <div className="notice notice-warn">{warning}</div>}

        {result && (
          <div className="space-y-3 pt-1">
            <div className="panel-subtle flex flex-wrap items-center gap-4 p-4">
              <div
                className="inline-flex rounded p-1.5"
                style={{
                  backgroundColor: "var(--qr-bg)",
                  border: "1px solid var(--border-color)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${result.qr_base64}`}
                  width={104}
                  height={104}
                  alt="SHA-256 QR Code"
                />
              </div>

              <div className="min-w-[220px] flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-[var(--fg-strong)]">
                    computed sha-256
                  </span>
                  <button
                    type="button"
                    onClick={() => copyHash(result.computed_hash)}
                    className="btn-secondary !h-7 !px-2.5 !text-[11px]"
                  >
                    {copied ? "copied" : "copy"}
                  </button>
                </div>
                <div
                  className="font-mono-code break-all rounded px-3 py-2 text-[12px]"
                  style={{
                    backgroundColor: "var(--bg)",
                    border: "1px solid var(--border-color)",
                    color: "var(--fg)",
                  }}
                >
                  {result.computed_hash}
                </div>
              </div>
            </div>

            {result.matches === true && (
              <div className="notice notice-ok font-medium">{t.verify_match}</div>
            )}

            {result.matches === false && (
              <div className="notice notice-err">
                <div className="font-semibold">{t.verify_mismatch}</div>
                <div className="mt-2 space-y-1 font-mono text-[11.5px] opacity-90">
                  <div>
                    <strong>expected:</strong>{" "}
                    <code className="font-mono-code break-all">{result.expected_hash}</code>
                  </div>
                  <div>
                    <strong>computed:</strong>{" "}
                    <code className="font-mono-code break-all">{result.computed_hash}</code>
                  </div>
                </div>
              </div>
            )}

            {result.matches === null && (
              <div className="notice notice-info">{t.verify_generated}</div>
            )}
          </div>
        )}
      </form>

      <div
        className="pt-5"
        style={{ borderTop: "1px solid var(--border-color)" }}
      >
        <h3 className="mb-2.5 font-mono text-[12px] text-[var(--gray)]">
          how verification works/
        </h3>
        <ol className="list-decimal space-y-1.5 pl-5 text-[13.5px] text-[var(--gray)]">
          <li>
            <span className="font-medium text-[var(--fg)]">SHA-256 Digest</span> — Generates a deterministic 64-character cryptographic fingerprint of the document text.
          </li>
          <li>
            <span className="font-medium text-[var(--fg)]">Tamper Sensitivity</span> — Any single-character modification changes the digest completely.
          </li>
          <li>
            <span className="font-medium text-[var(--fg)]">Offline QR Verification</span> — Encodes the digest into a scannable QR code for physical tender verification.
          </li>
          <li>
            <span className="font-medium text-[var(--fg)]">Timestamped Provenance</span> — Tender clauses embed a UTC signing timestamp inside the digest.
          </li>
        </ol>
      </div>
    </section>
  );
}
