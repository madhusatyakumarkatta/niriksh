"""
backend_app.py
==============
FastAPI backend for BIS Standards Recommendation, Scope Comparison,
Document Compliance Audit, Cryptographic Provenance, and LanceDB Vector Search.
"""

from __future__ import annotations

import base64
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from dataclasses import asdict
from datetime import datetime, timezone
import hashlib
import hmac
import io
import logging
import os
from pathlib import Path
import re
import time
from typing import Any, Literal
import uuid

from docx import Document
from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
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


def _load_dotenv_file(env_path: str = ".env") -> None:
    """Minimal zero-dependency .env loader (existing environment variables take precedence)."""
    path = Path(env_path)
    if not path.is_file():
        return
    try:
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val
    except OSError:
        pass


_load_dotenv_file()

logger = logging.getLogger("bis_api")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

# Constants & Defaults
DEFAULT_DB_PATH = "data/lancedb"
DEFAULT_TABLE_NAME = "bis_standards"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "10")) * 1024 * 1024
GENERAL_RATE_LIMIT = int(os.getenv("RATE_LIMIT_PER_MIN", "60"))
COMPUTE_RATE_LIMIT = int(os.getenv("COMPUTE_RATE_LIMIT_PER_MIN", "20"))
IS_PRODUCTION = os.getenv("ENV", "development").lower() == "production"
ENABLE_DOCS = os.getenv("ENABLE_DOCS", "false" if IS_PRODUCTION else "true").lower() == "true"

SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")
HEX_SHA256_RE = re.compile(r"^[0-9a-fA-F]{64}$")

# Application state container
db_state: dict[str, Any] = {}

# Simple in-memory sliding-window rate limiter (use Redis/edge limiter for multi-worker deployments)
_rate_buckets: dict[tuple[str, str], deque[float]] = defaultdict(deque)


def _client_ip(request: Request) -> str:
    """Resolve client IP from socket (only trust X-Forwarded-For when configured)."""
    if os.getenv("TRUST_PROXY", "false").lower() == "true":
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def make_rate_limiter(bucket: str, max_per_minute: int):
    """Create a FastAPI dependency enforcing a per-IP sliding 60-second request cap."""

    def _check(request: Request) -> None:
        now = time.monotonic()
        cutoff = now - 60.0
        key = (bucket, _client_ip(request))
        q = _rate_buckets[key]
        while q and q[0] < cutoff:
            q.popleft()
        if len(q) >= max_per_minute:
            raise HTTPException(
                status_code=429,
                detail="Rate limit exceeded. Please wait before retrying.",
                headers={"Retry-After": "60"},
            )
        q.append(now)

    return _check


general_limit = make_rate_limiter("general", GENERAL_RATE_LIMIT)
compute_limit = make_rate_limiter("compute", COMPUTE_RATE_LIMIT)


def verify_admin_token(authorization: str | None = Header(default=None)) -> None:
    """Require Bearer ADMIN_API_KEY for mutating database endpoints (fail closed)."""
    expected_key = os.getenv("ADMIN_API_KEY", "").strip()
    if not expected_key:
        raise HTTPException(
            status_code=503,
            detail="Admin write endpoints are disabled (ADMIN_API_KEY is not configured).",
        )
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    provided = authorization[7:].strip()
    if not hmac.compare_digest(provided.encode("utf-8"), expected_key.encode("utf-8")):
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def validate_uuid(raw_id: str) -> str:
    """Strictly validate an identifier as a canonical UUID string."""
    try:
        return str(uuid.UUID(raw_id.strip()))
    except (ValueError, AttributeError):
        raise HTTPException(status_code=400, detail="Invalid document ID format (expected UUID).")


def sanitize_filename(name: str, default: str = "Document") -> str:
    """Allowlist-sanitize a filename stem for safe Content-Disposition headers."""
    base = Path(name or default).name
    cleaned = SAFE_FILENAME_RE.sub("_", base).strip("._-")
    return (cleaned or default)[:80]


def validate_upload_magic_bytes(ext: str, raw_bytes: bytes) -> None:
    """Verify uploaded file contents match the declared extension."""
    if ext == "pdf":
        if not raw_bytes.startswith(b"%PDF-"):
            raise HTTPException(status_code=400, detail="File contents do not match a valid PDF.")
    elif ext == "docx":
        if not raw_bytes.startswith(b"PK\x03\x04"):
            raise HTTPException(status_code=400, detail="File contents do not match a valid DOCX archive.")
    elif ext == "txt":
        if b"\x00" in raw_bytes[:8192]:
            raise HTTPException(status_code=400, detail="Binary content is not allowed in .txt uploads.")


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


def compute_timestamped_sha256(text: str) -> tuple[str, str, str]:
    """
    Generate timestamped integrity digest.
    Uses HMAC-SHA256 when PROVENANCE_SECRET is configured, otherwise plain SHA-256 checksum.
    """
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    combined = f"{text}|SIGNED_AT|{ts}".encode("utf-8")
    secret = os.getenv("PROVENANCE_SECRET", "").strip()
    if secret:
        digest = hmac.new(secret.encode("utf-8"), combined, hashlib.sha256).hexdigest().upper()
        return digest, ts, "hmac-sha256"
    digest = hashlib.sha256(combined).hexdigest().upper()
    return digest, ts, "sha256-checksum"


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
        logger.warning(
            "Table '%s' not found in %s. Run scripts/migrate_to_lancedb.py first.",
            DEFAULT_TABLE_NAME,
            db_path,
        )
        db_state["table"] = None
    else:
        table = db.open_table(DEFAULT_TABLE_NAME)
        db_state["table"] = table
        logger.info("Connected to LanceDB table '%s' (%d records)", DEFAULT_TABLE_NAME, len(table))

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
    docs_url="/docs" if ENABLE_DOCS else None,
    redoc_url="/redoc" if ENABLE_DOCS else None,
    openapi_url="/openapi.json" if ENABLE_DOCS else None,
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Attach baseline defensive HTTP security headers to all API responses."""
    origin = request.headers.get("origin")
    if origin and not IS_PRODUCTION and origin not in allowed_origins:
        logger.warning("CORS origin not in CORS_ORIGINS: %s (path=%s)", origin, request.url.path)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


# Strict CORS allowlist (defaults to local Next.js dev origins only)
raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]
if "*" in allowed_origins:
    logger.warning("CORS_ORIGINS contains wildcard '*'. Restrict this to trusted domains before production.")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────

class SearchVectorRequest(BaseModel):
    query_vector: list[float] = Field(
        ...,
        min_length=1,
        max_length=4096,
        description="1D embedding vector (e.g. from SentenceTransformers)",
    )
    top_k: int = Field(default=5, ge=1, le=100, description="Number of results to retrieve")
    metric: Literal["cosine", "L2", "dot"] = Field(
        default="cosine",
        description="Distance metric: 'cosine', 'L2', or 'dot'",
    )


class SearchTextRequest(BaseModel):
    query_text: str = Field(..., min_length=1, max_length=500, description="Natural language search text")
    top_k: int = Field(default=5, ge=1, le=100)


class SearchResult(BaseModel):
    model_config = {"populate_by_name": True}
    id: str | None = None
    standard: str | None = None
    title: str | None = None
    text: str | None = None
    distance: float = Field(..., alias="_distance", description="Calculated vector distance")


class DocumentInsertRequest(BaseModel):
    vector: list[float] = Field(..., min_length=1, max_length=4096, description="1D vector embedding")
    standard: str = Field(default="", max_length=100, description="Identifier or code (e.g. IS 456)")
    title: str = Field(default="", max_length=300, description="Title or header")
    text: str = Field(default="", max_length=10_000, description="Text content or metadata snippet")


class InsertResponse(BaseModel):
    status: str
    id: str
    message: str


class EnrichedSearchRequest(BaseModel):
    query: str = Field(
        ...,
        min_length=3,
        max_length=500,
        description="Material, product, or tender specification query",
    )
    top_k: int = Field(default=5, ge=1, le=10)


class CompareRequest(BaseModel):
    standards: list[str] = Field(
        ...,
        min_length=2,
        max_length=4,
        description="List of BIS standard codes to compare",
    )


class VerifyRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=200_000, description="Document or tender clause text")
    expected_hash: str | None = Field(
        default=None,
        max_length=128,
        description="Optional 64-char SHA-256 hash to verify against",
    )


class ExportDocxRequest(BaseModel):
    standard_version: str = Field(default="Document", max_length=100)
    tender_text: str = Field(..., max_length=50_000)
    qa_items: list[dict[str, Any]] = Field(default_factory=list, max_length=50)
    sha_digest: str = Field(..., max_length=128)
    sign_ts: str = Field(..., max_length=64)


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

@app.post("/api/search", dependencies=[Depends(compute_limit)])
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
        sha_digest, sign_ts, sign_mode = compute_timestamped_sha256(tender_text)
        qr_b64 = generate_qr_code(f"SHA256:{sha_digest}|TS:{sign_ts}")
        item["provenance"] = {
            "sha256": sha_digest,
            "signed_at": sign_ts,
            "mode": sign_mode,
            "qr_base64": qr_b64,
        }

    enriched["latency_seconds"] = t_elapsed
    return enriched


@app.post("/api/compare", dependencies=[Depends(general_limit)])
async def api_compare(payload: CompareRequest):
    """Compare two or more BIS standards side by side."""
    cleaned_standards = [s.strip()[:64] for s in payload.standards if s.strip()]
    if len(cleaned_standards) < 2:
        raise HTTPException(status_code=400, detail="At least two non-empty standard codes are required.")
    comparator = db_state.get("comparator") or get_scope_comparator()
    return comparator.compare_standards(cleaned_standards)


@app.post("/api/audit", dependencies=[Depends(compute_limit)])
async def api_audit(file: UploadFile = File(...)):
    """Upload a PDF, DOCX, or TXT tender document for automated BIS compliance audit."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required.")

    safe_orig_name = Path(file.filename).name
    ext = safe_orig_name.rsplit(".", 1)[-1].lower() if "." in safe_orig_name else ""
    if ext not in {"pdf", "docx", "txt"}:
        raise HTTPException(status_code=400, detail="Unsupported file format. Upload .pdf, .docx, or .txt.")

    # Bounded chunked read to prevent memory exhaustion DoS
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await file.read(1024 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"Uploaded file exceeds maximum allowed size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
            )
        chunks.append(chunk)

    raw_bytes = b"".join(chunks)
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    validate_upload_magic_bytes(ext, raw_bytes)

    analyzer = db_state.get("analyzer") or get_document_analyzer()
    try:
        report = analyzer.analyze_document(io.BytesIO(raw_bytes), safe_orig_name)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception:
        logger.exception("Document processing failed for '%s'", safe_orig_name)
        raise HTTPException(status_code=422, detail="Document processing failed. Ensure the file is valid and uncorrupted.")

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
    audit_hash, audit_ts, audit_mode = compute_timestamped_sha256("\n".join(report_lines))
    report_lines.append(f"Signed At (UTC): {audit_ts}")
    report_lines.append(f"Digest Mode: {audit_mode}")
    report_lines.append(f"SHA-256 Audit Stamp: {audit_hash}")

    report_dict["report_text"] = "\n".join(report_lines)
    report_dict["audit_stamp"] = {"sha256": audit_hash, "signed_at": audit_ts, "mode": audit_mode}
    return report_dict


@app.get("/api/registry", dependencies=[Depends(general_limit)])
async def api_registry():
    """Return the full BIS standards currency and amendments registry."""
    currency_mgr = db_state.get("currency_mgr") or get_currency_manager()
    return {"standards": currency_mgr.registry}


@app.post("/api/verify", dependencies=[Depends(general_limit)])
async def api_verify(payload: VerifyRequest):
    """Compute SHA-256 digest + QR code and optionally verify against an expected hash."""
    computed_hash = compute_sha256(payload.text)
    qr_b64 = generate_qr_code(f"SHA256:{computed_hash}|ENGINE:BIS-AI")

    matches: bool | None = None
    expected_clean: str | None = None
    if payload.expected_hash and payload.expected_hash.strip():
        expected_clean = payload.expected_hash.strip().upper()
        if not HEX_SHA256_RE.match(expected_clean):
            raise HTTPException(
                status_code=400,
                detail="Expected hash must be a valid 64-character hexadecimal SHA-256 digest.",
            )
        matches = hmac.compare_digest(expected_clean, computed_hash)

    return {
        "computed_hash": computed_hash,
        "expected_hash": expected_clean,
        "matches": matches,
        "qr_base64": qr_b64,
    }


@app.post("/api/export/docx", dependencies=[Depends(compute_limit)])
async def api_export_docx(payload: ExportDocxRequest):
    """Generate and stream a downloadable DOCX tender specification."""
    doc = Document()
    doc.add_heading("GeM / CPWD Form Technical Tender Clause", 0)

    doc.add_heading("Tender Specification", level=1)
    doc.add_paragraph(payload.tender_text)

    doc.add_heading("Actionable Site QA & Bidder Inspection Checklist", level=1)
    for chk in payload.qa_items:
        step = str(chk.get("step", ""))[:100]
        action = str(chk.get("action", ""))[:1000]
        doc.add_paragraph(f"Step {step}: {action}", style="List Bullet")

    doc.add_heading("Cryptographic Tamper-Evident Provenance", level=1)
    doc.add_paragraph(f"Signed At: {payload.sign_ts}")
    doc.add_paragraph(f"SHA-256 Digest: {payload.sha_digest}")

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)

    safe_name = sanitize_filename(payload.standard_version, "Document")
    headers = {"Content-Disposition": f'attachment; filename="Tender_Spec_{safe_name}.docx"'}
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers=headers,
    )


# ── Vector Search & Ingestion Endpoints ───────────────────────────────────────

@app.post("/search/vector", response_model=list[SearchResult], dependencies=[Depends(compute_limit)])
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
    if q_vec.size == 0 or not np.all(np.isfinite(q_vec)):
        raise HTTPException(status_code=400, detail="Query vector must be non-empty with finite values.")

    try:
        results = (
            table.search(q_vec)
            .metric(payload.metric)
            .select(["id", "standard", "title", "text"])
            .limit(payload.top_k)
            .to_list()
        )
        return results
    except Exception:
        logger.exception("Vector search failed")
        raise HTTPException(status_code=500, detail="Vector search failed.")


@app.post("/search/text", response_model=list[SearchResult], dependencies=[Depends(compute_limit)])
async def search_by_text(payload: SearchTextRequest):
    """Encode text using the cached SentenceTransformer singleton and search LanceDB."""
    retriever = db_state.get("retriever") or get_retriever()
    model = retriever.embed_model
    if model is None:
        raise HTTPException(status_code=503, detail="Semantic embedding model is unavailable.")

    q_vec = model.encode([payload.query_text.strip()], normalize_embeddings=True)[0]
    return await search_by_vector(SearchVectorRequest(query_vector=q_vec.tolist(), top_k=payload.top_k))


@app.post(
    "/documents",
    response_model=InsertResponse,
    status_code=201,
    dependencies=[Depends(verify_admin_token), Depends(compute_limit)],
)
async def add_document(payload: DocumentInsertRequest):
    """Append a new vector and metadata record into LanceDB (requires admin Bearer token)."""
    table = db_state.get("table")
    if table is None:
        raise HTTPException(
            status_code=503,
            detail=f"Table '{DEFAULT_TABLE_NAME}' not available. Please run scripts/migrate_to_lancedb.py first.",
        )

    vec_arr = np.array(payload.vector, dtype=np.float32).flatten()
    if vec_arr.size == 0 or not np.all(np.isfinite(vec_arr)):
        raise HTTPException(status_code=400, detail="Vector must be non-empty with finite values.")

    doc_id = str(uuid.uuid4())
    new_row = [{
        "id": doc_id,
        "doc_index": -1,
        "standard": payload.standard.strip(),
        "title": payload.title.strip(),
        "text": payload.text.strip(),
        "vector": vec_arr.tolist(),
    }]

    try:
        table.add(new_row)
        return InsertResponse(
            status="success",
            id=doc_id,
            message="Document successfully appended to LanceDB.",
        )
    except Exception:
        logger.exception("Document insert failed")
        raise HTTPException(status_code=500, detail="Document insert failed.")


@app.delete(
    "/documents/{doc_id}",
    dependencies=[Depends(verify_admin_token), Depends(compute_limit)],
)
async def delete_document(doc_id: str):
    """Delete a vector record from LanceDB by validated UUID (requires admin Bearer token)."""
    table = db_state.get("table")
    if table is None:
        raise HTTPException(
            status_code=503,
            detail=f"Table '{DEFAULT_TABLE_NAME}' not available.",
        )

    safe_id = validate_uuid(doc_id)
    try:
        table.delete(f"id = '{safe_id}'")
        return {"status": "success", "id": safe_id, "message": "Document deleted from LanceDB."}
    except Exception:
        logger.exception("Document delete failed for id '%s'", safe_id)
        raise HTTPException(status_code=500, detail="Document delete failed.")
