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
    <section className="space-y-5">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.022em] text-[var(--text-primary)]">
          {t.verify_title}
        </h2>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          {t.verify_desc}
        </p>
      </div>

      <form onSubmit={handleVerify} className="apple-card space-y-4 rounded-2xl p-5">
        <div>
          <label
            htmlFor="verify-doc-text"
            className="mb-1.5 block text-[13px] font-semibold text-[var(--text-primary)]"
          >
            {t.verify_input_label}
          </label>
          <textarea
            id="verify-doc-text"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste tender clause, compliance report, or any document text here..."
            className="w-full rounded-xl p-3 text-[14px] outline-none"
            style={{
              backgroundColor: "var(--bg-input)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          />
        </div>

        <div>
          <label
            htmlFor="verify-expected-hash"
            className="mb-1.5 block text-[13px] font-semibold text-[var(--text-primary)]"
          >
            {t.verify_hash_label}
          </label>
          <input
            id="verify-expected-hash"
            type="text"
            value={expectedHash}
            onChange={(e) => setExpectedHash(e.target.value)}
            placeholder="e.g. A1B2C3D4E5F6... (64 hex characters)"
            className="font-mono-code h-10 w-full rounded-xl px-3 text-[13px] outline-none"
            style={{
              backgroundColor: "var(--bg-input)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          />
        </div>

        <div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center justify-center rounded-full px-5 text-[14px] font-medium text-white transition-opacity disabled:opacity-60"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {loading ? "Computing..." : t.verify_btn}
          </button>
        </div>

        {warning && (
          <div
            className="rounded-xl px-4 py-3 text-[14px]"
            style={{
              background: "var(--pill-amber-bg)",
              color: "var(--pill-amber-fg)",
            }}
          >
            {warning}
          </div>
        )}

        {result && (
          <div className="space-y-3 pt-2">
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
                  src={`data:image/png;base64,${result.qr_base64}`}
                  width={112}
                  height={112}
                  alt="SHA-256 QR Code"
                />
              </div>

              <div className="min-w-[220px] flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                    Computed SHA-256 Digest
                  </span>
                  <button
                    type="button"
                    onClick={() => copyHash(result.computed_hash)}
                    className="rounded-full px-3 py-1 text-[12px] font-medium"
                    style={{
                      background: "var(--bg-grouped)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {copied ? "Copied" : "Copy Hash"}
                  </button>
                </div>
                <div
                  className="font-mono-code break-all rounded-lg px-3 py-2 text-[12px]"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-hairline)",
                    color: "var(--text-primary)",
                  }}
                >
                  {result.computed_hash}
                </div>
              </div>
            </div>

            {result.matches === true && (
              <div
                className="rounded-xl px-4 py-3 text-[14px] font-medium"
                style={{
                  background: "var(--pill-green-bg)",
                  color: "var(--pill-green-fg)",
                  border: "1px solid rgba(52, 199, 89, 0.25)",
                }}
              >
                {t.verify_match}
              </div>
            )}

            {result.matches === false && (
              <div
                className="rounded-xl px-4 py-3 text-[14px]"
                style={{
                  background: "var(--pill-red-bg)",
                  color: "var(--pill-red-fg)",
                  border: "1px solid rgba(255, 59, 48, 0.22)",
                }}
              >
                <div className="font-semibold">{t.verify_mismatch}</div>
                <div className="mt-2 space-y-1 text-[12px] opacity-90">
                  <div>
                    <strong>Expected:</strong>{" "}
                    <code className="font-mono-code">{result.expected_hash}</code>
                  </div>
                  <div>
                    <strong>Computed:</strong>{" "}
                    <code className="font-mono-code">{result.computed_hash}</code>
                  </div>
                </div>
              </div>
            )}

            {result.matches === null && (
              <div
                className="rounded-xl px-4 py-3 text-[14px]"
                style={{
                  background: "var(--pill-blue-bg)",
                  color: "var(--pill-blue-fg)",
                  border: "1px solid rgba(0, 113, 227, 0.22)",
                }}
              >
                {t.verify_generated}
              </div>
            )}
          </div>
        )}
      </form>

      <div className="apple-card rounded-2xl p-5">
        <h3 className="mb-3 text-[15px] font-semibold text-[var(--text-primary)]">
          How Verification Works
        </h3>
        <ol className="list-decimal space-y-1.5 pl-5 text-[14px] text-[var(--text-secondary)]">
          <li>
            <strong className="font-semibold text-[var(--text-primary)]">SHA-256 Digest</strong> — Generates a deterministic 64-character cryptographic fingerprint of the document text.
          </li>
          <li>
            <strong className="font-semibold text-[var(--text-primary)]">Tamper Sensitivity</strong> — Any single-character modification changes the digest completely.
          </li>
          <li>
            <strong className="font-semibold text-[var(--text-primary)]">Offline QR Verification</strong> — Encodes the digest into a scannable QR code for physical tender verification.
          </li>
          <li>
            <strong className="font-semibold text-[var(--text-primary)]">Timestamped Provenance</strong> — Tender clauses embed a UTC signing timestamp inside the digest.
          </li>
        </ol>
      </div>
    </section>
  );
}
