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
    <section className="space-y-5">
      <div>
        <h2 className="font-mono text-[14px] font-semibold text-[var(--fg-strong)]">
          {title}/
        </h2>
        <p className="mt-1 text-[13.5px] text-[var(--gray)]">
          Compare overlapping Bureau standards on engineering suitability, chemical exposure limits, and durability.
        </p>
      </div>

      <div className="panel grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="cmp-std-a"
            className="mb-1.5 block font-mono text-[11.5px] text-[var(--gray)]"
          >
            primary standard (a)
          </label>
          <select
            id="cmp-std-a"
            value={sel1}
            onChange={(e) => {
              const next = e.target.value;
              setSel1(next);
              void runCompare(next, sel2);
            }}
            className="field-input h-9 w-full px-3 font-mono text-[13px]"
          >
            {AVAILABLE_STANDARDS.map((s) => (
              <option key={s} value={s} style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="cmp-std-b"
            className="mb-1.5 block font-mono text-[11.5px] text-[var(--gray)]"
          >
            comparative standard (b)
          </label>
          <select
            id="cmp-std-b"
            value={sel2}
            onChange={(e) => {
              const next = e.target.value;
              setSel2(next);
              void runCompare(sel1, next);
            }}
            className="field-input h-9 w-full px-3 font-mono text-[13px]"
          >
            {AVAILABLE_STANDARDS.map((s) => (
              <option key={s} value={s} style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="notice notice-err">{error}</div>}

      {loading && !data && (
        <div className="panel p-5 font-mono text-[12.5px] text-[var(--gray)]">
          loading matrix...
        </div>
      )}

      {data && !data.comparison_possible && (
        <div className="notice notice-warn">
          Please select two distinct standards to generate a comparative analysis.
        </div>
      )}

      {data && data.comparison_possible && (
        <>
          {data.selection_guide && (
            <div className="notice notice-ok">
              <strong className="font-semibold">Selection Guideline: </strong>
              {data.selection_guide}
            </div>
          )}

          {data.matrix && data.matrix.length > 0 && (
            <div className="panel overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13.5px]">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-strong)" }}>
                      <th className="w-1/4 px-4 py-2.5 font-mono text-[11.5px] font-medium text-[var(--gray)]">
                        attribute
                      </th>
                      <th className="w-[37.5%] px-4 py-2.5 font-mono text-[11.5px] font-medium text-[var(--fg-strong)]">
                        {sel1}
                      </th>
                      <th className="w-[37.5%] px-4 py-2.5 font-mono text-[11.5px] font-medium text-[var(--fg-strong)]">
                        {sel2}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {data.matrix.map((row) => (
                      <tr key={row.attribute} className="hover:bg-[var(--bg-hover)]">
                        <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--gray)]">
                          {row.attribute}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--fg)]">
                          {row.values?.[sel1] ?? "N/A"}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--fg)]">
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
