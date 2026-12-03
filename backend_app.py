"""
backend_app.py
==============
FastAPI backend for BIS Standards Recommendation, Scope Comparison,
Document Compliance Audit, Cryptographic Provenance, and LanceDB Vector Search.
"""

from __future__ import annotations

import base64
from contextlib import asynccontextmanager
from dataclasses import asdict
from datetime import datetime, timezone
import hashlib
import io
import os
from pathlib import Path
import time
from typing import Any
import uuid

from docx import Document
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import lancedb
import numpy as np
from pydantic import BaseModel, Field
import qrcode

from src.compliance_checker import get_compliance_checker
from src.currency_manager import get_currency_manager
from src.document_analyzer import get_document_analyzer
from src.pipeline import run_enriched_pipeline
from src.retriever import get_retriever
from src.scope_comparator import get_scope_comparator

# Constants & Defaults
DEFAULT_DB_PATH = "data/lancedb"
DEFAULT_TABLE_NAME = "bis_standards"

# Application state container
db_state: dict[str, Any] = {}


def get_table_names(db: Any) -> list[str]:
    """List LanceDB table names across SDK versions."""
    try:
        res = db.list_tables()
        if hasattr(res, "tables"):
            return res.tables
        return list(res)
    except Exception:
        return list(db.table_names())


def compute_sha256(text: str) -> str:
    """Generate uppercase 64-character SHA-256 digest."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest().upper()


def compute_timestamped_sha256(text: str) -> tuple[str, str]:
    """Generate SHA-256 digest with embedded UTC timestamp."""
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    combined = f"{text}|SIGNED_AT|{ts}"
    digest = hashlib.sha256(combined.encode("utf-8")).hexdigest().upper()
    return digest, ts


def generate_qr_code(data: str) -> str:
    """Generate a high-contrast QR code PNG encoded as base64."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=6,
        border=2,
    )
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#1d1d1f", back_color="#ffffff")
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("utf-8")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize LanceDB connection and warm BIS engine singletons on startup."""
    db_path = Path(DEFAULT_DB_PATH)
    if not db_path.exists():
        db_path.mkdir(parents=True, exist_ok=True)

    db = lancedb.connect(str(db_path))
    table_names = get_table_names(db)

    if DEFAULT_TABLE_NAME not in table_names:
        print(f"[warning] Table '{DEFAULT_TABLE_NAME}' not found in {db_path}. Run scripts/migrate_to_lancedb.py first.")
        db_state["table"] = None
    else:
        table = db.open_table(DEFAULT_TABLE_NAME)
        db_state["table"] = table
        print(f"[startup] Connected to LanceDB table '{DEFAULT_TABLE_NAME}' ({len(table)} records)")

    db_state["db"] = db

    # Pre-warm BIS domain singletons
    db_state["retriever"] = get_retriever()
    db_state["currency_mgr"] = get_currency_manager()
    db_state["comparator"] = get_scope_comparator()
    db_state["compliance_chk"] = get_compliance_checker()
    db_state["analyzer"] = get_document_analyzer()

    yield
    db_state.clear()


app = FastAPI(
    title="BIS Standards & Compliance Intelligence API",
    description="FastAPI service for hybrid BIS standard retrieval, scope comparison, tender audit, and LanceDB search.",
    version="2.0.0",
    lifespan=lifespan,
)

# Configure CORS for Vercel / Cloudflare Pages / local Next.js dev
raw_origins = os.getenv("CORS_ORIGINS", "*")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()] or ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────

class SearchVectorRequest(BaseModel):
    query_vector: list[float] = Field(
        ...,
        description="1D embedding vector (e.g. from SentenceTransformers or OpenAI)",
    )
    top_k: int = Field(default=5, ge=1, le=100, description="Number of results to retrieve")
    metric: str = Field(default="cosine", description="Distance metric: 'cosine', 'L2', or 'dot'")


class SearchTextRequest(BaseModel):
    query_text: str = Field(..., min_length=1, description="Natural language search text")
    top_k: int = Field(default=5, ge=1, le=100)


class SearchResult(BaseModel):
    model_config = {"populate_by_name": True}
    id: str | None = None
    standard: str | None = None
    title: str | None = None
    text: str | None = None
    distance: float = Field(..., alias="_distance", description="Calculated vector distance")


class DocumentInsertRequest(BaseModel):
    vector: list[float] = Field(..., description="1D vector embedding")
    standard: str = Field(default="", description="Identifier or code (e.g. IS 456)")
    title: str = Field(default="", description="Title or header")
    text: str = Field(default="", description="Text content or metadata snippet")


class InsertResponse(BaseModel):
    status: str
    id: str
    message: str


class EnrichedSearchRequest(BaseModel):
    query: str = Field(..., min_length=3, description="Material, product, or tender specification query")
    top_k: int = Field(default=5, ge=1, le=10)


class CompareRequest(BaseModel):
    standards: list[str] = Field(..., min_length=2, max_length=4, description="List of BIS standard codes to compare")


class VerifyRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Document or tender clause text")
    expected_hash: str | None = Field(default=None, description="Optional 64-char SHA-256 hash to verify against")


class ExportDocxRequest(BaseModel):
    standard_version: str = Field(default="Document")
    tender_text: str = Field(...)
    qa_items: list[dict[str, Any]] = Field(default_factory=list)
    sha_digest: str = Field(...)
    sign_ts: str = Field(...)


# ── Health Endpoint ───────────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    table = db_state.get("table")
    if table is not None:
        try:
            table.checkout_latest()
        except Exception:
            pass
    return {
        "status": "healthy",
        "database_connected": db_state.get("db") is not None,
        "table_loaded": table is not None,
        "total_records": len(table) if table is not None else 0,
        "engine_ready": db_state.get("retriever") is not None,
    }


# ── BIS Intelligence Endpoints (for Next.js / React Frontend) ─────────────────

@app.post("/api/search")
async def api_search(payload: EnrichedSearchRequest):
    """
    Run the enriched BIS pipeline with guardrails always enabled (validate=True),
    attaching cryptographic provenance stamps and QR codes to each tender clause.
    """
    query = payload.query.strip()
    if len(query) < 3:
        raise HTTPException(status_code=400, detail="Query must be at least 3 characters long.")

    t_start = time.perf_counter()
    enriched = run_enriched_pipeline(query, top_k=payload.top_k, validate=True)
    t_elapsed = round(time.perf_counter() - t_start, 4)

    for item in enriched.get("results", []):
        tender = item.get("tender", {})
        tender_text = tender.get("tender_clause_markdown", "")
        sha_digest, sign_ts = compute_timestamped_sha256(tender_text)
        qr_b64 = generate_qr_code(f"SHA256:{sha_digest}|TS:{sign_ts}")
        item["provenance"] = {
            "sha256": sha_digest,
            "signed_at": sign_ts,
            "qr_base64": qr_b64,
        }

    enriched["latency_seconds"] = t_elapsed
    return enriched


@app.post("/api/compare")
async def api_compare(payload: CompareRequest):
    """Compare two or more BIS standards side by side."""
    comparator = db_state.get("comparator") or get_scope_comparator()
    return comparator.compare_standards(payload.standards)


@app.post("/api/audit")
async def api_audit(file: UploadFile = File(...)):
    """Upload a PDF, DOCX, or TXT tender document for automated BIS compliance audit."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required.")

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in {"pdf", "docx", "txt"}:
        raise HTTPException(status_code=400, detail="Unsupported file format. Upload .pdf, .docx, or .txt.")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    analyzer = db_state.get("analyzer") or get_document_analyzer()
    try:
        report = analyzer.analyze_document(io.BytesIO(raw_bytes), file.filename)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Document processing failed: {exc}")

    report_dict = asdict(report)

    report_lines = [
        "BIS COMPLIANCE AUDIT REPORT",
        "=" * 60,
        f"Document: {report.filename}",
        f"Pages: {report.total_pages} | Words: {report.total_words:,} | Analysis Time: {report.extraction_time:.2f}s",
        "",
        f"IS CODES DETECTED: {len(report.detected_is_codes)}",
        "-" * 40,
    ]
    for c in report.detected_is_codes:
        status_mark = "CURRENT" if c.is_current else f"SUPERSEDED -> {c.current_version}"
        report_lines.append(f"  {c.standard_id}{':' + c.year if c.year else ''} -- {status_mark}")

    report_lines.extend(["", f"OUTDATED STANDARDS: {len(report.outdated_codes)}", "-" * 40])
    for c in report.outdated_codes:
        report_lines.append(f"  {c.standard_id}{':' + c.year if c.year else ''} -> Replace with {c.current_version}")
        report_lines.append(f"    Reason: {c.warning}")

    report_lines.extend(["", f"MISSING NORMATIVE REFERENCES: {len(report.missing_normative)}", "-" * 40])
    for nm in report.missing_normative:
        report_lines.append(f"  MISSING: {nm['missing_code']}: {nm['missing_title']}")
        report_lines.append(f"     Required by: {nm['parent_standard']} | Type: {nm['type']}")

    report_lines.extend(["", f"COMPLIANCE GAPS: {len(report.compliance_gaps)}", "-" * 40])
    for gap in report.compliance_gaps:
        report_lines.append(f"  [{gap['severity']}] {gap['message']}")

    report_lines.extend(["", f"AI RECOMMENDATIONS: {len(report.recommended_standards)}", "-" * 40])
    for rec in report.recommended_standards:
        report_lines.append(f"  Query: \"{rec['query']}\"")
        for r in rec.get("recommendations", []):
            report_lines.append(f"    -> {r['standard']}: {r['title']} (Score: {r['score']})")

    report_lines.extend(["", "=" * 60, "Generated by BIS Standards & Compliance Engine -- Government of India"])
    audit_hash, audit_ts = compute_timestamped_sha256("\n".join(report_lines))
    report_lines.append(f"Signed At (UTC): {audit_ts}")
    report_lines.append(f"SHA-256 Audit Stamp: {audit_hash}")

    report_dict["report_text"] = "\n".join(report_lines)
    report_dict["audit_stamp"] = {"sha256": audit_hash, "signed_at": audit_ts}
    return report_dict


@app.get("/api/registry")
async def api_registry():
    """Return the full BIS standards currency and amendments registry."""
    currency_mgr = db_state.get("currency_mgr") or get_currency_manager()
    return {"standards": currency_mgr.registry}


@app.post("/api/verify")
async def api_verify(payload: VerifyRequest):
    """Compute SHA-256 digest + QR code and optionally verify against an expected hash."""
    computed_hash = compute_sha256(payload.text)
    qr_b64 = generate_qr_code(f"SHA256:{computed_hash}|ENGINE:BIS-AI")

    matches: bool | None = None
    expected_clean: str | None = None
    if payload.expected_hash and payload.expected_hash.strip():
        expected_clean = payload.expected_hash.strip().upper()
        matches = expected_clean == computed_hash

    return {
        "computed_hash": computed_hash,
        "expected_hash": expected_clean,
        "matches": matches,
        "qr_base64": qr_b64,
    }


@app.post("/api/export/docx")
async def api_export_docx(payload: ExportDocxRequest):
    """Generate and stream a downloadable DOCX tender specification."""
    doc = Document()
    doc.add_heading("GeM / CPWD Form Technical Tender Clause", 0)

    doc.add_heading("Tender Specification", level=1)
    doc.add_paragraph(payload.tender_text)

    doc.add_heading("Actionable Site QA & Bidder Inspection Checklist", level=1)
    for chk in payload.qa_items:
        doc.add_paragraph(f"Step {chk.get('step', '')}: {chk.get('action', '')}", style="List Bullet")

    doc.add_heading("Cryptographic Tamper-Evident Provenance", level=1)
    doc.add_paragraph(f"Signed At: {payload.sign_ts}")
    doc.add_paragraph(f"SHA-256 Digest: {payload.sha_digest}")

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)

    safe_name = payload.standard_version.replace(" ", "_").replace("/", "-")
    headers = {"Content-Disposition": f'attachment; filename="Tender_Spec_{safe_name}.docx"'}
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers=headers,
    )


# ── Vector Search & Ingestion Endpoints ───────────────────────────────────────

@app.post("/search/vector", response_model=list[SearchResult])
async def search_by_vector(payload: SearchVectorRequest):
    """Search nearest vectors using LanceDB."""
    table = db_state.get("table")
    if table is None:
        raise HTTPException(
            status_code=503,
            detail=f"Table '{DEFAULT_TABLE_NAME}' not available. Please run scripts/migrate_to_lancedb.py first.",
        )

    try:
        table.checkout_latest()
    except Exception:
        pass

    q_vec = np.array(payload.query_vector, dtype=np.float32).flatten()
    if q_vec.size == 0:
        raise HTTPException(status_code=400, detail="Empty query vector provided.")

    try:
        results = (
            table.search(q_vec)
            .metric(payload.metric)
            .select(["id", "standard", "title", "text"])
            .limit(payload.top_k)
            .to_list()
        )
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@app.post("/search/text", response_model=list[SearchResult])
async def search_by_text(payload: SearchTextRequest):
    """Encode text using SentenceTransformers and search LanceDB."""
    try:
        from sentence_transformers import SentenceTransformer
        model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load sentence-transformers: {exc}")

    q_vec = model.encode([payload.query_text], normalize_embeddings=True)[0]
    return await search_by_vector(SearchVectorRequest(query_vector=q_vec.tolist(), top_k=payload.top_k))


@app.post("/documents", response_model=InsertResponse, status_code=201)
async def add_document(payload: DocumentInsertRequest):
    """Append a new vector and metadata record into LanceDB in real time."""
    table = db_state.get("table")
    if table is None:
        raise HTTPException(
            status_code=503,
            detail=f"Table '{DEFAULT_TABLE_NAME}' not available. Please run scripts/migrate_to_lancedb.py first.",
        )

    vec = np.array(payload.vector, dtype=np.float32).flatten().tolist()
    doc_id = str(uuid.uuid4())

    new_row = [{
        "id": doc_id,
        "doc_index": -1,
        "standard": payload.standard,
        "title": payload.title,
        "text": payload.text,
        "vector": vec,
    }]

    try:
        table.add(new_row)
        return InsertResponse(
            status="success",
            id=doc_id,
            message="Document successfully appended to LanceDB.",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Insert failed: {str(e)}")


@app.delete("/documents/{doc_id}")
async def delete_document(doc_id: str):
    """Delete a vector record from LanceDB by ID."""
    table = db_state.get("table")
    if table is None:
        raise HTTPException(
            status_code=503,
            detail=f"Table '{DEFAULT_TABLE_NAME}' not available.",
        )
    try:
        table.delete(f"id = '{doc_id}'")
        return {"status": "success", "id": doc_id, "message": "Document deleted from LanceDB."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")
