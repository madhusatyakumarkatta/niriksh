"use client";

import { useEffect, useState } from "react";
import { compareStandards } from "@/lib/api";
import type { CompareApiResponse } from "@/lib/types";

const AVAILABLE_STANDARDS = [
  "IS 269",
  "IS 1489 (Part 1)",
  "IS 455",
  "IS 456",
  "IS 1343",
  "IS 4926",
  "IS 383",
  "IS 1786",
  "IS 2116",
  "IS 3466",
];

interface ComparatorTabProps {
  title: string;
}

export function ComparatorTab({ title }: ComparatorTabProps) {
  const [sel1, setSel1] = useState("IS 269");
  const [sel2, setSel2] = useState("IS 1489 (Part 1)");
  const [data, setData] = useState<CompareApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function runCompare(a: string, b: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await compareStandards([a, b]);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Comparison failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    compareStandards(["IS 269", "IS 1489 (Part 1)"])
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Comparison failed.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.022em] text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Compare overlapping Bureau standards on engineering suitability, chemical exposure limits, and durability.
        </p>
      </div>

      <div className="apple-card grid grid-cols-1 gap-4 rounded-2xl p-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="cmp-std-a"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
          >
            Primary Standard (A)
          </label>
          <select
            id="cmp-std-a"
            value={sel1}
            onChange={(e) => {
              const next = e.target.value;
              setSel1(next);
              void runCompare(next, sel2);
            }}
            className="h-10 w-full rounded-[10px] px-3 text-[14px] font-medium outline-none"
            style={{
              backgroundColor: "var(--bg-input)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          >
            {AVAILABLE_STANDARDS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="cmp-std-b"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]"
          >
            Comparative Standard (B)
          </label>
          <select
            id="cmp-std-b"
            value={sel2}
            onChange={(e) => {
              const next = e.target.value;
              setSel2(next);
              void runCompare(sel1, next);
            }}
            className="h-10 w-full rounded-[10px] px-3 text-[14px] font-medium outline-none"
            style={{
              backgroundColor: "var(--bg-input)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          >
            {AVAILABLE_STANDARDS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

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

      {loading && !data && (
        <div className="apple-card rounded-2xl p-6 text-[14px] text-[var(--text-secondary)]">
          Loading comparative matrix...
        </div>
      )}

      {data && !data.comparison_possible && (
        <div
          className="rounded-xl px-4 py-3 text-[14px]"
          style={{
            background: "var(--pill-amber-bg)",
            color: "var(--pill-amber-fg)",
            border: "1px solid rgba(255, 159, 10, 0.25)",
          }}
        >
          Please select two distinct standards to generate a comparative analysis.
        </div>
      )}

      {data && data.comparison_possible && (
        <>
          {data.selection_guide && (
            <div
              className="rounded-xl px-4 py-3 text-[14px] leading-relaxed"
              style={{
                background: "var(--pill-green-bg)",
                color: "var(--pill-green-fg)",
                border: "1px solid rgba(52, 199, 89, 0.25)",
              }}
            >
              <strong className="font-semibold">Engineering Selection Guideline: </strong>
              {data.selection_guide}
            </div>
          )}

          {data.matrix && data.matrix.length > 0 && (
            <div className="apple-card overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[14px]">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-strong)" }}>
                      <th className="w-1/4 px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                        Attribute
                      </th>
                      <th className="w-[37.5%] px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                        {sel1}
                      </th>
                      <th className="w-[37.5%] px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                        {sel2}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.matrix.map((row) => (
                      <tr
                        key={row.attribute}
                        className="last:border-b-0"
                        style={{ borderBottom: "1px solid var(--border-hairline)" }}
                      >
                        <td className="px-4 py-3 font-semibold text-[var(--text-secondary)]">
                          {row.attribute}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)]">
                          {row.values?.[sel1] ?? "N/A"}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)]">
                          {row.values?.[sel2] ?? "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
