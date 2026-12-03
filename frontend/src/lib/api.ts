import type {
  AuditApiResponse,
  CompareApiResponse,
  RegistryRecord,
  SearchApiResponse,
  VerifyApiResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) detail = String(err.detail);
    } catch {
      // ignore non-JSON body
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function searchStandards(query: string, topK = 5): Promise<SearchApiResponse> {
  const res = await fetch(`${API_BASE}/api/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, top_k: topK }),
  });
  return handleJson<SearchApiResponse>(res);
}

export async function compareStandards(standards: string[]): Promise<CompareApiResponse> {
  const res = await fetch(`${API_BASE}/api/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ standards }),
  });
  return handleJson<CompareApiResponse>(res);
}

export async function auditDocument(file: File): Promise<AuditApiResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/api/audit`, {
    method: "POST",
    body: form,
  });
  return handleJson<AuditApiResponse>(res);
}

export async function fetchRegistry(): Promise<Record<string, RegistryRecord>> {
  const res = await fetch(`${API_BASE}/api/registry`, { cache: "no-store" });
  const data = await handleJson<{ standards: Record<string, RegistryRecord> }>(res);
  return data.standards;
}

export async function verifyIntegrity(
  text: string,
  expectedHash?: string
): Promise<VerifyApiResponse> {
  const res = await fetch(`${API_BASE}/api/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      expected_hash: expectedHash || null,
    }),
  });
  return handleJson<VerifyApiResponse>(res);
}

export async function exportTenderDocx(payload: {
  standard_version: string;
  tender_text: string;
  qa_items: Array<{ step: number | string; action: string }>;
  sha_digest: string;
  sign_ts: string;
}): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/export/docx`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  return res.blob();
}
